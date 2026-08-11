/**
 * TheMealDB 재료 목록을 받아 이미지 실존 여부까지 확인해 캐시에 남깁니다.
 *
 *   node scripts/ingredients/mealdb-fetch.mjs [--force]
 *
 * Commons(Wikidata)와 달리 TheMealDB 이미지는 흰 배경으로 스타일이 통일돼 있어
 * 타일에 그대로 쓰기 좋습니다. 다만 목록에 이름이 있어도 이미지 파일이 없는
 * 경우가 있어서, -Small 썸네일에 HEAD 를 쳐 실제로 존재하는 것만 남깁니다.
 *
 * 결과: .cache/mealdb-ingredients.json
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(HERE, ".cache");
const OUT = path.join(CACHE_DIR, "mealdb-ingredients.json");

const LIST_URL = "https://www.themealdb.com/api/json/v1/1/list.php?i=list";
const UA = "ilsang-dwijibgi/1.0 (ingredient catalog build; contact: ymj620@gmail.com)";
const CONCURRENCY = 12;

const force = process.argv.includes("--force");

/** -Small 은 14KB 안팎, 원본은 600KB 까지 갑니다. 타일에는 Small 만 씁니다. */
export const imageUrlFor = (name, size = "Small") =>
  `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}` +
  (size ? `-${size}` : "") +
  ".png";

/**
 * HEAD 로 존재 여부만 확인합니다.
 * TheMealDB 는 없는 파일에 정직하게 404 를 주므로 상태 코드만 보면 됩니다.
 * (Spoonacular 는 404 에도 플레이스홀더 이미지 본문을 실어 보내므로 이 방식이 통하지 않습니다.)
 */
async function imageExists(name) {
  try {
    const response = await fetch(imageUrlFor(name), {
      method: "HEAD",
      headers: { "User-Agent": UA },
    });
    return {
      ok: response.ok,
      status: response.status,
      bytes: Number(response.headers.get("content-length")) || null,
    };
  } catch (error) {
    return { ok: false, status: 0, bytes: null, error: String(error.message ?? error) };
  }
}

/** 동시 요청 수를 묶어 두는 최소한의 워커 풀입니다. */
async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  let done = 0;

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await worker(items[index], index);
        done += 1;
        if (done % 100 === 0) console.log(`   ... ${done}/${items.length} 확인`);
      }
    }),
  );

  return results;
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });

  if (!force && existsSync(OUT)) {
    const cached = JSON.parse(await readFile(OUT, "utf8"));
    console.log(`이미 ${cached.ingredients.length}건이 캐시돼 있습니다. 다시 받으려면 --force`);
    return;
  }

  console.log("TheMealDB 재료 목록 요청...");
  const response = await fetch(LIST_URL, { headers: { "User-Agent": UA } });
  if (!response.ok) throw new Error(`목록 요청 실패 HTTP ${response.status}`);

  const listed = (await response.json()).meals ?? [];
  console.log(`목록 ${listed.length}건. 이미지 존재 여부 확인 중 (동시 ${CONCURRENCY})...`);

  const ingredients = await mapPool(listed, CONCURRENCY, async (meal) => {
    const name = meal.strIngredient.trim();
    const probe = await imageExists(name);

    return {
      id: meal.idIngredient,
      name,
      description: meal.strDescription?.trim() || null,
      type: meal.strType?.trim() || null,
      hasImage: probe.ok,
      httpStatus: probe.status,
      bytes: probe.bytes,
      imageUrl: probe.ok ? imageUrlFor(name) : null,
    };
  });

  const withImage = ingredients.filter((entry) => entry.hasImage);

  await writeFile(
    OUT,
    JSON.stringify(
      {
        source: "themealdb",
        fetchedAt: new Date().toISOString(),
        listUrl: LIST_URL,
        imagePattern: "https://www.themealdb.com/images/ingredients/{name}-Small.png",
        total: ingredients.length,
        withImage: withImage.length,
        ingredients,
      },
      null,
      2,
    ) + "\n",
  );

  console.log(
    `\n전체 ${ingredients.length}건 / 이미지 있음 ${withImage.length}건 / 없음 ${ingredients.length - withImage.length}건`,
  );
  console.log(`→ ${path.relative(process.cwd(), OUT)}`);
}

await main();
