import { OfficerDashboard } from "../../../components/officer/OfficerDashboard";

export function SeniorDashboard() {
  return (
    <OfficerDashboard
      role="SENIOR_OFFICER"
      basePath="/senior"
      title="Senior Officer dashboard"
      subtitle="Final approval of applications that passed every earlier check."
      stats={[
        { key: "awaiting", label: "Awaiting final approval", attention: true },
        { key: "approved", label: "Approved" },
        { key: "correction", label: "Corrections requested" },
        { key: "rejected", label: "Rejected" },
        { key: "records", label: "Citizenship records issued" },
      ]}
    />
  );
}
