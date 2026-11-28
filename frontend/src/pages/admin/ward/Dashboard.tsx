import { OfficerDashboard } from "../../../components/officer/OfficerDashboard";

export function WardDashboard() {
  return (
    <OfficerDashboard
      role="WARD_OFFICER"
      basePath="/ward"
      title="Ward Officer dashboard"
      subtitle="Applications from your ward, waiting for your local review."
      stats={[
        { key: "pending", label: "Waiting for review", attention: true },
        { key: "recommended", label: "Recommended" },
        { key: "correction", label: "Corrections requested" },
        { key: "rejected", label: "Rejected" },
      ]}
    />
  );
}
