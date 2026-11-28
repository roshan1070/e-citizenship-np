export const USER_ROLES = [
  "CITIZEN",
  "WARD_OFFICER",
  "DAO_OFFICER",
  "SENIOR_OFFICER",
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const APPLICATION_STATUSES = [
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
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const CITIZENSHIP_CATEGORIES = [
  "DESCENT",
  "BIRTH",
  "NATURALIZED_MARRIAGE",
  "NATURALIZED_OTHER",
] as const;
export type CitizenshipCategory = (typeof CITIZENSHIP_CATEGORIES)[number];

// Which role is allowed to act on an application while it sits in a given status.
// Used by middleware/role.ts to authorize workflow actions server-side.
export const STATUS_OWNER: Partial<Record<ApplicationStatus, UserRole>> = {
  WARD_REVIEW: "WARD_OFFICER",
  DAO_VERIFICATION: "DAO_OFFICER",
  IDENTITY_VERIFICATION: "DAO_OFFICER", // DAO officer also performs identity/physical check
  SENIOR_REVIEW: "SENIOR_OFFICER",
};

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  officeId: string | null;
}

// Extends Hono's context variable map so `c.get("user")` / `c.get("session")` are typed.
declare module "hono" {
  interface ContextVariableMap {
    user: AuthUser;
    sessionId: string;
  }
}

// ---------------------------------------------------------------------------
// Required documents per citizenship category. The citizen cannot submit
// until every type listed for their category has an uploaded file.
// (Mirrored on the frontend in src/lib/documents.ts — keep the two in sync.)
// ---------------------------------------------------------------------------
export const DOCUMENT_TYPES = [
  "PHOTO",
  "BIRTH_CERTIFICATE",
  "PARENT_CITIZENSHIP",
  "SPOUSE_CITIZENSHIP",
  "MARRIAGE_CERTIFICATE",
  "FOREIGN_PASSPORT",
  "WARD_RECOMMENDATION_LETTER",
  "OTHER",
] as const;
export type DocumentTypeName = (typeof DOCUMENT_TYPES)[number];

export const REQUIRED_DOCUMENTS: Record<CitizenshipCategory, DocumentTypeName[]> = {
  DESCENT: ["PHOTO", "PARENT_CITIZENSHIP", "BIRTH_CERTIFICATE"],
  BIRTH: ["PHOTO", "WARD_RECOMMENDATION_LETTER"],
  NATURALIZED_MARRIAGE: ["PHOTO", "SPOUSE_CITIZENSHIP", "MARRIAGE_CERTIFICATE"],
  NATURALIZED_OTHER: ["PHOTO", "FOREIGN_PASSPORT"],
};

export const ALLOWED_UPLOAD_MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// Statuses in which the citizen may still change their data / documents.
export const CITIZEN_EDITABLE_STATUSES: ApplicationStatus[] = ["DRAFT", "CORRECTION_REQUIRED"];
