import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell, PageHeader } from "@/components/AppShell";
import {
  AiLabel,
  Badge,
  Banner,
  Btn,
  Card,
  Chip,
  Field,
  Modal,
  inputClass,
  selectClass,
} from "@/components/kit";
import {
  addDays,
  addMonths,
  dayLabel,
  formatMonthDay,
  fromISO,
  monthCalendarDays,
  todayISO,
  weekDays,
  weekRangeLabel,
  weekStartOf,
} from "@/lib/date";
import { canGenerateMealPlan } from "@/lib/meal-plan-view";
import { useStore } from "@/lib/store";
import type { MealEntry, MealSlot } from "@/lib/types";

export const Route = createFileRoute("/meal-plan")({
  validateSearch: z.object({
    date: z.string().optional(),
    view: z.enum(["week", "month"]).optional(),
    week: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "식단 캘린더 | 스마트 냉장고 레시피 코치" },
      {
        name: "description",
        content: "AI 식단 추천과 직접 기록한 식단을 주간·월간 캘린더에서 함께 관리하세요.",
      },
      { property: "og:title", content: "식단 캘린더" },
      {
        property: "og:description",
        content: "보유 재료 중심 AI 식단과 개인 식단 기록을 날짜별로 관리하세요.",
      },
    ],
  }),
  component: MealPlanPage,
});

const slots: MealSlot[] = ["아침", "점심", "저녁", "간식"];

function sortMealEntries(entries: readonly MealEntry[]): MealEntry[] {
  return [...entries].sort((left, right) => slots.indexOf(left.slot) - slots.indexOf(right.slot));
}

function isInSameMonth(date: string, anchorDate: string): boolean {
  return date.slice(0, 7) === anchorDate.slice(0, 7);
}

function monthTitle(date: string): string {
  const value = fromISO(date);
  return `${value.getFullYear()}년 ${value.getMonth() + 1}월`;
}

function MealPlanPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const {
    plans,
    planFor,
    generatePlan,
    savePlan,
    removeMeal,
    setMeal,
    addManualMeal,
    recipes,
    profile,
    missingFor,
    shoppingNeedsForPlan,
    addShopping,
  } = useStore();
  const view = search.view ?? "week";
  const canGenerate = canGenerateMealPlan(view);
  const anchorDate = search.date ?? search.week ?? todayISO();
  const week = weekStartOf(anchorDate);
  const plan = planFor(week);
  const periodDates = view === "week" ? weekDays(week) : monthCalendarDays(anchorDate);
  const periodLabel = view === "week" ? weekRangeLabel(week) : monthTitle(anchorDate);
  const [selected, setSelected] = useState<MealSlot[]>(profile.meals);
  const [selectedDate, setSelectedDate] = useState(anchorDate);
  const [conditionOpen, setConditionOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSlot, setEditorSlot] = useState<MealSlot>("아침");
  const [draftRecipeId, setDraftRecipeId] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [people, setPeople] = useState(profile.people);
  const [maxCook, setMaxCook] = useState<number>(profile.maxCookMinutes || 0);
  const [budget, setBudget] = useState("");
  const [generating, setGenerating] = useState(false);

  const recipesById = useMemo(
    () => new Map(recipes.map((recipe) => [recipe.id, recipe])),
    [recipes],
  );
  const entriesByDate = useMemo(() => {
    const entries = new Map<string, MealEntry[]>();
    for (const planItem of plans) {
      for (const entry of planItem.entries) {
        const dateEntries = entries.get(entry.date) ?? [];
        dateEntries.push(entry);
        entries.set(entry.date, dateEntries);
      }
    }
    return entries;
  }, [plans]);
  const selectedEntries = sortMealEntries(entriesByDate.get(selectedDate) ?? []);
  const missingAll = plan ? shoppingNeedsForPlan(week) : [];

  const updateSearch = (date: string, nextView = view) => {
    navigate({ search: { date, view: nextView } });
  };

  const goPeriod = (offset: number) => {
    const nextDate =
      view === "week" ? addDays(anchorDate, offset * 7) : addMonths(anchorDate, offset);
    setSelectedDate(nextDate);
    updateSearch(nextDate);
  };

  const goToday = () => {
    const today = todayISO();
    setSelectedDate(today);
    updateSearch(today);
  };

  const selectDate = (date: string) => {
    setSelectedDate(date);
  };

  const openEditor = (slot: MealSlot, date = selectedDate) => {
    const entry = (entriesByDate.get(date) ?? []).find((item) => item.slot === slot);
    setSelectedDate(date);
    setEditorSlot(slot);
    setDraftRecipeId(entry?.recipeId ?? recipes[0]?.id ?? "");
    setManualTitle("");
    setEditorOpen(true);
  };

  const saveMealRecord = () => {
    const title = manualTitle.trim();
    if (title) {
      addManualMeal(selectedDate, editorSlot, title);
      toast.success(`${editorSlot} 식단을 직접 기록했어요.`);
      setEditorOpen(false);
      return;
    }
    if (!draftRecipeId) {
      toast.error("저장할 레시피를 선택하거나 메뉴 이름을 직접 입력해 주세요.");
      return;
    }
    setMeal(selectedDate, editorSlot, draftRecipeId);
    toast.success(`${editorSlot} 식단을 저장했어요.`);
    setEditorOpen(false);
  };

  const deleteMealRecord = (slot: MealSlot) => {
    removeMeal(selectedDate, slot);
    toast.success(`${slot} 식단 기록을 삭제했어요.`);
    setEditorOpen(false);
  };

  const runGeneration = async () => {
    if (!canGenerate) {
      toast.info("AI 식단 만들기는 주간 보기에서만 사용할 수 있어요.");
      return;
    }
    if (selected.length === 0) {
      toast.error("포함할 끼니를 한 개 이상 선택해 주세요.");
      return;
    }

    setGenerating(true);
    try {
      const result = await generatePlan(week, selected, {
        people,
        maxCookMinutes: maxCook,
        budget: budget.trim() ? Number(budget) : null,
      });
      toast.success(
        `AI가 ${result.recipeCount}개 메뉴를 캘린더에 등록했어요${
          result.shoppingNeeds.length > 0
            ? `. 추가 구매 ${result.shoppingNeeds.length}종을 확인해 주세요.`
            : "."
        }`,
      );
    } catch (error) {
      console.warn("Gemini 식단 생성 실패:", error);
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      toast.error(
        message.startsWith("Gemini") ||
          message.includes("알레르기") ||
          message.includes("추가 구매")
          ? message
          : "AI 식단을 만들지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell title="식단 캘린더" wide>
      <PageHeader
        title="식단 캘린더"
        description={<span className="tnum">{periodLabel}</span>}
        actions={
          <>
            <Btn variant="secondary" size="sm" onClick={() => goPeriod(-1)}>
              <ChevronLeft size={18} aria-hidden />
              {view === "week" ? "이전 주" : "이전 달"}
            </Btn>
            <Btn variant="secondary" size="sm" onClick={goToday}>
              오늘
            </Btn>
            <Btn variant="secondary" size="sm" onClick={() => goPeriod(1)}>
              {view === "week" ? "다음 주" : "다음 달"}
              <ChevronRight size={18} aria-hidden />
            </Btn>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Chip active={view === "week"} onClick={() => updateSearch(anchorDate, "week")}>
          주간
        </Chip>
        <Chip active={view === "month"} onClick={() => updateSearch(anchorDate, "month")}>
          월간
        </Chip>
        <span className="text-caption text-muted-foreground ml-1">
          날짜를 선택하면 아침·점심·저녁·간식 기록을 관리할 수 있어요.
        </span>
      </div>

      <Card className="mb-4 flex flex-wrap items-center gap-3">
        <span className="text-label">AI가 만들 끼니</span>
        {slots.map((slot) => (
          <label key={slot} className="text-label flex items-center gap-2">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={selected.includes(slot)}
              onChange={(event) =>
                setSelected((previous) =>
                  event.target.checked
                    ? [...previous, slot]
                    : previous.filter((selectedSlot) => selectedSlot !== slot),
                )
              }
            />
            {slot}
          </label>
        ))}
        <span className="text-caption text-muted-foreground">
          {people}인 기준 · 최대 조리 {maxCook || "제한 없음"}분 · 알레르기{" "}
          {profile.allergies.join(", ") || "없음"}
        </span>
        <span className="ml-auto flex flex-wrap gap-2">
          <Btn variant="secondary" size="sm" onClick={() => setConditionOpen(true)}>
            <Settings2 size={16} aria-hidden />
            조건 설정
          </Btn>
          <Btn
            disabled={generating || !canGenerate}
            title={canGenerate ? undefined : "AI 식단 만들기는 주간 보기에서만 사용할 수 있어요."}
            onClick={() => void runGeneration()}
          >
            {generating ? (
              <Loader2 size={18} className="animate-spin" aria-hidden />
            ) : (
              <RefreshCw size={18} aria-hidden />
            )}
            {generating ? "AI 식단 만드는 중" : "AI 식단 만들기"}
          </Btn>
          {plan?.status === "초안" && (
            <Btn
              variant="secondary"
              onClick={() => {
                savePlan(week);
                toast.success("이번 주 식단을 저장했어요.");
              }}
            >
              이번 주 저장
            </Btn>
          )}
        </span>
        {!canGenerate && (
          <span className="text-caption text-muted-foreground basis-full">
            AI 식단 만들기는 주간 보기에서만 사용할 수 있어요.
          </span>
        )}
      </Card>

      {generating && (
        <div className="mb-4">
          <Banner tone="info" title="AI가 냉장고 재료와 식단 기록을 확인하고 있어요">
            직접 기록한 식단은 그대로 유지하고, 비어 있는 끼니에만 새로운 AI 메뉴를 등록합니다.
          </Banner>
        </div>
      )}

      {plan && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={plan.status === "저장됨" ? "success" : "warning"}>{plan.status}</Badge>
          <AiLabel>AI 추천과 내 기록</AiLabel>
          <Link to="/shopping-list" className="text-primary-strong text-label ml-auto">
            장보기 목록 보기
          </Link>
        </div>
      )}

      {missingAll.length > 0 && (
        <div className="mb-4">
          <Banner
            tone="info"
            title={`이번 주 추가 구매 재료 ${missingAll.length}종을 장보기 목록에 추가할까요?`}
            action={
              <Btn
                size="sm"
                onClick={() => {
                  const added = addShopping(
                    missingAll.map((item) => ({
                      name: item.name,
                      quantity: item.quantity,
                      unit: item.unit,
                      category: item.category,
                      sources: item.sources,
                    })),
                  );
                  toast.success(`${added}개 항목을 장보기 목록에 담았어요.`);
                }}
              >
                장보기에 담기
              </Btn>
            }
          >
            {missingAll.map((item) => `${item.name} ${item.quantity}${item.unit}`).join(", ")}
          </Banner>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="border-border border-b px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarDays size={20} className="text-primary-strong" aria-hidden />
            <h2 className="text-[18px]">{view === "week" ? "이번 주 식단" : "월간 식단 기록"}</h2>
            <span className="text-caption text-muted-foreground">
              표시된 메뉴를 눌러 바로 수정할 수 있어요.
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="border-border grid grid-cols-7 border-b bg-muted/55">
              {["월", "화", "수", "목", "금", "토", "일"].map((day) => (
                <span
                  key={day}
                  className="text-caption text-muted-foreground px-3 py-2 font-semibold"
                >
                  {day}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {periodDates.map((date) => {
                const entries = sortMealEntries(entriesByDate.get(date) ?? []);
                const visibleEntries = view === "month" ? entries.slice(0, 2) : entries;
                const hiddenEntries = entries.length - visibleEntries.length;
                const currentMonth = view === "week" || isInSameMonth(date, anchorDate);
                const selectedDay = date === selectedDate;
                const isToday = date === todayISO();

                return (
                  <article
                    key={date}
                    className={`border-border min-h-35 border-r border-b p-2 last:border-r-0 ${
                      currentMonth ? "bg-surface" : "bg-muted/35"
                    } ${selectedDay ? "bg-primary-softer/70" : ""}`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        aria-pressed={selectedDay}
                        onClick={() => selectDate(date)}
                        className={`grid h-7 min-w-7 place-items-center rounded-full px-1 text-[13px] font-semibold transition-colors ${
                          isToday
                            ? "bg-primary text-primary-foreground"
                            : selectedDay
                              ? "bg-primary/15 text-primary-strong"
                              : currentMonth
                                ? "hover:bg-muted"
                                : "text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        {fromISO(date).getDate()}
                      </button>
                      {entries.length > 0 && (
                        <span className="text-micro text-muted-foreground">{entries.length}/4</span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      {visibleEntries.map((entry) => {
                        const recipe = recipesById.get(entry.recipeId);
                        if (!recipe) return null;
                        return (
                          <button
                            key={`${entry.date}-${entry.slot}`}
                            type="button"
                            onClick={() => openEditor(entry.slot, date)}
                            className={`flex min-w-0 items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-1 text-left text-[12px] transition-colors hover:brightness-95 ${
                              entry.source === "ai"
                                ? "bg-info-bg text-info"
                                : "bg-primary-softer text-primary-strong"
                            }`}
                            title={`${entry.slot}: ${recipe.title}`}
                          >
                            <span className="shrink-0 font-semibold">{entry.slot.slice(0, 1)}</span>
                            <span className="min-w-0 truncate">{recipe.title}</span>
                          </button>
                        );
                      })}
                      {hiddenEntries > 0 && (
                        <button
                          type="button"
                          onClick={() => selectDate(date)}
                          className="text-primary-strong text-caption self-start px-1 font-semibold hover:underline"
                        >
                          +{hiddenEntries}개 더 보기
                        </button>
                      )}
                      {view === "week" && entries.length === 0 && (
                        <button
                          type="button"
                          onClick={() => openEditor("아침", date)}
                          className="text-caption text-muted-foreground rounded-[var(--radius-sm)] border border-dashed border-border px-1.5 py-1 text-left hover:bg-muted"
                        >
                          + 식단 추가
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-label text-primary-strong">선택한 날짜</p>
              <h2 className="mt-1 text-[20px]">
                {formatMonthDay(selectedDate)} ({dayLabel(selectedDate)})
              </h2>
            </div>
            {selectedDate === todayISO() && <Badge tone="success">오늘</Badge>}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {slots.map((slot) => {
              const entry = selectedEntries.find((item) => item.slot === slot);
              const recipe = entry ? recipesById.get(entry.recipeId) : undefined;
              const missing = recipe ? missingFor(recipe) : [];

              return (
                <section
                  key={slot}
                  className="border-border min-w-0 rounded-[var(--radius-md)] border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-caption text-muted-foreground">{slot}</span>
                    {entry && (
                      <Badge tone={entry.source === "ai" ? "info" : "success"}>
                        {entry.source === "ai" ? "AI" : "직접 기록"}
                      </Badge>
                    )}
                  </div>
                  {recipe ? (
                    <>
                      <Link
                        to="/recipes/$recipeId"
                        params={{ recipeId: recipe.id }}
                        className="mt-1 block truncate text-[15px] font-semibold hover:underline"
                        title={recipe.title}
                      >
                        {recipe.title}
                      </Link>
                      <p className="text-caption text-muted-foreground mt-1 tnum">
                        {recipe.minutes > 0 ? `${recipe.minutes}분` : "시간 미정"} · 부족 재료{" "}
                        {missing.length}개
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        <Btn size="sm" variant="ghost" onClick={() => openEditor(slot)}>
                          <Pencil size={15} aria-hidden />
                          수정
                        </Btn>
                        <Btn size="sm" variant="ghost" onClick={() => deleteMealRecord(slot)}>
                          <Trash2 size={15} aria-hidden />
                          삭제
                        </Btn>
                      </div>
                    </>
                  ) : (
                    <Btn
                      size="sm"
                      variant="secondary"
                      className="mt-3"
                      onClick={() => openEditor(slot)}
                    >
                      <Plus size={16} aria-hidden />
                      식단 추가
                    </Btn>
                  )}
                </section>
              );
            })}
          </div>
        </Card>

        <Card className="bg-primary-softer/55">
          <UtensilsCrossed size={22} className="text-primary-strong" aria-hidden />
          <h2 className="mt-2 text-[18px]">기록을 중심으로 관리하세요</h2>
          <p className="text-muted-foreground mt-2 text-[14px] leading-6">
            직접 기록한 메뉴는 AI 식단을 다시 생성해도 유지됩니다. 달력의 메뉴를 눌러 저장된
            레시피로 바꾸거나 메뉴 이름을 직접 입력할 수 있어요.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="info">AI 자동 등록</Badge>
            <Badge tone="success">개인 기록 보존</Badge>
          </div>
        </Card>
      </div>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={`${formatMonthDay(selectedDate)} ${editorSlot} 식단 관리`}
        footer={
          <>
            {selectedEntries.some((entry) => entry.slot === editorSlot) && (
              <Btn variant="danger" onClick={() => deleteMealRecord(editorSlot)}>
                <Trash2 size={16} aria-hidden />
                삭제
              </Btn>
            )}
            <Btn variant="secondary" onClick={() => setEditorOpen(false)}>
              취소
            </Btn>
            <Btn onClick={saveMealRecord}>저장</Btn>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <Field label="저장된 레시피에서 선택">
            <select
              className={selectClass}
              value={draftRecipeId}
              onChange={(event) => {
                setDraftRecipeId(event.target.value);
                if (event.target.value) setManualTitle("");
              }}
            >
              <option value="">레시피를 선택해 주세요</option>
              {recipes.map((recipe) => (
                <option key={recipe.id} value={recipe.id}>
                  {recipe.title}
                </option>
              ))}
            </select>
          </Field>
          <div className="border-border border-t" />
          <Field label="또는 메뉴 이름 직접 기록" hint="예: 외식, 도시락, 남은 음식">
            <input
              className={inputClass}
              value={manualTitle}
              placeholder="메뉴 이름을 입력해 주세요"
              onChange={(event) => {
                setManualTitle(event.target.value);
                if (event.target.value) setDraftRecipeId("");
              }}
            />
          </Field>
          <Banner tone="info" title="개인 기록은 안전하게 보관돼요">
            직접 추가하거나 수정한 끼니는 AI 식단을 다시 만들어도 해당 날짜에 남아 있습니다.
          </Banner>
        </div>
      </Modal>

      <Modal
        open={conditionOpen}
        onClose={() => setConditionOpen(false)}
        title="AI 식단 생성 조건 설정"
        footer={
          <>
            <Btn variant="secondary" onClick={() => setConditionOpen(false)}>
              취소
            </Btn>
            <Btn
              disabled={!canGenerate || generating}
              onClick={() => {
                setConditionOpen(false);
                void runGeneration();
              }}
            >
              조건 적용 후 생성
            </Btn>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="기본 식사 인원" required>
            <input
              type="number"
              min={1}
              max={12}
              className={`${inputClass} tnum`}
              value={people}
              onChange={(event) => setPeople(Number(event.target.value))}
            />
          </Field>

          <Field label="1회 최대 조리 시간">
            <select
              className={selectClass}
              value={maxCook}
              onChange={(event) => setMaxCook(Number(event.target.value))}
            >
              <option value={15}>15분 이내</option>
              <option value={30}>30분 이내</option>
              <option value={45}>45분 이내</option>
              <option value={0}>제한 없음</option>
            </select>
          </Field>

          <Field label="1주 예산 (원)" hint="선택 사항입니다. 예산 범위 안에서 식단을 구성해요.">
            <input
              type="number"
              placeholder="예: 100000"
              className={`${inputClass} tnum`}
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
            />
          </Field>

          <Banner tone="info" title="알레르기와 제외 조건">
            프로필에 설정된 알레르기({profile.allergies.join(", ") || "없음"})와 제외 재료는
            자동으로 반영됩니다.
          </Banner>
        </div>
      </Modal>
    </AppShell>
  );
}
