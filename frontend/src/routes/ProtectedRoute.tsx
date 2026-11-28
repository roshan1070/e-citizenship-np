import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../services/AuthContext";
import type { UserRole } from "../types";

/**
 * Client-side route guard. This is a UX convenience ONLY — it stops a
 * citizen from seeing the Ward dashboard's UI, but it is NOT what keeps
 * their data safe. The backend's requireAuth + requireRole middleware
 * (backend/src/middleware/*) enforce the real boundary; even if someone
 * bypassed this component entirely, every API call would still 401/403.
 */
export function ProtectedRoute({ allow }: { allow: UserRole[] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-slate-500">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!allow.includes(user.role)) return <Navigate to="/" replace />;

  return <Outlet />;
}
