import { Link } from "react-router-dom";
import { Button } from "../components/Button";

const STEPS = [
  { n: "1", title: "Apply", body: "Fill in your details and upload the required documents." },
  { n: "2", title: "Get verified", body: "Ward Office, then District Administration Office check and verify your application." },
  { n: "3", title: "Receive it", body: "A Senior Officer gives final approval and your citizenship record is issued." },
];

export function Home() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-20 text-center">
      <span className="inline-block rounded-full bg-amber-100 px-4 py-1.5 text-sm font-medium text-amber-800">
        Student prototype — not an official Government of Nepal service
      </span>
      <h1 className="mt-7 text-5xl font-bold tracking-tight text-slate-900">
        e-Citizenship<span className="text-brand-600">.np</span>
      </h1>
      <p className="mx-auto mt-5 max-w-2xl text-xl text-slate-600">
        Apply for citizenship online and follow it step by step — Ward Officer → DAO Officer → Senior Officer —
        with every decision recorded.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link to="/register"><Button className="px-7 py-3.5 text-lg">Apply for citizenship</Button></Link>
        <Link to="/login"><Button variant="secondary" className="px-7 py-3.5 text-lg">Track my application</Button></Link>
      </div>

      <div className="mt-20 grid grid-cols-1 gap-5 text-left sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className="card p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white">{s.n}</div>
            <p className="mt-4 text-lg font-semibold text-slate-900">{s.title}</p>
            <p className="mt-1.5 text-base text-slate-500">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
