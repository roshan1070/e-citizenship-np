import { OfficerQueue } from "../../../components/officer/OfficerQueue";

export function SeniorApplications() {
  return <OfficerQueue role="SENIOR_OFFICER" basePath="/senior" showWard subtitle="Applications that cleared the identity check." />;
}
