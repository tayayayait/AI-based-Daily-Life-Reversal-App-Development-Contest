import assert from "node:assert/strict";
import { hydrateUserState, serializeUserState } from "./app-state";
import { createUserStateRepository } from "./user-state-repository";

const fallback = {
  profile: { nickname: "새 사용자", people: 1, allergies: [] as string[] },
  inventory: [],
  scanJobs: [],
  plans: [],
  generatedRecipes: [],
  shopping: [],
  notifications: [],
  recommendedRecipeIds: [],
};

const currentState = {
  ...fallback,
  profile: { ...fallback.profile, allergies: ["땅콩"] },
  inventory: [{ id: "inv_1", name: "우유" }],
  shopping: [{ id: "shop_1", name: "식빵" }],
  chat: [{ id: "legacy-chat", text: "이 값은 별도 채팅 테이블에 저장됩니다." }],
  loggedIn: true,
};

assert.deepEqual(serializeUserState(currentState), {
  profile: fallback.profile,
  inventory: currentState.inventory,
  scanJobs: [],
  plans: [],
  generatedRecipes: [],
  shopping: currentState.shopping,
  notifications: [],
  recommendedRecipeIds: [],
});

assert.deepEqual(
  hydrateUserState(
    {
      profile: { nickname: "지현", allergies: ["땅콩"] },
      inventory: [{ id: "inv_2", name: "토마토" }],
      shopping: "잘못된 값",
    },
    fallback,
  ),
  {
    ...fallback,
    profile: { nickname: "지현", people: 1, allergies: [] },
    inventory: [{ id: "inv_2", name: "토마토" }],
  },
);

console.log("user app state is safely serialized for Supabase storage");

const calls: Array<{ method: string; payload?: unknown }> = [];
const repository = createUserStateRepository({
  from: () => ({
    select: (columns: string) => {
      calls.push({ method: "select", payload: columns });
      return {
        eq: async () => ({ data: { state: { inventory: [{ id: "inv_3" }] } }, error: null }),
      };
    },
    upsert: async (payload: unknown) => {
      calls.push({ method: "upsert", payload });
      return { error: null };
    },
  }),
});

assert.deepEqual(await repository.load("user-1"), { inventory: [{ id: "inv_3" }] });
await repository.save("user-1", { inventory: [] });
assert.deepEqual(calls, [
  { method: "select", payload: "state" },
  {
    method: "upsert",
    payload: { user_id: "user-1", state: { inventory: [] } },
  },
]);
