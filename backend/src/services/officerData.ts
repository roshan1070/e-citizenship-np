import { db } from "../db";
import {
  applications,
  approvals,
  auditLogs,
  citizenshipRecords,
  documents,
  recommendations,
  verifications,
} from "../db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { findPossibleDuplicates } from "./workflow";

/** Everything an officer needs to review one application. */
export async function loadApplicationDetail(id: string) {
  const application = await db.query.applications.findFirst({
    where: eq(applications.id, id),
    with: {
      citizen: { columns: { id: true, name: true, email: true } },
      wardOffice: true,
      daoOffice: true,
    },
  });
  if (!application) return null;

  const [docs, history, recs, vers, apprs, possibleDuplicates] = await Promise.all([
    db.query.documents.findMany({ where: eq(documents.applicationId, id), orderBy: desc(documents.uploadedAt) }),
    db.query.auditLogs.findMany({
      where: eq(auditLogs.applicationId, id),
      with: { user: { columns: { name: true, role: true } } },
      orderBy: desc(auditLogs.createdAt),
    }),
    db.query.recommendations.findMany({ where: eq(recommendations.applicationId, id), orderBy: desc(recommendations.createdAt) }),
    db.query.verifications.findMany({ where: eq(verifications.applicationId, id), orderBy: desc(verifications.createdAt) }),
    db.query.approvals.findMany({ where: eq(approvals.applicationId, id), orderBy: desc(approvals.createdAt) }),
    findPossibleDuplicates({
      applicationId: id,
      fullName: application.fullName,
      dateOfBirth: application.dateOfBirth,
      wardOfficeId: application.wardOfficeId,
    }),
  ]);

  return {
    application,
    documents: docs,
    history,
    recommendations: recs,
    verifications: vers,
    approvals: apprs,
    possibleDuplicates,
  };
}

const n = (rows: { count: number }[]) => rows[0]?.count ?? 0;
const COUNT = sql<number>`count(*)::int`;

export async function wardStats(officeId: string) {
  const inWard = eq(applications.wardOfficeId, officeId);
  const decided = (decision: "RECOMMENDED" | "REJECTED" | "CORRECTION_REQUIRED") =>
    db.select({ count: COUNT }).from(recommendations)
      .innerJoin(applications, eq(applications.id, recommendations.applicationId))
      .where(and(inWard, eq(recommendations.decision, decision)));
  const [pending, recommended, rejected, correction] = await Promise.all([
    db.select({ count: COUNT }).from(applications).where(and(inWard, eq(applications.status, "WARD_REVIEW"))),
    decided("RECOMMENDED"),
    decided("REJECTED"),
    decided("CORRECTION_REQUIRED"),
  ]);
  return { pending: n(pending), recommended: n(recommended), rejected: n(rejected), correction: n(correction) };
}

export async function daoStats(officeId: string) {
  const inDao = eq(applications.daoOfficeId, officeId);
  const decided = (decision: "VERIFIED" | "REJECTED" | "CORRECTION_REQUIRED") =>
    db.select({ count: COUNT }).from(verifications)
      .innerJoin(applications, eq(applications.id, verifications.applicationId))
      .where(and(inDao, eq(verifications.stage, "DAO"), eq(verifications.decision, decision)));
  const [pending, identity, verified, rejected, correction] = await Promise.all([
    db.select({ count: COUNT }).from(applications).where(and(inDao, eq(applications.status, "DAO_VERIFICATION"))),
    db.select({ count: COUNT }).from(applications).where(and(inDao, eq(applications.status, "IDENTITY_VERIFICATION"))),
    decided("VERIFIED"),
    decided("REJECTED"),
    decided("CORRECTION_REQUIRED"),
  ]);
  return {
    pending: n(pending), identityPending: n(identity),
    verified: n(verified), rejected: n(rejected), correction: n(correction),
  };
}

export async function seniorStats() {
  const decided = (decision: "APPROVED" | "REJECTED" | "CORRECTION_REQUIRED") =>
    db.select({ count: COUNT }).from(approvals).where(eq(approvals.decision, decision));
  const [awaiting, approved, rejected, correction, records] = await Promise.all([
    db.select({ count: COUNT }).from(applications).where(eq(applications.status, "SENIOR_REVIEW")),
    decided("APPROVED"),
    decided("REJECTED"),
    decided("CORRECTION_REQUIRED"),
    db.select({ count: COUNT }).from(citizenshipRecords),
  ]);
  return {
    awaiting: n(awaiting), approved: n(approved), rejected: n(rejected),
    correction: n(correction), records: n(records),
  };
}
