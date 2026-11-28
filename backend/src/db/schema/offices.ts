import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const officeTypeEnum = pgEnum("office_type", [
  "WARD",
  "DAO",
  "SENIOR", // central/authorized-officer office
]);

export const offices = pgTable("offices", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: officeTypeEnum("type").notNull(),
  name: text("name").notNull(), // e.g. "Ward No. 5, Bhaktapur"
  code: text("code").notNull().unique(), // e.g. "BHK-05" — used in reference numbers
  district: text("district").notNull(),
  province: text("province").notNull(),
  // A ward office belongs under a DAO office's jurisdiction
  parentOfficeId: uuid("parent_office_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// A user (officer) is assigned to exactly one office
export const officerAssignments = pgTable("officer_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  officeId: uuid("office_id")
    .notNull()
    .references(() => offices.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const officesRelations = relations(offices, ({ many }) => ({
  officers: many(officerAssignments),
}));

export const officerAssignmentsRelations = relations(officerAssignments, ({ one }) => ({
  user: one(user, { fields: [officerAssignments.userId], references: [user.id] }),
  office: one(offices, { fields: [officerAssignments.officeId], references: [offices.id] }),
}));
