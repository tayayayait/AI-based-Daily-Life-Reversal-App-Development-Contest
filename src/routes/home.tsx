import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  Camera,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  PlusCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import {
  AiLabel,
  Badge,
  Banner,
  Btn,
  Card,
  EmptyState,
  ExpiryBadge,
  IconBtn,
  SectionTitle,
  Stat,
} from "@/components/kit";
import { UrgentIngredientImage } from "@/components/inventory/UrgentIngredientImage";
import { RecipeVideoPreview } from "@/components/recipes/RecipeVideoPreview";
import { isGeminiConfigured } from "@/lib/gemini";
import { useStore } from "@/lib/store";
import { dayLabel, expiryState, expiryText, formatDate, todayISO, addDays, weekStartOf } from "@/lib/date";
import type { Recipe } from "@/lib/types";

export const Route = createFileRoute("/home")({
  head: () => ({
    meta: [
      { title: "오늘의 냉장고 — AI 스마트 냉장고 코치" },
      {
        name: "description",
        content: "소비기한이 임박한 재료와 오늘의 추천 레시피, 이번 주 식단을 한 화면에서 확인하세요.",
      },
      { property: "og:title", content: "오늘의 냉장고 — AI 스마트 냉장고 코치" },
      {
        property: "og:description",
        content: "임박 재료부터 오늘의 추천 레시피까지 10초 안에 확인하는 냉장고 대시보드.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const {
    activeInventory,
    recipes,
    planFor,
    profile,
    missingFor,
    updateItem,
    recommendedRecipeIds,
    setRecommendedRecipeIds,
    generateRecipeSuggestions,
  } = useStore();
  const navigate = useNavigate();
  const today = todayISO();
  const week = weekStartOf(today);
  const plan = planFor(week);
  const [openReason, setOpenReason] = useState<string | null>(null);
  const [isGeneratingRecipes, setIsGeneratingRecipes] = useState(false);

  const grouped = {
    지남: activeInventory.filter((i) => expiryState(i.expiresAt) === "지남"),
    오늘까지: activeInventory.filter((i) => expiryState(i.expiresAt) === "오늘까지"),
    임박: activeInventory.filter((i) => expiryState(i.expiresAt) === "임박"),
    "날짜 없음": activeInventory.filter((i) => expiryState(i.expiresAt) === "날짜 없음"),
  };
  const urgent = [...grouped.지남, ...grouped.오늘까지, ...grouped.임박]
    .sort((a, b) => (a.expiresAt ?? "9999").localeCompare(b.expiresAt ?? "9999"))
    .slice(0, 3);
  const urgentNames = new Set([...grouped.지남, ...grouped.오늘까지, ...grouped.임박].map((i) => i.name));

  const rankedRecipes = [...recipes].sort(
    (a, b) =>
      b.ingredients.filter((g) => urgentNames.has(g.name)).length -
      a.ingredients.filter((g) => urgentNames.has(g.name)).length,
  );
  const pinnedRecipes = recommendedRecipeIds
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is Recipe => r !== undefined);
  const recommended = pinnedRecipes.length === 3 ? pinnedRecipes : rankedRecipes.slice(0, 3);
  const handleRefreshRecipes = async () => {
    if (isGeneratingRecipes) return;
    if (!isGeminiConfigured()) {
      toast.error("AI 레시피 생성이 설정되어 있지 않아요.");
      return;
    }

    setOpenReason(null);
    setIsGeneratingRecipes(true);
    try {
      const newRecipes = await generateRecipeSuggestions(3);
      setRecommendedRecipeIds(newRecipes.map((r) => r.id));
    } catch (error) {
      console.warn("추천 레시피 생성 실패:", error);
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      toast.error(
        message.startsWith("Gemini")
          ? message
          : "새 레시피를 만들지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsGeneratingRecipes(false);
    }
  };

  const noDateRatio = activeInventory.length
    ? grouped["날짜 없음"].length / activeInventory.length
    : 0;

  const heroState = (() => {
    if (activeInventory.length === 0)
      return { msg: "아직 냉장고가 비어 있어요", cta: "첫 사진 등록하기", to: "/scan" as const };
    if (noDateRatio >= 0.5)
      return { msg: "날짜를 모르는 재료가 많아요", cta: "날짜 입력하기", to: "/inventory" as const };
    if (!plan)
      return {
        msg: "보유 재료로 이번 주 식단을 만들어 보세요",
        cta: "식단 만들기",
        to: "/meal-plan" as const,
      };
    return null;
  })();

  const previewDays = [0, 1, 2].map((d) => addDays(today, d));

  return (
    <AppShell title="홈 대시보드" wide>
      <PageHeader
        title="오늘의 냉장고"
        description={`보관 중 ${activeInventory.length}개 · 3일 안에 먹어야 할 재료 ${grouped.오늘까지.length + grouped.임박.length}개`}
      />

      {heroState && (
        <div className="mb-4">
          <Banner
            tone="info"
            title={heroState.msg}
            action={
              <Btn size="sm" onClick={() => navigate({ to: heroState.to })}>
                {heroState.cta}
              </Btn>
            }
          >
            먼저 먹어야 할 재료를 기준으로 다음 행동을 추천해 드려요.
          </Banner>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-8">
          {/* 긴급 요약 카드 */}
          <Card as="section">
            <SectionTitle
              action={
                <Link to="/inventory" className="text-primary-strong text-label">
                  전체 보기
                </Link>
              }
            >
              먼저 확인해 주세요
            </SectionTitle>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="기한 지남" value={grouped.지남.length} tone={grouped.지남.length ? "danger" : undefined} />
              <Stat label="오늘까지" value={grouped.오늘까지.length} tone={grouped.오늘까지.length ? "warning" : undefined} />
              <Stat label="3일 안에" value={grouped.임박.length} tone={grouped.임박.length ? "warning" : undefined} />
              <Stat label="날짜 없음" value={grouped["날짜 없음"].length} />
            </div>

            {urgent.length ? (
              <ul className="mt-4 flex flex-col gap-2">
                {urgent.map((item) => (
                  <li key={item.id}>
                    <Link
                      to="/inventory/$itemId"
                      params={{ itemId: item.id }}
                      className="border-border hover:bg-muted flex items-center gap-3 rounded-[var(--radius-md)] border px-3 py-2"
                    >
                      <UrgentIngredientImage item={item} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold">{item.name}</span>
                        <span className="text-caption text-muted-foreground tnum block">
                          {item.quantity}
                          {item.unit} · {formatDate(item.expiresAt)}
                        </span>
                      </span>
                      <ExpiryBadge state={expiryState(item.expiresAt)} text={expiryText(item.expiresAt)} />
                      <ChevronRight size={20} aria-hidden className="text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-success mt-4 flex items-center gap-2 text-[15px]">
                <CheckCircle2 size={20} aria-hidden />
                급하게 먹어야 할 재료가 없어요
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <Btn onClick={() => navigate({ to: "/inventory", search: { expiry: "임박" } })}>
                임박 재료 보기
              </Btn>
              <Btn variant="secondary" onClick={() => navigate({ to: "/scan" })}>
                사진으로 재고 추가
              </Btn>
            </div>
          </Card>

          {/* 추천 레시피 */}
          <section>
            <SectionTitle
              action={
                <div className="flex items-center gap-2">
                  <AiLabel />
                  <IconBtn
                    label="AI로 새 추천 레시피 생성"
                    onClick={handleRefreshRecipes}
                    disabled={isGeneratingRecipes}
                  >
                    <RefreshCw size={18} aria-hidden className={isGeneratingRecipes ? "animate-spin" : ""} />
                  </IconBtn>
                </div>
              }
            >
              오늘의 추천 레시피
            </SectionTitle>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.map((recipe) => {
                const missing = missingFor(recipe);
                const used = recipe.ingredients.filter((g) => urgentNames.has(g.name));
                return (
                  <Card as="li" key={recipe.id} className="flex flex-col">
                    <RecipeVideoPreview recipeTitle={recipe.title} />
                    <h3 className="text-[17px]">{recipe.title}</h3>
                    <p className="text-caption text-muted-foreground tnum mt-1">
                      {recipe.minutes}분 · {recipe.servings}인분 · 난이도 {recipe.difficulty}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {used.length > 0 && <Badge tone="warning">임박 재료 {used.length}개 사용</Badge>}
                      {missing.length > 0 ? (
                        <Badge tone="info">부족 {missing.length}개</Badge>
                      ) : (
                        <Badge tone="success">재료 모두 보유</Badge>
                      )}
                    </div>
                    <button
                      type="button"
                      className="text-label text-primary-strong mt-3 self-start"
                      aria-expanded={openReason === recipe.id}
                      onClick={() => setOpenReason(openReason === recipe.id ? null : recipe.id)}
                    >
                      왜 추천했나요?
                    </button>
                    {openReason === recipe.id && (
                      <p className="text-caption text-muted-foreground bg-muted mt-2 rounded-[var(--radius-sm)] p-2">
                        {recipe.reason}
                      </p>
                    )}
                    <Link
                      to="/recipes/$recipeId"
                      params={{ recipeId: recipe.id }}
                      className="text-label text-primary-strong border-border mt-3 flex h-11 items-center justify-center rounded-[var(--radius-md)] border"
                    >
                      레시피 보기
                    </Link>
                  </Card>
                );
              })}
            </ul>
          </section>

          {/* 식단 미리보기 */}
          <Card as="section">
            <SectionTitle
              action={
                <Link to="/meal-plan" className="text-primary-strong text-label">
                  주간 식단
                </Link>
              }
            >
              이번 주 식단
            </SectionTitle>
            {plan ? (
              <ul className="grid gap-2 sm:grid-cols-3">
                {previewDays.map((date) => (
                  <li key={date} className="border-border rounded-[var(--radius-md)] border p-3">
                    <p className="text-label">
                      {date === today ? "오늘" : `${dayLabel(date)}요일`}
                    </p>
                    <ul className="mt-2 flex flex-col gap-2">
                      {profile.meals.map((slot) => {
                        const entry = plan.entries.find((e) => e.date === date && e.slot === slot);
                        const recipe = entry ? recipes.find((r) => r.id === entry.recipeId) : undefined;
                        return (
                          <li key={slot} className="text-[15px]">
                            <span className="text-caption text-muted-foreground block">{slot}</span>
                            {recipe ? (
                              <Link
                                to="/recipes/$recipeId"
                                params={{ recipeId: recipe.id }}
                                className="text-primary-strong font-semibold"
                              >
                                {recipe.title}
                              </Link>
                            ) : (
                              <Link to="/meal-plan" className="text-muted-foreground">
                                메뉴 추가
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<CalendarDays size={40} aria-hidden />}
                title="이번 주 식단이 없어요"
                description="보유 재료를 우선 사용하는 7일 식단을 AI가 초안으로 만들어 드려요."
                action={<Btn onClick={() => navigate({ to: "/meal-plan" })}>이번 주 식단 만들기</Btn>}
              />
            )}
          </Card>
        </div>

        {/* 우측 4열 */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card as="section">
            <SectionTitle>빠른 작업</SectionTitle>
            <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              {[
                { to: "/scan", icon: Camera, title: "사진으로 등록", desc: "최대 5장까지 한 번에" },
                { to: "/inventory", icon: PlusCircle, title: "직접 추가", desc: "이름·수량·날짜 입력" },
                { to: "/meal-plan", icon: CalendarDays, title: "식단 만들기", desc: "보유 재료 우선" },
                { to: "/coach", icon: Sparkles, title: "AI에게 물어보기", desc: "재고 기반 대화" },
              ].map((q) => (
                <li key={q.to}>
                  <Link
                    to={q.to}
                    className="border-border hover:bg-muted flex h-full items-start gap-3 rounded-[var(--radius-md)] border p-3"
                  >
                    <q.icon size={24} aria-hidden className="text-primary-strong shrink-0" />
                    <span>
                      <span className="block text-[15px] font-semibold">{q.title}</span>
                      <span className="text-caption text-muted-foreground block">{q.desc}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <Card as="section">
            <SectionTitle>재고 요약</SectionTitle>
            <ul className="flex flex-col gap-2">
              {(["냉장", "냉동", "실온", "기타"] as const).map((storage) => {
                const count = activeInventory.filter((i) => i.storage === storage).length;
                return (
                  <li key={storage} className="flex items-center justify-between text-[15px]">
                    <span>{storage}</span>
                    <span className="tnum text-muted-foreground">{count}개</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-caption text-muted-foreground mt-3 flex items-start gap-1">
              <AlertTriangle size={14} aria-hidden className="mt-[2px]" />
              유통기한은 참고 정보예요. 섭취 가능 여부는 직접 확인해 주세요.
            </p>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
