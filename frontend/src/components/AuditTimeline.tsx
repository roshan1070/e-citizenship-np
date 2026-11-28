import { formatDateTime } from "../lib/format";
import type { AuditLogEntry } from "../types";

const ROLE_LABELS: Record<string, string> = {
  CITIZEN: "Citizen",
  WARD_OFFICER: "Ward Officer",
  DAO_OFFICER: "DAO Officer",
  SENIOR_OFFICER: "Senior Officer",
};

export function AuditTimeline({ entries }: { entries: AuditLogEntry[] }) {
  if (entries.length === 0) return <p className="text-base text-slate-500">No activity yet.</p>;

  return (
    <ol>
      {entries.map((entry, i) => (
        <li key={entry.id} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className="mt-2 h-3 w-3 shrink-0 rounded-full bg-brand-500" />
            {i < entries.length - 1 && <div className="w-px flex-1 bg-slate-200" />}
          </div>
          <div className="pb-6">
            <p className="text-base text-slate-900">{entry.description}</p>
            <p className="mt-0.5 text-sm text-slate-500">
              {entry.user ? `${entry.user.name} (${ROLE_LABELS[entry.user.role] ?? entry.user.role})` : "System"}
              {" · "}
              {formatDateTime(entry.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
