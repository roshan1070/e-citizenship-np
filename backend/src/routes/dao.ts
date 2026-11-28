import { Hono, type Context } from "hono";
import { db } from "../db";
import { applications } from "../db/schema";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { WorkflowError, daoDecision, identityDecision } from "../services/workflow";
import { daoStats, loadApplicationDetail } from "../services/officerData";

const app = new Hono();
app.use("*", requireAuth, requireRole("DAO_OFFICER"));

app.get("/stats", async (c) => {
  const { officeId } = c.get("user");
  if (!officeId) return c.json({ error: "Officer has no office assignment" }, 403);
  return c.json(await daoStats(officeId));
});

// The DAO officer owns both DAO verification and identity verification.
app.get("/applications", async (c) => {
  const { officeId } = c.get("user");
  if (!officeId) return c.json({ error: "Officer has no office assignment" }, 403);

  const all = c.req.query("filter") === "all";
  const rows = await db.query.applications.findMany({
    where: and(
      eq(applications.daoOfficeId, officeId),
      all
        ? and(ne(applications.status, "DRAFT"), ne(applications.status, "WARD_REVIEW"))
        : inArray(applications.status, ["DAO_VERIFICATION", "IDENTITY_VERIFICATION"]),
    ),
    with: { wardOffice: true },
    orderBy: desc(applications.updatedAt),
  });
  return c.json(rows);
});

app.get("/applications/:id", async (c) => {
  const { officeId } = c.get("user");
  const detail = await loadApplicationDetail(c.req.param("id"));
  if (!detail || detail.application.daoOfficeId !== officeId || detail.application.status === "DRAFT") {
    return c.json({ error: "Not found" }, 404);
  }
  return c.json(detail);
});

type Handler = (c: Context) => Promise<Response>;

function route(
  run: (id: string, officerId: string, remark: string) => Promise<void>,
  remarkRequired: boolean,
  fallbackRemark: string,
): Handler {
  return async (c) => {
    const user = c.get("user");
    const id = c.req.param("id") ?? "";
    const { remark } = (await c.req.json().catch(() => ({}))) as { remark?: string };
    const text = (remark ?? "").trim();
    if (remarkRequired && !text) return c.json({ error: "A remark is required." }, 400);

    const existing = await db.query.applications.findFirst({ where: eq(applications.id, id) });
    if (!existing || existing.daoOfficeId !== user.officeId) return c.json({ error: "Not found" }, 404);

    try {
      await run(id, user.id, text || fallbackRemark);
      return c.json({ ok: true });
    } catch (e) {
      if (e instanceof WorkflowError) return c.json({ error: e.message }, e.status as 400);
      throw e;
    }
  };
}

app.post("/applications/:id/verify", route((i, o, r) => daoDecision(i, o, "VERIFIED", r), false, "Verified."));
app.post("/applications/:id/reject", route((i, o, r) => daoDecision(i, o, "REJECTED", r), true, ""));
app.post("/applications/:id/request-correction", route((i, o, r) => daoDecision(i, o, "CORRECTION_REQUIRED", r), true, ""));
app.post("/applications/:id/identity-verify", route((i, o, r) => identityDecision(i, o, "VERIFIED", r), false, "Identity confirmed."));
app.post("/applications/:id/identity-reject", route((i, o, r) => identityDecision(i, o, "REJECTED", r), true, ""));

export default app;
