import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { applications } from "./applications";
import { user } from "./auth";

export const approvalDecisionEnum = pgEnum("approval_decision", [
  "APPROVED",
  "REJECTED",
  "CORRECTION_REQUIRED",
]);

// Source of truth for the Senior/Authorized Officer's final decision.
export const approvals = pgTable("approvals", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  seniorOfficerId: text("senior_officer_id")
    .notNull()
    .references(() => user.id),
  decision: approvalDecisionEnum("decision").notNull(),
  remark: text("remark").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const approvalsRelations = relations(approvals, ({ one }) => ({
  application: one(applications, {
    fields: [approvals.applicationId],
    references: [applications.id],
  }),
  seniorOfficer: one(user, {
    fields: [approvals.seniorOfficerId],
    references: [user.id],
  }),
}));
