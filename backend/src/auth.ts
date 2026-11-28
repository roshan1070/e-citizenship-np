import "dotenv/config";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as schema from "./db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:8000",
  trustedOrigins: [process.env.FRONTEND_URL ?? "http://localhost:5173"],

  // Citizens register/login with phone number. Officers are provisioned
  // directly in the database (seed script) — there is no public officer
  // registration route.
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },

  // "Continue with Google" for citizens. Officers still sign in with
  // email/password only — Google sign-ups always land as role CITIZEN
  // (see user.additionalFields.role below), so there's no way to get an
  // officer role through this path.
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "CITIZEN",
        input: false, // never trust a role value sent by the client
      },
    },
  },

  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
});

export type Session = typeof auth.$Infer.Session;