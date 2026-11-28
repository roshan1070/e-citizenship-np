import type { ApplicationStatus } from "../types";

const STAGES: { key: string; label: string; statuses: ApplicationStatus[] }[] = [
  { key: "submitted", label: "Submitted", statuses: ["DRAFT", "SUBMITTED"] },
  { key: "ward", label: "Ward review", statuses: ["WARD_REVIEW", "WARD_RECOMMENDED"] },
  { key: "dao", label: "District verification", statuses: ["DAO_VERIFICATION", "DAO_VERIFIED", "IDENTITY_VERIFICATION"] },
  { key: "senior", label: "Final approval", statuses: ["SENIOR_REVIEW"] },
  { key: "issued", label: "Citizenship issued", statuses: ["APPROVED", "CITIZENSHIP_ISSUED"] },
];

/** `lastStage` lets the caller say where a rejected / correction-required
 *  application got to, so the bar still shows meaningful progress. */
export function WorkflowTimeline({ status, lastStage }: { status: ApplicationStatus; lastStage?: string | null }) {
  const stuck = status === "REJECTED" || status === "CORRECTION_REQUIRED";
  const statusIndex = STAGES.findIndex((s) => s.statuses.includes(status));
  const fromHistory = STAGES.findIndex((s) => s.statuses.includes((lastStage ?? "") as ApplicationStatus));
  const current = stuck ? (fromHistory === -1 ? 0 : fromHistory) : statusIndex === -1 ? 0 : statusIndex;
  const issued = status === "CITIZENSHIP_ISSUED" || status === "APPROVED";

  return (
    <div className="flex items-start">
      {STAGES.map((stage, i) => {
        const done = issued ? true : i < current;
        const isCurrent = !issued && i === current;
        const bad = isCurrent && stuck;
        return (
          <div key={stage.key} className="flex flex-1 items-start last:flex-none">
            <div className="flex w-24 flex-col items-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full text-base font-semibold ${
                  done ? "bg-emerald-500 text-white"
                  : bad ? (status === "REJECTED" ? "bg-red-500 text-white" : "bg-orange-500 text-white")
                  : isCurrent ? "bg-brand-600 text-white ring-4 ring-brand-100"
                  : "bg-slate-200 text-slate-500"
                }`}
              >
                {done ? "✓" : bad ? "!" : i + 1}
              </div>
              <span className={`mt-2 text-center text-sm leading-tight ${isCurrent ? "font-medium text-slate-900" : "text-slate-500"}`}>
                {stage.label}
              </span>
            </div>
            {i < STAGES.length - 1 && (
              <div className={`mt-5 h-0.5 flex-1 ${done ? "bg-emerald-500" : "bg-slate-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
