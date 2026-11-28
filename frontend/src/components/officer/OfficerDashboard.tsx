import { Link } from "react-router-dom";
import { Alert } from "../Alert";
import { Button } from "../Button";
import { PageState } from "../PageState";
import { StatCard } from "../StatCard";
import { useLoad } from "../../lib/useLoad";
import { officerApplicationService, type OfficerRole } from "../../services/applicationService";

export interface StatDef {
  key: string;
  label: string;
  attention?: boolean;
}

/** Dashboard shared by the three officer roles — only title + stat list differ. */
export function OfficerDashboard({ role, title, subtitle, stats, basePath }: {
  role: OfficerRole;
  title: string;
  subtitle: string;
  stats: StatDef[];
  basePath: string;
}) {
  const { data, loading, error, reload } = useLoad(() => officerApplicationService.stats(role), [role]);
  const waiting = stats.filter((s) => s.attention).reduce((sum, s) => sum + (data?.[s.key] ?? 0), 0);

  return (
    <div>
      <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-1 text-base text-slate-500">{subtitle}</p>

      <PageState loading={loading} error={error} onRetry={reload}>
        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((s) => (
            <StatCard key={s.key} label={s.label} value={data?.[s.key] ?? 0} tone={s.attention && (data?.[s.key] ?? 0) > 0 ? "attention" : "default"} />
          ))}
        </div>

        <div className="mt-8">
          {waiting > 0 ? (
            <Alert kind="warning">
              {waiting} application{waiting === 1 ? "" : "s"} waiting for you.{" "}
              <Link to={`${basePath}/applications`} className="font-medium underline">Open the queue</Link>
            </Alert>
          ) : (
            <Alert kind="info">Nothing is waiting for you right now.</Alert>
          )}
          <Link to={`${basePath}/applications`} className="mt-4 inline-block"><Button variant="secondary">Go to applications</Button></Link>
        </div>
      </PageState>
    </div>
  );
}
