import { Hono } from "hono";
import { db } from "../db";
import { applications, auditLogs, documents } from "../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import {
  resolveDaoOfficeId,
  resubmitApplication,
  submitApplication,
  WorkflowError,
} from "../services/workflow";
import { generateReferenceNumber } from "../services/referenceNumber";
import { isUniqueViolation } from "../services/errors";
import { deleteStoredFile } from "../services/storage";
import {
  CITIZEN_EDITABLE_STATUSES,
  CITIZENSHIP_CATEGORIES,
  REQUIRED_DOCUMENTS,
  type ApplicationStatus,
  type CitizenshipCategory,
} from "../types";

const app = new Hono();
app.use("*", requireAuth, requireRole("CITIZEN"));

const PERSONAL_FIELDS = [
  "fullName",
  "dateOfBirth",
  "gender",
  "permanentAddress",
  "municipality",
  "district",
  "province",
  "contactPhone",
] as const;

type Body = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Validates + extracts only the fields a citizen is allowed to set. */
function readApplicationFields(body: Body, category: CitizenshipCategory) {
  for (const field of PERSONAL_FIELDS) {
    if (!str(body[field])) return { error: `Please fill in: ${field}` } as const;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str(body.dateOfBirth))) {
    return { error: "Date of birth must be a valid date." } as const;
  }
  if (new Date(str(body.dateOfBirth)) > new Date()) {
    return { error: "Date of birth cannot be in the future." } as const;
  }
  if (!["male", "female", "other"].includes(str(body.gender))) {
    return { error: "Choose a gender." } as const;
  }

  const relatedCitizenshipNumber = str(body.relatedCitizenshipNumber) || null;
  const foreignPassportNumber = str(body.foreignPassportNumber) || null;

  if ((category === "DESCENT" || category === "NATURALIZED_MARRIAGE") && !relatedCitizenshipNumber) {
    return {
      error:
        category === "DESCENT"
          ? "Parent's citizenship number is required."
          : "Spouse's citizenship number is required.",
    } as const;
  }
  if (category === "NATURALIZED_OTHER" && !foreignPassportNumber) {
    return { error: "Foreign passport number is required." } as const;
  }

  return {
    values: {
      fullName: str(body.fullName),
      dateOfBirth: str(body.dateOfBirth),
      gender: str(body.gender),
      permanentAddress: str(body.permanentAddress),
      municipality: str(body.municipality),
      district: str(body.district),
      province: str(body.province),
      contactPhone: str(body.contactPhone),
      relatedCitizenshipNumber:
        category === "DESCENT" || category === "NATURALIZED_MARRIAGE" ? relatedCitizenshipNumber : null,
      relatedPersonRelation:
        category === "DESCENT" ? (str(body.relatedPersonRelation) === "mother" ? "mother" : "father")
        : category === "NATURALIZED_MARRIAGE" ? "spouse" : null,
      foreignPassportNumber: category === "NATURALIZED_OTHER" ? foreignPassportNumber : null,
    },
  } as const;
}

const DUPLICATE_MESSAGE =
  "An active application already exists for this person (same related citizenship number, name and date of birth).";

// Create a new DRAFT application
app.post("/", async (c) => {
  const user = c.get("user");
  const body = (await c.req.json()) as Body;

  const category = str(body.category) as CitizenshipCategory;
  if (!CITIZENSHIP_CATEGORIES.includes(category)) return c.json({ error: "Choose a citizenship category." }, 400);
  const wardOfficeId = str(body.wardOfficeId);
  if (!wardOfficeId) return c.json({ error: "Choose your ward office." }, 400);

  const parsed = readApplicationFields(body, category);
  if ("error" in parsed) return c.json({ error: parsed.error }, 400);

  let daoOfficeId: string;
  try {
    daoOfficeId = await resolveDaoOfficeId(wardOfficeId);
  } catch (e) {
    if (e instanceof WorkflowError) return c.json({ error: e.message }, e.status as 400);
    throw e;
  }

  // The reference number is count-based, so two simultaneous requests could
  // pick the same one. The column is unique — on a clash we just try the next.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const referenceNumber = await generateReferenceNumber(wardOfficeId, attempt);
      const [created] = await db
        .insert(applications)
        .values({
          ...parsed.values,
          referenceNumber,
          citizenId: user.id,
          category,
          wardOfficeId,
          daoOfficeId,
          status: "DRAFT",
        })
        .returning();
      return c.json(created, 201);
    } catch (e) {
      if (isUniqueViolation(e, "active_application_anchor_idx")) return c.json({ error: DUPLICATE_MESSAGE }, 409);
      if (isUniqueViolation(e)) continue; // reference number clash → retry
      throw e;
    }
  }
  return c.json({ error: "Could not allocate a reference number, please try again." }, 503);
});

