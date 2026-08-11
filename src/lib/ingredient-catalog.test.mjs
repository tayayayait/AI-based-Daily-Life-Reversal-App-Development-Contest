import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  collectAttributions,
  createIngredientCatalog,
  normalizeIngredientName,
  parseIngredientCatalogRows,
} from "./ingredient-catalog.ts";
import { INGREDIENT_CATALOG_ENTRIES } from "./ingredient-catalog.generated.ts";

const cabbage = {
  key: "cabbage",
  displayName: "양배추",
  category: "채소",
  emoji: "🥬",
  imageUrl: "https://example.supabase.co/storage/v1/object/public/ingredient-images/cabbage.webp",
  aliases: ["쌈양배추", "green cabbage"],
  attribution: {
    source: "wikimedia",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Witte_kool.jpg",
    originalUrl: "https://upload.wikimedia.org/wikipedia/commons/x/Witte_kool.jpg",
    author: "Rasbak",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    attributionRequired: true,
    attributionText: "Rasbak, CC BY-SA 3.0, via Wikimedia Commons",
  },
};

test("배포 카탈로그 97건은 고유한 WebP 파일과 완전한 출처 정보를 가진다", async () => {
  assert.equal(INGREDIENT_CATALOG_ENTRIES.length, 97);
  assert.equal(new Set(INGREDIENT_CATALOG_ENTRIES.map((entry) => entry.key)).size, 97);
  assert.equal(new Set(INGREDIENT_CATALOG_ENTRIES.map((entry) => entry.imageUrl)).size, 97);

  for (const entry of INGREDIENT_CATALOG_ENTRIES) {
    assert.equal(entry.imageUrl, `/ingredients/${entry.key}.webp`);
    assert.ok(entry.attribution?.sourceUrl?.startsWith("https://"), `${entry.key} 원본 URL`);
    assert.ok(entry.attribution?.originalUrl?.startsWith("https://"), `${entry.key} 파일 URL`);
    assert.ok(entry.attribution?.license, `${entry.key} 라이선스`);
    if (entry.attribution?.licenseUrl) {
      assert.ok(entry.attribution.licenseUrl.startsWith("https://"), `${entry.key} 라이선스 URL`);
    }
    if (entry.attribution?.attributionRequired) {
      assert.ok(entry.attribution.author, `${entry.key} 저작자`);
      assert.match(entry.attribution.attributionText ?? "", /크기 조정·WebP 변환/u);
    }

    const image = await readFile(new URL(`../../public${entry.imageUrl}`, import.meta.url));
    assert.equal(image.subarray(0, 4).toString("ascii"), "RIFF", `${entry.key} RIFF 헤더`);
    assert.equal(image.subarray(8, 12).toString("ascii"), "WEBP", `${entry.key} WebP 헤더`);
  }
});

test("정규화가 수량·단위·수식어를 걷어낸다", () => {
  assert.equal(normalizeIngredientName("양배추"), "양배추");
  assert.equal(normalizeIngredientName("유기농 양배추 1/2통"), "양배추");
  assert.equal(normalizeIngredientName("우유 1L"), "우유");
  assert.equal(normalizeIngredientName("  대파 2단  "), "대파");
  assert.equal(normalizeIngredientName("돼지고기 목살 500g"), "돼지고기목살");
  assert.equal(normalizeIngredientName("냉동 새우 (자숙)"), "새우");
  assert.equal(normalizeIngredientName("냉동새우"), "새우");
  assert.equal(normalizeIngredientName("다진마늘"), "마늘");
});

test("수식어와 첫 글자가 겹치는 재료명을 망가뜨리지 않는다", () => {
  // 문자열 전체 치환이면 '간장' → '장', '생강' → '강' 이 되어 조회가 깨집니다.
  assert.equal(normalizeIngredientName("간장"), "간장");
  assert.equal(normalizeIngredientName("생강"), "생강");
  assert.equal(normalizeIngredientName("한우"), "한우");
  assert.equal(normalizeIngredientName("생수"), "생수");
  assert.equal(normalizeIngredientName("고추장"), "고추장");
  assert.equal(normalizeIngredientName("햇반"), "햇반");
});

test("등록된 재료는 별칭·표기 변형으로도 찾힌다", () => {
  const catalog = createIngredientCatalog([cabbage]);

  for (const name of ["양배추", "양배추 1통", "유기농 양배추", "쌈양배추", "Green Cabbage"]) {
    assert.equal(catalog.lookup(name)?.key, "cabbage", `'${name}' 조회 실패`);
  }
});

