import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../services/AuthContext";

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-base font-medium ${isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`;

export function CitizenLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <Link to="/citizen/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-bold text-white">e</span>
            <span className="text-lg font-semibold text-slate-900">e-Citizenship.np</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-1">
            <NavLink to="/citizen/dashboard" className={link}>My applications</NavLink>
            <NavLink to="/citizen/applications/new" end className={link}>New application</NavLink>
            <NavLink to="/citizen/profile" className={link}>Profile</NavLink>
            <span className="mx-2 hidden h-6 w-px bg-slate-200 sm:block" />
            <span className="hidden text-base text-slate-500 sm:block">{user?.name}</span>
            <button onClick={handleLogout} className="rounded-lg px-3 py-2 text-base font-medium text-red-600 hover:bg-red-50">
              Log out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">
        <Outlet />
      </main>
    </div>
  );
}
