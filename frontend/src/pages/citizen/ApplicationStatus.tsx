import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert } from "../../components/Alert";
import { Button } from "../../components/Button";
import { PageState } from "../../components/PageState";
import { StatusBadge, STATUS_LABELS } from "../../components/StatusBadge";
import { WorkflowTimeline } from "../../components/WorkflowTimeline";
import { useLoad } from "../../lib/useLoad";
import { errorMessage } from "../../services/api";
import { citizenApplicationService } from "../../services/applicationService";

export function ApplicationStatus() {
  const { id = "" } = useParams<{ id: string }>();
  const { data, loading, error: loadError, reload } = useLoad(() => citizenApplicationService.get(id), [id]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resubmit() {
    setBusy(true);
    setError(null);
    try {
      await citizenApplicationService.resubmit(id);
      await reload();
    } catch (e) {
      setError(errorMessage(e, "Could not resubmit."));
    } finally {
      setBusy(false);
    }
  }

  const application = data?.application;
  const history = data?.history ?? [];
  // history is newest-first: the latest entry that moved the application INTO its current status
  const cause = application ? history.find((h) => h.toStatus === application.status) : undefined;
  const lastStage = cause?.fromStatus ?? null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageState loading={loading} error={loadError} onRetry={reload}>
        {application && (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-3xl font-semibold text-slate-900">Application status</h1>
                <p className="mt-1 font-mono text-sm text-slate-500">{application.referenceNumber}</p>
              </div>
              <StatusBadge status={application.status} />
            </div>

            <div className="card mt-7 overflow-x-auto p-6">
              <WorkflowTimeline status={application.status} lastStage={lastStage} />
            </div>
            <p className="mt-3 text-base text-slate-500">Right now: {STATUS_LABELS[application.status].toLowerCase()}.</p>

            {application.status === "CORRECTION_REQUIRED" && (
              <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-5">
                <p className="text-lg font-medium text-orange-900">An officer asked for a correction</p>
                {cause && <p className="mt-1.5 text-base text-orange-900">{cause.description}</p>}
                <p className="mt-3 text-base text-orange-900">
                  Fix your details and/or replace the documents, then resubmit. It returns to the same officer.
                </p>
                {error && <Alert kind="error" className="mt-3">{error}</Alert>}
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to={`/citizen/applications/${id}/edit`}><Button variant="secondary">Edit my details</Button></Link>
                  <Link to={`/citizen/applications/${id}/documents`}><Button variant="secondary">Update documents</Button></Link>
                  <Button disabled={busy} onClick={resubmit}>{busy ? "Resubmitting…" : "Resubmit"}</Button>
                </div>
              </div>
            )}

            {application.status === "REJECTED" && (
              <Alert kind="error" className="mt-6">
                <p className="font-medium">Application rejected</p>
                {cause && <p className="mt-1">{cause.description}</p>}
              </Alert>
            )}

            {application.status === "CITIZENSHIP_ISSUED" && (
              <Alert kind="success" className="mt-6">Congratulations — your citizenship record has been issued.</Alert>
            )}

            <Link to={`/citizen/applications/${id}/details`} className="mt-7 block">
              <Button variant="secondary" className="w-full">View full details and history</Button>
            </Link>
          </>
        )}
      </PageState>
    </div>
  );
}
