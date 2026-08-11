import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, ChefHat, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { AiLabel, Badge, Banner, Btn, Card } from "@/components/kit";
import { RecipeVideoCard } from "@/components/recipes/RecipeVideoCard";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/recipes/$recipeId/")({
  head: () => ({
    meta: [
      { title: "레시피 상세 — AI 스마트 냉장고 코치" },
      { name: "description", content: "재고 적합성과 조리 순서를 확인하고 요리를 시작하거나 부족 재료를 담으세요." },
      { property: "og:title", content: "레시피 상세" },
      { property: "og:description", content: "보유 재료와 부족 재료를 한눈에 비교하는 레시피 화면." },
    ],
  }),
  component: RecipeDetail,
});

function RecipeDetail() {
  const { recipeId } = Route.useParams();
  const { recipeById, missingFor, addShopping, profile } = useStore();
  const navigate = useNavigate();
  const recipe = recipeById(recipeId);

  if (!recipe) {
    return (
      <AppShell title="레시피">
        <Banner tone="warning" title="레시피를 찾을 수 없어요">주소를 다시 확인해 주세요.</Banner>
      </AppShell>
    );
  }

  const missing = missingFor(recipe);
  const conflicts = recipe.allergens.filter((a) => profile.allergies.includes(a));

  return (
    <AppShell title={recipe.title}>
      <div className="bg-primary-softer mb-4 grid h-40 place-items-center rounded-[var(--radius-lg)]" aria-hidden>
        <ChefHat size={48} className="text-primary" />
      </div>
      <PageHeader
        title={recipe.title}
        description={
          <span className="tnum">
            {recipe.servings}인분 · 총 {recipe.minutes}분 · 난이도 {recipe.difficulty}
          </span>
        }
        actions={<AiLabel>AI가 제안한 레시피</AiLabel>}
      />

      {conflicts.length > 0 && (
        <div className="mb-4">
          <Banner tone="danger" title={`알레르기 주의: ${conflicts.join(", ")}`}>
            설정한 알레르기 재료가 포함되어 있어요. 재료를 대체하거나 다른 메뉴를 선택해 주세요.
          </Banner>
        </div>
      )}

      <Card className="mb-4">
        <h2 className="text-[20px]">추천 이유</h2>
        <p className="text-muted-foreground mt-1 text-[16px]">{recipe.reason}</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {recipe.tags.map((tag) => (
            <Badge key={tag} tone="info">
              {tag}
            </Badge>
          ))}
        </div>
      </Card>

      <Card className="mb-4">
        <h2 className="text-[20px]">재료</h2>
        <p className="text-caption text-warning mt-1 flex items-start gap-1">
          <AlertTriangle size={14} aria-hidden className="mt-[2px]" />
          AI는 실수할 수 있으니 조리 상태와 알레르기 유발 재료를 직접 확인해 주세요.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {recipe.ingredients.map((g) => {
            const row = missing.find((m) => m.name === g.name);
            return (
              <li key={g.name} className="border-border flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border px-3 py-2">
                <span className="flex-1 text-[16px] font-semibold">{g.name}</span>
                <span className="text-caption text-muted-foreground tnum">
                  필요 {g.quantity}
                  {g.unit}
                  {row ? ` · 보유 ${row.have}${row.unit}` : ""}
                </span>
                <Badge tone={row ? "warning" : "success"}>{row ? "부족" : "보유"}</Badge>
                {g.substitute && <span className="text-caption text-muted-foreground w-full">대체: {g.substitute}</span>}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="mb-4">
        <h2 className="text-[20px]">조리 순서</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {recipe.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-[18px] leading-[1.6]">
              <span className="bg-primary-softer text-primary-strong text-label grid h-8 w-8 shrink-0 place-items-center rounded-full">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </Card>

      <RecipeVideoCard recipeTitle={recipe.title} />

      <div className="border-border bg-surface fixed bottom-[72px] left-0 right-0 z-20 flex items-center justify-between gap-3 border-t px-4 py-3 md:static md:rounded-[var(--radius-lg)] md:border">
        <p className="text-caption text-muted-foreground">{missing.length > 0 ? `부족 재료 ${missing.length}개` : "재료 모두 보유"}</p>
        <span className="flex gap-2">
          {missing.length > 0 && (
            <Btn
              variant="secondary"
              onClick={() => {
                const added = addShopping(
                  missing.map((m) => ({
                    name: m.name,
                    quantity: Math.max(1, m.need - m.have),
                    unit: m.unit,
                    category: "기타" as const,
                    sources: [recipe.title],
                  })),
                );
                toast.success(`${added}개 항목을 장보기 목록에 담았어요.`);
              }}
            >
              <ShoppingCart size={18} aria-hidden />
              부족 재료 담기
            </Btn>
          )}
          <Btn onClick={() => navigate({ to: "/recipes/$recipeId/cook", params: { recipeId: recipe.id } })}>
            요리 시작
          </Btn>
        </span>
      </div>

      <p className="text-caption text-muted-foreground mt-4">
        <Link to="/coach" className="text-primary-strong">
          AI에게 물어보기
        </Link>
      </p>
    </AppShell>
  );
}
