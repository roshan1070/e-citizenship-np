import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert } from "../../components/Alert";
import { Button } from "../../components/Button";
import { EMPTY_PERSONAL, PersonalFields, type PersonalValues } from "../../components/PersonalFields";
import { errorMessage } from "../../services/api";
import { citizenApplicationService } from "../../services/applicationService";
import { officeService } from "../../services/officeService";
import type { CitizenshipCategory, Office } from "../../types";

interface CategoryState {
  category: CitizenshipCategory;
  relatedCitizenshipNumber: string | null;
  relatedPersonRelation: string | null;
  foreignPassportNumber: string | null;
}

export function PersonalInformation() {
  const location = useLocation();
  const navigate = useNavigate();
  const categoryState = location.state as CategoryState | null;

  const [wards, setWards] = useState<Office[]>([]);
  const [values, setValues] = useState<PersonalValues>(EMPTY_PERSONAL);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!categoryState) {
      navigate("/citizen/applications/new", { replace: true });
      return;
    }
    officeService.listWards().then(setWards).catch((e) => setError(errorMessage(e, "Could not load the ward list.")));
  }, [categoryState, navigate]);

  if (!categoryState) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await citizenApplicationService.create({ ...categoryState, ...values });
      navigate(`/citizen/applications/${created.id}/documents`);
    } catch (err) {
      setError(errorMessage(err, "Could not save your application."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-base text-slate-500">Step 2 of 4</p>
      <h1 className="text-3xl font-semibold text-slate-900">Your details</h1>
      <p className="mt-1 text-base text-slate-500">Enter them exactly as they should appear on the record.</p>

      <form onSubmit={handleSubmit} className="card mt-7 space-y-6 p-6">
        <PersonalFields values={values} wards={wards} onChange={(p) => setValues((v) => ({ ...v, ...p }))} />
        {error && <Alert kind="error">{error}</Alert>}
        <Button type="submit" disabled={saving} className="w-full">{saving ? "Saving…" : "Save and continue"}</Button>
      </form>
    </div>
  );
}
