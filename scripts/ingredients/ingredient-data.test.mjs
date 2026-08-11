import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const here = new URL("./", import.meta.url);
const seed = JSON.parse(await readFile(new URL("seed.json", here), "utf8"));
const mealdbMap = JSON.parse(await readFile(new URL("mealdb-map.json", here), "utf8"));
const freeReview = JSON.parse(await readFile(new URL("review-free.json", here), "utf8"));

test("검수한 97개 이미지는 재수집해도 바뀌지 않도록 Commons 파일명을 모두 고정한다", () => {
  assert.equal(seed.length, 97);

  for (const entry of seed) {
    assert.ok(entry.commonsFile?.trim(), `${entry.key} Commons 파일명이 고정되지 않았습니다`);
  }
});

test("무료 검수 목록은 시드 97개와 정확히 일치하고 모두 승인 상태다", () => {
  assert.deepEqual(Object.keys(freeReview).sort(), seed.map((entry) => entry.key).sort());

  for (const verdict of Object.values(freeReview)) {
    assert.equal(verdict, "approved");
  }
});

test("핵심 식재료 네 가지의 영문 이미지 매핑이 정확하다", () => {
  const expected = {
    egg: "Eggs",
    "green-onion": "Spring Onions",
    pork: "Pork",
    "iceberg-lettuce": "Iceberg Lettuce",
  };

  for (const [key, mealdb] of Object.entries(expected)) {
    assert.equal(mealdbMap.find((entry) => entry.key === key)?.mealdb, mealdb);
  }
});

test("자동 검색 누락 재료는 검증된 Commons 파일을 명시적으로 사용한다", () => {
  const expectedKeys = [
    "pumpkin",
    "persimmon",
    "clam",
    "yogurt",
    "pasta",
    "fish-cake",
    "canned-tuna",
    "seaweed",
    "nori-gim",
  ];

  for (const key of expectedKeys) {
    const entry = seed.find((candidate) => candidate.key === key);
    assert.ok(entry, `${key} 시드가 없습니다`);
    assert.ok(entry.commonsFile?.trim(), `${key} Commons 파일이 지정되지 않았습니다`);
  }
});

test("새로 보완한 무상표 후보는 시각·라이선스 검수 후 카탈로그에 승인한다", () => {
  const approvedKeys = [
    "pumpkin",
    "persimmon",
    "clam",
    "yogurt",
    "pasta",
    "fish-cake",
    "seaweed",
    "nori-gim",
  ];

  for (const key of approvedKeys) {
    assert.equal(freeReview[key], "approved", `${key}가 무료 검수 목록에 없습니다`);
  }
});

test("과일·육류 오매칭 후보는 검증된 실물 Commons 사진으로 교체한다", () => {
  const replacementKeys = [
    "orange",
    "mandarin",
    "strawberry",
    "grape",
    "pear",
    "kiwi",
    "lemon",
    "pork",
    "sausage",
  ];

  for (const key of replacementKeys) {
    const entry = seed.find((candidate) => candidate.key === key);
    assert.ok(entry?.commonsFile?.trim(), `${key} 대체 Commons 파일이 없습니다`);
  }
});

test("양념·가공식품의 브랜드·오매칭 후보를 명시적 Commons 사진으로 교체한다", () => {
  const replacementKeys = [
    "ssamjang",
    "gochugaru",
    "sesame-oil",
    "vinegar",
    "oyster-sauce",
    "canned-tuna",
    "ham",
    "dumpling",
    "peanut",
    "water",
  ];

  for (const key of replacementKeys) {
    const entry = seed.find((candidate) => candidate.key === key);
    assert.ok(entry?.commonsFile?.trim(), `${key} 대체 Commons 파일이 없습니다`);
  }
});

test("수산물·유제품의 생물·브랜드 후보를 식재료 형태의 Commons 사진으로 교체한다", () => {
  const replacementKeys = [
    "shrimp",
    "mackerel",
    "squid",
    "anchovy",
    "salmon",
    "kelp",
    "cheese",
    "butter",
    "cream",
  ];

  for (const key of replacementKeys) {
    const entry = seed.find((candidate) => candidate.key === key);
    assert.ok(entry?.commonsFile?.trim(), `${key} 대체 Commons 파일이 없습니다`);
  }
});

test("채소의 식물·인물·독버섯 오매칭 후보를 식용 실물 Commons 사진으로 교체한다", () => {
  const replacementKeys = [
    "radish",
    "broccoli",
    "chive",
    "ginger",
    "sweet-potato",
    "carrot",
    "bell-pepper",
    "chili-pepper",
    "lettuce",
    "spinach",
    "mushroom",
    "corn",
    "leek",
    "burdock",
  ];

  for (const key of replacementKeys) {
    const entry = seed.find((candidate) => candidate.key === key);
    assert.ok(entry?.commonsFile?.trim(), `${key} 대체 Commons 파일이 없습니다`);
  }
});

test("상추와 양상추를 서로 다른 Commons 수집 대상으로 유지한다", () => {
  const lettuce = seed.find((entry) => entry.key === "lettuce");
  const iceberg = seed.find((entry) => entry.key === "iceberg-lettuce");

  assert.equal(lettuce?.name, "상추");
  assert.equal(lettuce?.aliases.includes("양상추"), false);
  assert.equal(iceberg?.name, "양상추");
});

test("메추리알을 일반 달걀 이미지의 별칭으로 취급하지 않는다", () => {
  const egg = seed.find((entry) => entry.key === "egg");
  assert.equal(egg?.aliases.includes("메추리알"), false);
});

test("현재 냉장고에서 이모지로 남은 재료는 명시적인 Commons 후보를 가진다", () => {
  const expectedKeys = [
    "gochujang",
    "salted-shrimp",
    "shrimp",
    "milk",
    "zucchini",
    "potato",
    "perilla-leaf",
    "onion",
    "eggplant",
    "salad",
    "apple",
    "cabbage",
  ];

  for (const key of expectedKeys) {
    const entry = seed.find((candidate) => candidate.key === key);
    assert.ok(entry, `${key} 시드가 없습니다`);
    assert.ok(entry.commonsFile?.trim(), `${key} Commons 파일이 지정되지 않았습니다`);
  }
});

test("재고에 남은 오타 표기도 올바른 이미지 항목으로 연결한다", () => {
  const saltedShrimp = seed.find((entry) => entry.key === "salted-shrimp");
  const perillaLeaf = seed.find((entry) => entry.key === "perilla-leaf");

  assert.ok(saltedShrimp?.aliases.includes("새우젖"));
  assert.ok(perillaLeaf?.aliases.includes("꺳잎"));
});

test("추가 검수 대상 열두 건을 무료 카탈로그에서 모두 승인한다", () => {
  const expectedKeys = [
    "gochujang",
    "salted-shrimp",
    "shrimp",
    "milk",
    "zucchini",
    "potato",
    "perilla-leaf",
    "onion",
    "eggplant",
    "salad",
    "apple",
    "cabbage",
  ];

  for (const key of expectedKeys) {
    assert.equal(freeReview[key], "approved", `${key}가 무료 검수 목록에 없습니다`);
  }
});
