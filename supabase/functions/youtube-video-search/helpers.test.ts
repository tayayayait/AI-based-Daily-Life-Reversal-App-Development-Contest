import assert from "node:assert/strict";

let helpers: Record<string, unknown> = {};

try {
  helpers = await import("./helpers.ts");
} catch {
  // The first TDD run intentionally reaches this branch before helpers exist.
}

assert.equal(
  typeof helpers.classifyYouTubeFailure,
  "function",
  "YouTube failures should retain rate-limit semantics",
);

const classifyYouTubeFailure = helpers.classifyYouTubeFailure as (
  response: Response,
) => Promise<{ status: number; retryAfterSeconds?: number; reason?: string }>;

const throttled = await classifyYouTubeFailure(
  new Response(
    JSON.stringify({
      error: {
        errors: [{ reason: "rateLimitExceeded" }],
        status: "RESOURCE_EXHAUSTED",
      },
    }),
    { status: 429, headers: { "Retry-After": "120" } },
  ),
);

assert.deepEqual(throttled, {
  status: 429,
  retryAfterSeconds: 120,
  reason: "rateLimitExceeded",
});

const quotaExceeded = await classifyYouTubeFailure(
  new Response(
    JSON.stringify({
      error: {
        errors: [{ reason: "quotaExceeded" }],
        status: "PERMISSION_DENIED",
      },
    }),
    { status: 403 },
  ),
);

assert.deepEqual(quotaExceeded, {
  status: 429,
  retryAfterSeconds: 300,
  reason: "quotaExceeded",
});

const upstreamFailure = await classifyYouTubeFailure(
  new Response("upstream failed", { status: 500 }),
);

assert.deepEqual(upstreamFailure, { status: 502 });

console.log("YouTube rate limits retain their status and retry window");
