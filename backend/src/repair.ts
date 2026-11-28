/**
 * One-off repair for databases created with the earlier version, where a
 * Ward recommendation left `dao_office_id` empty and the application became
 * invisible to the DAO officer.
 *
 *   bun run repair
 *
 * For every application with no DAO office it copies the parent DAO office of
 * the application's ward. Safe to run any number of times.
 */
import "dotenv/config";
import { eq, isNull } from "drizzle-orm";
import { db } from "./db";
import { applications, offices } from "./db/schema";

async function repair() {
  const broken = await db.query.applications.findMany({ where: isNull(applications.daoOfficeId) });
  let fixed = 0;
  for (const a of broken) {
    const ward = await db.query.offices.findFirst({ where: eq(offices.id, a.wardOfficeId) });
    if (!ward?.parentOfficeId) {
      console.warn(`  ! ${a.referenceNumber}: ward has no parent DAO office, skipped`);
      continue;
    }
    await db.update(applications).set({ daoOfficeId: ward.parentOfficeId }).where(eq(applications.id, a.id));
    console.log(`  ✓ ${a.referenceNumber} → DAO office set`);
    fixed++;
  }
  console.log(`Repaired ${fixed} of ${broken.length} application(s).`);
}

repair()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
