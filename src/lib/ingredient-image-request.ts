import type { IngredientCatalog } from "./ingredient-catalog.ts";
import { normalizeIngredientName } from "./ingredient-catalog.ts";
import type { Category } from "./types";

export interface MissingIngredientImageRequest {
  userId: string;
  displayName: string;
  normalizedName: string;
  category: Category;
}

type RequestInsertError = { message: string; code?: string } | null;
type IngredientImageQueueResult = "queued" | "duplicate" | "unavailable";

export interface IngredientImageRequestDatabase {
  from: (table: "ingredient_image_requests") => {
    insert: (payload: {
      user_id: string;
      display_name: string;
      normalized_name: string;
      category: Category;
    }) => Promise<{ error: RequestInsertError }>;
    upsert: (
      payload: {
        user_id: string;
        display_name: string;
        normalized_name: string;
        category: Category;
      },
      options: {
        onConflict: "user_id,normalized_name";
        ignoreDuplicates: true;
      },
    ) => Promise<{ error: RequestInsertError }>;
  };
}

export function buildMissingIngredientImageRequest(
  catalog: IngredientCatalog,
  userId: string,
  name: string,
  category: Category,
): MissingIngredientImageRequest | null {
  const displayName = name.trim();
  const normalizedName = normalizeIngredientName(displayName);

  if (!userId || !displayName || !normalizedName || catalog.lookup(displayName)) return null;

  return { userId, displayName, normalizedName, category };
}

export function createIngredientImageRequestRepository(database: IngredientImageRequestDatabase) {
  let tableAvailability: "unknown" | "available" | "unavailable" = "unknown";
  let pendingRequest: Promise<void> = Promise.resolve();

  const queueOne = async (
    request: MissingIngredientImageRequest,
  ): Promise<IngredientImageQueueResult> => {
    if (tableAvailability === "unavailable") return "unavailable";

    const payload = {
      user_id: request.userId,
      display_name: request.displayName,
      normalized_name: request.normalizedName,
      category: request.category,
    };
    const table = database.from("ingredient_image_requests");
    let { error } = await table.upsert(payload, {
      onConflict: "user_id,normalized_name",
      ignoreDuplicates: true,
    });

    // 충돌 키 SELECT 권한 마이그레이션보다 앱이 먼저 배포돼도 요청 자체는 잃지 않습니다.
    if (error?.code === "42501") {
      ({ error } = await table.insert(payload));
    }

    if (error?.code === "PGRST205" || error?.code === "42P01") {
      tableAvailability = "unavailable";
      return "unavailable";
    }

    tableAvailability = "available";
    if (error?.code === "23505") return "duplicate";
    if (error) throw new Error(error.message);
    return "queued";
  };

  return {
    queue(request: MissingIngredientImageRequest): Promise<IngredientImageQueueResult> {
      const result = pendingRequest.then(() => queueOne(request));
      pendingRequest = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    },
  };
}

interface IngredientImageRequestQueue {
  queue: (request: MissingIngredientImageRequest) => Promise<IngredientImageQueueResult>;
}

export async function queueMissingIngredientImage(
  catalog: IngredientCatalog,
  repository: IngredientImageRequestQueue,
  userId: string,
  name: string,
  category: Category,
): Promise<IngredientImageQueueResult | "skipped"> {
  const request = buildMissingIngredientImageRequest(catalog, userId, name, category);
  return request ? repository.queue(request) : "skipped";
}
