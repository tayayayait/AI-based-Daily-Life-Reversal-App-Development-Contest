import { weekStartOf } from "./date";
import type { MealEntry, MealEntrySource, MealPlan, MealSlot, Recipe } from "./types";

export const mealSlotOrder: MealSlot[] = ["아침", "점심", "저녁", "간식"];

export function entriesForDate(plans: MealPlan[], date: string): MealEntry[] {
  return plans.flatMap((plan) => plan.entries.filter((entry) => entry.date === date));
}

export function setMealEntry(
  plans: MealPlan[],
  date: string,
  slot: MealSlot,
  recipeId: string,
  source: MealEntrySource = "manual",
): MealPlan[] {
  const weekStart = weekStartOf(date);
  const current = plans.find((plan) => plan.weekStart === weekStart) ?? {
    weekStart,
    entries: [],
    status: "초안" as const,
  };
  const entries = [
    ...current.entries.filter((entry) => !(entry.date === date && entry.slot === slot)),
    { date, slot, recipeId, source },
  ];

  return [
    ...plans.filter((plan) => plan.weekStart !== weekStart),
    { ...current, entries, status: "초안" },
  ];
}

export function removeMealEntry(plans: MealPlan[], date: string, slot: MealSlot): MealPlan[] {
  const weekStart = weekStartOf(date);
  const current = plans.find((plan) => plan.weekStart === weekStart);
  if (!current) return plans;

  const entries = current.entries.filter((entry) => !(entry.date === date && entry.slot === slot));
  if (entries.length === 0) return plans.filter((plan) => plan.weekStart !== weekStart);

  return plans.map((plan) =>
    plan.weekStart === weekStart ? { ...plan, entries, status: "초안" } : plan,
  );
}

export function mergeGeneratedMealPlan(plans: MealPlan[], generated: MealPlan): MealPlan[] {
  const previous = plans.find((plan) => plan.weekStart === generated.weekStart);
  const manualEntries = previous?.entries.filter((entry) => entry.source !== "ai") ?? [];
  const manualSlots = new Set(manualEntries.map((entry) => `${entry.date}:${entry.slot}`));
  const aiEntries = generated.entries.filter(
    (entry) => !manualSlots.has(`${entry.date}:${entry.slot}`),
  );

  return [
    ...plans.filter((plan) => plan.weekStart !== generated.weekStart),
    { ...generated, entries: [...manualEntries, ...aiEntries] },
  ];
}

export function createManualMealRecipe(id: string, title: string, servings: number): Recipe {
  return {
    id,
    title: title.trim(),
    minutes: 0,
    servings,
    difficulty: "쉬움",
    aiGenerated: false,
    reason: "직접 기록한 식단",
    ingredients: [],
    steps: [],
    tags: ["직접 기록"],
    allergens: [],
  };
}
