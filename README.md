# e-Citizenship.np (v2)

A digital citizenship application, document verification and multi-level approval
system — a university (TU B.Sc CSIT, E-Governance) student prototype, **not** an
official Government of Nepal service.

The citizen side is deliberately simple. The focus is the **government workflow**:
Ward Officer → DAO Officer (verification + identity check) → Senior Officer, with
backend-enforced roles, a real state machine and an append-only audit trail.

**Stack:** Vite + React + TypeScript + Tailwind + React Router · Bun + Hono · Neon Postgres + Drizzle · Better Auth

---

## What changed in v2

### Bugs fixed
| Problem | Cause | Fix |
|---|---|---|
| **Files/application not available to the DAO after the Ward accepted it** | `daoOfficeId` was never set, so the DAO's queue and detail/file requests filtered it out ("Not found") | DAO office is resolved from the ward (`offices.parentOfficeId`) when the application is created, again on submit and on recommend. `bun run repair` fixes applications already stuck in your database |
| A citizen could approve their own application | `PUT /api/applications/:id` wrote the whole request body to the database (including `status`) | Only a fixed list of personal fields is writable; everything is validated |
| Pasted "file links" instead of files | Documents were just a URL text box | Real uploads (PDF/JPG/PNG/WEBP, max 5 MB, real file-signature check) served only to people allowed to see that application |
| Officer could review any document of any application | No scope check on the review route | Only the officer who currently owns the stage may verify/reject documents |
| Failed actions did nothing visible; pages stuck on "Loading…" | Errors were never caught | Every action shows its error; pages show an error with "Try again" |
| Citizen couldn't fix anything after "request correction" | Edit was only allowed for drafts | Citizens can edit details and replace documents, then resubmit |
| Duplicate application → raw 500 error | Unique-index violation not handled | Friendly "already exists" message; reference-number clashes retry automatically |
| Seed script crashed on a second run | Duplicate office codes | Seed is now idempotent |
| Dashboards showed "—" | Stats were never implemented | Real per-role statistics |

### Improvements
- **Bigger UI, still simple:** base text 16 → 18 px (everything scales together), larger buttons, inputs and tables, wider layout.
- **Document checklist per category** (e.g. Descent needs photo + parent's citizenship + birth certificate). Submit is blocked until complete; uploading again replaces the old file.
- **Document verification is enforced:** an officer can only Recommend / Verify once every document is verified; rejected documents carry the reason back to the citizen.
- **Officer review screen:** workflow progress, officer decisions with remarks, audit trail with *who* did what, "Verify all", possible-duplicate warning.
- **"Needs my action" / "All applications" tabs** in every officer queue.
- One shared dashboard / queue / review component for the three roles (less code, consistent behaviour).
- Safer access control: one `getApplicationIfAllowed()` rule used by files, document review and the audit route.

---

## Run it

Needs [Bun](https://bun.sh) and a free [Neon](https://neon.tech) database.

```bash
# backend
cd backend
cp .env.example .env        # fill in DATABASE_URL and BETTER_AUTH_SECRET
bun install
bun run db:push             # creates / updates the tables
bun run seed                # offices + demo officer accounts (safe to re-run)
bun run dev                 # http://localhost:8000

# frontend (second terminal)
cd frontend
cp .env.example .env
bun install
bun run dev                 # http://localhost:5173
```

> **Fresh database or upgrading from v1?** Use `bun run db:push` — it compares the schema
> with your live database and applies only the difference (v2 adds three columns to `documents`).
> **Upgrading from v1?** also run `bun run repair` once, to fix applications that were stuck
> without a DAO office.

### Demo logins (password `Passw0rd!`)
| Role | Email |
|---|---|
| Ward Officer | ward@e-citizenship.np |
| DAO Officer | dao@e-citizenship.np |
| Senior Officer | senior@e-citizenship.np |

Citizens register themselves at `/register`.

### Try the whole flow (about 3 minutes)
1. Register a citizen → **New application** → pick a category → fill details → upload the required files → submit.
2. Log in as **Ward Officer** → open it → open each file → **Verify all** → **Recommend**.
3. Log in as **DAO Officer** → **Verify**, then **Confirm identity**.
4. Log in as **Senior Officer** → **Approve** → the citizenship record is created.
5. Back as the citizen → status shows *Citizenship issued* and the full history.

Try the branches too: reject a document, "Request correction" at any stage, then fix and resubmit as the citizen.

---

## Project layout

```
backend/src
  auth.ts  index.ts  seed.ts  repair.ts
  db/schema/            Drizzle tables
  middleware/           requireAuth, requireRole
  services/
    workflow.ts         the state machine (every transition + its rules)
    access.ts           "may this user see this application?" — one rule, used everywhere
    storage.ts          file storage (local disk; swap for S3/R2 in production)
    officerData.ts      officer detail loader + dashboard statistics
    audit.ts  referenceNumber.ts  errors.ts
  routes/               applications, documents, ward, dao, senior, audit, offices
frontend/src
  pages/citizen/        application wizard, status, details, edit
  pages/admin/{ward,dao,senior}/   thin pages over the shared components below
  components/officer/   OfficerDashboard, OfficerQueue, OfficerReview (shared)
  components/           Button, Alert, Table, DocumentList, timelines, dialogs…
  lib/  services/       helpers and typed API client
```

## Workflow

```
DRAFT → (submit) → WARD_REVIEW → DAO_VERIFICATION → IDENTITY_VERIFICATION → SENIOR_REVIEW → APPROVED → CITIZENSHIP_ISSUED
                      │               │                    │                    │
                      └───────────────┴──── REJECTED ──────┴────────────────────┘          (terminal)
                      └───────────────┴──── CORRECTION_REQUIRED ─ citizen fixes ─ resubmit → back to the SAME stage
```

- A Ward Officer can't recommend (and a DAO Officer can't verify) until **all documents are verified**.
- `IDENTITY_VERIFICATION` is performed by the DAO Officer (folded into that role to keep three panels).
- Approval and issuance are separate steps: the Senior's *approve* is human, the record creation is a system action.
- Every transition writes the stage table (`recommendations` / `verifications` / `approvals`) **and** an `audit_logs` row in one transaction.

## Data-model notes
- Citizenship category decides the identity anchor: parent's citizenship no. (descent), spouse's (marriage), passport no. (naturalized-other). A partial unique index stops two active applications for the same anchor + name + date of birth. `BIRTH` has no hard anchor, so the Ward Officer gets a soft "possible duplicate" warning (same ward + date of birth + shared name word).
- `user.id` is `text` (Better Auth), so every foreign key to it is `text`.

## Known simplifications
- Uploaded files are stored on local disk (`backend/uploads`). For real use, replace the three functions in `services/storage.ts` with S3 / Cloudflare R2.
- No email/SMS notifications; the citizen sees updates on their status page.
- Soft duplicate detection is a simple heuristic (`pg_trgm` would be the production choice).
- React Compiler is not enabled (experimental); see the comment in `vite.config.ts`.

## Checks run on this version
`tsc` is clean on both apps · `vite build` succeeds · the backend boots and every protected route returns 401 without a session · file-type detection rejects non-document files and path traversal is blocked.
It has **not** been run against a live Neon database or the Bun runtime in the build environment — your first run is the real end-to-end test.
