import type {
  InventoryItem,
  MealPlan,
  MealSlot,
  Recipe,
  RecipeIngredient,
  Category,
} from "./types";
import { expiryState, weekDays } from "./date";

export const MAX_ADDITIONAL_INGREDIENTS = 5;

export interface MealPlanGenerationInput {
  weekStart: string;
  slots: MealSlot[];
  people: number;
  maxCookMinutes: number;
  budget: number | null;
  allergies: string[];
  excluded: string[];
  inventory: InventoryItem[];
}

export interface MealPlanGenerationOptions {
  people?: number;
  maxCookMinutes?: number;
  budget?: number | null;
}

export interface MealPlanGenerationResult {
  recipeCount: number;
  shoppingNeeds: MealPlanShoppingNeed[];
}

export interface MealPlanAiRecipe {
  key: string;
  title: string;
  minutes: number;
  servings: number;
  difficulty: Recipe["difficulty"];
  reason: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  allergens: string[];
}

export interface MealPlanAiMeal {
  date: string;
  slot: MealSlot;
  recipeKey: string;
}

export interface MealPlanAiResponse {
  recipes: MealPlanAiRecipe[];
  meals: MealPlanAiMeal[];
}

export interface MealPlanShoppingNeed {
  name: string;
  quantity: number;
  unit: string;
  category: Category;
  sources: string[];
}

export const mealPlanResponseSchema = {
  type: "object",
  properties: {
    recipes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: { type: "string" },
          title: { type: "string" },
          minutes: { type: "integer", minimum: 1, maximum: 180 },
          servings: { type: "integer", minimum: 1, maximum: 12 },
          difficulty: { type: "string", enum: ["쉬움", "보통", "어려움"] },
          reason: { type: "string" },
          ingredients: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                quantity: { type: "number", minimum: 0.01 },
                unit: { type: "string" },
                category: {
                  type: "string",
                  enum: [
                    "채소",
                    "과일",
                    "육류",
                    "수산물",
                    "유제품",
                    "달걀",
                    "양념",
                    "가공식품",
                    "기타",
                  ],
                },
                isPantryStaple: { type: "boolean" },
                substitute: { type: "string" },
              },
              required: ["name", "quantity", "unit"],
            },
          },
          steps: { type: "array", items: { type: "string" } },
          tags: { type: "array", items: { type: "string" } },
          allergens: { type: "array", items: { type: "string" } },
        },
        required: [
          "key",
          "title",
          "minutes",
          "servings",
          "difficulty",
          "reason",
          "ingredients",
          "steps",
          "tags",
          "allergens",
        ],
      },
    },
    meals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          date: { type: "string", format: "date" },
          slot: { type: "string", enum: ["아침", "점심", "저녁", "간식"] },
          recipeKey: { type: "string" },
        },
        required: ["date", "slot", "recipeKey"],
      },
    },
  },
  required: ["recipes", "meals"],
} as const;

function formatInventory(inventory: InventoryItem[]): string {
  const items = inventory.filter((item) => item.status === "보관 중");
  if (items.length === 0) return "보관 중인 냉장고 재료가 없습니다.";

  return items
    .map(
      (item) =>
        `- ${item.name} | ${item.quantity}${item.unit} | ${item.storage} | 소비기한 ${item.expiresAt ?? "날짜 없음"} (${expiryState(item.expiresAt)})`,
    )
    .join("\n");
}

function formatSchedule(input: MealPlanGenerationInput): string {
  return weekDays(input.weekStart)
    .flatMap((date) => input.slots.map((slot) => `${date} ${slot}`))
    .join(", ");
}

