import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { applications } from "./applications";
import { user } from "./auth";

export const verificationStageEnum = pgEnum("verification_stage", [
  "DAO",
  "IDENTITY",
]);

export const verificationDecisionEnum = pgEnum("verification_decision", [
  "VERIFIED",
  "REJECTED",
  "CORRECTION_REQUIRED",
]);

// Source of truth for DAO-level verification AND identity/physical verification.
// `stage` distinguishes which of the two this row represents.
export const verifications = pgTable("verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  stage: verificationStageEnum("stage").notNull(),
  officerId: text("officer_id")
    .notNull()
    .references(() => user.id),
  decision: verificationDecisionEnum("decision").notNull(),
  remark: text("remark").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const verificationsRelations = relations(verifications, ({ one }) => ({
  application: one(applications, {
    fields: [verifications.applicationId],
    references: [applications.id],
  }),
  officer: one(user, { fields: [verifications.officerId], references: [user.id] }),
}));
