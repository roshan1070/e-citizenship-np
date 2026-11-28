import { PageState } from "../../../components/PageState";
import { Table, type Column } from "../../../components/Table";
import { formatDate } from "../../../lib/format";
import { useLoad } from "../../../lib/useLoad";
import { officerApplicationService, type CitizenshipRecordRow } from "../../../services/applicationService";

export function SeniorCitizenshipRecords() {
  const { data, loading, error, reload } = useLoad(() => officerApplicationService.citizenshipRecords(), []);

  const columns: Column<CitizenshipRecordRow>[] = [
    { header: "Citizenship no.", render: (r) => <span className="font-mono text-sm">{r.citizenshipNumber}</span> },
    { header: "Name", render: (r) => <span className="font-medium">{r.application.fullName}</span> },
    { header: "Application ref.", render: (r) => <span className="font-mono text-sm">{r.application.referenceNumber}</span> },
    { header: "Issued", render: (r) => formatDate(r.issuedAt) },
  ];

  return (
    <div>
      <h1 className="text-3xl font-semibold text-slate-900">Citizenship records</h1>
      <p className="mt-1 text-base text-slate-500">Every record issued through this system.</p>
      <div className="mt-6">
        <PageState loading={loading} error={error} onRetry={reload}>
          <Table columns={columns} rows={data ?? []} keyFn={(r) => r.id} emptyMessage="No records issued yet." />
        </PageState>
      </div>
    </div>
  );
}
