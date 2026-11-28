import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { applications } from "./applications";
import { user } from "./auth";

export const auditActionEnum = pgEnum("audit_action", [
  "APPLICATION_SUBMITTED",
  "DOCUMENT_VERIFIED",
  "DOCUMENT_REJECTED",
  "WARD_RECOMMENDED",
  "WARD_REJECTED",
  "WARD_CORRECTION_REQUESTED",
  "DAO_VERIFIED",
  "DAO_REJECTED",
  "DAO_CORRECTION_REQUESTED",
  "IDENTITY_VERIFIED",
  "IDENTITY_REJECTED",
  "APPLICATION_APPROVED",
  "APPLICATION_REJECTED",
  "SENIOR_CORRECTION_REQUESTED",
  "CITIZENSHIP_RECORD_CREATED",
  "APPLICATION_RESUBMITTED",
]);

// Append-only, insert-only. Written alongside every write to the stage tables
// (recommendations / verifications / approvals) so there's always a single
// flattened timeline to render, without joining across four tables.
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id), // null for system-generated entries
  action: auditActionEnum("action").notNull(),
  description: text("description").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  application: one(applications, {
    fields: [auditLogs.applicationId],
    references: [applications.id],
  }),
  user: one(user, { fields: [auditLogs.userId], references: [user.id] }),
}));
