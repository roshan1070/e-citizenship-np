import { OfficerDashboard } from "../../../components/officer/OfficerDashboard";

export function DaoDashboard() {
  return (
    <OfficerDashboard
      role="DAO_OFFICER"
      basePath="/dao"
      title="DAO Officer dashboard"
      subtitle="District Administration Office — verification and identity checks."
      stats={[
        { key: "pending", label: "Waiting for verification", attention: true },
        { key: "identityPending", label: "Waiting for identity check", attention: true },
        { key: "verified", label: "Verified" },
        { key: "correction", label: "Corrections requested" },
        { key: "rejected", label: "Rejected" },
      ]}
    />
  );
}
