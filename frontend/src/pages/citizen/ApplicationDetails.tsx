import { useParams } from "react-router-dom";
import { ApplicationInfo } from "../../components/ApplicationInfo";
import { AuditTimeline } from "../../components/AuditTimeline";
import { DocumentList } from "../../components/DocumentList";
import { PageState } from "../../components/PageState";
import { StatusBadge } from "../../components/StatusBadge";
import { useLoad } from "../../lib/useLoad";
import { citizenApplicationService } from "../../services/applicationService";

export function ApplicationDetails() {
  const { id = "" } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useLoad(() => citizenApplicationService.get(id), [id]);

  return (
    <PageState loading={loading} error={error} onRetry={reload}>
      {data && (
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-3xl font-semibold text-slate-900">{data.application.fullName}</h1>
              <p className="mt-1 font-mono text-sm text-slate-500">{data.application.referenceNumber}</p>
            </div>
            <StatusBadge status={data.application.status} />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            <section>
              <h2 className="section-title">Application</h2>
              <ApplicationInfo application={data.application} />
              <h2 className="section-title mt-8">Documents</h2>
              <DocumentList documents={data.documents} />
            </section>
            <section>
              <h2 className="section-title">History</h2>
              <div className="card p-6"><AuditTimeline entries={data.history} /></div>
            </section>
          </div>
        </div>
      )}
    </PageState>
  );
}
