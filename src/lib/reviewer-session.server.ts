import { createClient } from "@supabase/supabase-js";
import {
  reviewerCredentialsFromEnvironment,
  signInForReviewer,
  type AuthSessionTokens,
  type PasswordAuthClient,
} from "./auth-service";

type ReviewerAuthClientFactory = (config: { url: string; anonKey: string }) => PasswordAuthClient;

export type ReviewerSessionResult =
  { status: "not-configured" } | { status: "ready"; tokens: AuthSessionTokens };

export function createReviewerAuthClient({ url, anonKey }: { url: string; anonKey: string }) {
  const client = createClient(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });

  return client.auth as unknown as PasswordAuthClient;
}

function requiredEnvironmentValue(
  environment: Record<string, string | undefined>,
  name: "VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY",
): string {
  const value = environment[name]?.trim();
  if (!value) throw new Error("Supabase 환경 변수가 필요합니다.");
  return value;
}

export async function startReviewerSession(
  environment: Record<string, string | undefined>,
  createAuthClient: ReviewerAuthClientFactory,
): Promise<ReviewerSessionResult> {
  const credentials = reviewerCredentialsFromEnvironment(environment);
  if (!credentials) return { status: "not-configured" };

  const auth = createAuthClient({
    url: requiredEnvironmentValue(environment, "VITE_SUPABASE_URL"),
    anonKey: requiredEnvironmentValue(environment, "VITE_SUPABASE_ANON_KEY"),
  });
  const tokens = await signInForReviewer(auth, credentials.email, credentials.password);

  return { status: "ready", tokens };
}
