export type UserRole = "CITIZEN" | "WARD_OFFICER" | "DAO_OFFICER" | "SENIOR_OFFICER";

export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "WARD_REVIEW"
  | "WARD_RECOMMENDED"
  | "DAO_VERIFICATION"
  | "DAO_VERIFIED"
  | "IDENTITY_VERIFICATION"
  | "SENIOR_REVIEW"
  | "APPROVED"
  | "CITIZENSHIP_ISSUED"
  | "REJECTED"
  | "CORRECTION_REQUIRED";

export type CitizenshipCategory =
  | "DESCENT"
  | "BIRTH"
  | "NATURALIZED_MARRIAGE"
  | "NATURALIZED_OTHER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Office {
  id: string;
  type: "WARD" | "DAO" | "SENIOR";
  name: string;
  code: string;
  district: string;
  province: string;
}

export interface Application {
  id: string;
  referenceNumber: string;
  citizenId: string;
  category: CitizenshipCategory;
  relatedCitizenshipNumber: string | null;
  relatedPersonRelation: string | null;
  foreignPassportNumber: string | null;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  permanentAddress: string;
  municipality: string;
  district: string;
  province: string;
  contactPhone: string;
  status: ApplicationStatus;
  wardOfficeId: string;
  daoOfficeId: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  wardOffice?: Office;
  daoOffice?: Office;
}

export type DocumentType =
  | "BIRTH_CERTIFICATE"
  | "PARENT_CITIZENSHIP"
  | "SPOUSE_CITIZENSHIP"
  | "MARRIAGE_CERTIFICATE"
  | "FOREIGN_PASSPORT"
  | "WARD_RECOMMENDATION_LETTER"
  | "PHOTO"
  | "OTHER";

export interface ApplicationDocument {
  id: string;
  applicationId: string;
  type: DocumentType;
  fileUrl: string;
  fileName: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  reviewedBy: string | null;
  reviewRemark: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
}

export interface AuditLogEntry {
  id: string;
  applicationId: string;
  userId: string | null;
  action: string;
  description: string;
  fromStatus: string | null;
  toStatus: string | null;
  createdAt: string;
  user?: { name: string; role: UserRole } | null;
}

export interface StageDecision {
  id: string;
  decision: string;
  remark: string;
  createdAt: string;
  stage?: "DAO" | "IDENTITY";
}

/** Citizen's view of one application. */
export interface ApplicationDetailResponse {
  application: Application;
  documents: ApplicationDocument[];
  history: AuditLogEntry[];
  requiredDocuments: DocumentType[];
}

/** Officer's view of one application (Ward / DAO / Senior). */
export interface OfficerDetailResponse {
  application: Application & { citizen?: { id: string; name: string; email: string } };
  documents: ApplicationDocument[];
  history: AuditLogEntry[];
  recommendations: StageDecision[];
  verifications: StageDecision[];
  approvals: StageDecision[];
  possibleDuplicates: { id: string; referenceNumber: string; fullName: string; status: ApplicationStatus }[];
}
