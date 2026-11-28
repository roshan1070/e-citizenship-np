import { Hono } from "hono";
import { db } from "../db";
import { offices } from "../db/schema";
import { eq } from "drizzle-orm";

const app = new Hono();

// Public (no auth) — a citizen must be able to see the list of wards before
// they have an account context tied to one. Read-only, non-sensitive data.
app.get("/", async (c) => {
  const type = c.req.query("type");
  const rows = type
    ? await db.query.offices.findMany({ where: eq(offices.type, type as "WARD" | "DAO" | "SENIOR") })
    : await db.query.offices.findMany();
  return c.json(rows);
});

export default app;
