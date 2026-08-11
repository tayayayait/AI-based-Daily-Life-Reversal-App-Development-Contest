import assert from "node:assert/strict";
import test from "node:test";

import { createIngredientCatalog } from "./ingredient-catalog.ts";

let requestModule = {};
try {
  requestModule = await import("./ingredient-image-request.ts");
} catch {
  // RED 단계에서는 구현 파일이 아직 없습니다.
}

test("이미지가 없는 재료를 정규화된 검수 요청으로 만든다", () => {
  assert.equal(typeof requestModule.buildMissingIngredientImageRequest, "function");

  const catalog = createIngredientCatalog([]);
  const request = requestModule.buildMissingIngredientImageRequest(
    catalog,
    "user-1",
    " 냉동 두릅 2단 ",
    "채소",
  );

  assert.deepEqual(request, {
    userId: "user-1",
    displayName: "냉동 두릅 2단",
    normalizedName: "두릅",
    category: "채소",
  });
});

test("승인 이미지가 이미 있는 재료는 검수 요청을 만들지 않는다", () => {
  const catalog = createIngredientCatalog([
    {
      key: "egg",
      displayName: "달걀",
      category: "달걀",
      emoji: "🥚",
      imageUrl: "/ingredients/egg.webp",
      aliases: ["계란"],
      attribution: null,
    },
  ]);

  assert.equal(
    requestModule.buildMissingIngredientImageRequest(catalog, "user-1", "계란 2개", "달걀"),
    null,
  );
});

test("검수 요청을 사용자 식별자와 정규화 이름으로 저장한다", async () => {
  assert.equal(typeof requestModule.createIngredientImageRequestRepository, "function");

  const calls = [];
  const repository = requestModule.createIngredientImageRequestRepository({
    from: (table) => {
      calls.push({ method: "from", payload: table });
      return {
        upsert: async (payload, options) => {
          calls.push({ method: "upsert", payload, options });
          return { error: null };
        },
      };
    },
  });

  const result = await repository.queue({
    userId: "user-1",
    displayName: "냉동 두릅 2단",
    normalizedName: "두릅",
    category: "채소",
  });

  assert.equal(result, "queued");
  assert.deepEqual(calls, [
    { method: "from", payload: "ingredient_image_requests" },
    {
      method: "upsert",
      payload: {
        user_id: "user-1",
        display_name: "냉동 두릅 2단",
        normalized_name: "두릅",
        category: "채소",
      },
      options: {
        onConflict: "user_id,normalized_name",
        ignoreDuplicates: true,
      },
    },
  ]);
});

test("같은 사용자가 같은 재료를 다시 요청하면 중복을 정상 처리한다", async () => {
  const repository = requestModule.createIngredientImageRequestRepository({
    from: () => ({
      upsert: async () => ({
        error: { code: "23505", message: "duplicate key value violates unique constraint" },
      }),
    }),
  });

  const result = await repository.queue({
    userId: "user-1",
    displayName: "두릅",
    normalizedName: "두릅",
    category: "채소",
  });

  assert.equal(result, "duplicate");
});

test("이미지가 없을 때만 저장소에 검수 요청을 전달한다", async () => {
  assert.equal(typeof requestModule.queueMissingIngredientImage, "function");

  const queued = [];
  const result = await requestModule.queueMissingIngredientImage(
    createIngredientCatalog([]),
    { queue: async (request) => queued.push(request) && "queued" },
    "user-1",
    "참나물 1봉",
    "채소",
  );

  assert.equal(result, "queued");
  assert.deepEqual(queued, [
    {
      userId: "user-1",
      displayName: "참나물 1봉",
      normalizedName: "참나물",
      category: "채소",
    },
  ]);
});

test("대기열 테이블이 아직 배포되지 않았으면 한 번만 확인하고 추가 요청을 멈춘다", async () => {
  let insertCalls = 0;
  const repository = requestModule.createIngredientImageRequestRepository({
    from: () => ({
      upsert: async () => {
        insertCalls += 1;
        return {
          error: {
            code: "PGRST205",
            message: "Could not find the table in the schema cache",
          },
        };
      },
    }),
  });

  const requests = ["두릅", "참나물", "머위"].map((displayName) => ({
    userId: "user-1",
    displayName,
    normalizedName: displayName,
    category: "채소",
  }));
  const results = await Promise.all(requests.map((request) => repository.queue(request)));

  assert.equal(insertCalls, 1);
  assert.deepEqual(results, ["unavailable", "unavailable", "unavailable"]);
});

test("검수 요청은 중복 충돌을 무시하는 upsert로 보내 브라우저 409를 만들지 않는다", async () => {
  const calls = [];
  const repository = requestModule.createIngredientImageRequestRepository({
    from: (table) => ({
      upsert: async (payload, options) => {
        calls.push({ table, payload, options });
        return { error: null };
      },
    }),
  });

  const result = await repository.queue({
    userId: "user-1",
    displayName: "두릅",
    normalizedName: "두릅",
    category: "채소",
  });

  assert.equal(result, "queued");
  assert.deepEqual(calls, [
    {
      table: "ingredient_image_requests",
      payload: {
        user_id: "user-1",
        display_name: "두릅",
        normalized_name: "두릅",
        category: "채소",
      },
      options: {
        onConflict: "user_id,normalized_name",
        ignoreDuplicates: true,
      },
    },
  ]);
});

test("충돌 키 조회 권한 마이그레이션 전에는 기존 insert로 안전하게 대체한다", async () => {
  const calls = [];
  const repository = requestModule.createIngredientImageRequestRepository({
    from: () => ({
      upsert: async () => {
        calls.push("upsert");
        return { error: { code: "42501", message: "permission denied" } };
      },
      insert: async () => {
        calls.push("insert");
        return { error: null };
      },
    }),
  });

  const result = await repository.queue({
    userId: "user-1",
    displayName: "참나물",
    normalizedName: "참나물",
    category: "채소",
  });

  assert.equal(result, "queued");
  assert.deepEqual(calls, ["upsert", "insert"]);
});
