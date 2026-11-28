import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../services/AuthContext";

const ROLE_META: Record<string, { title: string; links: { to: string; label: string }[] }> = {
  WARD_OFFICER: {
    title: "Ward Officer",
    links: [
      { to: "/ward/dashboard", label: "Dashboard" },
      { to: "/ward/applications", label: "Applications" },
      { to: "/ward/profile", label: "Profile" },
    ],
  },
  DAO_OFFICER: {
    title: "DAO Officer",
    links: [
      { to: "/dao/dashboard", label: "Dashboard" },
      { to: "/dao/applications", label: "Applications" },
      { to: "/dao/profile", label: "Profile" },
    ],
  },
  SENIOR_OFFICER: {
    title: "Senior Officer",
    links: [
      { to: "/senior/dashboard", label: "Dashboard" },
      { to: "/senior/applications", label: "Applications" },
      { to: "/senior/citizenship-records", label: "Citizenship records" },
      { to: "/senior/profile", label: "Profile" },
    ],
  },
};

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const meta = ROLE_META[user?.role ?? ""] ?? ROLE_META.WARD_OFFICER!;

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-bold text-white">e</span>
          <span className="text-lg font-semibold text-slate-900">e-Citizenship.np</span>
        </div>
        <p className="px-5 pt-5 text-sm font-semibold uppercase tracking-wide text-slate-400">{meta.title}</p>
        <nav className="mt-2 flex flex-1 flex-col gap-1 px-3">
          {meta.links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-base font-medium ${isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-4">
          <p className="truncate text-base text-slate-700">{user?.name}</p>
          <p className="truncate text-sm text-slate-400">{user?.email}</p>
          <button onClick={handleLogout} className="mt-2 text-base font-medium text-red-600 hover:text-red-700">
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-10 py-10">
        <Outlet />
      </main>
    </div>
  );
}