test("등록되지 않은 재료는 null 을 돌려준다 (이모지 fallback 으로 넘어감)", () => {
  const catalog = createIngredientCatalog([cabbage]);

  assert.equal(catalog.lookup("두리안"), null);
  assert.equal(catalog.lookup(""), null);
  assert.equal(catalog.lookup("500g"), null);
});

test("부분 일치로 엉뚱한 이미지를 매칭하지 않는다", () => {
  const catalog = createIngredientCatalog([
    cabbage,
    { ...cabbage, key: "lettuce", displayName: "상추", aliases: [] },
  ]);

  // '양배추'와 '상추'는 서로의 부분 문자열이 아니지만, 느슨한 매칭이면 '배추'가 걸릴 수 있습니다.
  assert.equal(catalog.lookup("배추"), null);
  assert.equal(catalog.lookup("양배추김치"), null);
});

test("먼저 등록된 항목이 별칭 충돌에서 이긴다", () => {
  const catalog = createIngredientCatalog([
    cabbage,
    { ...cabbage, key: "cabbage-red", displayName: "적양배추", aliases: ["양배추"] },
  ]);

  assert.equal(catalog.lookup("양배추")?.key, "cabbage");
  assert.equal(catalog.lookup("적양배추")?.key, "cabbage-red");
});

test("Supabase 행을 파싱하고 형식이 어긋난 행은 버린다", () => {
  const entries = parseIngredientCatalogRows([
    {
      key: "cabbage",
      display_name: "양배추",
      category: "채소",
      emoji: "🥬",
      image_url: "https://example.supabase.co/cabbage.webp",
      aliases: ["쌈양배추", 42],
      source: "wikimedia",
      source_url: "https://commons.wikimedia.org/wiki/File:Witte_kool.jpg",
      original_url: "https://upload.wikimedia.org/x.jpg",
      author: "Rasbak",
      license: "CC BY-SA 3.0",
      license_url: "https://creativecommons.org/licenses/by-sa/3.0/",
      attribution_required: true,
      attribution_text: "Rasbak, CC BY-SA 3.0, via Wikimedia Commons",
    },
    { key: "broken", display_name: "깨진행", category: "채소", emoji: "🥬" }, // image_url 없음
    { key: "bad-category", display_name: "x", category: "우주", emoji: "?", image_url: "u" },
    null,
  ]);

  assert.equal(entries.length, 1);
  assert.equal(entries[0].key, "cabbage");
  assert.deepEqual(entries[0].aliases, ["쌈양배추"]);
  assert.equal(entries[0].attribution?.author, "Rasbak");
  assert.equal(entries[0].attribution?.license, "CC BY-SA 3.0");
});

test("크레딧 목록은 저작자 표시가 필요한 항목만 모은다", () => {
  const catalog = createIngredientCatalog([
    cabbage,
    {
      ...cabbage,
      key: "own-photo",
      displayName: "직접 촬영",
      attribution: {
        source: "original",
        sourceUrl: null,
        originalUrl: null,
        author: null,
        license: null,
        licenseUrl: null,
        attributionRequired: false,
        attributionText: null,
      },
    },
  ]);

  const credits = collectAttributions(catalog);
  assert.equal(credits.length, 1);
  assert.equal(credits[0].attribution.author, "Rasbak");
});

test("현재 냉장고에서 이모지로 남은 재료를 무료 이미지로 조회한다", () => {
  const catalog = createIngredientCatalog(INGREDIENT_CATALOG_ENTRIES);
  const expected = {
    고추장: "gochujang",
    새우젖: "salted-shrimp",
    새우: "shrimp",
    "우유 1L": "milk",
    애호박: "zucchini",
    감자: "potato",
    꺳잎: "perilla-leaf",
    양파: "onion",
    가지: "eggplant",
    샐러드: "salad",
    사과: "apple",
    양배추: "cabbage",
  };

  for (const [name, key] of Object.entries(expected)) {
    const entry = catalog.lookup(name);
    assert.equal(entry?.key, key, `${name} 이미지 조회 실패`);
    assert.match(entry?.imageUrl ?? "", /^\/ingredients\/.+\.webp$/u);
  }
});
