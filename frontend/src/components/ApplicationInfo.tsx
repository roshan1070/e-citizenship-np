import { CATEGORY_LABELS } from "../lib/documents";
import { formatDate } from "../lib/format";
import type { Application } from "../types";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-base text-slate-500">{label}</dt>
      <dd className="text-right text-base text-slate-900">{children}</dd>
    </div>
  );
}

export function ApplicationInfo({ application }: {
  application: Application & { citizen?: { name: string; email: string } };
}) {
  const relation =
    application.category === "DESCENT"
      ? `${application.relatedPersonRelation === "mother" ? "Mother's" : "Father's"} citizenship no.`
      : application.category === "NATURALIZED_MARRIAGE"
        ? "Spouse's citizenship no."
        : null;

  return (
    <dl className="card divide-y divide-slate-100 px-5">
      <Row label="Category">{CATEGORY_LABELS[application.category]}</Row>
      <Row label="Date of birth">{formatDate(application.dateOfBirth)}</Row>
      <Row label="Gender"><span className="capitalize">{application.gender}</span></Row>
      <Row label="Phone">{application.contactPhone}</Row>
      <Row label="Address">
        {application.permanentAddress}, {application.municipality}, {application.district}, {application.province}
      </Row>
      {relation && application.relatedCitizenshipNumber && (
        <Row label={relation}><span className="font-mono">{application.relatedCitizenshipNumber}</span></Row>
      )}
      {application.foreignPassportNumber && (
        <Row label="Passport no."><span className="font-mono">{application.foreignPassportNumber}</span></Row>
      )}
      <Row label="Ward office">{application.wardOffice?.name ?? "—"}</Row>
      <Row label="District office">{application.daoOffice?.name ?? "—"}</Row>
      {application.citizen && <Row label="Account">{application.citizen.name} · {application.citizen.email}</Row>}
      <Row label="Submitted">{formatDate(application.submittedAt)}</Row>
    </dl>
  );
}
