import { db } from "../db";
import { applications, offices } from "../db/schema";
import { and, eq, gte, sql } from "drizzle-orm";

/**
 * Builds a human-readable reference number: NC-{WARD_CODE}-{YEAR}-{SEQUENCE}
 * e.g. NC-BHK05-2026-000147
 *
 * Sequence is per-ward-per-year, so it stays short and meaningful (a ward
 * officer can eyeball roughly how many applications their ward has handled
 * that year) rather than a single global counter.
 */
export async function generateReferenceNumber(wardOfficeId: string, offset = 0): Promise<string> {
  const office = await db.query.offices.findFirst({
    where: eq(offices.id, wardOfficeId),
  });
  if (!office) throw new Error("Invalid ward office");

  const year = new Date().getFullYear();
  const yearStart = new Date(`${year}-01-01T00:00:00Z`);

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(applications)
    .where(
      and(eq(applications.wardOfficeId, wardOfficeId), gte(applications.createdAt, yearStart)),
    );
  const count = row?.count ?? 0;

  const sequence = String(count + 1 + offset).padStart(6, "0");
  return `NC-${office.code}-${year}-${sequence}`;
}
