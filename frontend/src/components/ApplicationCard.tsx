import { Link } from "react-router-dom";
import { StatusBadge } from "./StatusBadge";
import { CATEGORY_LABELS } from "../lib/documents";
import { formatDate } from "../lib/format";
import type { Application } from "../types";

export function ApplicationCard({ application, to }: { application: Application; to: string }) {
  return (
    <Link to={to} className="card block p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm text-slate-500">{application.referenceNumber}</p>
          <p className="mt-1 truncate text-lg font-medium text-slate-900">{application.fullName}</p>
          <p className="text-sm text-slate-500">
            {CATEGORY_LABELS[application.category]} · started {formatDate(application.createdAt)}
          </p>
        </div>
        <StatusBadge status={application.status} />
      </div>
    </Link>
  );
}
