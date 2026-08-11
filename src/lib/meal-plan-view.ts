export type MealPlanCalendarView = "week" | "month";

export function canGenerateMealPlan(view: MealPlanCalendarView): boolean {
  return view === "week";
}
