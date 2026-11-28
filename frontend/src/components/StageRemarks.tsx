import { formatDateTime } from "../lib/format";
import type { StageDecision } from "../types";

interface Props {
  recommendations: StageDecision[];
  verifications: StageDecision[];
  approvals: StageDecision[];
}

const TONE: Record<string, string> = {
  RECOMMENDED: "bg-emerald-100 text-emerald-700",
  VERIFIED: "bg-emerald-100 text-emerald-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  CORRECTION_REQUIRED: "bg-orange-100 text-orange-800",
};

/** What each officer decided so far, and why — newest first. */
export function StageRemarks({ recommendations, verifications, approvals }: Props) {
  const items = [
    ...recommendations.map((d) => ({ ...d, who: "Ward Officer" })),
    ...verifications.map((d) => ({ ...d, who: d.stage === "IDENTITY" ? "Identity check (DAO)" : "DAO Officer" })),
    ...approvals.map((d) => ({ ...d, who: "Senior Officer" })),
  ].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  if (items.length === 0) return null;

  return (
    <div>
      <h2 className="section-title">Officer decisions</h2>
      <ul className="card divide-y divide-slate-100">
        {items.map((d) => (
          <li key={d.id} className="px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-base font-medium text-slate-900">{d.who}</p>
              <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${TONE[d.decision] ?? "bg-slate-100 text-slate-600"}`}>
                {d.decision.replaceAll("_", " ").toLowerCase()}
              </span>
            </div>
            <p className="mt-1 text-base text-slate-700">{d.remark}</p>
            <p className="mt-1 text-sm text-slate-400">{formatDateTime(d.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
