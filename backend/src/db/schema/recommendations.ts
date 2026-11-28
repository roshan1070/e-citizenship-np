import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { applications } from "./applications";
import { user } from "./auth";

export const recommendationDecisionEnum = pgEnum("recommendation_decision", [
  "RECOMMENDED",
  "REJECTED",
  "CORRECTION_REQUIRED",
]);

// Source of truth for what a Ward Officer decided on an application.
// One application can have several rows over time (e.g. correction -> resubmit -> recommend).
export const recommendations = pgTable("recommendations", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  wardOfficerId: text("ward_officer_id")
    .notNull()
    .references(() => user.id),
  decision: recommendationDecisionEnum("decision").notNull(),
  remark: text("remark").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const recommendationsRelations = relations(recommendations, ({ one }) => ({
  application: one(applications, {
    fields: [recommendations.applicationId],
    references: [applications.id],
  }),
  wardOfficer: one(user, {
    fields: [recommendations.wardOfficerId],
    references: [user.id],
  }),
}));
