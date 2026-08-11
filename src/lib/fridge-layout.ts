import type { Category, ShelfId, Storage } from "./types";

export type { ShelfId } from "./types";

export const SHELF_ORDER: readonly ShelfId[] = [
  "fridge-top",
  "fridge-middle",
  "fridge-bottom",
  "fridge-drawer",
  "freezer-main",
  "pantry-main",
  "other-main",
];

export const SHELF_CONFIG: Record<
  ShelfId,
  { storage: Storage; zoneLabel: string; title: string; helper: string }
> = {
  "fridge-top": {
    storage: "냉장",
    zoneLabel: "냉장실",
    title: "상단 선반",
    helper: "달걀 · 유제품",
  },
  "fridge-middle": {
    storage: "냉장",
    zoneLabel: "냉장실",
    title: "중단 선반",
    helper: "반찬 · 양념 · 가공식품",
  },
  "fridge-bottom": {
    storage: "냉장",
    zoneLabel: "냉장실",
    title: "하단 선반",
    helper: "육류 · 수산물",
  },
  "fridge-drawer": {
    storage: "냉장",
    zoneLabel: "신선 보관함",
    title: "채소 · 과일 칸",
    helper: "채소 · 과일",
  },
  "freezer-main": {
    storage: "냉동",
    zoneLabel: "냉동실",
    title: "냉동 보관함",
    helper: "냉동 식재료",
  },
  "pantry-main": {
    storage: "실온",
    zoneLabel: "실온 보관함",
    title: "팬트리",
    helper: "실온 식재료",
  },
  "other-main": {
    storage: "기타",
    zoneLabel: "기타 보관함",
    title: "기타 보관함",
    helper: "분류 전 재료",
  },
};

/**
 * 이미지가 없을 때 쓰는 시각 표현입니다.
 * 실제 사진은 승인된 Supabase 카탈로그에서만 옵니다(ingredient-images.tsx 참고).
 */
export interface IngredientVisual {
  emoji: string;
  tone: string;
}

interface LayoutItem {
  id: string;
  storage: Storage;
  category: Category;
  shelfId?: ShelfId;
  sortOrder?: number;
}

/** 카탈로그에 없는 재료라도 카테고리 기본 이모지보다 나은 것을 고르기 위한 표입니다. */
const ingredientEmojis: ReadonlyArray<{
  keywords: readonly string[];
  emoji: string;
}> = [
  { keywords: ["돼지고기", "목살", "삼겹살"], emoji: "🥩" },
  { keywords: ["소고기", "쇠고기"], emoji: "🥩" },
  { keywords: ["닭고기", "닭가슴살"], emoji: "🍗" },
  { keywords: ["애호박", "주키니"], emoji: "🥒" },
  { keywords: ["샐러드", "양상추", "상추"], emoji: "🥬" },
  { keywords: ["양배추"], emoji: "🥬" },
  { keywords: ["대파", "쪽파", "파"], emoji: "🌿" },
  { keywords: ["달걀", "계란"], emoji: "🥚" },
  { keywords: ["양파"], emoji: "🧅" },
  { keywords: ["감자"], emoji: "🥔" },
  { keywords: ["당근"], emoji: "🥕" },
  { keywords: ["토마토"], emoji: "🍅" },
  { keywords: ["가지"], emoji: "🍆" },
  { keywords: ["버섯"], emoji: "🍄" },
  { keywords: ["두부"], emoji: "🫘" },
  { keywords: ["우유"], emoji: "🥛" },
  { keywords: ["치즈"], emoji: "🧀" },
  { keywords: ["버터"], emoji: "🧈" },
  { keywords: ["요거트", "요구르트"], emoji: "🥣" },
  { keywords: ["김치"], emoji: "🥬" },
  { keywords: ["새우"], emoji: "🍤" },
  { keywords: ["고등어"], emoji: "🐟" },
  { keywords: ["생선"], emoji: "🐟" },
  { keywords: ["고추장"], emoji: "🌶️" },
  { keywords: ["사과"], emoji: "🍎" },
  { keywords: ["바나나"], emoji: "🍌" },
  { keywords: ["오렌지", "귤"], emoji: "🍊" },
  { keywords: ["식빵", "빵"], emoji: "🍞" },
  { keywords: ["쌀", "밥"], emoji: "🍚" },
];

