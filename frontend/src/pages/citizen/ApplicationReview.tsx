import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert } from "../../components/Alert";
import { ApplicationInfo } from "../../components/ApplicationInfo";
import { Button } from "../../components/Button";
import { DocumentList } from "../../components/DocumentList";
import { PageState } from "../../components/PageState";
import { DOCUMENT_LABELS } from "../../lib/documents";
import { useLoad } from "../../lib/useLoad";
import { errorMessage } from "../../services/api";
import { citizenApplicationService } from "../../services/applicationService";

export function ApplicationReview() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, loading, error: loadError, reload } = useLoad(() => citizenApplicationService.get(id), [id]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await citizenApplicationService.submit(id);
      navigate(`/citizen/applications/${id}/submitted`);
    } catch (e) {
      setError(errorMessage(e, "Could not submit your application."));
    } finally {
      setBusy(false);
    }
  }

  async function discard() {
    if (!window.confirm("Delete this draft and its uploaded files? This cannot be undone.")) return;
    setBusy(true);
    try {
      await citizenApplicationService.remove(id);
      navigate("/citizen/dashboard");
    } catch (e) {
      setError(errorMessage(e, "Could not delete the draft."));
      setBusy(false);
    }
  }

  const have = new Set((data?.documents ?? []).map((d) => d.type));
  const missing = (data?.requiredDocuments ?? []).filter((t) => !have.has(t));

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-base text-slate-500">Step 4 of 4</p>
      <h1 className="text-3xl font-semibold text-slate-900">Review and submit</h1>

      <PageState loading={loading} error={loadError} onRetry={reload}>
        {data && (
          <>
            <p className="mt-1 text-base text-slate-500">
              Check everything. After you submit, it goes to your Ward Office and you can't edit it unless an officer asks for a correction.
            </p>
            <p className="mt-4 font-mono text-sm text-slate-500">{data.application.referenceNumber}</p>

            <div className="mt-3"><ApplicationInfo application={data.application} /></div>

            <h2 className="section-title mt-8">Documents</h2>
            <DocumentList documents={data.documents} />

            {missing.length > 0 && (
              <Alert kind="warning" className="mt-6">
                Missing: {missing.map((t) => DOCUMENT_LABELS[t].toLowerCase()).join(", ")}.{" "}
                <Link className="font-medium underline" to={`/citizen/applications/${id}/documents`}>Upload them</Link>
              </Alert>
            )}
            {error && <Alert kind="error" className="mt-6">{error}</Alert>}

            <div className="mt-8 flex flex-wrap gap-3">
              <Button disabled={busy || missing.length > 0} onClick={submit}>{busy ? "Submitting…" : "Submit application"}</Button>
              <Link to={`/citizen/applications/${id}/edit`}><Button variant="secondary">Edit details</Button></Link>
              <Link to={`/citizen/applications/${id}/documents`}><Button variant="secondary">Change documents</Button></Link>
              <Button variant="ghost" disabled={busy} onClick={discard} className="text-red-600">Delete draft</Button>
            </div>
          </>
        )}
      </PageState>
    </div>
  );
}
