import type { ReactNode } from "react";

const STYLES = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  info: "border-blue-200 bg-blue-50 text-blue-900",
};

export function Alert({ kind = "info", children, className = "" }: {
  kind?: keyof typeof STYLES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role={kind === "error" ? "alert" : undefined} className={`rounded-lg border px-4 py-3 text-base ${STYLES[kind]} ${className}`}>
      {children}
    </div>
  );
}