const categoryFallback: Record<Category, Omit<IngredientVisual, "imageUrl">> = {
  채소: { emoji: "🥬", tone: "#eaf7ec" },
  과일: { emoji: "🍎", tone: "#fff1e8" },
  육류: { emoji: "🥩", tone: "#fff0ed" },
  수산물: { emoji: "🐟", tone: "#e9f6fb" },
  유제품: { emoji: "🥛", tone: "#eef3ff" },
  달걀: { emoji: "🥚", tone: "#fff8dd" },
  양념: { emoji: "🫙", tone: "#fff2df" },
  가공식품: { emoji: "🥫", tone: "#f3efff" },
  기타: { emoji: "🍽️", tone: "#f0f4f1" },
};

export function defaultShelfFor(storage: Storage, category: Category): ShelfId {
  if (storage === "냉장") {
    if (category === "채소" || category === "과일") return "fridge-drawer";
    if (category === "유제품" || category === "달걀") return "fridge-top";
    if (category === "육류" || category === "수산물") return "fridge-bottom";
    return "fridge-middle";
  }
  if (storage === "냉동") return "freezer-main";
  if (storage === "실온") return "pantry-main";
  return "other-main";
}

export function resolveIngredientVisual(name: string, category: Category): IngredientVisual {
  const normalizedName = name.replace(/\s+/g, "").toLocaleLowerCase("ko");
  const match = ingredientEmojis.find(({ keywords }) =>
    keywords.some((keyword) => normalizedName.includes(keyword.replace(/\s+/g, ""))),
  );
  const fallback = categoryFallback[category];

  return { emoji: match?.emoji ?? fallback.emoji, tone: fallback.tone };
}

export function normalizeInventoryLayout<T extends LayoutItem>(
  items: readonly T[],
): Array<T & { shelfId: ShelfId; sortOrder: number }> {
  const nextOrderByShelf = new Map<ShelfId, number>();

  return items.map((item) => {
    const shelfId = item.shelfId ?? defaultShelfFor(item.storage, item.category);
    const nextOrder = nextOrderByShelf.get(shelfId) ?? 0;
    const sortOrder = Number.isFinite(item.sortOrder) ? item.sortOrder! : nextOrder;
    nextOrderByShelf.set(shelfId, Math.max(nextOrder, sortOrder + 1));
    return { ...item, shelfId, sortOrder };
  });
}

export function moveInventoryItem<T extends LayoutItem>(
  items: readonly T[],
  input: {
    itemId: string;
    targetStorage: Storage;
    targetShelfId: ShelfId;
    targetIndex: number;
  },
): Array<T & { shelfId: ShelfId; sortOrder: number }> {
  const normalized = normalizeInventoryLayout(items);
  const moving = normalized.find((item) => item.id === input.itemId);
  if (!moving) return normalized;

  const remaining = normalized.filter((item) => item.id !== input.itemId);
  const result: Array<T & { shelfId: ShelfId; sortOrder: number }> = [];

  for (const shelfId of SHELF_ORDER) {
    const shelfItems = remaining
      .filter((item) => item.shelfId === shelfId)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (shelfId === input.targetShelfId) {
      const targetIndex = Math.max(0, Math.min(input.targetIndex, shelfItems.length));
      shelfItems.splice(targetIndex, 0, {
        ...moving,
        storage: input.targetStorage,
        shelfId: input.targetShelfId,
      });
    }

    result.push(...shelfItems.map((item, sortOrder) => ({ ...item, sortOrder })));
  }

  return result;
}
