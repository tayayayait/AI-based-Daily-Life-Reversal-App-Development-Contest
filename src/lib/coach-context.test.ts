import assert from "node:assert/strict";
import { buildCoachSystemInstruction } from "./coach-context";
import { defaultProfile, seedInventory, seedRecipes } from "./mock-data";
import type { MealPlan } from "./types";

const plan: MealPlan = {
  weekStart: "2026-08-03",
  entries: [{ date: "2026-08-09", slot: "저녁", recipeId: "kimchi-jjigae" }],
  status: "저장됨",
};

const context = buildCoachSystemInstruction({
  profile: defaultProfile,
  inventory: seedInventory.slice(0, 2),
  plan,
  recipes: seedRecipes,
  useInventory: true,
  usePlan: true,
});

assert.match(context, /두부/);
assert.match(context, /대파/);
assert.match(context, /땅콩/);
assert.match(context, /돼지고기 김치찌개/);
assert.match(context, /보유 재료/);

const profileOnlyContext = buildCoachSystemInstruction({
  profile: defaultProfile,
  inventory: seedInventory.slice(0, 2),
  plan,
  recipes: seedRecipes,
  useInventory: false,
  usePlan: false,
});

assert.doesNotMatch(profileOnlyContext, /두부/);
assert.doesNotMatch(profileOnlyContext, /돼지고기 김치찌개/);
assert.match(profileOnlyContext, /땅콩/);

console.log("coach context includes selected personalization data");
