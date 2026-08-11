import type { ExpiryState } from "./types";

export const KO_DAY = ["일", "월", "화", "수", "목", "금", "토"];

export function todayISO(): string {
  return toISO(new Date());
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const d = fromISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

export function monthStartOf(iso: string): string {
  const d = fromISO(iso);
  d.setDate(1);
  return toISO(d);
}

export function addMonths(iso: string, amount: number): string {
  const d = fromISO(monthStartOf(iso));
  d.setMonth(d.getMonth() + amount);
  return toISO(d);
}

/** 월요일부터 일요일까지 여섯 줄로 고정된 월간 캘린더 날짜입니다. */
export function monthCalendarDays(iso: string): string[] {
  const firstDay = monthStartOf(iso);
  const start = weekStartOf(firstDay);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

/** 상세서 0장: 날짜 형식 YYYY.MM.DD */
export function formatDate(iso: string | null): string {
  if (!iso) return "날짜 없음";
  return iso.replaceAll("-", ".");
}

export function formatMonthDay(iso: string): string {
  const d = fromISO(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function dayLabel(iso: string): string {
  return KO_DAY[fromISO(iso).getDay()] ?? "";
}

export function daysUntil(iso: string | null, base = todayISO()): number | null {
  if (!iso) return null;
  const diff = fromISO(iso).getTime() - fromISO(base).getTime();
  return Math.round(diff / 86400000);
}

/** 상세서 8.4 소비기한 파생 상태 */
export function expiryState(iso: string | null, base = todayISO()): ExpiryState {
  const d = daysUntil(iso, base);
  if (d === null) return "날짜 없음";
  if (d < 0) return "지남";
  if (d === 0) return "오늘까지";
  if (d <= 3) return "임박";
  return "여유";
}

export function expiryText(iso: string | null, base = todayISO()): string {
  const d = daysUntil(iso, base);
  if (d === null) return "날짜 없음";
  if (d < 0) return `${Math.abs(d)}일 지남`;
  if (d === 0) return "오늘까지";
  return `${d}일 남음`;
}

/** 해당 주 월요일 */
export function weekStartOf(iso: string): string {
  const d = fromISO(iso);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return toISO(d);
}

export function weekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function weekRangeLabel(weekStart: string): string {
  return `${formatMonthDay(weekStart)}–${formatMonthDay(addDays(weekStart, 6))}`;
}
