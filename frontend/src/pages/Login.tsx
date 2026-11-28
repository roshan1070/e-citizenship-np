import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { GoogleButton } from "../components/GoogleButton";
import { authService } from "../services/authService";
import { useAuth } from "../services/AuthContext";
import { errorMessage } from "../services/api";

const ROLE_HOME: Record<string, string> = {
  CITIZEN: "/citizen/dashboard",
  WARD_OFFICER: "/ward/dashboard",
  DAO_OFFICER: "/dao/dashboard",
  SENIOR_OFFICER: "/senior/dashboard",
};

const DEMO = [
  { label: "Ward Officer", email: "ward@e-citizenship.np" },
  { label: "DAO Officer", email: "dao@e-citizenship.np" },
  { label: "Senior Officer", email: "senior@e-citizenship.np" },
];

export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  async function handleGoogleLogin() {
    setError(null);
    setGoogleLoading(true);
    try {
      await authService.loginWithGoogle();
      // Browser is navigating away to Google; nothing else to do here.
    } catch (err) {
      setError(errorMessage(err, "Couldn't start Google sign-in. Please try again."));
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await authService.login(email, password);
      await refresh();
      const session = await authService.getSession();
      navigate(ROLE_HOME[session?.role ?? "CITIZEN"] ?? "/");
    } catch (err) {
      setError(errorMessage(err, "Login failed. Check your email and password."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-3xl font-semibold text-slate-900">Log in</h1>
      <p className="mt-2 text-base text-slate-500">Citizens and officers use the same login.</p>

      <form onSubmit={handleSubmit} className="card mt-7 space-y-5 p-6">
        <div>
          <label className="label">Email</label>
          <input type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label">Password</label>
          <input type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        <Button type="submit" disabled={loading || googleLoading} className="w-full">{loading ? "Logging in…" : "Log in"}</Button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-sm text-slate-400">or</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <GoogleButton onClick={handleGoogleLogin} disabled={loading || googleLoading} label={googleLoading ? "Redirecting…" : "Continue with Google"} />

        <p className="text-center text-base text-slate-500">
          New here? <Link to="/register" className="font-medium text-brand-600 hover:underline">Create a citizen account</Link>
        </p>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-4">
        <p className="text-sm font-medium text-slate-600">Demo officer logins (password: Passw0rd!)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => { setEmail(d.email); setPassword("Passw0rd!"); }}
              className="rounded-lg bg-white px-3 py-1.5 text-sm text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}