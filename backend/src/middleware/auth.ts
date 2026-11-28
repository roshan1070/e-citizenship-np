import type { Context, Next } from "hono";
import { auth } from "../auth";
import { db } from "../db";
import { officerAssignments } from "../db/schema";
import { eq } from "drizzle-orm";
import type { AuthUser, UserRole } from "../types";

/**
 * Verifies the Better Auth session cookie on every request to a protected
 * route, and attaches a typed `user` (id, role, officeId) to context.
 * This is the ONLY place role/identity is established for the rest of the
 * request — routes and role middleware trust `c.get("user")`, never a
 * header or body field the client sent.
 */
export async function requireAuth(c: Context, next: Next) {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!session?.user) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const role = (session.user as { role?: string }).role as UserRole | undefined;
  if (!role) {
    return c.json({ error: "Unauthorized: no role on account" }, 401);
  }

  let officeId: string | null = null;
  if (role !== "CITIZEN") {
    const assignment = await db.query.officerAssignments.findFirst({
      where: eq(officerAssignments.userId, session.user.id),
    });
    officeId = assignment?.officeId ?? null;
  }

  const authUser: AuthUser = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role,
    officeId,
  };

  c.set("user", authUser);
  c.set("sessionId", session.session.id);
  await next();
}