export function buildMealPlanPrompt(input: MealPlanGenerationInput): {
  prompt: string;
  systemInstruction: string;
} {
  const budget = input.budget ? `${input.budget.toLocaleString("ko-KR")}원` : "설정하지 않음";
  const systemInstruction = `당신은 냉장고 재고를 먼저 소진하도록 주간 식단을 설계하는 한국어 AI 셰프입니다.
반드시 JSON 응답 스키마를 지키고 JSON 이외의 설명은 출력하지 마세요.

우선순위:
1. 알레르기와 제외 재료를 절대 포함하지 않습니다.
2. 소비기한이 지난 재료는 사용하지 않습니다. 임박 재료와 현재 보유 재료를 먼저 사용합니다.
3. 냉장고 재료를 최대한 사용하고, 추가 구매 재료는 주간 전체 최대 5종(${MAX_ADDITIONAL_INGREDIENTS}종)으로 제한합니다.
4. 추가 구매가 필요하면 여러 메뉴에서 재사용할 수 있는 재료를 소량만 선택합니다.
5. 모든 메뉴는 식사 인원과 최대 조리 시간을 지킵니다. 같은 메뉴는 한 주에 한 번만 배정하고, 재료만 합리적으로 재사용할 수 있습니다.

재료 규칙:
- 냉장고에 있는 재료는 이름과 단위를 아래 목록과 정확히 맞춰 ingredients에 작성합니다.
- 물, 소금, 후추, 식용유처럼 일반적인 기본 조미료는 isPantryStaple=true로 표시해 장보기 품목에서 제외합니다.
- 실제로 구매해야 하는 재료만 isPantryStaple을 생략하거나 false로 표시합니다.
- 각 레시피의 재료 수량은 ${input.people}인분 기준입니다.
- allergens에는 실제 레시피에 포함된 알레르기 유발 성분만 작성하고, 사용자 알레르기/제외 목록을 그대로 옮겨 적지 마세요. 금지 재료가 필요한 레시피는 생성하지 마세요.

알레르기: ${input.allergies.join(", ") || "없음"}
제외 재료: ${input.excluded.join(", ") || "없음"}
식사 인원: ${input.people}명
최대 조리 시간: ${input.maxCookMinutes ? `${input.maxCookMinutes}분` : "제한 없음"}
1주 예산: ${budget}`;

  const prompt = `다음 냉장고 재료와 조건으로 주간 식단을 생성하세요.

생성할 날짜·끼니(각 항목을 정확히 한 번씩 채우세요):
${formatSchedule(input)}

현재 냉장고 재료:
${formatInventory(input.inventory)}

응답 요구사항:
- recipes 배열에는 실제 조리 가능한 레시피를 작성하고, meals 배열에서는 recipeKey로 연결하세요.
- meals에는 위 날짜·끼니 외 항목을 넣지 말고 누락도 만들지 마세요.
- 각 끼니에는 서로 다른 recipeKey를 연결하고, 제목도 겹치지 않는 메뉴로 작성하세요.
- 부족한 재료는 클라이언트가 주간 전체 필요량으로 계산하므로, 재료를 숨기거나 냉장고에 있다고 거짓 표시하지 마세요.`;

  return { prompt, systemInstruction };
}

export interface RecipeSuggestionInput {
  count: number;
  people: number;
  maxCookMinutes: number;
  allergies: string[];
  excluded: string[];
  inventory: InventoryItem[];
  avoidTitles: string[];
}

export const recipeSuggestionResponseSchema = {
  type: "object",
  properties: {
    recipes: mealPlanResponseSchema.properties.recipes,
  },
  required: ["recipes"],
} as const;

export function buildRecipeSuggestionPrompt(input: RecipeSuggestionInput): {
  prompt: string;
  systemInstruction: string;
} {
  const systemInstruction = `당신은 냉장고 재고를 먼저 소진하도록 레시피를 제안하는 한국어 AI 셰프입니다.
반드시 JSON 응답 스키마를 지키고 JSON 이외의 설명은 출력하지 마세요.

우선순위:
1. 알레르기와 제외 재료를 절대 포함하지 않습니다.
2. 소비기한이 임박했거나 이미 보유한 재료를 최대한 활용합니다.
3. 서로 조리법과 재료 구성이 겹치지 않는 다양한 메뉴를 제안합니다.
4. 모든 메뉴는 식사 인원과 최대 조리 시간을 지킵니다.

재료 규칙:
- 냉장고에 있는 재료는 이름과 단위를 아래 목록과 정확히 맞춰 ingredients에 작성합니다.
- 물, 소금, 후추, 식용유처럼 일반적인 기본 조미료는 isPantryStaple=true로 표시해 장보기 품목에서 제외합니다.
- 실제로 구매해야 하는 재료만 isPantryStaple을 생략하거나 false로 표시합니다.
- 각 레시피의 재료 수량은 ${input.people}인분 기준입니다.
- allergens에는 실제 레시피에 포함된 알레르기 유발 성분만 작성하고, 사용자 알레르기/제외 목록을 그대로 옮겨 적지 마세요. 금지 재료가 필요한 레시피는 생성하지 마세요.

알레르기: ${input.allergies.join(", ") || "없음"}
제외 재료: ${input.excluded.join(", ") || "없음"}
식사 인원: ${input.people}명
최대 조리 시간: ${input.maxCookMinutes ? `${input.maxCookMinutes}분` : "제한 없음"}`;

  const prompt = `다음 냉장고 재료로 새로운 레시피 ${input.count}개를 제안하세요.

현재 냉장고 재료:
${formatInventory(input.inventory)}

이미 추천된 메뉴(제목이 겹치면 안 됨):
${input.avoidTitles.length ? input.avoidTitles.join(", ") : "없음"}

응답 요구사항:
- recipes 배열에 정확히 ${input.count}개의 레시피만 작성하세요.
- 각 레시피 제목은 서로 겹치지 않아야 하고, 위 "이미 추천된 메뉴"와도 겹치면 안 됩니다.`;

  return { prompt, systemInstruction };
}

