import type { Office } from "../types";

export interface PersonalValues {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  permanentAddress: string;
  municipality: string;
  district: string;
  province: string;
  contactPhone: string;
  wardOfficeId: string;
}

export const EMPTY_PERSONAL: PersonalValues = {
  fullName: "", dateOfBirth: "", gender: "male", permanentAddress: "",
  municipality: "", district: "", province: "", contactPhone: "", wardOfficeId: "",
};

interface Props {
  values: PersonalValues;
  onChange: (patch: Partial<PersonalValues>) => void;
  /** Pass the ward list to show the ward picker (new applications only). */
  wards?: Office[];
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

export function PersonalFields({ values, onChange, wards }: Props) {
  return (
    <div className="space-y-5">
      <Field label="Full name">
        <input required className="input" value={values.fullName} onChange={(e) => onChange({ fullName: e.target.value })} />
      </Field>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Date of birth">
          <input type="date" required className="input" max={new Date().toISOString().slice(0, 10)}
            value={values.dateOfBirth} onChange={(e) => onChange({ dateOfBirth: e.target.value })} />
        </Field>
        <Field label="Gender">
          <select className="input" value={values.gender} onChange={(e) => onChange({ gender: e.target.value })}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </Field>
      </div>
      <Field label="Permanent address (tole / street)">
        <input required className="input" value={values.permanentAddress} onChange={(e) => onChange({ permanentAddress: e.target.value })} />
      </Field>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Field label="Municipality">
          <input required className="input" value={values.municipality} onChange={(e) => onChange({ municipality: e.target.value })} />
        </Field>
        <Field label="District">
          <input required className="input" value={values.district} onChange={(e) => onChange({ district: e.target.value })} />
        </Field>
        <Field label="Province">
          <input required className="input" value={values.province} onChange={(e) => onChange({ province: e.target.value })} />
        </Field>
      </div>
      <Field label="Contact phone">
        <input required type="tel" className="input" value={values.contactPhone} onChange={(e) => onChange({ contactPhone: e.target.value })} />
      </Field>
      {wards && (
        <Field label="Ward office">
          <select required className="input" value={values.wardOfficeId} onChange={(e) => onChange({ wardOfficeId: e.target.value })}>
            <option value="">Select your ward…</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}
