import { db } from "../db";
import {
  applications,
  recommendations,
  verifications,
  approvals,
  citizenshipRecords,
  documents,
  offices,
} from "../db/schema";
import { eq, sql } from "drizzle-orm";
import { writeAudit } from "./audit";
import type { DbOrTx } from "./audit";
import { REQUIRED_DOCUMENTS, type ApplicationStatus, type CitizenshipCategory } from "../types";

class WorkflowError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
export { WorkflowError };

async function getApplicationOrThrow(applicationId: string) {
  const app = await db.query.applications.findFirst({
    where: eq(applications.id, applicationId),
  });
  if (!app) throw new WorkflowError("Application not found", 404);
  return app;
}

function assertStatus(current: ApplicationStatus, expected: ApplicationStatus) {
  if (current !== expected) {
    throw new WorkflowError(
      `Invalid transition: application is in ${current}, expected ${expected}`,
      409,
    );
  }
}

/** Which DAO office a ward reports to (offices.parentOfficeId). */
export async function resolveDaoOfficeId(wardOfficeId: string) {
  const ward = await db.query.offices.findFirst({ where: eq(offices.id, wardOfficeId) });
  if (!ward) throw new WorkflowError("Ward office not found", 400);
  if (!ward.parentOfficeId) {
    throw new WorkflowError("This ward has no parent DAO office configured.", 409);
  }
  return ward.parentOfficeId;
}

/** Throws unless every document required for the category is uploaded. */
async function assertRequiredDocuments(applicationId: string, category: CitizenshipCategory) {
  const docs = await db.query.documents.findMany({ where: eq(documents.applicationId, applicationId) });
  const have = new Set(docs.map((d) => d.type));
  const missing = REQUIRED_DOCUMENTS[category].filter((t) => !have.has(t));
  if (missing.length > 0) {
    throw new WorkflowError(
      `Upload the required documents first: ${missing.map((m) => m.replaceAll("_", " ").toLowerCase()).join(", ")}.`,
      422,
    );
  }
  if (docs.some((d) => d.status === "REJECTED")) {
    throw new WorkflowError("Replace or remove the rejected documents before resubmitting.", 422);
  }
}

/** An officer may only pass an application on once every document is verified. */
async function assertAllDocumentsVerified(applicationId: string) {
  const docs = await db.query.documents.findMany({ where: eq(documents.applicationId, applicationId) });
  if (docs.length === 0) throw new WorkflowError("This application has no documents.", 422);
  const pending = docs.filter((d) => d.status === "PENDING").length;
  const rejected = docs.filter((d) => d.status === "REJECTED").length;
  if (rejected > 0) {
    throw new WorkflowError("A document is marked rejected — request a correction instead.", 422);
  }
  if (pending > 0) {
    throw new WorkflowError(`Verify all documents first (${pending} still pending).`, 422);
  }
}

/**
 * Citizen submits a DRAFT application. Generates the reference number and
 * moves it to WARD_REVIEW (skips a separate "SUBMITTED, unassigned" limbo —
 * the ward is already known from the applicant's permanent address).
 */
export async function submitApplication(applicationId: string, citizenId: string) {
  const app = await getApplicationOrThrow(applicationId);
  if (app.citizenId !== citizenId) throw new WorkflowError("Forbidden", 403);
  assertStatus(app.status as ApplicationStatus, "DRAFT");
  await assertRequiredDocuments(applicationId, app.category as CitizenshipCategory);
  const daoOfficeId = app.daoOfficeId ?? (await resolveDaoOfficeId(app.wardOfficeId));

  await db.transaction(async (tx) => {
    await tx
      .update(applications)
      .set({ status: "SUBMITTED", submittedAt: new Date(), daoOfficeId })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: citizenId,
        action: "APPLICATION_SUBMITTED",
        description: "Citizen submitted the application.",
        fromStatus: "DRAFT",
        toStatus: "SUBMITTED",
      },
      tx,
    );

    // Immediately hand off to WARD_REVIEW — the citizen-facing "submitted"
    // state and the ward's "pending review" state are the same moment.
    await tx
      .update(applications)
      .set({ status: "WARD_REVIEW" })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: null,
        action: "APPLICATION_SUBMITTED",
        description: "Routed to Ward Office for review.",
        fromStatus: "SUBMITTED",
        toStatus: "WARD_REVIEW",
      },
      tx,
    );
  });
}

// ---------------------------------------------------------------------------
// WARD OFFICER
// ---------------------------------------------------------------------------

