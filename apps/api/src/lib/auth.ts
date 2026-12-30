import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db";
import * as schema from "../db/schema";

const codespaceName = process.env.CODESPACE_NAME;
const codespacesDomain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
const codespaceOrigin =
  codespaceName && codespacesDomain
    ? `https://${codespaceName}-5173.${codespacesDomain}`
    : undefined;

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "consulta",
        input: true,
      },
    },
  },
  baseURL: {
    allowedHosts: [
      "sturdy-space-parakeet-9g9455x9v4jhpxg9-5173.app.github.dev",
      "localhost:*",
    ],
    protocol: "https",
    fallback: "https://sturdy-space-parakeet-9g9455x9v4jhpxg9-5173.app.github.dev",
  },
  advanced: {
    trustedProxyHeaders: true,
  },
  secret:
    process.env.BETTER_AUTH_SECRET ??
    "dev-secret-change-me-please-32chars-minimum",
});