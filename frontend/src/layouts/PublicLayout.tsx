import { Link, Outlet } from "react-router-dom";

export function PublicLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-bold text-white">e</span>
            <span className="text-lg font-semibold text-slate-900">e-Citizenship.np</span>
          </Link>
          <nav className="flex items-center gap-5 text-base">
            <Link to="/" className="text-slate-600 hover:text-slate-900">Home</Link>
            <Link to="/login" className="text-slate-600 hover:text-slate-900">Log in</Link>
            <Link to="/register" className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">
              Register
            </Link>
          </nav>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="mt-16 border-t border-slate-200 py-6 text-center text-sm text-slate-400">
        e-Citizenship.np is a university student prototype and is not an official Government of Nepal service.
      </footer>
    </div>
  );
}
