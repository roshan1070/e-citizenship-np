import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/Button";
import { CATEGORY_LABELS } from "../../lib/documents";
import type { CitizenshipCategory } from "../../types";

const HINTS: Record<CitizenshipCategory, string> = {
  DESCENT: "You are the child of a Nepali citizen. You'll need your parent's citizenship number.",
  BIRTH: "You were born and have lived in Nepal, and your parentage isn't documented. The Ward Office verifies locally.",
  NATURALIZED_MARRIAGE: "You are the foreign spouse of a Nepali citizen. You'll need your spouse's citizenship number.",
  NATURALIZED_OTHER: "You qualify for naturalization on other legal grounds. You'll need your foreign passport number.",
};

const CATEGORIES = Object.keys(HINTS) as CitizenshipCategory[];

export function NewApplication() {
  const [category, setCategory] = useState<CitizenshipCategory | "">("");
  const [relatedCitizenshipNumber, setRelatedCitizenshipNumber] = useState("");
  const [relatedPersonRelation, setRelatedPersonRelation] = useState("father");
  const [foreignPassportNumber, setForeignPassportNumber] = useState("");
  const navigate = useNavigate();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!category) return;
    navigate("/citizen/applications/new/personal-information", {
      state: {
        category,
        relatedCitizenshipNumber: relatedCitizenshipNumber.trim() || null,
        relatedPersonRelation: category === "DESCENT" ? relatedPersonRelation : null,
        foreignPassportNumber: foreignPassportNumber.trim() || null,
      },
    });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-base text-slate-500">Step 1 of 4</p>
      <h1 className="text-3xl font-semibold text-slate-900">Choose your category</h1>

      <form onSubmit={handleSubmit} className="mt-7 space-y-3">
        {CATEGORIES.map((value) => (
          <label
            key={value}
            className={`card block cursor-pointer p-5 ${category === value ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500" : "hover:border-slate-300"}`}
          >
            <div className="flex items-start gap-4">
              <input type="radio" name="category" value={value} checked={category === value}
                onChange={() => setCategory(value)} className="mt-1.5 h-4 w-4" />
              <div>
                <p className="text-lg font-medium text-slate-900">{CATEGORY_LABELS[value]}</p>
                <p className="mt-0.5 text-base text-slate-500">{HINTS[value]}</p>
              </div>
            </div>
          </label>
        ))}

        {category === "DESCENT" && (
          <div className="card p-5">
            <label className="label">Which parent's citizenship will you use?</label>
            <select value={relatedPersonRelation} onChange={(e) => setRelatedPersonRelation(e.target.value)} className="input">
              <option value="father">Father</option>
              <option value="mother">Mother</option>
            </select>
            <label className="label mt-4">Parent's citizenship number</label>
            <input required value={relatedCitizenshipNumber} onChange={(e) => setRelatedCitizenshipNumber(e.target.value)} className="input" />
          </div>
        )}
        {category === "NATURALIZED_MARRIAGE" && (
          <div className="card p-5">
            <label className="label">Spouse's citizenship number</label>
            <input required value={relatedCitizenshipNumber} onChange={(e) => setRelatedCitizenshipNumber(e.target.value)} className="input" />
          </div>
        )}
        {category === "NATURALIZED_OTHER" && (
          <div className="card p-5">
            <label className="label">Foreign passport number</label>
            <input required value={foreignPassportNumber} onChange={(e) => setForeignPassportNumber(e.target.value)} className="input" />
          </div>
        )}

        <Button type="submit" disabled={!category} className="w-full">Continue</Button>
      </form>
    </div>
  );
}
