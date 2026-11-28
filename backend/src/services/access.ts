import { db } from "../db";
import { applications } from "../db/schema";
import { eq } from "drizzle-orm";
import type { AuthUser } from "../types";

/**
 * One place that answers "may this user see this application?".
 * Used by the document file route, document review route and audit route so
 * the rules can't drift apart.
 *
 *  - Citizen: only their own application
 *  - Ward officer: applications whose ward is their office (not drafts)
 *  - DAO officer: applications routed to their DAO office
 *  - Senior officer: every application that has left DRAFT
 */
export async function getApplicationIfAllowed(user: AuthUser, applicationId: string) {
  const application = await db.query.applications.findFirst({
    where: eq(applications.id, applicationId),
  });
  if (!application) return null;

  switch (user.role) {
    case "CITIZEN":
      return application.citizenId === user.id ? application : null;
    case "WARD_OFFICER":
      return user.officeId && application.wardOfficeId === user.officeId && application.status !== "DRAFT"
        ? application
        : null;
    case "DAO_OFFICER":
      return user.officeId && application.daoOfficeId === user.officeId ? application : null;
    case "SENIOR_OFFICER":
      return application.status !== "DRAFT" ? application : null;
    default:
      return null;
  }
}
