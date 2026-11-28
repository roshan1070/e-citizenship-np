export function StatCard({ label, value, tone = "default" }: {
  label: string;
  value: number | string;
  tone?: "default" | "attention";
}) {
  return (
    <div className={`card p-5 ${tone === "attention" ? "border-amber-300 bg-amber-50" : ""}`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1.5 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}
