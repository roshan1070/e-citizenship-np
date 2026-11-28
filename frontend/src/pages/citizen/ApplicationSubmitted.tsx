import { Link, useParams } from "react-router-dom";
import { Button } from "../../components/Button";
import { useLoad } from "../../lib/useLoad";
import { citizenApplicationService } from "../../services/applicationService";

export function ApplicationSubmitted() {
  const { id = "" } = useParams<{ id: string }>();
  const { data } = useLoad(() => citizenApplicationService.get(id), [id]);

  return (
    <div className="mx-auto max-w-md py-10 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">✓</div>
      <h1 className="mt-5 text-3xl font-semibold text-slate-900">Application submitted</h1>
      <p className="mt-2 text-base text-slate-500">
        It is now with your Ward Office. Keep your reference number to follow its progress.
      </p>
      <p className="card mt-7 px-4 py-4 font-mono text-xl font-semibold text-slate-900">{data?.application.referenceNumber ?? "…"}</p>
      <Link to={`/citizen/applications/${id}/status`} className="mt-6 block"><Button className="w-full">Track status</Button></Link>
      <Link to="/citizen/dashboard" className="mt-3 block"><Button variant="ghost" className="w-full">Back to my applications</Button></Link>
    </div>
  );
}
