import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { Button } from "../components/Button";
import { GoogleButton } from "../components/GoogleButton";
import { authService } from "../services/authService";
import { useAuth } from "../services/AuthContext";
import { errorMessage } from "../services/api";

export function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { refresh } = useAuth();
  const navigate = useNavigate();

  async function handleGoogleSignUp() {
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
      await authService.register(name, email, password);
      await refresh();
      navigate("/citizen/dashboard");
    } catch (err) {
      setError(errorMessage(err, "Registration failed."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-3xl font-semibold text-slate-900">Create a citizen account</h1>
      <p className="mt-2 text-base text-slate-500">Officer accounts are created by the system administrator.</p>
      <form onSubmit={handleSubmit} className="card mt-7 space-y-5 p-6">
        <div>
          <label className="label">Full name</label>
          <input required autoComplete="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label">Password <span className="text-slate-400">(at least 8 characters)</span></label>
          <input type="password" required minLength={8} autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        <Button type="submit" disabled={loading || googleLoading} className="w-full">{loading ? "Creating account…" : "Create account"}</Button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-sm text-slate-400">or</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <GoogleButton onClick={handleGoogleSignUp} disabled={loading || googleLoading} label={googleLoading ? "Redirecting…" : "Continue with Google"} />

        <p className="text-center text-base text-slate-500">
          Already registered? <Link to="/login" className="font-medium text-brand-600 hover:underline">Log in</Link>
        </p>
      </form>
    </div>
  );
}