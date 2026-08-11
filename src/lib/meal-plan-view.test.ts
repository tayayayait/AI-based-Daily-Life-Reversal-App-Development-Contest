import assert from "node:assert/strict";

let imported: unknown;
try {
  imported = await import("./meal-plan-view");
} catch {
  imported = undefined;
}

assert.ok(imported, "calendar view generation policy must be available");

const mealPlanView = imported as {
  canGenerateMealPlan: (view: "week" | "month") => boolean;
};

assert.equal(
  mealPlanView.canGenerateMealPlan("week"),
  true,
  "AI meal generation is available from the weekly calendar",
);
assert.equal(
  mealPlanView.canGenerateMealPlan("month"),
  false,
  "AI meal generation is disabled from the monthly calendar",
);

console.log("AI meal generation is limited to the weekly calendar");
