import { classifyYouTubeFailure } from "./helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Expose-Headers": "Retry-After",
  "Content-Type": "application/json; charset=utf-8",
};

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1_000;

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
    title?: string;
  };
}

interface RecipeVideo {
  channelTitle: string;
  id: string;
  thumbnailUrl: string;
  title: string;
  watchUrl: string;
}

interface RecipeVideoSearchResult {
  query: string;
  searchUrl: string;
  video: RecipeVideo | null;
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, ...extraHeaders },
  });
}

function getSupabaseSecretKey() {
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (secretKeys) {
    try {
      const parsed = JSON.parse(secretKeys) as Record<string, unknown>;
      if (typeof parsed.default === "string") return parsed.default;
    } catch {
      // Fall through to the legacy key while projects migrate API keys.
    }
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? null;
}

function getCacheConfig() {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = getSupabaseSecretKey();
  return supabaseUrl && secretKey ? { supabaseUrl, secretKey } : null;
}

async function createCacheKey(recipeTitle: string) {
  const bytes = new TextEncoder().encode(recipeTitle.toLocaleLowerCase("ko-KR"));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isRecipeVideo(value: unknown): value is RecipeVideo {
  if (!value || typeof value !== "object") return false;
  const video = value as Partial<RecipeVideo>;
  return (
    typeof video.channelTitle === "string" &&
    typeof video.id === "string" &&
    typeof video.thumbnailUrl === "string" &&
    typeof video.title === "string" &&
    typeof video.watchUrl === "string"
  );
}

async function readCachedResult(cacheKey: string): Promise<RecipeVideoSearchResult | null> {
  const config = getCacheConfig();
  if (!config) return null;

  const cacheUrl = new URL("/rest/v1/recipe_video_cache", config.supabaseUrl);
  cacheUrl.searchParams.set("select", "query,search_url,video");
  cacheUrl.searchParams.set("cache_key", `eq.${cacheKey}`);
  cacheUrl.searchParams.set("expires_at", `gt.${new Date().toISOString()}`);
  cacheUrl.searchParams.set("limit", "1");

  try {
    const response = await fetch(cacheUrl, { headers: { apikey: config.secretKey } });
    if (!response.ok) {
      console.warn("Recipe video cache read failed.", { status: response.status });
      return null;
    }

    const rows = (await response.json()) as Array<{
      query?: unknown;
      search_url?: unknown;
      video?: unknown;
    }>;
    const row = rows[0];
    if (
      !row ||
      typeof row.query !== "string" ||
      typeof row.search_url !== "string" ||
      (row.video !== null && !isRecipeVideo(row.video))
    ) {
      return null;
    }

    return { query: row.query, searchUrl: row.search_url, video: row.video };
  } catch {
    console.warn("Recipe video cache could not be reached.");
    return null;
  }
}

async function storeCachedResult(
  cacheKey: string,
  recipeTitle: string,
  result: RecipeVideoSearchResult,
) {
  const config = getCacheConfig();
  if (!config) return;

  const cacheUrl = new URL("/rest/v1/recipe_video_cache", config.supabaseUrl);
  cacheUrl.searchParams.set("on_conflict", "cache_key");

  try {
    const response = await fetch(cacheUrl, {
      method: "POST",
      headers: {
        apikey: config.secretKey,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        cache_key: cacheKey,
        recipe_title: recipeTitle,
        query: result.query,
        search_url: result.searchUrl,
        video: result.video,
        expires_at: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
        updated_at: new Date().toISOString(),
      }),
    });
    if (!response.ok) {
      console.warn("Recipe video cache write failed.", { status: response.status });
    }
  } catch {
    console.warn("Recipe video cache could not be updated.");
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405);
  }

  const apiKey = Deno.env.get("YOUTUBE_API_KEY");
  if (!apiKey) {
    return json({ error: "YouTube video search is not configured." }, 503);
  }

  let payload: { recipeTitle?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  if (typeof payload.recipeTitle !== "string") {
    return json({ error: "A recipe title is required." }, 400);
  }

  const recipeTitle = payload.recipeTitle.trim().replace(/\s+/g, " ");
  if (!recipeTitle || recipeTitle.length > 120) {
    return json({ error: "Recipe title must be between 1 and 120 characters." }, 400);
  }

  const cacheKey = await createCacheKey(recipeTitle);
  const cachedResult = await readCachedResult(cacheKey);
  if (cachedResult) return json(cachedResult);

  const query = `${recipeTitle} 레시피`;
  const searchUrl = new URL("https://www.youtube.com/results");
  searchUrl.searchParams.set("search_query", query);

  const apiUrl = new URL("https://www.googleapis.com/youtube/v3/search");
  apiUrl.search = new URLSearchParams({
    key: apiKey,
    maxResults: "1",
    order: "relevance",
    part: "snippet",
    q: query,
    regionCode: "KR",
    relevanceLanguage: "ko",
    type: "video",
    videoEmbeddable: "true",
  }).toString();

  let response: Response;
  try {
    response = await fetch(apiUrl);
  } catch {
    return json({ error: "Unable to reach YouTube." }, 502);
  }

  if (!response.ok) {
    const failure = await classifyYouTubeFailure(response);
    console.error("YouTube search request failed.", {
      status: response.status,
      reason: failure.reason ?? "unknown",
    });
    if (failure.status === 429) {
      return json(
        {
          error: "YouTube video search is temporarily rate limited.",
          retryAfterSeconds: failure.retryAfterSeconds,
        },
        429,
        { "Retry-After": String(failure.retryAfterSeconds) },
      );
    }
    return json({ error: "Unable to search YouTube videos." }, failure.status);
  }

  const results = (await response.json()) as { items?: YouTubeSearchItem[] };
  const item = results.items?.find(
    (candidate) => candidate.id?.videoId && candidate.snippet?.title,
  );
  const videoId = item?.id?.videoId;
  const thumbnailUrl =
    item?.snippet?.thumbnails?.high?.url ??
    item?.snippet?.thumbnails?.medium?.url ??
    item?.snippet?.thumbnails?.default?.url;

  const result: RecipeVideoSearchResult = {
    query,
    searchUrl: searchUrl.toString(),
    video:
      videoId && item?.snippet?.title && thumbnailUrl
        ? {
            channelTitle: item.snippet.channelTitle ?? "YouTube",
            id: videoId,
            thumbnailUrl,
            title: item.snippet.title,
            watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
          }
        : null,
  };

  await storeCachedResult(cacheKey, recipeTitle, result);
  return json(result);
});
