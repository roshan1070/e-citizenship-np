import type { ApplicationStatus } from "../types";

const STYLES: Record<ApplicationStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-600",
  SUBMITTED: "bg-blue-100 text-blue-700",
  WARD_REVIEW: "bg-amber-100 text-amber-800",
  WARD_RECOMMENDED: "bg-blue-100 text-blue-700",
  DAO_VERIFICATION: "bg-amber-100 text-amber-800",
  DAO_VERIFIED: "bg-blue-100 text-blue-700",
  IDENTITY_VERIFICATION: "bg-amber-100 text-amber-800",
  SENIOR_REVIEW: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-700",
  CITIZENSHIP_ISSUED: "bg-emerald-600 text-white",
  REJECTED: "bg-red-100 text-red-700",
  CORRECTION_REQUIRED: "bg-orange-100 text-orange-800",
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  WARD_REVIEW: "At Ward Office",
  WARD_RECOMMENDED: "Ward recommended",
  DAO_VERIFICATION: "At District Office",
  DAO_VERIFIED: "DAO verified",
  IDENTITY_VERIFICATION: "Identity check",
  SENIOR_REVIEW: "Final approval",
  APPROVED: "Approved",
  CITIZENSHIP_ISSUED: "Citizenship issued",
  REJECTED: "Rejected",
  CORRECTION_REQUIRED: "Correction required",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
