import { absoluteUrl } from "../services/api";
import { DOCUMENT_LABELS } from "../lib/documents";
import { formatBytes } from "../lib/format";
import type { ApplicationDocument } from "../types";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-slate-100 text-slate-600",
  VERIFIED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
};
const STATUS_LABELS: Record<string, string> = { PENDING: "Pending", VERIFIED: "Verified", REJECTED: "Rejected" };

export function DocStatusPill({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${STATUS_STYLES[status]}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

/** Opens the file in a new tab. Files are served by the API, which checks that
 *  the signed-in user is allowed to see the application first. */
export function ViewFileLink({ doc }: { doc: ApplicationDocument }) {
  return (
    <a
      href={absoluteUrl(doc.fileUrl)}
      target="_blank"
      rel="noreferrer"
      className="rounded-lg px-3 py-1.5 text-sm font-medium text-brand-600 ring-1 ring-inset ring-brand-100 hover:bg-brand-50"
    >
      View file
    </a>
  );
}

/** Read-only list of an application's documents. */
export function DocumentList({ documents }: { documents: ApplicationDocument[] }) {
  if (documents.length === 0) {
    return <p className="text-base text-slate-500">No documents uploaded yet.</p>;
  }

  return (
    <ul className="card divide-y divide-slate-100">
      {documents.map((doc) => (
        <li key={doc.id} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0">
            <p className="truncate text-base font-medium text-slate-900">{DOCUMENT_LABELS[doc.type] ?? doc.type}</p>
            <p className="truncate text-sm text-slate-500">
              {doc.fileName}
              {doc.sizeBytes ? ` · ${formatBytes(doc.sizeBytes)}` : ""}
            </p>
            {doc.status === "REJECTED" && doc.reviewRemark && (
              <p className="mt-1 text-sm text-red-600">Reason: {doc.reviewRemark}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <DocStatusPill status={doc.status} />
            <ViewFileLink doc={doc} />
          </div>
        </li>
      ))}
    </ul>
  );
}
