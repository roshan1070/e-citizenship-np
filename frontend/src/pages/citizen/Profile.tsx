import { useAuth } from "../../services/AuthContext";

export function CitizenProfile() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-3xl font-semibold text-slate-900">Profile</h1>
      <dl className="card mt-7 divide-y divide-slate-100 px-6">
        <div className="py-4"><dt className="text-sm text-slate-500">Name</dt><dd className="text-lg text-slate-900">{user?.name}</dd></div>
        <div className="py-4"><dt className="text-sm text-slate-500">Email</dt><dd className="text-lg text-slate-900">{user?.email}</dd></div>
        <div className="py-4"><dt className="text-sm text-slate-500">Account type</dt><dd className="text-lg text-slate-900">Citizen</dd></div>
      </dl>
    </div>
  );
}
