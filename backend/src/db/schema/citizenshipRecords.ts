import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp } from "drizzle-orm/pg-core";
import { applications } from "./applications";
import { user } from "./auth";

// Created automatically by the system the moment an application is APPROVED.
// This is the final, issued citizenship "certificate" record.
export const citizenshipRecords = pgTable("citizenship_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .unique()
    .references(() => applications.id, { onDelete: "restrict" }),
  citizenshipNumber: text("citizenship_number").notNull().unique(), // issued number
  issuedAt: timestamp("issued_at").defaultNow().notNull(),
  authorizedBy: text("authorized_by")
    .notNull()
    .references(() => user.id),
});

export const citizenshipRecordsRelations = relations(citizenshipRecords, ({ one }) => ({
  application: one(applications, {
    fields: [citizenshipRecords.applicationId],
    references: [applications.id],
  }),
  authorizer: one(user, {
    fields: [citizenshipRecords.authorizedBy],
    references: [user.id],
  }),
}));
