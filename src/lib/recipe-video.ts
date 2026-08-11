const YOUTUBE_SEARCH_URL = "https://www.youtube.com/results";
const RESULT_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1_000;
const DEFAULT_RATE_LIMIT_MS = 60 * 1_000;
const RESULT_CACHE_PREFIX = "recipe-video:result:v1:";
const RATE_LIMIT_STORAGE_KEY = "recipe-video:rate-limit-until:v1";

export interface RecipeVideoSearch {
  query: string;
  searchUrl: string;
}

export interface RecipeVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  watchUrl: string;
}

export interface RecipeVideoSearchResult extends RecipeVideoSearch {
  video: RecipeVideo | null;
}

interface RecipeVideoStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface RecipeVideoFinderOptions {
  invoke: (recipeTitle: string) => Promise<RecipeVideoSearchResult>;
  getStorage?: () => RecipeVideoStorage | null;
  now?: () => number;
}

interface CachedRecipeVideoResult {
  expiresAt: number;
  result: RecipeVideoSearchResult;
}

export function getRecipeVideoSearch(recipeTitle: string): RecipeVideoSearch {
  const normalizedTitle = recipeTitle.trim().replace(/\s+/g, " ");
  const query = `${normalizedTitle} 레시피`;
  const params = new URLSearchParams({ search_query: query });

  return {
    query,
    searchUrl: `${YOUTUBE_SEARCH_URL}?${params.toString()}`,
  };
}

