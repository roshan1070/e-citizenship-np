import { Hono, type Context } from "hono";
import { db } from "../db";
import { applications, citizenshipRecords } from "../db/schema";
import { desc, eq, ne } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/role";
import { WorkflowError, seniorDecision } from "../services/workflow";
import { loadApplicationDetail, seniorStats } from "../services/officerData";

const app = new Hono();
app.use("*", requireAuth, requireRole("SENIOR_OFFICER"));

app.get("/stats", async (c) => c.json(await seniorStats()));

// The senior queue is central (not office-scoped).
app.get("/applications", async (c) => {
  const all = c.req.query("filter") === "all";
  const rows = await db.query.applications.findMany({
    where: all ? ne(applications.status, "DRAFT") : eq(applications.status, "SENIOR_REVIEW"),
    with: { wardOffice: true },
    orderBy: desc(applications.updatedAt),
  });
  return c.json(rows);
});

app.get("/applications/:id", async (c) => {
  const detail = await loadApplicationDetail(c.req.param("id"));
  if (!detail || detail.application.status === "DRAFT") return c.json({ error: "Not found" }, 404);
  return c.json(detail);
});

type Handler = (c: Context) => Promise<Response>;

function route(decision: "APPROVED" | "REJECTED" | "CORRECTION_REQUIRED", remarkRequired: boolean, fallback: string): Handler {
  return async (c) => {
    const user = c.get("user");
    const id = c.req.param("id") ?? "";
    const { remark } = (await c.req.json().catch(() => ({}))) as { remark?: string };
    const text = (remark ?? "").trim();
    if (remarkRequired && !text) return c.json({ error: "A remark is required." }, 400);
    try {
      await seniorDecision(id, user.id, decision, text || fallback);
      return c.json({ ok: true });
    } catch (e) {
      if (e instanceof WorkflowError) return c.json({ error: e.message }, e.status as 400);
      throw e;
    }
  };
}

app.post("/applications/:id/approve", route("APPROVED", false, "Approved. Citizenship granted."));
app.post("/applications/:id/reject", route("REJECTED", true, ""));
app.post("/applications/:id/request-correction", route("CORRECTION_REQUIRED", true, ""));

app.get("/citizenship-records", async (c) => {
  const rows = await db.query.citizenshipRecords.findMany({
    orderBy: desc(citizenshipRecords.issuedAt),
    with: { application: true },
  });
  return c.json(rows);
});

export default app;
