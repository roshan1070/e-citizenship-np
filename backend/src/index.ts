import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { auth } from "./auth";

import applicationsRoutes from "./routes/applications";
import documentsRoutes from "./routes/documents";
import wardRoutes from "./routes/ward";
import daoRoutes from "./routes/dao";
import seniorRoutes from "./routes/senior";
import auditRoutes from "./routes/audit";
import officesRoutes from "./routes/offices";

const app = new Hono();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);

app.get("/", (c) => c.json({ ok: true, service: "e-citizenship-np backend" }));
app.get("/api/health", (c) => c.json({ ok: true }));

// Better Auth handles /api/auth/sign-up, /sign-in, /sign-out, /get-session, etc.
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.route("/api/applications", applicationsRoutes);
app.route("/api/documents", documentsRoutes);
app.route("/api/ward", wardRoutes);
app.route("/api/dao", daoRoutes);
app.route("/api/senior", seniorRoutes);
app.route("/api/audit", auditRoutes);
app.route("/api/offices", officesRoutes);

app.notFound((c) => c.json({ error: "Not found" }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});

export default {
  port: Number(process.env.PORT ?? 8000),
  fetch: app.fetch,
};
