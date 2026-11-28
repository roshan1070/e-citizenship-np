import { api } from "./api";
import type {
  Application,
  ApplicationDetailResponse,
  ApplicationDocument,
  DocumentType,
  OfficerDetailResponse,
  UserRole,
} from "../types";

export type OfficerRole = Exclude<UserRole, "CITIZEN">;
export type QueueFilter = "pending" | "all";

const PREFIX: Record<OfficerRole, string> = {
  WARD_OFFICER: "/api/ward",
  DAO_OFFICER: "/api/dao",
  SENIOR_OFFICER: "/api/senior",
};

export type ApplicationInput = Partial<
  Pick<
    Application,
    | "category" | "fullName" | "dateOfBirth" | "gender" | "permanentAddress" | "municipality"
    | "district" | "province" | "contactPhone" | "wardOfficeId"
    | "relatedCitizenshipNumber" | "relatedPersonRelation" | "foreignPassportNumber"
  >
>;

export const citizenApplicationService = {
  create: (data: ApplicationInput) => api.post<Application>("/api/applications", data),
  update: (id: string, data: ApplicationInput) => api.put<Application>(`/api/applications/${id}`, data),
  remove: (id: string) => api.delete(`/api/applications/${id}`),
  list: () => api.get<Application[]>("/api/applications"),
  get: (id: string) => api.get<ApplicationDetailResponse>(`/api/applications/${id}`),
  submit: (id: string) => api.post(`/api/applications/${id}/submit`),
  resubmit: (id: string) => api.post(`/api/applications/${id}/resubmit`),

  uploadDocument: (applicationId: string, type: DocumentType, file: File) => {
    const form = new FormData();
    form.append("type", type);
    form.append("file", file);
    return api.upload<ApplicationDocument>(`/api/documents/${applicationId}`, form);
  },
  deleteDocument: (documentId: string) => api.delete(`/api/documents/${documentId}`),
};

export interface OfficerStats {
  [key: string]: number;
}

export const officerApplicationService = {
  list: (role: OfficerRole, filter: QueueFilter = "pending") =>
    api.get<Application[]>(`${PREFIX[role]}/applications?filter=${filter}`),
  get: (role: OfficerRole, id: string) => api.get<OfficerDetailResponse>(`${PREFIX[role]}/applications/${id}`),
  stats: (role: OfficerRole) => api.get<OfficerStats>(`${PREFIX[role]}/stats`),

  reviewDocument: (documentId: string, status: "VERIFIED" | "REJECTED", remark?: string) =>
    api.post(`/api/documents/${documentId}/review`, { status, remark }),

  /** One call for every decision: role + action → the right endpoint. */
  decide: (role: OfficerRole, id: string, action: string, remark: string) =>
    api.post(`${PREFIX[role]}/applications/${id}/${action}`, { remark }),

  citizenshipRecords: () => api.get<CitizenshipRecordRow[]>("/api/senior/citizenship-records"),
};

export interface CitizenshipRecordRow {
  id: string;
  citizenshipNumber: string;
  issuedAt: string;
  application: { referenceNumber: string; fullName: string };
}
