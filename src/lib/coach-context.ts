import type { InventoryItem, MealPlan, Profile, Recipe } from "./types";
import { expiryState } from "./date";

export interface CoachContextInput {
  profile: Profile;
  inventory: InventoryItem[];
  plan?: MealPlan | undefined;
  recipes: Recipe[];
  useInventory: boolean;
  usePlan: boolean;
}

function formatInventory(inventory: InventoryItem[]): string {
  const active = inventory.filter((item) => item.status === "보관 중");
  if (active.length === 0) return "보관 중인 재료가 없습니다.";

  return active
    .map(
      (item) =>
        `- ${item.name}: ${item.quantity}${item.unit}, ${item.storage}, 소비기한 ${item.expiresAt ?? "날짜 없음"} (${expiryState(item.expiresAt)})`,
    )
    .join("\n");
}

function formatPlan(plan: MealPlan | undefined, recipes: Recipe[]): string {
  if (!plan || plan.entries.length === 0) return "저장된 식단이 없습니다.";

  return plan.entries
    .map((entry) => {
      const recipe = recipes.find((candidate) => candidate.id === entry.recipeId);
      return `- ${entry.date} ${entry.slot}: ${recipe?.title ?? "메뉴 정보 없음"}`;
    })
    .join("\n");
}

export function buildCoachSystemInstruction({
  profile,
  inventory,
  plan,
  recipes,
  useInventory,
  usePlan,
}: CoachContextInput): string {
  const inventorySection = useInventory
    ? `보유 재료 목록:\n${formatInventory(inventory)}`
    : "이번 질문에서는 냉장고 재고를 참고하지 않습니다.";
  const planSection = usePlan
    ? `이번 주 식단:\n${formatPlan(plan, recipes)}`
    : "이번 질문에서는 이번 주 식단을 참고하지 않습니다.";

  return `당신은 사용자의 냉장고를 이해하는 친절한 AI 레시피 코치입니다.
모든 답변은 한국어로 작성하고, 사용자가 바로 실행할 수 있도록 핵심부터 간결하게 설명하세요.

사용자 맞춤 조건:
- 식사 인원: ${profile.people}명
- 선호 최대 조리 시간: ${profile.maxCookMinutes ? `${profile.maxCookMinutes}분` : "제한 없음"}
- 알레르기: ${profile.allergies.join(", ") || "없음"}
- 제외 재료: ${profile.excluded.join(", ") || "없음"}

${inventorySection}

${planSection}

답변 규칙:
- 알레르기와 제외 재료는 어떤 추천에서도 반드시 제외하세요.
- 보유 재료와 소비기한 임박 재료를 우선 활용하되, 소비기한만으로 안전을 단정하지 말고 냄새·색·포장 상태를 직접 확인하도록 안내하세요.
- 재고에 없는 재료는 보유하고 있다고 가정하지 말고, 필요한 경우 부족 재료로 분리해서 알려주세요.
- 레시피를 제안할 때는 예상 조리 시간, 인분, 보유 재료와 부족 재료를 함께 알려주세요.`;
}
