import assert from "node:assert/strict";
import * as authService from "./auth-service";
import { signInWithEmailPassword, signUpWithEmailPassword } from "./auth-service";

const calls: Array<{ method: string; payload: unknown }> = [];
const auth = {
  signInWithPassword: async (payload: unknown) => {
    calls.push({ method: "signInWithPassword", payload });
    return { data: { user: { id: "user-1" } }, error: null };
  },
  signUp: async (payload: unknown) => {
    calls.push({ method: "signUp", payload });
    return { data: { user: { id: "user-2" }, session: null }, error: null };
  },
};

await signInWithEmailPassword(auth, " user@example.com ", "password123");
const signUpResult = await signUpWithEmailPassword(
  auth,
  "new@example.com",
  "password123",
  "http://localhost:8080",
);

assert.deepEqual(calls, [
  {
    method: "signInWithPassword",
    payload: { email: "user@example.com", password: "password123" },
  },
  {
    method: "signUp",
    payload: {
      email: "new@example.com",
      password: "password123",
      options: { emailRedirectTo: "http://localhost:8080" },
    },
  },
]);
assert.equal(signUpResult.requiresEmailConfirmation, true);

const reviewerCredentialsFromEnvironment = (
  authService as typeof authService & {
    reviewerCredentialsFromEnvironment?: (
      environment: Record<string, string | undefined>,
    ) => unknown;
  }
).reviewerCredentialsFromEnvironment;

assert.equal(typeof reviewerCredentialsFromEnvironment, "function");
assert.deepEqual(
  reviewerCredentialsFromEnvironment?.({
    SUPABASE_REVIEWER_EMAIL: "  judge@example.com ",
    SUPABASE_REVIEWER_PASSWORD: "reviewer-password",
  }),
  { email: "judge@example.com", password: "reviewer-password" },
);
assert.equal(
  reviewerCredentialsFromEnvironment?.({ SUPABASE_REVIEWER_EMAIL: "judge@example.com" }),
  null,
);

const signInForReviewer = (
  authService as typeof authService & {
    signInForReviewer?: (auth: unknown, email: string, password: string) => Promise<unknown>;
  }
).signInForReviewer;

assert.equal(typeof signInForReviewer, "function");

const reviewerCalls: unknown[] = [];
const reviewerAuth = {
  signInWithPassword: async (payload: unknown) => {
    reviewerCalls.push(payload);
    return {
      data: {
        user: { id: "reviewer" },
        session: { access_token: "access-token", refresh_token: "refresh-token" },
      },
      error: null,
    };
  },
};

assert.deepEqual(
  await signInForReviewer?.(reviewerAuth, " judge@example.com ", "reviewer-password"),
  { accessToken: "access-token", refreshToken: "refresh-token" },
);
assert.deepEqual(reviewerCalls, [{ email: "judge@example.com", password: "reviewer-password" }]);

const restoreSessionTokens = (
  authService as typeof authService & {
    restoreSessionTokens?: (auth: unknown, tokens: unknown) => Promise<unknown>;
  }
).restoreSessionTokens;

assert.equal(typeof restoreSessionTokens, "function");

const sessionCalls: unknown[] = [];
const sessionAuth = {
  setSession: async (payload: unknown) => {
    sessionCalls.push(payload);
    return { data: { user: { id: "reviewer" }, session: null }, error: null };
  },
};

await restoreSessionTokens?.(sessionAuth, {
  accessToken: "access-token",
  refreshToken: "refresh-token",
});
assert.deepEqual(sessionCalls, [{ access_token: "access-token", refresh_token: "refresh-token" }]);

console.log("Supabase email/password auth requests are created correctly");