export async function wardDecision(
  applicationId: string,
  officerId: string,
  decision: "RECOMMENDED" | "REJECTED" | "CORRECTION_REQUIRED",
  remark: string,
) {
  const app = await getApplicationOrThrow(applicationId);
  assertStatus(app.status as ApplicationStatus, "WARD_REVIEW");
  if (decision === "RECOMMENDED") await assertAllDocumentsVerified(applicationId);

  // The DAO office is what puts the application into the DAO officer's queue.
  // (Bug fix: this used to be left NULL, so the application vanished after the
  // Ward recommended it and its files could not be opened by the DAO.)
  const daoOfficeId = app.daoOfficeId ?? (await resolveDaoOfficeId(app.wardOfficeId));

  const nextStatus: ApplicationStatus =
    decision === "RECOMMENDED"
      ? "DAO_VERIFICATION"
      : decision === "REJECTED"
        ? "REJECTED"
        : "CORRECTION_REQUIRED";

  await db.transaction(async (tx) => {
    await tx.insert(recommendations).values({
      applicationId,
      wardOfficerId: officerId,
      decision,
      remark,
    });

    await tx
      .update(applications)
      .set({
        status: nextStatus,
        daoOfficeId,
        currentOfficerId: null,
      })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: officerId,
        action:
          decision === "RECOMMENDED"
            ? "WARD_RECOMMENDED"
            : decision === "REJECTED"
              ? "WARD_REJECTED"
              : "WARD_CORRECTION_REQUESTED",
        description: `Ward Officer: ${decision.replace("_", " ").toLowerCase()} — ${remark}`,
        fromStatus: "WARD_REVIEW",
        toStatus: nextStatus,
      },
      tx,
    );
  });
}

// ---------------------------------------------------------------------------
// DAO OFFICER (also owns IDENTITY_VERIFICATION — see types/index.ts STATUS_OWNER)
// ---------------------------------------------------------------------------

export async function daoDecision(
  applicationId: string,
  officerId: string,
  decision: "VERIFIED" | "REJECTED" | "CORRECTION_REQUIRED",
  remark: string,
) {
  const app = await getApplicationOrThrow(applicationId);
  assertStatus(app.status as ApplicationStatus, "DAO_VERIFICATION");
  if (decision === "VERIFIED") await assertAllDocumentsVerified(applicationId);

  const nextStatus: ApplicationStatus =
    decision === "VERIFIED"
      ? "IDENTITY_VERIFICATION"
      : decision === "REJECTED"
        ? "REJECTED"
        : "CORRECTION_REQUIRED";

  await db.transaction(async (tx) => {
    await tx.insert(verifications).values({
      applicationId,
      stage: "DAO",
      officerId,
      decision,
      remark,
    });

    await tx
      .update(applications)
      .set({ status: nextStatus, currentOfficerId: null })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: officerId,
        action:
          decision === "VERIFIED"
            ? "DAO_VERIFIED"
            : decision === "REJECTED"
              ? "DAO_REJECTED"
              : "DAO_CORRECTION_REQUESTED",
        description: `DAO Officer: ${decision.replace("_", " ").toLowerCase()} — ${remark}`,
        fromStatus: "DAO_VERIFICATION",
        toStatus: nextStatus,
      },
      tx,
    );
  });
}

export async function identityDecision(
  applicationId: string,
  officerId: string,
  decision: "VERIFIED" | "REJECTED",
  remark: string,
) {
  const app = await getApplicationOrThrow(applicationId);
  assertStatus(app.status as ApplicationStatus, "IDENTITY_VERIFICATION");

  const nextStatus: ApplicationStatus = decision === "VERIFIED" ? "SENIOR_REVIEW" : "REJECTED";

  await db.transaction(async (tx) => {
    await tx.insert(verifications).values({
      applicationId,
      stage: "IDENTITY",
      officerId,
      decision,
      remark,
    });

    await tx
      .update(applications)
      .set({ status: nextStatus, currentOfficerId: null })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: officerId,
        action: decision === "VERIFIED" ? "IDENTITY_VERIFIED" : "IDENTITY_REJECTED",
        description: `Identity/physical verification: ${decision.toLowerCase()} — ${remark}`,
        fromStatus: "IDENTITY_VERIFICATION",
        toStatus: nextStatus,
      },
      tx,
    );
  });
}

// ---------------------------------------------------------------------------
// SENIOR OFFICER — only role that can perform final approval
// ---------------------------------------------------------------------------

