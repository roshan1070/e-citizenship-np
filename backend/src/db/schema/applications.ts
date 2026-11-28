import { relations, sql } from "drizzle-orm";
import {
  pgTable,
  text,
  uuid,
  timestamp,
  date,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { offices } from "./offices";

export const citizenshipCategoryEnum = pgEnum("citizenship_category", [
  "DESCENT", // vanshaj — by parent
  "BIRTH", // janma — no reliable document anchor (Sargamin case)
  "NATURALIZED_MARRIAGE", // angikrit by marriage to a Nepali citizen
  "NATURALIZED_OTHER", // angikrit, other legal grounds
]);

export const applicationStatusEnum = pgEnum("application_status", [
  "DRAFT",
  "SUBMITTED",
  "WARD_REVIEW",
  "WARD_RECOMMENDED",
  "DAO_VERIFICATION",
  "DAO_VERIFIED",
  "IDENTITY_VERIFICATION",
  "SENIOR_REVIEW",
  "APPROVED",
  "CITIZENSHIP_ISSUED",
  "REJECTED",
  "CORRECTION_REQUIRED",
]);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Human-readable tracking number, e.g. NC-BHK05-2026-000147
    referenceNumber: text("reference_number").notNull().unique(),

    citizenId: text("citizen_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),

    category: citizenshipCategoryEnum("category").notNull(),

    // Category-specific identity anchors (nullable — only one set is populated
    // depending on `category`; see services/workflow.ts for the dedup rules)
    relatedCitizenshipNumber: text("related_citizenship_number"), // parent's (DESCENT) or spouse's (NATURALIZED_MARRIAGE)
    relatedPersonRelation: text("related_person_relation"), // "father" | "mother" | "spouse"
    foreignPassportNumber: text("foreign_passport_number"), // NATURALIZED_*

    // Applicant details
    fullName: text("full_name").notNull(),
    dateOfBirth: date("date_of_birth").notNull(),
    gender: text("gender").notNull(),
    permanentAddress: text("permanent_address").notNull(),
    municipality: text("municipality").notNull(),
    district: text("district").notNull(),
    province: text("province").notNull(),
    contactPhone: text("contact_phone").notNull(),

    status: applicationStatusEnum("status").notNull().default("DRAFT"),

    wardOfficeId: uuid("ward_office_id")
      .notNull()
      .references(() => offices.id, { onDelete: "restrict" }),
    daoOfficeId: uuid("dao_office_id").references(() => offices.id, {
      onDelete: "restrict",
    }),

    // Which officer currently "holds" this application, if any
    currentOfficerId: text("current_officer_id").references(() => user.id),

    submittedAt: timestamp("submitted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    // Hard dedup: same related citizenship number + same applicant identity
    // cannot have two *active* applications (DESCENT / NATURALIZED_MARRIAGE only —
    // BIRTH category has no reliable anchor and relies on soft matching instead,
    // see services/workflow.ts::findPossibleDuplicates)
    uniqueIndex("active_application_anchor_idx")
      .on(table.relatedCitizenshipNumber, table.fullName, table.dateOfBirth)
      .where(
        sql`related_citizenship_number IS NOT NULL AND status NOT IN ('REJECTED')`,
      ),
  ],
);

export const applicationsRelations = relations(applications, ({ one }) => ({
  citizen: one(user, { fields: [applications.citizenId], references: [user.id] }),
  wardOffice: one(offices, {
    fields: [applications.wardOfficeId],
    references: [offices.id],
  }),
  daoOffice: one(offices, {
    fields: [applications.daoOfficeId],
    references: [offices.id],
  }),
  currentOfficer: one(user, {
    fields: [applications.currentOfficerId],
    references: [user.id],
  }),
}));
