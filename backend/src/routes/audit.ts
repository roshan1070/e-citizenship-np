import { Hono } from "hono";
import { db } from "../db";
import { auditLogs } from "../db/schema";
import { desc, eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import { getApplicationIfAllowed } from "../services/access";

const app = new Hono();
app.use("*", requireAuth);

// Same visibility rule as everywhere else: you only see the trail of an
// application you are allowed to see (citizen: own, officers: their scope).
app.get("/applications/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  const application = await getApplicationIfAllowed(user, id);
  if (!application) return c.json({ error: "Not found" }, 404);

  const history = await db.query.auditLogs.findMany({
    where: eq(auditLogs.applicationId, id),
    with: { user: { columns: { name: true, role: true } } },
    orderBy: desc(auditLogs.createdAt),
  });
  return c.json(history);
});

export default app;
