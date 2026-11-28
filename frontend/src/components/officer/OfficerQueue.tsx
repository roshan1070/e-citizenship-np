import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageState } from "../PageState";
import { StatusBadge } from "../StatusBadge";
import { Table, type Column } from "../Table";
import { CATEGORY_LABELS } from "../../lib/documents";
import { formatDate } from "../../lib/format";
import { useLoad } from "../../lib/useLoad";
import { officerApplicationService, type OfficerRole, type QueueFilter } from "../../services/applicationService";
import type { Application } from "../../types";

export function OfficerQueue({ role, basePath, subtitle, showWard }: {
  role: OfficerRole;
  basePath: string;
  subtitle: string;
  showWard?: boolean;
}) {
  const [filter, setFilter] = useState<QueueFilter>("pending");
  const navigate = useNavigate();
  const { data, loading, error, reload } = useLoad(() => officerApplicationService.list(role, filter), [role, filter]);

  const columns: Column<Application>[] = [
    { header: "Reference", render: (a) => <span className="font-mono text-sm">{a.referenceNumber}</span> },
    { header: "Applicant", render: (a) => <span className="font-medium">{a.fullName}</span> },
    { header: "Category", render: (a) => CATEGORY_LABELS[a.category] },
    ...(showWard ? [{ header: "Ward", render: (a: Application) => a.wardOffice?.name ?? "—" }] : []),
    { header: "Last update", render: (a) => formatDate(a.updatedAt) },
    { header: "Status", render: (a) => <StatusBadge status={a.status} /> },
  ];

  const tab = (value: QueueFilter, label: string) => (
    <button
      onClick={() => setFilter(value)}
      className={`rounded-lg px-4 py-2 text-base font-medium ${filter === value ? "bg-brand-600 text-white" : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <h1 className="text-3xl font-semibold text-slate-900">Applications</h1>
      <p className="mt-1 text-base text-slate-500">{subtitle}</p>

      <div className="mt-6 flex gap-2">
        {tab("pending", "Needs my action")}
        {tab("all", "All applications")}
      </div>

      <div className="mt-5">
        <PageState loading={loading} error={error} onRetry={reload}>
          <Table
            columns={columns}
            rows={data ?? []}
            keyFn={(a) => a.id}
            onRowClick={(a) => navigate(`${basePath}/applications/${a.id}`)}
            emptyMessage={filter === "pending" ? "Nothing is waiting for you. 🎉" : "No applications yet."}
          />
        </PageState>
      </div>
    </div>
  );
}
