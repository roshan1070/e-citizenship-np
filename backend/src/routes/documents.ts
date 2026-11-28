import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { db } from "../db";
import { documents } from "../db/schema";
import { and, eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { writeAudit } from "../services/audit";
import { getApplicationIfAllowed } from "../services/access";
import { deleteStoredFile, detectMime, EXTENSION_FOR, readStoredFile, saveFile } from "../services/storage";
import {
  ALLOWED_UPLOAD_MIME,
  CITIZEN_EDITABLE_STATUSES,
  DOCUMENT_TYPES,
  MAX_UPLOAD_BYTES,
  STATUS_OWNER,
  type ApplicationStatus,
  type DocumentTypeName,
} from "../types";

const app = new Hono();

app.use("*", requireAuth);

// ---------------------------------------------------------------------------
// Citizen: upload (multipart/form-data with fields `type` and `file`)
// ---------------------------------------------------------------------------
app.post(
  "/:applicationId",
  requireRole("CITIZEN"),
  bodyLimit({
    maxSize: MAX_UPLOAD_BYTES + 512 * 1024,
    onError: (c) => c.json({ error: "File is too large (max 5 MB)." }, 413),
  }),
  async (c) => {
    const user = c.get("user");
    const applicationId = c.req.param("applicationId");
    if (!applicationId) return c.json({ error: "Missing applicationId" }, 400);

    const application = await getApplicationIfAllowed(user, applicationId);
    if (!application) return c.json({ error: "Not found" }, 404);
    if (!CITIZEN_EDITABLE_STATUSES.includes(application.status as ApplicationStatus)) {
      return c.json({ error: "Documents can only be changed while the application is a draft or needs correction." }, 409);
    }

    const form = await c.req.parseBody();
    const type = String(form["type"] ?? "") as DocumentTypeName;
    const file = form["file"];

    if (!DOCUMENT_TYPES.includes(type)) return c.json({ error: "Unknown document type." }, 400);
    if (!(file instanceof File)) return c.json({ error: "Choose a file to upload." }, 400);
    if (file.size === 0) return c.json({ error: "The file is empty." }, 400);
    if (file.size > MAX_UPLOAD_BYTES) return c.json({ error: "File is too large (max 5 MB)." }, 413);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const realMime = detectMime(bytes);
    if (!realMime || !ALLOWED_UPLOAD_MIME.includes(realMime)) {
      return c.json({ error: "Only PDF, JPG, PNG or WEBP files are accepted." }, 400);
    }

    // A required slot (everything except OTHER) holds exactly one file —
    // uploading again replaces it, so the officer never sees stale versions.
    if (type !== "OTHER") {
      const previous = await db.query.documents.findMany({
        where: and(eq(documents.applicationId, applicationId), eq(documents.type, type)),
      });
      for (const old of previous) {
        if (old.storageKey) await deleteStoredFile(old.storageKey);
        await db.delete(documents).where(eq(documents.id, old.id));
      }
    }

    const id = crypto.randomUUID();
    const storageKey = `${applicationId}/${id}${EXTENSION_FOR[realMime]}`;
    await saveFile(storageKey, bytes);

    const [created] = await db
      .insert(documents)
      .values({
        id,
        applicationId,
        type,
        fileName: file.name.slice(0, 200),
        fileUrl: `/api/documents/${id}/file`,
        storageKey,
        mimeType: realMime,
        sizeBytes: file.size,
      })
      .returning();

    return c.json(created, 201);
  },
);

// ---------------------------------------------------------------------------
// Anyone allowed to see the application may open its files
// ---------------------------------------------------------------------------
app.get("/:documentId/file", async (c) => {
  const user = c.get("user");
  const documentId = c.req.param("documentId");
  if (!documentId) return c.json({ error: "Missing documentId" }, 400);

  const doc = await db.query.documents.findFirst({ where: eq(documents.id, documentId) });
  if (!doc) return c.json({ error: "Not found" }, 404);

  const application = await getApplicationIfAllowed(user, doc.applicationId);
  if (!application) return c.json({ error: "Not found" }, 404);

  if (!doc.storageKey) {
    return c.json({ error: "This document has no stored file (created before uploads were enabled)." }, 410);
  }

  let data: Uint8Array;
  try {
    data = await readStoredFile(doc.storageKey);
  } catch {
    return c.json({ error: "The file is missing from storage." }, 410);
  }

  return new Response(data, {
    headers: {
      "Content-Type": doc.mimeType ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(doc.fileName)}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
});

// ---------------------------------------------------------------------------
// Citizen: remove a file (only while the application is still editable)
// ---------------------------------------------------------------------------
app.delete("/:documentId", requireRole("CITIZEN"), async (c) => {
  const user = c.get("user");
  const documentId = c.req.param("documentId");
  if (!documentId) return c.json({ error: "Missing documentId" }, 400);

  const doc = await db.query.documents.findFirst({ where: eq(documents.id, documentId) });
  if (!doc) return c.json({ error: "Not found" }, 404);

  const application = await getApplicationIfAllowed(user, doc.applicationId);
  if (!application) return c.json({ error: "Not found" }, 404);
  if (!CITIZEN_EDITABLE_STATUSES.includes(application.status as ApplicationStatus)) {
    return c.json({ error: "Documents can only be changed while the application is a draft or needs correction." }, 409);
  }

  if (doc.storageKey) await deleteStoredFile(doc.storageKey);
  await db.delete(documents).where(eq(documents.id, documentId));
  return c.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Officer: mark a document verified / rejected.
// Only the officer who currently owns the application's stage may do this
// (e.g. a Ward officer can no longer touch documents once it moved to DAO).
// ---------------------------------------------------------------------------
app.post(
  "/:documentId/review",
  requireRole("WARD_OFFICER", "DAO_OFFICER", "SENIOR_OFFICER"),
  async (c) => {
    const user = c.get("user");
    const documentId = c.req.param("documentId");
    if (!documentId) return c.json({ error: "Missing documentId" }, 400);
    const { status, remark } = await c.req.json();

    if (!["VERIFIED", "REJECTED"].includes(status)) {
      return c.json({ error: "status must be VERIFIED or REJECTED" }, 400);
    }
    if (status === "REJECTED" && !String(remark ?? "").trim()) {
      return c.json({ error: "Give a reason when rejecting a document." }, 400);
    }

    const doc = await db.query.documents.findFirst({ where: eq(documents.id, documentId) });
    if (!doc) return c.json({ error: "Not found" }, 404);

    const application = await getApplicationIfAllowed(user, doc.applicationId);
    if (!application) return c.json({ error: "Not found" }, 404);
    if (STATUS_OWNER[application.status as ApplicationStatus] !== user.role) {
      return c.json({ error: "This application is not at your stage, so its documents are read-only for you." }, 409);
    }

    const [updated] = await db
      .update(documents)
      .set({ status, reviewedBy: user.id, reviewRemark: remark ?? null, reviewedAt: new Date() })
      .where(eq(documents.id, documentId))
      .returning();

    await writeAudit({
      applicationId: doc.applicationId,
      userId: user.id,
      action: status === "VERIFIED" ? "DOCUMENT_VERIFIED" : "DOCUMENT_REJECTED",
      description: `${doc.type.replaceAll("_", " ").toLowerCase()} marked ${status.toLowerCase()}${remark ? ` — ${remark}` : ""}`,
    });

    return c.json(updated);
  },
);

export default app;
