import { OfficerQueue } from "../../../components/officer/OfficerQueue";

export function WardApplications() {
  return <OfficerQueue role="WARD_OFFICER" basePath="/ward" subtitle="Applications from your ward." />;
}
