import assert from "node:assert/strict";

type StartReviewerSession = (
  environment: Record<string, string | undefined>,
  createAuthClient: (config: { url: string; anonKey: string }) => unknown,
) => Promise<unknown>;

let reviewerSessionModule: { startReviewerSession?: StartReviewerSession } = {};

try {
  reviewerSessionModule =
    (await import("./reviewer-session.server")) as typeof reviewerSessionModule;
} catch {
  // The first TDD run proves the server-side reviewer session flow does not exist yet.
}

const startReviewerSession = reviewerSessionModule.startReviewerSession;
assert.equal(typeof startReviewerSession, "function");

const clientConfigs: unknown[] = [];
const reviewerSignInCalls: unknown[] = [];
const reviewerResult = await startReviewerSession?.(
  {
    VITE_SUPABASE_URL: "https://project.supabase.co",
    VITE_SUPABASE_ANON_KEY: "public-anon-key",
    SUPABASE_REVIEWER_EMAIL: "judge@example.com",
    SUPABASE_REVIEWER_PASSWORD: "reviewer-password",
  },
  ({ url, anonKey }) => {
    clientConfigs.push({ url, anonKey });
    return {
      signInWithPassword: async (credentials: unknown) => {
        reviewerSignInCalls.push(credentials);
        return {
          data: {
            user: { id: "reviewer" },
            session: { access_token: "access-token", refresh_token: "refresh-token" },
          },
          error: null,
        };
      },
    };
  },
);

assert.deepEqual(reviewerResult, {
  status: "ready",
  tokens: { accessToken: "access-token", refreshToken: "refresh-token" },
});
assert.deepEqual(clientConfigs, [
  { url: "https://project.supabase.co", anonKey: "public-anon-key" },
]);
assert.deepEqual(reviewerSignInCalls, [
  { email: "judge@example.com", password: "reviewer-password" },
]);

let fallbackClientCreated = false;
const notConfiguredResult = await startReviewerSession?.(
  {
    VITE_SUPABASE_URL: "https://project.supabase.co",
    VITE_SUPABASE_ANON_KEY: "public-anon-key",
  },
  () => {
    fallbackClientCreated = true;
    throw new Error("The client must not be created without reviewer credentials.");
  },
);

assert.deepEqual(notConfiguredResult, { status: "not-configured" });
assert.equal(fallbackClientCreated, false);

console.log("Reviewer session setup stays server-side and requires configured credentials");