export function getRecipeEmbedUrl(videoId: string, options: { autoplay?: boolean } = {}) {
  const autoplay = options.autoplay ? "autoplay=1&" : "";
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${autoplay}rel=0`;
}

function isRecipeVideo(value: unknown): value is RecipeVideo {
  if (!value || typeof value !== "object") return false;

  const video = value as Partial<RecipeVideo>;
  return (
    typeof video.id === "string" &&
    typeof video.title === "string" &&
    typeof video.channelTitle === "string" &&
    typeof video.thumbnailUrl === "string" &&
    typeof video.watchUrl === "string"
  );
}

function isRecipeVideoSearchResult(value: unknown): value is RecipeVideoSearchResult {
  if (!value || typeof value !== "object") return false;

  const result = value as Partial<RecipeVideoSearchResult>;
  return (
    typeof result.query === "string" &&
    typeof result.searchUrl === "string" &&
    (result.video === null || isRecipeVideo(result.video))
  );
}

function getCacheKey(recipeTitle: string) {
  return `${RESULT_CACHE_PREFIX}${encodeURIComponent(recipeTitle.toLocaleLowerCase("ko-KR"))}`;
}

function getRateLimitDetails(error: unknown) {
  if (!error || typeof error !== "object") return null;

  const candidate = error as { status?: unknown; retryAfterMs?: unknown };
  if (candidate.status !== 429) return null;

  return {
    retryAfterMs:
      typeof candidate.retryAfterMs === "number" && candidate.retryAfterMs > 0
        ? candidate.retryAfterMs
        : DEFAULT_RATE_LIMIT_MS,
  };
}

export function createRecipeVideoFinder({
  invoke,
  getStorage = () => null,
  now = Date.now,
}: RecipeVideoFinderOptions) {
  const pendingRequests = new Map<string, Promise<RecipeVideoSearchResult>>();
  const memoryCache = new Map<string, CachedRecipeVideoResult>();
  let requestQueue: Promise<void> = Promise.resolve();

  const storage = () => {
    try {
      return getStorage();
    } catch {
      return null;
    }
  };

  const readCachedResult = (normalizedTitle: string) => {
    const cachedInMemory = memoryCache.get(normalizedTitle);
    if (cachedInMemory && cachedInMemory.expiresAt > now()) return cachedInMemory.result;
    if (cachedInMemory) memoryCache.delete(normalizedTitle);

    const persistentStorage = storage();
    if (!persistentStorage) return null;

    const key = getCacheKey(normalizedTitle);
    try {
      const rawValue = persistentStorage.getItem(key);
      if (!rawValue) return null;

      const cached = JSON.parse(rawValue) as Partial<CachedRecipeVideoResult>;
      if (
        typeof cached.expiresAt !== "number" ||
        cached.expiresAt <= now() ||
        !isRecipeVideoSearchResult(cached.result)
      ) {
        persistentStorage.removeItem(key);
        return null;
      }

      const validCachedResult = {
        expiresAt: cached.expiresAt,
        result: cached.result,
      };
      memoryCache.set(normalizedTitle, validCachedResult);
      return validCachedResult.result;
    } catch {
      try {
        persistentStorage.removeItem(key);
      } catch {
        // Ignore storage implementations that reject all access.
      }
      return null;
    }
  };

  const storeResult = (normalizedTitle: string, result: RecipeVideoSearchResult) => {
    const cached = { expiresAt: now() + RESULT_CACHE_TTL_MS, result };
    memoryCache.set(normalizedTitle, cached);

    try {
      storage()?.setItem(getCacheKey(normalizedTitle), JSON.stringify(cached));
    } catch {
      // Storage can be unavailable in privacy modes. The in-memory cache still applies.
    }
  };

  const getRateLimitUntil = () => {
    try {
      const persistentStorage = storage();
      const value = persistentStorage?.getItem(RATE_LIMIT_STORAGE_KEY);
      const rateLimitUntil = value ? Number(value) : 0;
      if (Number.isFinite(rateLimitUntil) && rateLimitUntil > now()) return rateLimitUntil;
      persistentStorage?.removeItem(RATE_LIMIT_STORAGE_KEY);
    } catch {
      // A missing cooldown is safe; the server remains the final authority.
    }
    return 0;
  };

  const setRateLimitUntil = (rateLimitUntil: number) => {
    try {
      storage()?.setItem(RATE_LIMIT_STORAGE_KEY, String(rateLimitUntil));
    } catch {
      // The current request queue still prevents a same-page retry storm.
    }
  };

  return function findManagedRecipeVideo(recipeTitle: string): Promise<RecipeVideoSearchResult> {
    const normalizedTitle = recipeTitle.trim().replace(/\s+/g, " ");
    const cachedResult = readCachedResult(normalizedTitle);
    if (cachedResult) return Promise.resolve(cachedResult);

    const pendingRequest = pendingRequests.get(normalizedTitle);
    if (pendingRequest) return pendingRequest;

    const request = requestQueue.then(async () => {
      const queuedCachedResult = readCachedResult(normalizedTitle);
      if (queuedCachedResult) return queuedCachedResult;
      if (getRateLimitUntil()) {
        return { ...getRecipeVideoSearch(normalizedTitle), video: null };
      }

      try {
        const result = await invoke(normalizedTitle);
        storeResult(normalizedTitle, result);
        return result;
      } catch (error) {
        const rateLimit = getRateLimitDetails(error);
        if (!rateLimit) throw error;

        setRateLimitUntil(now() + rateLimit.retryAfterMs);
        return { ...getRecipeVideoSearch(normalizedTitle), video: null };
      }
    });

    pendingRequests.set(normalizedTitle, request);
    requestQueue = request.then(
      () => undefined,
      () => undefined,
    );
    request.then(
      () => pendingRequests.delete(normalizedTitle),
      () => pendingRequests.delete(normalizedTitle),
    );

    return request;
  };
}

function getBrowserStorage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

async function invokeRecipeVideoSearch(recipeTitle: string) {
  const { supabase } = await import("./supabase");
  const { data, error } = await supabase.functions.invoke<RecipeVideoSearchResult>(
    "youtube-video-search",
    { body: { recipeTitle } },
  );

  if (error) {
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response && context.status === 429) {
      const retryAfterSeconds = Number(context.headers.get("Retry-After"));
      throw Object.assign(new Error("YouTube video search is temporarily rate limited."), {
        status: 429,
        retryAfterMs:
          Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
            ? retryAfterSeconds * 1_000
            : DEFAULT_RATE_LIMIT_MS,
      });
    }
    throw error;
  }
  if (!data) throw new Error("요리 영상 검색 결과가 없습니다.");
  return data;
}

const managedRecipeVideoFinder = createRecipeVideoFinder({
  invoke: invokeRecipeVideoSearch,
  getStorage: getBrowserStorage,
});

export function findRecipeVideo(recipeTitle: string): Promise<RecipeVideoSearchResult> {
  const normalizedTitle = recipeTitle.trim().replace(/\s+/g, " ");
  return managedRecipeVideoFinder(normalizedTitle);
}
