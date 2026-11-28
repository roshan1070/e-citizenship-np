import { db } from "../db";
import { auditLogs } from "../db/schema";
import type { auditActionEnum } from "../db/schema/auditLogs";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { PostgresJsQueryResultHKT } from "drizzle-orm/postgres-js";
import type { ExtractTablesWithRelations } from "drizzle-orm";
import type * as schema from "../db/schema";

type AuditAction = (typeof auditActionEnum.enumValues)[number];

// Accepts either the base db handle or an open transaction — writeAudit is
// called from both plain routes and from inside db.transaction() blocks in
// services/workflow.ts.
export type DbOrTx =
  | typeof db
  | PgTransaction<
      PostgresJsQueryResultHKT,
      typeof schema,
      ExtractTablesWithRelations<typeof schema>
    >;

interface WriteAuditParams {
  applicationId: string;
  userId: string | null; // null = system-generated (e.g. CITIZENSHIP_RECORD_CREATED)
  action: AuditAction;
  description: string;
  fromStatus?: string;
  toStatus?: string;
}

/**
 * The single insert path for the audit trail. Every workflow transition in
 * services/workflow.ts calls this in the same transaction as the status
 * update + stage-table write, so the timeline can never drift out of sync
 * with what actually happened.
 */
export async function writeAudit(params: WriteAuditParams, tx: DbOrTx = db) {
  await tx.insert(auditLogs).values({
    applicationId: params.applicationId,
    userId: params.userId,
    action: params.action,
    description: params.description,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
  });
}
