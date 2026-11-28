import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert } from "../Alert";
import { ApplicationInfo } from "../ApplicationInfo";
import { AuditTimeline } from "../AuditTimeline";
import { Button } from "../Button";
import { ConfirmDialog } from "../ConfirmDialog";
import { OfficerDocuments } from "../OfficerDocuments";
import { PageState } from "../PageState";
import { StageRemarks } from "../StageRemarks";
import { StatusBadge } from "../StatusBadge";
import { WorkflowTimeline } from "../WorkflowTimeline";
import { useLoad } from "../../lib/useLoad";
import { errorMessage } from "../../services/api";
import { officerApplicationService, type OfficerRole } from "../../services/applicationService";
import type { ApplicationStatus } from "../../types";

export interface ReviewAction {
  /** Last part of the endpoint, e.g. "recommend" → /api/ward/applications/:id/recommend */
  action: string;
  label: string;
  variant: "primary" | "secondary" | "danger";
  /** Statuses in which this button is shown. */
  when: ApplicationStatus[];
  requireRemark: boolean;
  dialogTitle: string;
  dialogHelp?: string;
  /** Positive actions need every document verified first (mirrors the server rule). */
  needsVerifiedDocs?: boolean;
}

interface Props {
  role: OfficerRole;
  basePath: string;
  actions: ReviewAction[];
  /** Statuses in which this officer may verify / reject individual documents. */
  reviewDocsWhen: ApplicationStatus[];
}

export function OfficerReview({ role, basePath, actions, reviewDocsWhen }: Props) {
  const { id = "" } = useParams<{ id: string }>();
  const { data, loading, error, reload } = useLoad(() => officerApplicationService.get(role, id), [role, id]);
  const [active, setActive] = useState<ReviewAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function confirm(remark: string) {
    if (!active) return;
    setBusy(true);
    setActionError(null);
    try {
      await officerApplicationService.decide(role, id, active.action, remark);
      setActive(null);
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const application = data?.application;
  const status = application?.status;
  const available = actions.filter((a) => status && a.when.includes(status));
  const canReviewDocs = !!status && reviewDocsWhen.includes(status);
  const docs = data?.documents ?? [];
  const unverified = docs.filter((d) => d.status !== "VERIFIED").length;
  const cause = application ? data?.history.find((h) => h.toStatus === application.status) : undefined;

  return (
    <div className="max-w-6xl">
      <Link to={`${basePath}/applications`} className="text-base text-brand-600 hover:underline">← Back to applications</Link>

      <PageState loading={loading} error={error} onRetry={reload}>
        {data && application && (
          <>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-3xl font-semibold text-slate-900">{application.fullName}</h1>
                <p className="mt-1 font-mono text-sm text-slate-500">{application.referenceNumber}</p>
              </div>
              <StatusBadge status={application.status} />
            </div>

            <div className="card mt-6 overflow-x-auto p-6">
              <WorkflowTimeline status={application.status} lastStage={cause?.fromStatus} />
            </div>

            {data.possibleDuplicates.length > 0 && (
              <Alert kind="warning" className="mt-5">
                <p className="font-medium">Possible duplicate</p>
                <p className="mt-0.5">
                  Another application in this ward has the same date of birth and a similar name:{" "}
                  {data.possibleDuplicates.map((d) => `${d.fullName} (${d.referenceNumber})`).join(", ")}.
                </p>
              </Alert>
            )}

            {available.length > 0 && (
              <div className="card mt-5 p-5">
                <p className="text-lg font-medium text-slate-900">Your decision</p>
                {unverified > 0 && available.some((a) => a.needsVerifiedDocs) && (
                  <p className="mt-1 text-base text-slate-500">
                    {unverified} document{unverified === 1 ? " is" : "s are"} not verified yet — open and verify {unverified === 1 ? "it" : "them"} below to enable the green button.
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-3">
                  {available.map((a) => (
                    <Button key={a.action} variant={a.variant}
                      disabled={a.needsVerifiedDocs && unverified > 0}
                      onClick={() => { setActionError(null); setActive(a); }}>
                      {a.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
              <section className="space-y-8">
                <div>
                  <h2 className="section-title">Application</h2>
                  <ApplicationInfo application={application} />
                </div>
                <div>
                  <h2 className="section-title">Documents</h2>
                  <OfficerDocuments documents={docs} canReview={canReviewDocs} onChanged={reload} />
                </div>
              </section>
              <section className="space-y-8">
                <StageRemarks recommendations={data.recommendations} verifications={data.verifications} approvals={data.approvals} />
                <div>
                  <h2 className="section-title">Audit trail</h2>
                  <div className="card p-6"><AuditTimeline entries={data.history} /></div>
                </div>
              </section>
            </div>

            {active && (
              <ConfirmDialog
                title={active.dialogTitle}
                description={active.dialogHelp}
                requireRemark={active.requireRemark}
                confirmLabel={active.label}
                confirmVariant={active.variant === "danger" ? "danger" : "primary"}
                busy={busy}
                error={actionError}
                onCancel={() => setActive(null)}
                onConfirm={confirm}
              />
            )}
          </>
        )}
      </PageState>
    </div>
  );
}
