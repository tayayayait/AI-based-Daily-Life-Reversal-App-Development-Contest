import assert from "node:assert/strict";
import * as date from "./date";

const calendar = date as unknown as {
  addMonths?: (iso: string, amount: number) => string;
  monthCalendarDays?: (iso: string) => string[];
};

assert.equal(
  typeof calendar.monthCalendarDays,
  "function",
  "month calendar days must be available",
);
assert.equal(
  typeof calendar.addMonths,
  "function",
  "calendar navigation must move by calendar months",
);

if (!calendar.monthCalendarDays || !calendar.addMonths) {
  throw new Error("Calendar date helpers are unavailable");
}

const august = calendar.monthCalendarDays("2026-08-10");
assert.equal(august.length, 42, "the calendar keeps a stable six-week grid");
assert.equal(august[0], "2026-07-27", "the grid starts on the Monday before the month");
assert.equal(august[41], "2026-09-06", "the grid ends on the Sunday after the month");
assert.equal(calendar.addMonths("2026-08-10", 1), "2026-09-01");
assert.equal(calendar.addMonths("2026-08-10", -1), "2026-07-01");

console.log("Calendar date helpers are correct");
