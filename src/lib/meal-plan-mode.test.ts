import assert from "node:assert/strict";

let imported: unknown;
try {
  imported = await import("./meal-plan-mode");
} catch {
  imported = undefined;
}

assert.ok(imported, "meal plan mode helpers must be available");

const mealPlanMode = imported as {
  canGenerateAiMealPlan: (view: "week" | "month") => boolean;
};

assert.equal(mealPlanMode.canGenerateAiMealPlan("week"), true);
assert.equal(mealPlanMode.canGenerateAiMealPlan("month"), false);

console.log("AI meal plan generation is available only in weekly view");
