import "server-only";
import { betterAuth } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { database } from "../db/client";
import * as schema from "../db/auth-schema";
import { syncProfile } from "../db/queries/profiles";
import { LEVEL_COOKIE } from "../game/levels";
import { signInSchema, signUpSchema } from "../validation/auth";
import { socialProviders } from "./providers";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!baseURL || !secret || secret.length < 32)
    throw new Error("Check BETTER_AUTH_URL and BETTER_AUTH_SECRET.");
  return betterAuth({
    appName: "Stratum Zero",
    baseURL,
    secret,
    database: drizzleAdapter(database(), { provider: "pg", schema, transaction: true }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    socialProviders: socialProviders(),
    rateLimit: { enabled: true, storage: "memory" },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const form =
          ctx.path === "/sign-up/email"
            ? signUpSchema
            : ctx.path === "/sign-in/email"
              ? signInSchema
              : null;
        if (!form) return;
        const input = form.safeParse(ctx.body);
        if (!input.success)
          throw new APIError("BAD_REQUEST", { message: input.error.issues[0].message });
        return { context: { body: { ...ctx.body, ...input.data } } };
      }),
      after: createAuthMiddleware(async (ctx) => {
        const login = ctx.context.newSession;
        if (!login) return;
        const selection = ctx.getCookie(LEVEL_COOKIE);
        await syncProfile(login.user, selection);
        if (selection !== undefined)
          ctx.setCookie(LEVEL_COOKIE, "", {
            path: "/",
            maxAge: 0,
            httpOnly: true,
            sameSite: "lax",
            secure: baseURL.startsWith("https://"),
          });
      }),
    },
  });
}

// Build tooling can import the route modules before runtime secrets are available.
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (instance ??= createAuth());
}
