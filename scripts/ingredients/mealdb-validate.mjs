/**
 * mealdb-map.json 을 기계적으로 검증합니다.
 *
 *   node scripts/ingredients/mealdb-validate.mjs
 *
 * 손으로 쓴 매핑이라 오타가 나기 쉽습니다. 다음을 잡습니다.
 *   1) mealdb 이름이 실제 목록에 있고 이미지도 존재하는가 (대소문자 무시 대조)
 *   2) key 가 중복되지 않는가
 *   3) category 가 앱이 아는 값인가
 *   4) 정규화 후 별칭이 서로 부딪히지 않는가
 *      — '다진돼지고기' → '돼지고기' 처럼 수식어가 떨어져 나가 겹치는 경우를 잡습니다
 *   5) seed.json 의 기존 항목을 빠뜨리지 않았는가
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { normalizeIngredientName } from "./normalize.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CATEGORIES = new Set([
  "채소",
  "과일",
  "육류",
  "수산물",
  "유제품",
  "달걀",
  "양념",
  "가공식품",
  "기타",
]);

const readJson = async (file) => JSON.parse(await readFile(path.join(HERE, file), "utf8"));

const map = await readJson("mealdb-map.json");
const seed = await readJson("seed.json");
const mealdb = await readJson(".cache/mealdb-ingredients.json");

/** TheMealDB 는 대소문자 표기가 들쭉날쭉해서 소문자로 맞춰 대조합니다. */
const byLowerName = new Map(mealdb.ingredients.map((entry) => [entry.name.toLowerCase(), entry]));

const errors = [];
const warnings = [];

// 1) mealdb 이름 대조
for (const entry of map) {
  if (entry.mealdb === null) continue;

  const found = byLowerName.get(entry.mealdb.toLowerCase());
  if (!found) {
    errors.push(`${entry.key} (${entry.name}): TheMealDB 목록에 없는 이름 "${entry.mealdb}"`);
  } else if (!found.hasImage) {
    errors.push(`${entry.key} (${entry.name}): "${entry.mealdb}" 는 목록에 있으나 이미지 없음`);
  } else if (found.name !== entry.mealdb) {
    warnings.push(`${entry.key}: 표기 차이 "${entry.mealdb}" → 실제 "${found.name}"`);
  }
}

// 2) key 중복
const seenKeys = new Set();
for (const entry of map) {
  if (seenKeys.has(entry.key)) errors.push(`key 중복: ${entry.key}`);
  seenKeys.add(entry.key);
}

// 3) category
for (const entry of map) {
  if (!CATEGORIES.has(entry.category)) {
    errors.push(`${entry.key}: 알 수 없는 category "${entry.category}"`);
  }
}

// 4) 정규화 후 별칭 충돌
const aliasOwner = new Map();
for (const entry of map) {
  for (const alias of [entry.key, entry.name, ...(entry.aliases ?? [])]) {
    const normalized = normalizeIngredientName(alias);
    if (!normalized) continue;

    const owner = aliasOwner.get(normalized);
    if (owner && owner !== entry.key) {
      warnings.push(
        `별칭 충돌: "${alias}" → "${normalized}" 를 ${owner} 가 이미 차지함 (${entry.key} 는 조회 불가)`,
      );
    } else {
      aliasOwner.set(normalized, entry.key);
    }
  }
}

// 5) seed.json 누락 — key 를 이번에 재정리했으므로 조회 가능 여부로 봅니다.
//    별칭으로 닿을 수 있으면 누락이 아닙니다.
const missingFromSeed = seed
  .filter((entry) => !aliasOwner.has(normalizeIngredientName(entry.name)))
  .map((entry) => `${entry.name} (${entry.key})`);

// 리포트
const withImage = map.filter((entry) => entry.mealdb !== null);
const withoutImage = map.filter((entry) => entry.mealdb === null);

console.log(`매핑 ${map.length}건`);
console.log(`  · TheMealDB 이미지 연결 ${withImage.length}건`);
console.log(`  · 연결 없음(Commons/이모지 fallback) ${withoutImage.length}건`);
console.log(`  · 별칭 포함 조회 키 ${aliasOwner.size}개`);

if (missingFromSeed.length) {
  console.log(`\nseed.json 에 있는데 매핑에 없는 항목 ${missingFromSeed.length}건:`);
  for (const name of missingFromSeed) console.log(`  - ${name}`);
}

if (warnings.length) {
  console.log(`\n경고 ${warnings.length}건:`);
  for (const warning of warnings) console.log(`  ! ${warning}`);
}

if (errors.length) {
  console.log(`\n오류 ${errors.length}건:`);
  for (const error of errors) console.log(`  ✗ ${error}`);
  process.exitCode = 1;
} else {
  console.log(`\n오류 없음.`);
}