export async function seniorDecision(
  applicationId: string,
  officerId: string,
  decision: "APPROVED" | "REJECTED" | "CORRECTION_REQUIRED",
  remark: string,
) {
  const app = await getApplicationOrThrow(applicationId);
  assertStatus(app.status as ApplicationStatus, "SENIOR_REVIEW");

  const nextStatus: ApplicationStatus =
    decision === "APPROVED"
      ? "APPROVED"
      : decision === "REJECTED"
        ? "REJECTED"
        : "CORRECTION_REQUIRED";

  await db.transaction(async (tx) => {
    await tx.insert(approvals).values({
      applicationId,
      seniorOfficerId: officerId,
      decision,
      remark,
    });

    await tx
      .update(applications)
      .set({ status: nextStatus, currentOfficerId: null })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: officerId,
        action:
          decision === "APPROVED"
            ? "APPLICATION_APPROVED"
            : decision === "REJECTED"
              ? "APPLICATION_REJECTED"
              : "SENIOR_CORRECTION_REQUESTED",
        description: `Senior Officer: ${decision.replace("_", " ").toLowerCase()} — ${remark}`,
        fromStatus: "SENIOR_REVIEW",
        toStatus: nextStatus,
      },
      tx,
    );

    // Approval automatically and immediately issues the citizenship record —
    // this is a SYSTEM action, distinct from the human APPROVED decision,
    // matching how "approval" and "issuance" are different steps in reality.
    if (decision === "APPROVED") {
      const citizenshipNumber = await generateCitizenshipNumber(tx);

      await tx.insert(citizenshipRecords).values({
        applicationId,
        citizenshipNumber,
        authorizedBy: officerId,
      });

      await tx
        .update(applications)
        .set({ status: "CITIZENSHIP_ISSUED" })
        .where(eq(applications.id, applicationId));

      await writeAudit(
        {
          applicationId,
          userId: null,
          action: "CITIZENSHIP_RECORD_CREATED",
          description: `Citizenship record ${citizenshipNumber} issued.`,
          fromStatus: "APPROVED",
          toStatus: "CITIZENSHIP_ISSUED",
        },
        tx,
      );
    }
  });
}

async function generateCitizenshipNumber(tx: DbOrTx) {
  const [row] = await tx
    .select({ count: sql<number>`count(*)::int` })
    .from(citizenshipRecords);
  const count = row?.count ?? 0;
  const year = new Date().getFullYear();
  return `CIT-${year}-${String(count + 1).padStart(6, "0")}`;
}

// ---------------------------------------------------------------------------
// CITIZEN — resubmit after correction request
// ---------------------------------------------------------------------------

/**
 * When correction is requested, the application returns to whichever stage
 * requested it (not back to WARD_REVIEW from scratch) — a DAO officer
 * shouldn't have to wait for Ward to re-review something Ward already
 * cleared. We infer which stage to return to from the most recent audit
 * entry that set CORRECTION_REQUIRED.
 */
export async function resubmitApplication(applicationId: string, citizenId: string) {
  const app = await getApplicationOrThrow(applicationId);
  if (app.citizenId !== citizenId) throw new WorkflowError("Forbidden", 403);
  assertStatus(app.status as ApplicationStatus, "CORRECTION_REQUIRED");
  await assertRequiredDocuments(applicationId, app.category as CitizenshipCategory);

  const lastCorrection = await db.query.auditLogs.findFirst({
    where: (logs, { eq: eqOp, and: andOp }) =>
      andOp(eqOp(logs.applicationId, applicationId), eqOp(logs.toStatus, "CORRECTION_REQUIRED")),
    orderBy: (logs, { desc }) => [desc(logs.createdAt)],
  });

  const returnStatus: ApplicationStatus =
    lastCorrection?.fromStatus === "DAO_VERIFICATION"
      ? "DAO_VERIFICATION"
      : lastCorrection?.fromStatus === "SENIOR_REVIEW"
        ? "SENIOR_REVIEW"
        : "WARD_REVIEW";

  await db.transaction(async (tx) => {
    await tx
      .update(applications)
      .set({ status: returnStatus })
      .where(eq(applications.id, applicationId));

    await writeAudit(
      {
        applicationId,
        userId: citizenId,
        action: "APPLICATION_RESUBMITTED",
        description: "Citizen resubmitted corrected information.",
        fromStatus: "CORRECTION_REQUIRED",
        toStatus: returnStatus,
      },
      tx,
    );
  });
}

// ---------------------------------------------------------------------------
// Soft duplicate detection for the BIRTH category (no hard identity anchor)
// ---------------------------------------------------------------------------

export async function findPossibleDuplicates(params: {
  applicationId: string;
  fullName: string;
  dateOfBirth: string;
  wardOfficeId: string;
}) {
  // Prototype heuristic: same ward + same date of birth + at least one shared
  // name word. A production system would use pg_trgm similarity() instead.
  const tokens = (name: string) => name.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  const mine = new Set(tokens(params.fullName));

  const sameDay = await db.query.applications.findMany({
    where: (a, { eq: eqOp, and: andOp, ne: neOp }) =>
      andOp(
        eqOp(a.wardOfficeId, params.wardOfficeId),
        eqOp(a.dateOfBirth, params.dateOfBirth),
        neOp(a.id, params.applicationId),
        neOp(a.status, "REJECTED"),
        neOp(a.status, "DRAFT"),
      ),
  });

  return sameDay
    .filter((a) => tokens(a.fullName).some((t) => mine.has(t)))
    .map((a) => ({ id: a.id, referenceNumber: a.referenceNumber, fullName: a.fullName, status: a.status }));
}
