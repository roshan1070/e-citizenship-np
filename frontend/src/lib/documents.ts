import type { CitizenshipCategory, DocumentType } from "../types";

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  PHOTO: "Passport-size photograph",
  BIRTH_CERTIFICATE: "Birth certificate",
  PARENT_CITIZENSHIP: "Parent's citizenship certificate",
  SPOUSE_CITIZENSHIP: "Spouse's citizenship certificate",
  MARRIAGE_CERTIFICATE: "Marriage certificate",
  FOREIGN_PASSPORT: "Foreign passport",
  WARD_RECOMMENDATION_LETTER: "Ward recommendation letter",
  OTHER: "Other supporting document",
};

// Mirrors backend/src/types/index.ts → REQUIRED_DOCUMENTS (keep in sync).
export const REQUIRED_DOCUMENTS: Record<CitizenshipCategory, DocumentType[]> = {
  DESCENT: ["PHOTO", "PARENT_CITIZENSHIP", "BIRTH_CERTIFICATE"],
  BIRTH: ["PHOTO", "WARD_RECOMMENDATION_LETTER"],
  NATURALIZED_MARRIAGE: ["PHOTO", "SPOUSE_CITIZENSHIP", "MARRIAGE_CERTIFICATE"],
  NATURALIZED_OTHER: ["PHOTO", "FOREIGN_PASSPORT"],
};

export const CATEGORY_LABELS: Record<CitizenshipCategory, string> = {
  DESCENT: "By descent",
  BIRTH: "By birth",
  NATURALIZED_MARRIAGE: "Naturalized — marriage",
  NATURALIZED_OTHER: "Naturalized — other",
};

export const ACCEPTED_FILES = ".pdf,.jpg,.jpeg,.png,.webp";
export const MAX_FILE_MB = 5;
