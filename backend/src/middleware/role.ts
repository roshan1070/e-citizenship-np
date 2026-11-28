import type { Context, Next } from "hono";
import type { UserRole } from "../types";

/**
 * Restricts a route to one or more roles. Must run AFTER requireAuth
 * (needs c.get("user") to already be set).
 *
 * This is what actually stops "Citizen -> approve application",
 * "Ward Officer -> final approve", etc. — enforced here, not by hiding
 * buttons on the frontend.
 */
export function requireRole(...allowed: UserRole[]) {
  return async (c: Context, next: Next) => {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    if (!allowed.includes(user.role)) {
      return c.json(
        { error: `Forbidden: requires one of [${allowed.join(", ")}]` },
        403,
      );
    }
    await next();
  };
}
