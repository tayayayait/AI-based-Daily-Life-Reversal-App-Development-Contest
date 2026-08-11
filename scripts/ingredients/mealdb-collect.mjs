/**
 * mealdb-map.json 의 재료 이미지를 내려받아 기존 검수 파이프라인에 얹습니다.
 *
 *   node scripts/ingredients/mealdb-fetch.mjs      # 먼저 목록/존재 확인
 *   node scripts/ingredients/mealdb-collect.mjs [--only tofu,kimchi] [--force]
 *   node scripts/ingredients/contact-sheet.mjs     # 이후는 기존 흐름 그대로
 *
 * collect.mjs(Commons) 와 같은 .cache/candidates.json 에 같은 모양으로 씁니다.
 * 그래서 contact-sheet.mjs 와 publish.mjs 는 고치지 않아도 됩니다.
 * mealdb 가 null 인 항목은 여기서 건너뛰고 collect.mjs 가 Commons 에서 찾습니다.
 *
 * 라이선스: TheMealDB 는 사진마다 저작자를 밝히지 않고 사이트 약관을 따릅니다.
 * 상업 배포 시 Patreon 서포터 등록을 요구하므로, 승인 전에 반드시 확인하세요.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(HERE, ".cache");
const IMAGE_DIR = path.join(CACHE_DIR, "images");
const UA = "ilsang-dwijibgi/1.0 (ingredient catalog build; contact: ymj620@gmail.com)";

/** 200x200(Small) 은 타일에는 충분하지만 상세 화면에서 흐려집니다. 350x350 을 씁니다. */
const SIZE = "Medium";
const LICENSE = "TheMealDB Terms of Use";
const LICENSE_URL = "https://www.themealdb.com/api.php";

const args = process.argv.slice(2);
const only = args.includes("--only")
  ? new Set(args[args.indexOf("--only") + 1].split(",").map((s) => s.trim()))
  : null;
const force = args.includes("--force");

const imageUrlFor = (name) =>
  `https://www.themealdb.com/images/ingredients/${encodeURIComponent(name)}-${SIZE}.png`;

const pageUrlFor = (entry) =>
  `https://www.themealdb.com/ingredient/${entry.id}-${encodeURIComponent(entry.name)}`;

async function main() {
  await mkdir(IMAGE_DIR, { recursive: true });

  const map = JSON.parse(await readFile(path.join(HERE, "mealdb-map.json"), "utf8"));

  const listPath = path.join(CACHE_DIR, "mealdb-ingredients.json");
  if (!existsSync(listPath)) {
    throw new Error("먼저 node scripts/ingredients/mealdb-fetch.mjs 를 돌리세요.");
  }
  const list = JSON.parse(await readFile(listPath, "utf8"));
  const byLowerName = new Map(list.ingredients.map((entry) => [entry.name.toLowerCase(), entry]));

  const candidatesPath = path.join(CACHE_DIR, "candidates.json");
  const candidates = existsSync(candidatesPath)
    ? JSON.parse(await readFile(candidatesPath, "utf8"))
    : {};

  const targets = map
    .filter((entry) => entry.mealdb !== null)
    .filter((entry) => !only || only.has(entry.key));

  let collected = 0;
  let skipped = 0;
  const failures = [];

  for (const [index, entry] of targets.entries()) {
    const prefix = `[${index + 1}/${targets.length}] ${entry.name}`;

    // Commons 에서 이미 승인해 둔 것을 덮어쓰지 않습니다.
    if (!force && candidates[entry.key]?.source === "themealdb") {
      skipped += 1;
      continue;
    }

    const listed = byLowerName.get(entry.mealdb.toLowerCase());
    if (!listed?.hasImage) {
      failures.push(`${entry.key}: TheMealDB 에 "${entry.mealdb}" 이미지 없음`);
      console.log(`${prefix} — 이미지 없음`);
      continue;
    }

    try {
      const url = imageUrlFor(listed.name);
      const response = await fetch(url, { headers: { "User-Agent": UA } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const localFile = `${entry.key}.png`;
      const localPath = path.join(IMAGE_DIR, localFile);
      await writeFile(localPath, Buffer.from(await response.arrayBuffer()));
      const stats = await stat(localPath);

      candidates[entry.key] = {
        key: entry.key,
        name: entry.name,
        category: entry.category,
        emoji: entry.emoji,
        aliases: entry.aliases ?? [],

        source: "themealdb",
        sourceUrl: pageUrlFor(listed),
        originalUrl: url,
        fileTitle: listed.name,
        // TheMealDB 는 개별 촬영자를 공개하지 않습니다. 사이트 자체를 저작자로 남깁니다.
        author: "TheMealDB",
        license: LICENSE,
        licenseUrl: LICENSE_URL,
        attributionRequired: true,
        attributionText: `${listed.name} image via TheMealDB (themealdb.com)`,

        localFile,
        bytes: stats.size,
        status: "pending",
      };

      collected += 1;
      console.log(`${prefix} — ${listed.name} (${Math.round(stats.size / 1024)}KB)`);
    } catch (error) {
      failures.push(`${entry.key}: ${error.message ?? error}`);
      console.log(`${prefix} — 실패: ${error.message ?? error}`);
    }
  }

  await writeFile(candidatesPath, JSON.stringify(candidates, null, 2) + "\n");

  const needsCommons = map.filter((entry) => entry.mealdb === null);

  console.log(`\n수집 ${collected}건 / 건너뜀 ${skipped}건 / 실패 ${failures.length}건`);
  if (failures.length) {
    console.log("\n문제:");
    for (const failure of failures) console.log(`  - ${failure}`);
  }
  console.log(
    `\nTheMealDB 에 없어 Commons 로 넘겨야 하는 항목 ${needsCommons.length}건:\n` +
      `  node scripts/ingredients/collect.mjs --only ${needsCommons.map((e) => e.key).join(",")}`,
  );
  console.log(`\n다음: node scripts/ingredients/contact-sheet.mjs`);
}

await main();
