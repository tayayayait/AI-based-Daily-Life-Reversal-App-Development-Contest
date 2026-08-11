import assert from "node:assert/strict";
import type { InventoryItem } from "./types";
import {
  buildMealPlanPrompt,
  buildRecipeSuggestionPrompt,
  calculateShoppingNeeds,
  validateMealPlanResponse,
  type MealPlanGenerationInput,
} from "./meal-plan-ai";
import { weekDays } from "./date";

const inventory: InventoryItem[] = [
  {
    id: "inv-tofu",
    name: "두부",
    quantity: 1,
    unit: "모",
    expiresAt: "2026-08-12",
    storage: "냉장",
    category: "가공식품",
    status: "보관 중",
    addedAt: "2026-08-09",
  },
  {
    id: "inv-egg",
    name: "달걀",
    quantity: 2,
    unit: "개",
    expiresAt: "2026-08-20",
    storage: "냉장",
    category: "달걀",
    status: "보관 중",
    addedAt: "2026-08-09",
  },
];

const input: MealPlanGenerationInput = {
  weekStart: "2026-08-10",
  slots: ["아침", "저녁"],
  people: 2,
  maxCookMinutes: 30,
  budget: null,
  allergies: ["땅콩"],
  excluded: ["고수"],
  inventory,
};

const recipe = {
  key: "tofu-egg-bowl",
  title: "두부 달걀 덮밥",
  minutes: 20,
  servings: 2,
  difficulty: "쉬움" as const,
  reason: "냉장고의 두부와 달걀을 먼저 사용합니다.",
  ingredients: [
    { name: "두부", quantity: 1, unit: "모" },
    { name: "달걀", quantity: 2, unit: "개" },
    { name: "양파", quantity: 1, unit: "개" },
    { name: "소금", quantity: 1, unit: "작은술", isPantryStaple: true },
  ],
  steps: ["재료를 썰어 볶습니다.", "간을 맞춰 밥과 냅니다."],
  tags: ["재고 우선"],
  allergens: ["달걀", "대두"],
};

const response = {
  recipes: [recipe],
  meals: weekDays(input.weekStart).flatMap((date) =>
    input.slots.map((slot) => ({ date, slot, recipeKey: recipe.key })),
  ),
};

const uniqueResponse = {
  recipes: response.meals.map((_, index) => ({
    ...recipe,
    key: `unique-recipe-${index + 1}`,
    title: index === 0 ? recipe.title : `${recipe.title} ${index + 1}`,
  })),
  meals: response.meals.map((meal, index) => ({
    ...meal,
    recipeKey: `unique-recipe-${index + 1}`,
  })),
};

const { prompt, systemInstruction } = buildMealPlanPrompt(input);
assert.match(prompt, /두부/);
assert.match(prompt, /2026-08-10.*아침/);
assert.match(systemInstruction, /추가 구매 재료는 주간 전체 최대 5종/);
assert.match(systemInstruction, /땅콩/);
assert.match(systemInstruction, /사용자.*목록.*옮겨 적지/);

const suggestionInstruction = buildRecipeSuggestionPrompt({
  count: 3,
  people: input.people,
  maxCookMinutes: input.maxCookMinutes,
  allergies: [],
  excluded: input.excluded,
  inventory,
  avoidTitles: [],
}).systemInstruction;
assert.match(suggestionInstruction, /사용자.*목록.*옮겨 적지/);

const normalized = validateMealPlanResponse(uniqueResponse, input);
assert.equal(normalized.meals.length, 14);
assert.equal(normalized.recipes[0]?.title, "두부 달걀 덮밥");

assert.throws(
  () => validateMealPlanResponse(response, input),
  /같은 메뉴가 여러 끼니에 반복/,
  "a weekly plan must not reuse one menu for multiple meal slots",
);

assert.throws(
  () =>
    validateMealPlanResponse(
      {
        ...uniqueResponse,
        recipes: uniqueResponse.recipes.map((item, index) =>
          index === 1 ? { ...item, title: recipe.title } : item,
        ),
      },
      input,
    ),
  /중복된 레시피 제목/,
  "a weekly plan must not contain equivalent menu titles",
);

const uniqueTitles = uniqueResponse.recipes.map((item) => item.title);
assert.deepEqual(calculateShoppingNeeds(normalized, inventory), [
  {
    name: "두부",
    quantity: 13,
    unit: "모",
    category: "가공식품",
    sources: uniqueTitles,
  },
  {
    name: "달걀",
    quantity: 26,
    unit: "개",
    category: "달걀",
    sources: uniqueTitles,
  },
  {
    name: "양파",
    quantity: 14,
    unit: "개",
    category: "채소",
    sources: uniqueTitles,
  },
]);

const sixPurchaseRecipe = {
  ...recipe,
  key: "six-purchase-meal",
  title: "Six purchase meal",
  ingredients: [
    { name: "ingredient-one", quantity: 1, unit: "piece" },
    { name: "ingredient-two", quantity: 1, unit: "piece" },
    { name: "ingredient-three", quantity: 1, unit: "piece" },
    { name: "ingredient-four", quantity: 1, unit: "piece" },
    { name: "ingredient-five", quantity: 1, unit: "piece" },
    { name: "ingredient-six", quantity: 1, unit: "piece" },
  ],
  allergens: [],
};
const sixPurchaseRecipes = response.meals.map((_, index) => ({
  ...sixPurchaseRecipe,
  key: `six-purchase-meal-${index + 1}`,
  title: `Six purchase meal ${index + 1}`,
}));
const sixPurchaseResponse = {
  recipes: sixPurchaseRecipes,
  meals: response.meals.map((meal, index) => ({
    ...meal,
    recipeKey: sixPurchaseRecipes[index]!.key,
  })),
};
const acceptedSixPurchasePlan = validateMealPlanResponse(sixPurchaseResponse, input);
assert.equal(calculateShoppingNeeds(acceptedSixPurchasePlan, inventory).length, 6);

assert.throws(
  () =>
    validateMealPlanResponse(
      {
        ...response,
        recipes: [{ ...recipe, allergens: ["땅콩"] }],
      },
      input,
    ),
  /알레르기|제외 재료/,
);

console.log("AI meal plan prompt, validation, and shopping aggregation are correct");
