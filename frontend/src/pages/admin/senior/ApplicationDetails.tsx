import { OfficerReview, type ReviewAction } from "../../../components/officer/OfficerReview";

const ACTIONS: ReviewAction[] = [
  {
    action: "approve", label: "Approve", variant: "primary", when: ["SENIOR_REVIEW"], requireRemark: false,
    dialogTitle: "Approve and issue citizenship?",
    dialogHelp: "This is the final approval. A citizenship record is created immediately.",
  },
  {
    action: "request-correction", label: "Request correction", variant: "secondary", when: ["SENIOR_REVIEW"], requireRemark: true,
    dialogTitle: "Ask the citizen for a correction",
    dialogHelp: "Say clearly what must be fixed. The application returns to you after they resubmit.",
  },
  {
    action: "reject", label: "Reject", variant: "danger", when: ["SENIOR_REVIEW"], requireRemark: true,
    dialogTitle: "Reject this application?",
    dialogHelp: "This ends the application. The citizen will see your reason.",
  },
];

export function SeniorApplicationDetails() {
  return <OfficerReview role="SENIOR_OFFICER" basePath="/senior" actions={ACTIONS} reviewDocsWhen={[]} />;
}
