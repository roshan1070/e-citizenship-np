import { OfficerReview, type ReviewAction } from "../../../components/officer/OfficerReview";

const ACTIONS: ReviewAction[] = [
  {
    action: "verify", label: "Verify", variant: "primary", when: ["DAO_VERIFICATION"], requireRemark: false,
    needsVerifiedDocs: true,
    dialogTitle: "Verify this application?",
    dialogHelp: "It moves on to the identity / physical check.",
  },
  {
    action: "identity-verify", label: "Confirm identity", variant: "primary", when: ["IDENTITY_VERIFICATION"], requireRemark: false,
    dialogTitle: "Confirm the applicant's identity?",
    dialogHelp: "Confirm you have checked the applicant in person. It then goes to the Senior Officer.",
  },
  {
    action: "request-correction", label: "Request correction", variant: "secondary", when: ["DAO_VERIFICATION"], requireRemark: true,
    dialogTitle: "Ask the citizen for a correction",
    dialogHelp: "Say clearly what must be fixed. The application returns to you after they resubmit.",
  },
  {
    action: "reject", label: "Reject", variant: "danger", when: ["DAO_VERIFICATION"], requireRemark: true,
    dialogTitle: "Reject this application?",
    dialogHelp: "This ends the application. The citizen will see your reason.",
  },
  {
    action: "identity-reject", label: "Reject (identity)", variant: "danger", when: ["IDENTITY_VERIFICATION"], requireRemark: true,
    dialogTitle: "Reject on identity grounds?",
    dialogHelp: "This ends the application. The citizen will see your reason.",
  },
];

export function DaoApplicationDetails() {
  return <OfficerReview role="DAO_OFFICER" basePath="/dao" actions={ACTIONS} reviewDocsWhen={["DAO_VERIFICATION", "IDENTITY_VERIFICATION"]} />;
}
