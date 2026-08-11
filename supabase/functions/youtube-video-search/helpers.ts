interface YouTubeErrorBody {
  error?: {
    errors?: Array<{ reason?: unknown }>;
  };
}

const quotaReasons = new Set([
  "dailyLimitExceeded",
  "quotaExceeded",
  "rateLimitExceeded",
  "userRateLimitExceeded",
]);

function getRetryAfterSeconds(value: string | null) {
  if (!value) return null;

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds > 0) return Math.ceil(seconds);

  const retryAt = Date.parse(value);
  if (!Number.isFinite(retryAt)) return null;
  return Math.max(1, Math.ceil((retryAt - Date.now()) / 1_000));
}

export async function classifyYouTubeFailure(response: Response) {
  let reason: string | undefined;
  try {
    const body = (await response.json()) as YouTubeErrorBody;
    const candidate = body.error?.errors?.[0]?.reason;
    if (typeof candidate === "string") reason = candidate;
  } catch {
    // Some upstream failures return HTML or an empty body.
  }

  const isRateLimited = response.status === 429 || (reason ? quotaReasons.has(reason) : false);
  if (isRateLimited) {
    return {
      status: 429,
      retryAfterSeconds: getRetryAfterSeconds(response.headers.get("Retry-After")) ?? 300,
      ...(reason ? { reason } : {}),
    };
  }

  return {
    status: 502,
    ...(reason ? { reason } : {}),
  };
}