// List this citizen's own applications
app.get("/", async (c) => {
  const user = c.get("user");
  const rows = await db.query.applications.findMany({
    where: eq(applications.citizenId, user.id),
    orderBy: desc(applications.createdAt),
  });
  return c.json(rows);
});

// One of this citizen's applications, with documents + audit trail
app.get("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  const application = await db.query.applications.findFirst({
    where: and(eq(applications.id, id), eq(applications.citizenId, user.id)),
    with: { wardOffice: true, daoOffice: true },
  });
  if (!application) return c.json({ error: "Not found" }, 404);

  const docs = await db.query.documents.findMany({
    where: eq(documents.applicationId, id),
    orderBy: desc(documents.uploadedAt),
  });
  const history = await db.query.auditLogs.findMany({
    where: eq(auditLogs.applicationId, id),
    with: { user: { columns: { name: true, role: true } } },
    orderBy: desc(auditLogs.createdAt),
  });

  return c.json({
    application,
    documents: docs,
    history,
    requiredDocuments: REQUIRED_DOCUMENTS[application.category as CitizenshipCategory],
  });
});

// Edit — allowed while DRAFT, or after an officer asked for a correction.
// Only whitelisted fields are ever written (status, owner, offices etc. can't be touched).
app.put("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  const body = (await c.req.json()) as Body;

  const existing = await db.query.applications.findFirst({
    where: and(eq(applications.id, id), eq(applications.citizenId, user.id)),
  });
  if (!existing) return c.json({ error: "Not found" }, 404);
  if (!CITIZEN_EDITABLE_STATUSES.includes(existing.status as ApplicationStatus)) {
    return c.json({ error: "This application can't be edited right now." }, 409);
  }

  const parsed = readApplicationFields(body, existing.category as CitizenshipCategory);
  if ("error" in parsed) return c.json({ error: parsed.error }, 400);

  try {
    const [updated] = await db
      .update(applications)
      .set(parsed.values)
      .where(eq(applications.id, id))
      .returning();
    return c.json(updated);
  } catch (e) {
    if (isUniqueViolation(e, "active_application_anchor_idx")) return c.json({ error: DUPLICATE_MESSAGE }, 409);
    throw e;
  }
});

// Delete an unsubmitted draft (and its uploaded files)
app.delete("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  const existing = await db.query.applications.findFirst({
    where: and(eq(applications.id, id), eq(applications.citizenId, user.id)),
  });
  if (!existing) return c.json({ error: "Not found" }, 404);
  if (existing.status !== "DRAFT") return c.json({ error: "Only drafts can be deleted." }, 409);

  const docs = await db.query.documents.findMany({ where: eq(documents.applicationId, id) });
  for (const d of docs) if (d.storageKey) await deleteStoredFile(d.storageKey);
  await db.delete(applications).where(eq(applications.id, id));
  return c.json({ ok: true });
});

app.post("/:id/submit", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  try {
    await submitApplication(id, user.id);
    return c.json({ ok: true });
  } catch (e) {
    if (e instanceof WorkflowError) return c.json({ error: e.message }, e.status as 400);
    throw e;
  }
});

app.post("/:id/resubmit", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  try {
    await resubmitApplication(id, user.id);
    return c.json({ ok: true });
  } catch (e) {
    if (e instanceof WorkflowError) return c.json({ error: e.message }, e.status as 400);
    throw e;
  }
});

export default app;
