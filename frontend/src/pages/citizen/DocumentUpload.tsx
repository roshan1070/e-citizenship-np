import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert } from "../../components/Alert";
import { Button } from "../../components/Button";
import { DocStatusPill, ViewFileLink } from "../../components/DocumentList";
import { PageState } from "../../components/PageState";
import { ACCEPTED_FILES, DOCUMENT_LABELS, MAX_FILE_MB } from "../../lib/documents";
import { formatBytes } from "../../lib/format";
import { useLoad } from "../../lib/useLoad";
import { errorMessage } from "../../services/api";
import { citizenApplicationService } from "../../services/applicationService";
import type { ApplicationDocument, DocumentType } from "../../types";

function Slot({ type, doc, busy, locked, onPick, onRemove }: {
  type: DocumentType;
  doc?: ApplicationDocument;
  busy: boolean;
  locked: boolean;
  onPick: (file: File) => void;
  onRemove?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-medium text-slate-900">{DOCUMENT_LABELS[type]}</p>
          {doc ? (
            <p className="truncate text-sm text-slate-500">{doc.fileName}{doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ""}</p>
          ) : (
            <p className="text-sm text-slate-400">PDF, JPG, PNG or WEBP · max {MAX_FILE_MB} MB</p>
          )}
          {doc?.status === "REJECTED" && doc.reviewRemark && (
            <p className="mt-1 text-sm text-red-600">Rejected: {doc.reviewRemark}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {doc && <DocStatusPill status={doc.status} />}
          {doc && <ViewFileLink doc={doc} />}
          {!locked && (
            <>
              <input ref={input} type="file" accept={ACCEPTED_FILES} className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ""; }} />
              <Button size="sm" variant={doc ? "secondary" : "primary"} disabled={busy} onClick={() => input.current?.click()}>
                {busy ? "Uploading…" : doc ? "Replace" : "Upload"}
              </Button>
              {doc && onRemove && <Button size="sm" variant="ghost" disabled={busy} onClick={onRemove}>Remove</Button>}
            </>
          )}
        </div>
      </div>
    </li>
  );
}

export function DocumentUpload() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, loading, error: loadError, reload } = useLoad(() => citizenApplicationService.get(id), [id]);
  const [busyType, setBusyType] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const extraInput = useRef<HTMLInputElement>(null);

  async function upload(type: DocumentType, file: File) {
    setBusyType(type);
    setError(null);
    try {
      await citizenApplicationService.uploadDocument(id, type, file);
      await reload();
    } catch (e) {
      setError(errorMessage(e, "Upload failed."));
    } finally {
      setBusyType(null);
    }
  }

  async function remove(doc: ApplicationDocument) {
    setBusyType(doc.id);
    setError(null);
    try {
      await citizenApplicationService.deleteDocument(doc.id);
      await reload();
    } catch (e) {
      setError(errorMessage(e, "Could not remove the file."));
    } finally {
      setBusyType(null);
    }
  }

  const application = data?.application;
  const docs = data?.documents ?? [];
  const required = data?.requiredDocuments ?? [];
  const byType = new Map(docs.map((d) => [d.type, d]));
  const others = docs.filter((d) => d.type === "OTHER");
  const missing = required.filter((t) => !byType.has(t));
  const editable = application?.status === "DRAFT" || application?.status === "CORRECTION_REQUIRED";
  const isDraft = application?.status === "DRAFT";

  return (
    <div className="mx-auto max-w-3xl">
      {isDraft && <p className="text-base text-slate-500">Step 3 of 4</p>}
      <h1 className="text-3xl font-semibold text-slate-900">{isDraft ? "Upload your documents" : "Update your documents"}</h1>
      {application && <p className="mt-1 font-mono text-sm text-slate-500">{application.referenceNumber}</p>}

      <PageState loading={loading} error={loadError} onRetry={reload}>
        {error && <Alert kind="error" className="mt-5">{error}</Alert>}
        {!editable && <Alert kind="info" className="mt-5">Documents can't be changed while an officer is reviewing the application.</Alert>}

        <h2 className="section-title mt-7">Required</h2>
        <ul className="card divide-y divide-slate-100">
          {required.map((type) => {
            const doc = byType.get(type);
            return (
              <Slot key={type} type={type} doc={doc} locked={!editable}
                busy={busyType === type || (!!doc && busyType === doc.id)} onPick={(f) => upload(type, f)}
                onRemove={doc ? () => remove(doc) : undefined} />
            );
          })}
        </ul>

        <h2 className="section-title mt-8">Other supporting documents (optional)</h2>
        <ul className="card divide-y divide-slate-100">
          {others.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-base text-slate-900">{doc.fileName}</p>
                <p className="text-sm text-slate-500">{formatBytes(doc.sizeBytes)}</p>
              </div>
              <div className="flex items-center gap-2">
                <DocStatusPill status={doc.status} />
                <ViewFileLink doc={doc} />
                {editable && <Button size="sm" variant="ghost" onClick={() => remove(doc)} disabled={busyType === doc.id}>Remove</Button>}
              </div>
            </li>
          ))}
          {editable && (
            <li className="px-5 py-4">
              <input ref={extraInput} type="file" accept={ACCEPTED_FILES} className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) upload("OTHER", f); e.target.value = ""; }} />
              <Button size="sm" variant="secondary" disabled={busyType === "OTHER"} onClick={() => extraInput.current?.click()}>
                {busyType === "OTHER" ? "Uploading…" : "+ Add a document"}
              </Button>
            </li>
          )}
        </ul>

        {missing.length > 0 && editable && (
          <Alert kind="warning" className="mt-6">
            Still needed: {missing.map((t) => DOCUMENT_LABELS[t].toLowerCase()).join(", ")}.
          </Alert>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {isDraft ? (
            <Button disabled={missing.length > 0} onClick={() => navigate(`/citizen/applications/${id}/review`)}>
              Continue to review
            </Button>
          ) : (
            <Button disabled={missing.length > 0} onClick={() => navigate(`/citizen/applications/${id}/status`)}>
              Done — back to status
            </Button>
          )}
          {isDraft && <Link to={`/citizen/applications/${id}/edit`}><Button variant="secondary">Edit my details</Button></Link>}
        </div>
      </PageState>
    </div>
  );
}