export function validateRecipeSuggestionResponse(
  value: unknown,
  input: RecipeSuggestionInput,
): MealPlanAiRecipe[] {
  if (!isRecord(value) || !Array.isArray(value["recipes"])) {
    throw new Error("Gemini 레시피 응답 형식이 올바르지 않습니다.");
  }

  const asMealPlanInput: MealPlanGenerationInput = {
    weekStart: "",
    slots: [],
    people: input.people,
    maxCookMinutes: input.maxCookMinutes,
    budget: null,
    allergies: input.allergies,
    excluded: input.excluded,
    inventory: input.inventory,
  };
  const recipes = value["recipes"].map((recipe, index) =>
    normalizeRecipe(recipe, index, asMealPlanInput),
  );
  if (recipes.length === 0) throw new Error("Gemini가 생성한 레시피가 없습니다.");

  const avoidTitles = new Set(
    input.avoidTitles.map((title) => title.replace(/\s+/g, " ").toLocaleLowerCase("ko-KR")),
  );
  const seenTitles = new Set<string>();
  for (const recipe of recipes) {
    const normalizedTitle = recipe.title.replace(/\s+/g, " ").toLocaleLowerCase("ko-KR");
    if (avoidTitles.has(normalizedTitle) || seenTitles.has(normalizedTitle)) {
      throw new Error(`Gemini가 이미 있는 메뉴(${recipe.title})와 겹치는 레시피를 생성했습니다.`);
    }
    seenTitles.add(normalizedTitle);
  }

  return recipes;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stringValue(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Gemini 식단 응답의 ${field} 값이 올바르지 않습니다.`);
  }
  return value.trim();
}

function positiveNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Gemini 식단 응답의 ${field} 값이 올바르지 않습니다.`);
  }
  return value;
}

function stringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`Gemini 식단 응답의 ${field} 목록이 올바르지 않습니다.`);
  }
  return value.map((item) => item.trim()).filter(Boolean);
}

function blockedByProfile(name: string, blockedNames: string[]): string | undefined {
  const normalized = name.trim().toLocaleLowerCase("ko-KR");
  return blockedNames.find((blocked) => {
    const normalizedBlocked = blocked.trim().toLocaleLowerCase("ko-KR");
    return (
      normalized === normalizedBlocked ||
      normalized.includes(normalizedBlocked) ||
      normalizedBlocked.includes(normalized)
    );
  });
}

function normalizeIngredient(value: unknown, index: number): RecipeIngredient {
  if (!isRecord(value))
    throw new Error(`Gemini 식단 응답의 ${index + 1}번째 재료가 올바르지 않습니다.`);
  const ingredient: RecipeIngredient = {
    name: stringValue(value["name"], `재료 ${index + 1}의 이름`),
    quantity: positiveNumber(value["quantity"], `재료 ${index + 1}의 수량`),
    unit: stringValue(value["unit"], `재료 ${index + 1}의 단위`),
  };

  if (typeof value["category"] === "string") ingredient.category = value["category"] as Category;
  if (typeof value["substitute"] === "string" && value["substitute"].trim())
    ingredient.substitute = value["substitute"].trim();
  if (typeof value["isPantryStaple"] === "boolean")
    ingredient.isPantryStaple = value["isPantryStaple"];
  return ingredient;
}

