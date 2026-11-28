/**
 * Seeds offices + one officer login per role. Safe to run repeatedly:
 * anything that already exists is reused, not duplicated.
 *
 *   bun run seed
 *
 * Officer accounts are provisioned here on purpose — there is no public
 * officer registration (only CITIZEN can self-register).
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { offices, officerAssignments, user } from "./db/schema";
import { auth } from "./auth";

type OfficeType = "WARD" | "DAO" | "SENIOR";

async function ensureOffice(values: {
  type: OfficeType; name: string; code: string; district: string; province: string; parentOfficeId?: string;
}) {
  const existing = await db.query.offices.findFirst({ where: eq(offices.code, values.code) });
  if (existing) return existing;
  const [created] = await db.insert(offices).values(values).returning();
  if (!created) throw new Error(`Could not create office ${values.code}`);
  return created;
}

async function ensureOfficer(o: { name: string; email: string; role: string; officeId: string }) {
  let existing = await db.query.user.findFirst({ where: eq(user.email, o.email) });
  if (!existing) {
    await auth.api.signUpEmail({ body: { name: o.name, email: o.email, password: "Passw0rd!" } });
    existing = await db.query.user.findFirst({ where: eq(user.email, o.email) });
  }
  if (!existing) throw new Error(`Could not create ${o.email}`);

  // role is `input: false` in auth.ts, so it can only be set server-side, here.
  await db.update(user).set({ role: o.role }).where(eq(user.id, existing.id));
  await db
    .insert(officerAssignments)
    .values({ userId: existing.id, officeId: o.officeId })
    .onConflictDoUpdate({ target: officerAssignments.userId, set: { officeId: o.officeId } });
  console.log(`  ✓ ${o.role.padEnd(14)} ${o.email}`);
}

async function seed() {
  console.log("Offices…");
  const dao = await ensureOffice({
    type: "DAO", name: "District Administration Office, Bhaktapur", code: "BHK-DAO",
    district: "Bhaktapur", province: "Bagmati",
  });
  const ward = await ensureOffice({
    type: "WARD", name: "Ward No. 5, Bhaktapur", code: "BHK05",
    district: "Bhaktapur", province: "Bagmati", parentOfficeId: dao.id,
  });
  await ensureOffice({
    type: "WARD", name: "Ward No. 6, Bhaktapur", code: "BHK06",
    district: "Bhaktapur", province: "Bagmati", parentOfficeId: dao.id,
  });
  const senior = await ensureOffice({
    type: "SENIOR", name: "Department of Immigration, Central Office", code: "CTL-01",
    district: "Kathmandu", province: "Bagmati",
  });

  console.log("Officer accounts (password: Passw0rd!)…");
  await ensureOfficer({ name: "Ward Officer Demo", email: "ward@e-citizenship.np", role: "WARD_OFFICER", officeId: ward.id });
  await ensureOfficer({ name: "DAO Officer Demo", email: "dao@e-citizenship.np", role: "DAO_OFFICER", officeId: dao.id });
  await ensureOfficer({ name: "Senior Officer Demo", email: "senior@e-citizenship.np", role: "SENIOR_OFFICER", officeId: senior.id });

  console.log("Done.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
