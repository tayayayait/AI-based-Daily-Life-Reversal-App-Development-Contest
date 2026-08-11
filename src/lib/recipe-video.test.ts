import assert from "node:assert/strict";
import * as recipeVideo from "./recipe-video.ts";

const { getRecipeEmbedUrl, getRecipeVideoSearch } = recipeVideo;

const video = getRecipeVideoSearch("  돼지고기   김치찌개  ");

assert.equal(video.query, "돼지고기 김치찌개 레시피");
assert.equal(
  video.searchUrl,
  "https://www.youtube.com/results?search_query=%EB%8F%BC%EC%A7%80%EA%B3%A0%EA%B8%B0+%EA%B9%80%EC%B9%98%EC%B0%8C%EA%B0%9C+%EB%A0%88%EC%8B%9C%ED%94%BC",
);
assert.equal(
  getRecipeEmbedUrl("0tiuhim4OCs"),
  "https://www.youtube-nocookie.com/embed/0tiuhim4OCs?rel=0",
);
assert.equal(
  getRecipeEmbedUrl("0tiuhim4OCs", { autoplay: true }),
  "https://www.youtube-nocookie.com/embed/0tiuhim4OCs?autoplay=1&rel=0",
);

assert.equal(
  typeof recipeVideo.createRecipeVideoFinder,
  "function",
  "recipe video requests should be managed by a reusable finder",
);

function createMemoryStorage() {
  const values = new Map<string, string>();

  return {
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
    removeItem(key: string) {
      values.delete(key);
    },
  };
}

const storage = createMemoryStorage();
const clock = { now: 1_000 };
const throttledCalls: string[] = [];
const throttledFinder = recipeVideo.createRecipeVideoFinder({
  getStorage: () => storage,
  now: () => clock.now,
  invoke: async (recipeTitle: string) => {
    throttledCalls.push(recipeTitle);
    throw Object.assign(new Error("rate limited"), {
      status: 429,
      retryAfterMs: 120_000,
    });
  },
});

const throttledResults = await Promise.all([
  throttledFinder("된장찌개"),
  throttledFinder("김치찌개"),
  throttledFinder("카레"),
]);

assert.deepEqual(throttledCalls, ["된장찌개"]);
assert.deepEqual(
  throttledResults.map((result) => result.video),
  [null, null, null],
);

const callsDuringPersistedCooldown: string[] = [];
const finderDuringPersistedCooldown = recipeVideo.createRecipeVideoFinder({
  getStorage: () => storage,
  now: () => clock.now,
  invoke: async (recipeTitle: string) => {
    callsDuringPersistedCooldown.push(recipeTitle);
    throw new Error("should not be called during cooldown");
  },
});

await finderDuringPersistedCooldown("비빔밥");
assert.deepEqual(callsDuringPersistedCooldown, []);

clock.now = 200_000;
const cachedVideo = {
  query: "달걀볶음밥 레시피",
  searchUrl:
    "https://www.youtube.com/results?search_query=%EB%8B%AC%EA%B1%80%EB%B3%B6%EC%9D%8C%EB%B0%A5+%EB%A0%88%EC%8B%9C%ED%94%BC",
  video: {
    id: "video-id",
    title: "달걀볶음밥 만들기",
    channelTitle: "테스트 채널",
    thumbnailUrl: "https://i.ytimg.com/vi/video-id/hqdefault.jpg",
    watchUrl: "https://www.youtube.com/watch?v=video-id",
  },
};
let initialCalls = 0;
const initialFinder = recipeVideo.createRecipeVideoFinder({
  getStorage: () => storage,
  now: () => clock.now,
  invoke: async () => {
    initialCalls += 1;
    return cachedVideo;
  },
});

assert.deepEqual(await initialFinder("달걀볶음밥"), cachedVideo);
assert.equal(initialCalls, 1);

let callsAfterReload = 0;
const finderAfterReload = recipeVideo.createRecipeVideoFinder({
  getStorage: () => storage,
  now: () => clock.now,
  invoke: async () => {
    callsAfterReload += 1;
    throw new Error("stored result should be reused");
  },
});

assert.deepEqual(await finderAfterReload("  달걀볶음밥  "), cachedVideo);
assert.equal(callsAfterReload, 0);

let callsWithoutStorage = 0;
const finderWithoutStorage = recipeVideo.createRecipeVideoFinder({
  getStorage: () => ({
    getItem() {
      throw new Error("storage blocked");
    },
    setItem() {
      throw new Error("storage blocked");
    },
    removeItem() {
      throw new Error("storage blocked");
    },
  }),
  invoke: async () => {
    callsWithoutStorage += 1;
    return cachedVideo;
  },
});

assert.deepEqual(await finderWithoutStorage("달걀볶음밥"), cachedVideo);
assert.equal(callsWithoutStorage, 1);

console.log("recipe video search is derived from the recipe title");
