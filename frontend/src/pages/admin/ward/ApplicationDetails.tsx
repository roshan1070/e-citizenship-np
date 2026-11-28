import { OfficerReview, type ReviewAction } from "../../../components/officer/OfficerReview";

const ACTIONS: ReviewAction[] = [
  {
    action: "recommend", label: "Recommend", variant: "primary", when: ["WARD_REVIEW"], requireRemark: false,
    needsVerifiedDocs: true,
    dialogTitle: "Recommend this application?",
    dialogHelp: "It moves on to the District Administration Office.",
  },
  {
    action: "request-correction", label: "Request correction", variant: "secondary", when: ["WARD_REVIEW"], requireRemark: true,
    dialogTitle: "Ask the citizen for a correction",
    dialogHelp: "Say clearly what must be fixed. The application returns to you after they resubmit.",
  },
  {
    action: "reject", label: "Reject", variant: "danger", when: ["WARD_REVIEW"], requireRemark: true,
    dialogTitle: "Reject this application?",
    dialogHelp: "This ends the application. The citizen will see your reason.",
  },
];

export function WardApplicationDetails() {
  return <OfficerReview role="WARD_OFFICER" basePath="/ward" actions={ACTIONS} reviewDocsWhen={["WARD_REVIEW"]} />;
}
