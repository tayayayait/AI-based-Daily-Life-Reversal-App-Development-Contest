import assert from "node:assert/strict";
import type { MealPlan, Recipe } from "./types";

let imported: unknown;
try {
  imported = await import("./meal-record");
} catch {
  imported = undefined;
}

assert.ok(imported, "meal record helpers must be available");

const mealRecord = imported as {
  createManualMealRecipe: (id: string, title: string, servings: number) => Recipe;
  entriesForDate: (plans: MealPlan[], date: string) => MealPlan["entries"];
  mergeGeneratedMealPlan: (plans: MealPlan[], generated: MealPlan) => MealPlan[];
  removeMealEntry: (
    plans: MealPlan[],
    date: string,
    slot: "아침" | "점심" | "저녁" | "간식",
  ) => MealPlan[];
  setMealEntry: (
    plans: MealPlan[],
    date: string,
    slot: "아침" | "점심" | "저녁" | "간식",
    recipeId: string,
    source?: "ai" | "manual",
  ) => MealPlan[];
};

const manualRecipe = mealRecord.createManualMealRecipe("manual-1", "Office lunch", 2);
assert.equal(manualRecipe.aiGenerated, false);
assert.equal(manualRecipe.title, "Office lunch");
assert.deepEqual(manualRecipe.ingredients, []);

const manuallyRecorded = mealRecord.setMealEntry([], "2026-08-19", "아침", "manual-1");
assert.equal(manuallyRecorded[0]?.weekStart, "2026-08-17");
assert.deepEqual(mealRecord.entriesForDate(manuallyRecorded, "2026-08-19"), [
  { date: "2026-08-19", slot: "아침", recipeId: "manual-1", source: "manual" },
]);

const updated = mealRecord.setMealEntry(manuallyRecorded, "2026-08-19", "아침", "manual-2");
assert.deepEqual(mealRecord.entriesForDate(updated, "2026-08-19"), [
  { date: "2026-08-19", slot: "아침", recipeId: "manual-2", source: "manual" },
]);
assert.equal(mealRecord.removeMealEntry(updated, "2026-08-19", "아침").length, 0);

const previous: MealPlan[] = [
  {
    weekStart: "2026-08-10",
    status: "저장됨",
    entries: [
      { date: "2026-08-10", slot: "점심", recipeId: "manual-1", source: "manual" },
      { date: "2026-08-10", slot: "저녁", recipeId: "old-ai", source: "ai" },
    ],
  },
];
const generated: MealPlan = {
  weekStart: "2026-08-10",
  status: "초안",
  entries: [
    { date: "2026-08-10", slot: "점심", recipeId: "new-ai-lunch", source: "ai" },
    { date: "2026-08-10", slot: "저녁", recipeId: "new-ai-dinner", source: "ai" },
  ],
};

const merged = mealRecord.mergeGeneratedMealPlan(previous, generated);
assert.deepEqual(merged[0]?.entries, [
  { date: "2026-08-10", slot: "점심", recipeId: "manual-1", source: "manual" },
  { date: "2026-08-10", slot: "저녁", recipeId: "new-ai-dinner", source: "ai" },
]);

console.log("Meal record helpers preserve personal calendar entries");
