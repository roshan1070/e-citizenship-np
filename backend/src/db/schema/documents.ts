import { relations } from "drizzle-orm";
import { pgTable, text, uuid, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { applications } from "./applications";
import { user } from "./auth";

export const documentTypeEnum = pgEnum("document_type", [
  "BIRTH_CERTIFICATE",
  "PARENT_CITIZENSHIP",
  "SPOUSE_CITIZENSHIP",
  "MARRIAGE_CERTIFICATE",
  "FOREIGN_PASSPORT",
  "WARD_RECOMMENDATION_LETTER",
  "PHOTO",
  "OTHER",
]);

export const documentStatusEnum = pgEnum("document_status", [
  "PENDING",
  "VERIFIED",
  "REJECTED",
]);

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  type: documentTypeEnum("type").notNull(),
  // API path the browser opens, e.g. /api/documents/<id>/file
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  // Where the bytes actually live on disk (relative to UPLOAD_DIR). Null for
  // legacy rows created before real uploads existed.
  storageKey: text("storage_key"),
  mimeType: text("mime_type"),
  sizeBytes: integer("size_bytes"),
  status: documentStatusEnum("status").notNull().default("PENDING"),
  reviewedBy: text("reviewed_by").references(() => user.id),
  reviewRemark: text("review_remark"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
});

export const documentsRelations = relations(documents, ({ one }) => ({
  application: one(applications, {
    fields: [documents.applicationId],
    references: [applications.id],
  }),
  reviewer: one(user, { fields: [documents.reviewedBy], references: [user.id] }),
}));
