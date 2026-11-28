import { Hono, type Context } from "hono";
import { db } from "../db";
import { applications } from "../db/schema";
import { and, desc, eq, ne } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { WorkflowError, wardDecision } from "../services/workflow";
import { loadApplicationDetail, wardStats } from "../services/officerData";

const app = new Hono();
app.use("*", requireAuth, requireRole("WARD_OFFICER"));

app.get("/stats", async (c) => {
  const { officeId } = c.get("user");
  if (!officeId) return c.json({ error: "Officer has no office assignment" }, 403);
  return c.json(await wardStats(officeId));
});

// ?filter=pending (default) → waiting for the ward; ?filter=all → everything submitted in this ward
app.get("/applications", async (c) => {
  const { officeId } = c.get("user");
  if (!officeId) return c.json({ error: "Officer has no office assignment" }, 403);

  const all = c.req.query("filter") === "all";
  const rows = await db.query.applications.findMany({
    where: and(
      eq(applications.wardOfficeId, officeId),
      all ? ne(applications.status, "DRAFT") : eq(applications.status, "WARD_REVIEW"),
    ),
    with: { wardOffice: true },
    orderBy: desc(applications.updatedAt),
  });
  return c.json(rows);
});

app.get("/applications/:id", async (c) => {
  const { officeId } = c.get("user");
  const detail = await loadApplicationDetail(c.req.param("id"));
  if (!detail || detail.application.wardOfficeId !== officeId || detail.application.status === "DRAFT") {
    return c.json({ error: "Not found" }, 404);
  }
  return c.json(detail);
});

function decisionRoute(decision: "RECOMMENDED" | "REJECTED" | "CORRECTION_REQUIRED", remarkRequired: boolean) {
  return async (c: Context) => {
    const user = c.get("user");
    const id = c.req.param("id") ?? "";
    const { remark } = (await c.req.json().catch(() => ({}))) as { remark?: string };
    const text = (remark ?? "").trim();
    if (remarkRequired && !text) return c.json({ error: "A remark is required." }, 400);

    // Scope check: the application must belong to this officer's ward.
    const existing = await db.query.applications.findFirst({ where: eq(applications.id, id) });
    if (!existing || existing.wardOfficeId !== user.officeId) return c.json({ error: "Not found" }, 404);

    try {
      await wardDecision(id, user.id, decision, text || "Recommended.");
      return c.json({ ok: true });
    } catch (e) {
      if (e instanceof WorkflowError) return c.json({ error: e.message }, e.status as 400);
      throw e;
    }
  };
}

app.post("/applications/:id/recommend", decisionRoute("RECOMMENDED", false));
app.post("/applications/:id/reject", decisionRoute("REJECTED", true));
app.post("/applications/:id/request-correction", decisionRoute("CORRECTION_REQUIRED", true));

export default app;
