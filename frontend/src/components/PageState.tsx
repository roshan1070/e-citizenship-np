import type { ReactNode } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";

/** Shows a spinner / error (with retry) until the data is ready, then the children. */
export function PageState({ loading, error, onRetry, children }: {
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-3 py-10 text-base text-slate-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
        Loading…
      </div>
    );
  }
  if (error) {
    return (
      <div className="py-6">
        <Alert kind="error">{error}</Alert>
        {onRetry && <Button variant="secondary" className="mt-3" onClick={onRetry}>Try again</Button>}
      </div>
    );
  }
  return <>{children}</>;
}
