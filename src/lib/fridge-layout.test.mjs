import assert from "node:assert/strict";
import test from "node:test";

let fridgeLayout = {};

try {
  fridgeLayout = await import("./fridge-layout.ts");
} catch {
  // The first red run intentionally happens before the production module exists.
}

test("assigns vegetables in cold storage to the produce drawer", () => {
  assert.equal(typeof fridgeLayout.defaultShelfFor, "function");
  assert.equal(fridgeLayout.defaultShelfFor("냉장", "채소"), "fridge-drawer");
});

test("spreads cold ingredients across practical refrigerator shelves", () => {
  assert.equal(fridgeLayout.defaultShelfFor("냉장", "유제품"), "fridge-top");
  assert.equal(fridgeLayout.defaultShelfFor("냉장", "육류"), "fridge-bottom");
});

test("maps every virtual shelf to its matching storage zone", () => {
  assert.equal(fridgeLayout.SHELF_CONFIG["fridge-top"].storage, "냉장");
  assert.equal(fridgeLayout.SHELF_CONFIG["freezer-main"].storage, "냉동");
  assert.equal(fridgeLayout.SHELF_CONFIG["pantry-main"].storage, "실온");
});

test("재료명에 맞는 이모지를 고른다", () => {
  assert.equal(typeof fridgeLayout.resolveIngredientVisual, "function");
  const visual = fridgeLayout.resolveIngredientVisual("감자", "채소");

  assert.equal(visual.emoji, "🥔");
  assert.equal(typeof visual.tone, "string");
});

test("표에 없는 재료는 카테고리 기본 이모지로 떨어진다", () => {
  const visual = fridgeLayout.resolveIngredientVisual("두리안", "과일");
  assert.equal(visual.emoji, "🍎");
});

test("이미지 URL 은 절대 내보내지 않는다 (승인된 카탈로그만 이미지를 제공)", () => {
  // 예전에는 여기서 themealdb URL 을 만들어 검수 없이 화면에 띄웠습니다.
  for (const name of ["감자", "김치", "양배추", "두리안"]) {
    const visual = fridgeLayout.resolveIngredientVisual(name, "채소");
    assert.equal(visual.imageUrl, undefined, `${name} 이 이미지 URL 을 내보냄`);
    assert.deepEqual(Object.keys(visual).sort(), ["emoji", "tone"]);
  }
});

test("normalizes old inventory records with a shelf and stable order", () => {
  assert.equal(typeof fridgeLayout.normalizeInventoryLayout, "function");
  const normalized = fridgeLayout.normalizeInventoryLayout([
    { id: "apple", storage: "냉장", category: "과일" },
    { id: "potato", storage: "냉장", category: "채소" },
  ]);

  assert.deepEqual(
    normalized.map(({ id, shelfId, sortOrder }) => ({ id, shelfId, sortOrder })),
    [
      { id: "apple", shelfId: "fridge-drawer", sortOrder: 0 },
      { id: "potato", shelfId: "fridge-drawer", sortOrder: 1 },
    ],
  );
});

test("moves an ingredient between storage zones and compacts both shelves", () => {
  assert.equal(typeof fridgeLayout.moveInventoryItem, "function");
  const moved = fridgeLayout.moveInventoryItem(
    [
      {
        id: "milk",
        storage: "냉장",
        category: "유제품",
        shelfId: "fridge-middle",
        sortOrder: 0,
      },
      {
        id: "egg",
        storage: "냉장",
        category: "달걀",
        shelfId: "fridge-middle",
        sortOrder: 1,
      },
      {
        id: "shrimp",
        storage: "냉동",
        category: "수산물",
        shelfId: "freezer-main",
        sortOrder: 0,
      },
    ],
    {
      itemId: "milk",
      targetStorage: "냉동",
      targetShelfId: "freezer-main",
      targetIndex: 1,
    },
  );

  assert.deepEqual(
    moved.map(({ id, storage, shelfId, sortOrder }) => ({ id, storage, shelfId, sortOrder })),
    [
      { id: "egg", storage: "냉장", shelfId: "fridge-middle", sortOrder: 0 },
      { id: "shrimp", storage: "냉동", shelfId: "freezer-main", sortOrder: 0 },
      { id: "milk", storage: "냉동", shelfId: "freezer-main", sortOrder: 1 },
    ],
  );
});
