import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert } from "../../components/Alert";
import { Button } from "../../components/Button";
import { PageState } from "../../components/PageState";
import { EMPTY_PERSONAL, PersonalFields, type PersonalValues } from "../../components/PersonalFields";
import { useLoad } from "../../lib/useLoad";
import { errorMessage } from "../../services/api";
import { citizenApplicationService } from "../../services/applicationService";

/** Lets a citizen fix their details — used after an officer requests a correction. */
export function EditApplication() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, loading, error: loadError, reload } = useLoad(() => citizenApplicationService.get(id), [id]);

  const [values, setValues] = useState<PersonalValues>(EMPTY_PERSONAL);
  const [anchor, setAnchor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const a = data.application;
    setValues({
      fullName: a.fullName, dateOfBirth: a.dateOfBirth, gender: a.gender, permanentAddress: a.permanentAddress,
      municipality: a.municipality, district: a.district, province: a.province,
      contactPhone: a.contactPhone, wardOfficeId: a.wardOfficeId,
    });
    setAnchor(a.relatedCitizenshipNumber ?? a.foreignPassportNumber ?? "");
  }, [data]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!data) return;
    setError(null);
    setSaving(true);
    try {
      const personal = { ...values } as Partial<PersonalValues>;
      delete personal.wardOfficeId;
      const cat = data.application.category;
      await citizenApplicationService.update(id, {
        ...personal,
        relatedCitizenshipNumber: cat === "DESCENT" || cat === "NATURALIZED_MARRIAGE" ? anchor : null,
        relatedPersonRelation: data.application.relatedPersonRelation,
        foreignPassportNumber: cat === "NATURALIZED_OTHER" ? anchor : null,
      });
      navigate(data.application.status === "DRAFT" ? `/citizen/applications/${id}/review` : `/citizen/applications/${id}/status`);
    } catch (err) {
      setError(errorMessage(err, "Could not save your changes."));
    } finally {
      setSaving(false);
    }
  }

  const cat = data?.application.category;
  const anchorLabel =
    cat === "DESCENT" ? "Parent's citizenship number"
    : cat === "NATURALIZED_MARRIAGE" ? "Spouse's citizenship number"
    : cat === "NATURALIZED_OTHER" ? "Foreign passport number" : null;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold text-slate-900">Edit your details</h1>
      <PageState loading={loading} error={loadError} onRetry={reload}>
        <form onSubmit={handleSubmit} className="card mt-7 space-y-6 p-6">
          <PersonalFields values={values} onChange={(p) => setValues((v) => ({ ...v, ...p }))} />
          {anchorLabel && (
            <div>
              <label className="label">{anchorLabel}</label>
              <input required className="input" value={anchor} onChange={(e) => setAnchor(e.target.value)} />
            </div>
          )}
          {error && <Alert kind="error">{error}</Alert>}
          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
            <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          </div>
        </form>
      </PageState>
    </div>
  );
}