function normalizeRecipe(
  value: unknown,
  index: number,
  input: MealPlanGenerationInput,
): MealPlanAiRecipe {
  if (!isRecord(value))
    throw new Error(`Gemini 식단 응답의 ${index + 1}번째 레시피가 올바르지 않습니다.`);
  const title = stringValue(value["title"], `레시피 ${index + 1}의 이름`);
  const ingredients = Array.isArray(value["ingredients"])
    ? value["ingredients"].map((ingredient, ingredientIndex) =>
        normalizeIngredient(ingredient, ingredientIndex),
      )
    : [];
  if (ingredients.length === 0) throw new Error(`${title}의 재료가 비어 있습니다.`);

  const blocked = [...input.allergies, ...input.excluded];
  const conflict = [
    ...(Array.isArray(value["allergens"]) ? value["allergens"] : []),
    ...ingredients.map((ingredient) => ingredient.name),
  ]
    .filter((item): item is string => typeof item === "string")
    .map((item) => blockedByProfile(item, blocked))
    .find(Boolean);
  if (conflict)
    throw new Error(`${title}에 알레르기 또는 제외 재료(${conflict})가 포함되어 있습니다.`);

  const minutes = positiveNumber(value["minutes"], `레시피 ${index + 1}의 조리 시간`);
  if (input.maxCookMinutes > 0 && minutes > input.maxCookMinutes) {
    throw new Error(`${title}의 조리 시간이 조건(${input.maxCookMinutes}분)을 초과합니다.`);
  }

  return {
    key: stringValue(value["key"], `레시피 ${index + 1}의 key`),
    title,
    minutes,
    servings: positiveNumber(value["servings"], `레시피 ${index + 1}의 인분`),
    difficulty:
      value["difficulty"] === "쉬움" ||
      value["difficulty"] === "보통" ||
      value["difficulty"] === "어려움"
        ? value["difficulty"]
        : "보통",
    reason: stringValue(value["reason"], `레시피 ${index + 1}의 추천 이유`),
    ingredients,
    steps: stringArray(value["steps"], `레시피 ${index + 1}의 조리 순서`),
    tags: stringArray(value["tags"], `레시피 ${index + 1}의 태그`),
    allergens: stringArray(value["allergens"], `레시피 ${index + 1}의 알레르기 정보`),
  };
}

function categoryForIngredient(ingredient: RecipeIngredient, inventory: InventoryItem[]): Category {
  if (ingredient.category) return ingredient.category;
  const existing = inventory.find((item) => item.name === ingredient.name);
  if (existing) return existing.category;

  const vegetables = ["양파", "대파", "애호박", "감자", "당근", "버섯", "마늘", "양배추", "고추"];
  const fruits = ["사과", "바나나", "토마토"];
  const dairy = ["우유", "버터", "치즈", "요거트"];
  const eggs = ["달걀", "계란"];
  if (vegetables.some((name) => ingredient.name.includes(name))) return "채소";
  if (fruits.some((name) => ingredient.name.includes(name))) return "과일";
  if (dairy.some((name) => ingredient.name.includes(name))) return "유제품";
  if (eggs.some((name) => ingredient.name.includes(name))) return "달걀";
  return "기타";
}

function itemKey(name: string, unit: string): string {
  return `${name.trim().toLocaleLowerCase("ko-KR")}\u0000${unit.trim().toLocaleLowerCase("ko-KR")}`;
}

function calculateNeeds(
  recipeRows: Array<{ title: string; ingredients: RecipeIngredient[]; occurrences: number }>,
  inventory: InventoryItem[],
): MealPlanShoppingNeed[] {
  const available = new Map<string, number>();
  for (const item of inventory) {
    if (item.status !== "보관 중" || expiryState(item.expiresAt) === "지남") continue;
    const key = itemKey(item.name, item.unit);
    available.set(key, (available.get(key) ?? 0) + item.quantity);
  }

  const required = new Map<
    string,
    { name: string; quantity: number; unit: string; category: Category; sources: string[] }
  >();
  for (const recipe of recipeRows) {
    for (const ingredient of recipe.ingredients) {
      if (ingredient.isPantryStaple) continue;
      const key = itemKey(ingredient.name, ingredient.unit);
      const row = required.get(key) ?? {
        name: ingredient.name,
        quantity: 0,
        unit: ingredient.unit,
        category: categoryForIngredient(ingredient, inventory),
        sources: [],
      };
      row.quantity += ingredient.quantity * recipe.occurrences;
      if (!row.sources.includes(recipe.title)) row.sources.push(recipe.title);
      required.set(key, row);
    }
  }

  return Array.from(required.values())
    .map((row) => ({
      ...row,
      quantity: Number(
        Math.max(0, row.quantity - (available.get(itemKey(row.name, row.unit)) ?? 0)).toFixed(2),
      ),
    }))
    .filter((row) => row.quantity > 0);
}

