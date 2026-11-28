import { Link } from "react-router-dom";
import { Alert } from "../../components/Alert";
import { ApplicationCard } from "../../components/ApplicationCard";
import { Button } from "../../components/Button";
import { PageState } from "../../components/PageState";
import { useLoad } from "../../lib/useLoad";
import { citizenApplicationService } from "../../services/applicationService";
import type { Application } from "../../types";

function destination(app: Application) {
  return app.status === "DRAFT"
    ? `/citizen/applications/${app.id}/documents`
    : `/citizen/applications/${app.id}/status`;
}

export function CitizenDashboard() {
  const { data, loading, error, reload } = useLoad(() => citizenApplicationService.list(), []);
  const applications = data ?? [];
  const needsAction = applications.filter((a) => a.status === "CORRECTION_REQUIRED");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-slate-900">My applications</h1>
        <Link to="/citizen/applications/new"><Button>New application</Button></Link>
      </div>

      <PageState loading={loading} error={error} onRetry={reload}>
        {needsAction.length > 0 && (
          <Alert kind="warning" className="mt-6">
            {needsAction.length === 1 ? "An officer asked you to correct something." : `${needsAction.length} applications need your correction.`}{" "}
            Open it below to see what to fix.
          </Alert>
        )}

        {applications.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-lg text-slate-600">You haven't started a citizenship application yet.</p>
            <Link to="/citizen/applications/new" className="mt-4 inline-block"><Button>Start an application</Button></Link>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
            {applications.map((app) => (
              <ApplicationCard key={app.id} application={app} to={destination(app)} />
            ))}
          </div>
        )}
      </PageState>
    </div>
  );
}
