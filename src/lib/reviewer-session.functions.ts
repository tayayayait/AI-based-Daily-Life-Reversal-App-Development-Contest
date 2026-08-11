import { createServerFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { createReviewerAuthClient, startReviewerSession } from "./reviewer-session.server";

type CloudflareRequest = Request & {
  runtime?: {
    cloudflare?: {
      env?: Record<string, unknown>;
    };
  };
};

function secretValue(request: Request, name: string): string | undefined {
  const cloudflareValue = (request as CloudflareRequest).runtime?.cloudflare?.env?.[name];
  if (typeof cloudflareValue === "string") return cloudflareValue;
  return process.env[name];
}

function reviewerEnvironment(request: Request): Record<string, string | undefined> {
  return {
    VITE_SUPABASE_URL: import.meta.env["VITE_SUPABASE_URL"],
    VITE_SUPABASE_ANON_KEY: import.meta.env["VITE_SUPABASE_ANON_KEY"],
    SUPABASE_REVIEWER_EMAIL: secretValue(request, "SUPABASE_REVIEWER_EMAIL"),
    SUPABASE_REVIEWER_PASSWORD: secretValue(request, "SUPABASE_REVIEWER_PASSWORD"),
  };
}

export const requestReviewerSession = createServerFn({ method: "POST" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  return startReviewerSession(reviewerEnvironment(getRequest()), createReviewerAuthClient);
});