export function calculateShoppingNeeds(
  response: MealPlanAiResponse,
  inventory: InventoryItem[],
): MealPlanShoppingNeed[] {
  const recipesByKey = new Map(response.recipes.map((recipe) => [recipe.key, recipe]));
  const occurrences = new Map<string, number>();
  for (const meal of response.meals)
    occurrences.set(meal.recipeKey, (occurrences.get(meal.recipeKey) ?? 0) + 1);

  return calculateNeeds(
    Array.from(occurrences.entries()).flatMap(([key, count]) => {
      const recipe = recipesByKey.get(key);
      return recipe ? [{ ...recipe, occurrences: count }] : [];
    }),
    inventory,
  );
}

export function calculateShoppingNeedsForPlan(
  plan: MealPlan | undefined,
  recipes: Recipe[],
  inventory: InventoryItem[],
): MealPlanShoppingNeed[] {
  if (!plan) return [];
  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const occurrences = new Map<string, number>();
  for (const entry of plan.entries)
    occurrences.set(entry.recipeId, (occurrences.get(entry.recipeId) ?? 0) + 1);

  return calculateNeeds(
    Array.from(occurrences.entries()).flatMap(([recipeId, count]) => {
      const recipe = recipesById.get(recipeId);
      return recipe
        ? [{ title: recipe.title, ingredients: recipe.ingredients, occurrences: count }]
        : [];
    }),
    inventory,
  );
}

export function validateMealPlanResponse(
  value: unknown,
  input: MealPlanGenerationInput,
): MealPlanAiResponse {
  if (!isRecord(value) || !Array.isArray(value["recipes"]) || !Array.isArray(value["meals"])) {
    throw new Error("Gemini 식단 응답 형식이 올바르지 않습니다.");
  }

  const recipes = value["recipes"].map((recipe, index) => normalizeRecipe(recipe, index, input));
  if (recipes.length === 0) throw new Error("Gemini가 생성한 레시피가 없습니다.");
  const recipeKeys = new Set<string>();
  const recipeTitles = new Set<string>();
  for (const recipe of recipes) {
    if (recipeKeys.has(recipe.key))
      throw new Error("Gemini 식단 응답에 중복된 레시피 key가 있습니다.");
    recipeKeys.add(recipe.key);
    const normalizedTitle = recipe.title.replace(/\s+/g, " ").toLocaleLowerCase("ko-KR");
    if (recipeTitles.has(normalizedTitle)) {
      throw new Error("Gemini 식단 응답에 중복된 레시피 제목이 있습니다.");
    }
    recipeTitles.add(normalizedTitle);
  }

  const expected = new Set(formatSchedule(input).split(", "));
  const seen = new Set<string>();
  const assignedRecipeKeys = new Set<string>();
  const meals = value["meals"].map((meal, index) => {
    if (!isRecord(meal))
      throw new Error(`Gemini 식단 응답의 ${index + 1}번째 끼니가 올바르지 않습니다.`);
    const date = stringValue(meal["date"], `끼니 ${index + 1}의 날짜`);
    const slot = stringValue(meal["slot"], `끼니 ${index + 1}의 구분`) as MealSlot;
    const key = `${date} ${slot}`;
    if (!expected.has(key)) throw new Error(`생성 조건에 없는 끼니(${key})가 포함되어 있습니다.`);
    if (seen.has(key)) throw new Error(`끼니(${key})가 중복 생성되었습니다.`);
    seen.add(key);
    const recipeKey = stringValue(meal["recipeKey"], `끼니 ${index + 1}의 recipeKey`);
    if (!recipeKeys.has(recipeKey)) throw new Error(`끼니(${key})의 레시피 연결이 없습니다.`);
    if (assignedRecipeKeys.has(recipeKey)) {
      throw new Error("Gemini 식단에서 같은 메뉴가 여러 끼니에 반복되었습니다.");
    }
    assignedRecipeKeys.add(recipeKey);
    return { date, slot, recipeKey };
  });
  if (seen.size !== expected.size)
    throw new Error("생성 조건에 해당하는 날짜·끼니가 누락되었습니다.");

  return { recipes, meals };
}
