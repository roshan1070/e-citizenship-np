import { useState } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { ConfirmDialog } from "./ConfirmDialog";
import { DocStatusPill, ViewFileLink } from "./DocumentList";
import { DOCUMENT_LABELS } from "../lib/documents";
import { formatBytes } from "../lib/format";
import { errorMessage } from "../services/api";
import { officerApplicationService } from "../services/applicationService";
import type { ApplicationDocument } from "../types";

interface Props {
  documents: ApplicationDocument[];
  /** True only while the application is at this officer's stage. */
  canReview: boolean;
  onChanged: () => void;
}

/** Document list for officers: open each file, then verify or reject it. */
export function OfficerDocuments({ documents, canReview, onChanged }: Props) {
  const [rejecting, setRejecting] = useState<ApplicationDocument | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setRejecting(null);
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const pending = documents.filter((d) => d.status === "PENDING");

  if (documents.length === 0) return <p className="text-base text-slate-500">No documents uploaded.</p>;

  return (
    <div>
      {error && !rejecting && <Alert kind="error" className="mb-3">{error}</Alert>}

      <ul className="card divide-y divide-slate-100">
        {documents.map((doc) => (
          <li key={doc.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-base font-medium text-slate-900">{DOCUMENT_LABELS[doc.type] ?? doc.type}</p>
                <p className="truncate text-sm text-slate-500">
                  {doc.fileName}{doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <DocStatusPill status={doc.status} />
                <ViewFileLink doc={doc} />
              </div>
            </div>
            {doc.status === "REJECTED" && doc.reviewRemark && (
              <p className="mt-1.5 text-sm text-red-600">Reason: {doc.reviewRemark}</p>
            )}
            {canReview && (
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" disabled={busy || doc.status === "VERIFIED"}
                  onClick={() => run(() => officerApplicationService.reviewDocument(doc.id, "VERIFIED"))}>
                  ✓ Verify
                </Button>
                <Button size="sm" variant="secondary" disabled={busy || doc.status === "REJECTED"}
                  onClick={() => setRejecting(doc)}>
                  ✕ Reject
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>

      {canReview && pending.length > 1 && (
        <Button className="mt-3" variant="secondary" size="sm" disabled={busy}
          onClick={() => run(() => Promise.all(pending.map((d) => officerApplicationService.reviewDocument(d.id, "VERIFIED"))))}>
          Verify all {pending.length} pending documents
        </Button>
      )}

      {rejecting && (
        <ConfirmDialog
          title={`Reject ${DOCUMENT_LABELS[rejecting.type] ?? "document"}?`}
          description="The citizen will see your reason and must upload a replacement."
          remarkLabel="Reason"
          confirmLabel="Reject document"
          confirmVariant="danger"
          busy={busy}
          error={error}
          onCancel={() => { setRejecting(null); setError(null); }}
          onConfirm={(remark) => run(() => officerApplicationService.reviewDocument(rejecting.id, "REJECTED", remark))}
        />
      )}
    </div>
  );
}
