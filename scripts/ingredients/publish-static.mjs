/**
 * 검수를 통과한 이미지를 정적 자산으로 굽습니다. Supabase 를 쓰지 않습니다.
 *
 *   node scripts/ingredients/publish-static.mjs [--dry-run] [--review-file path]
 *                                                 [--quality 82] [--size 224]
 *
 * 산출물
 *   public/ingredients/<key>.webp          — 앱이 그대로 서빙하는 이미지
 *   src/lib/ingredient-catalog.generated.ts — 별칭/출처/라이선스가 박힌 카탈로그
 *
 * 카탈로그는 런타임에 바뀌지 않는 데이터입니다. DB 에 두면 앱이 뜰 때마다
 * 왕복이 한 번 더 생기고 Storage 대역폭도 나갑니다. 전체가 WebP 로 3MB 남짓이라
 * 정적 자산으로 두는 편이 빠르고 쌉니다. Supabase 경로가 필요하면
 * publish.mjs 가 그대로 남아 있습니다.
 *
 * 낡은 판정 방지: review.json 을 저장한 뒤에 이미지 파일이 바뀌었다면
 * 그 승인은 다른 사진에 대한 것이므로 굽지 않고 재검수를 요구합니다.
 */
import { readFile, writeFile, mkdir, stat, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import {
  buildPublishedAttributionText,
  decodeHtmlEntities,
  normalizePublishedLicenseUrl,
} from "./attribution.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(HERE, ".cache");
const IMAGE_DIR = path.join(CACHE_DIR, "images");
const PROJECT = path.join(HERE, "../..");
const OUT_IMAGES = path.join(PROJECT, "public/ingredients");
const OUT_MODULE = path.join(PROJECT, "src/lib/ingredient-catalog.generated.ts");

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
/**
 * 검수를 건너뛰고 수집한 것을 전부 굽습니다.
 * 사람이 본 적 없는 사진이 그대로 서비스에 나갑니다. 확인하고 쓰세요.
 */
const approveAll = args.includes("--approve-all");
const stringArg = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index === -1 ? fallback : args[index + 1];
};
const numberArg = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index === -1 ? fallback : Number(args[index + 1]);
};
/** 냉장고 타일은 56px 안팎입니다. 2x 를 덮으면서 상세 화면에서도 버티는 크기입니다. */
const SIZE = numberArg("--size", 224);
const QUALITY = numberArg("--quality", 82);

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

async function main() {
  const candidatesPath = path.join(CACHE_DIR, "candidates.json");
  const reviewFile = stringArg("--review-file", null);
  if (reviewFile !== null && !reviewFile)
    throw new Error("--review-file 뒤에 파일 경로가 필요합니다.");
  const reviewPath = reviewFile
    ? path.resolve(PROJECT, reviewFile)
    : path.join(CACHE_DIR, "review.json");

  if (!existsSync(candidatesPath)) throw new Error("candidates.json 이 없습니다. 먼저 수집하세요.");
  if (!approveAll && !existsSync(reviewPath)) {
    throw new Error(
      `${reviewPath} 이 없습니다.\n` +
        "node scripts/ingredients/contact-sheet.mjs 로 검수 시트를 만들고 판정한 뒤 " +
        "해당 경로로 저장하세요.\n" +
        "검수 없이 전부 굽고 싶으면 --approve-all 을 쓰세요.",
    );
  }

  const candidates = await readJson(candidatesPath);
  const review = approveAll ? {} : await readJson(reviewPath);

  // --approve-all 이면 비교할 판정이 없으므로 낡음 검사도 의미가 없습니다.
  const reviewedAt = approveAll ? Infinity : (await stat(reviewPath)).mtimeMs;

  const approved = approveAll
    ? Object.keys(candidates)
    : Object.entries(review)
        .filter(([, verdict]) => verdict === "approved")
        .map(([key]) => key);

  if (approveAll) {
    console.log(
      "⚠ --approve-all: 검수를 건너뜁니다. 사람이 본 적 없는 사진이 그대로 배포됩니다.\n" +
        "  나중에 걸러내려면 contact-sheet.mjs 로 판정한 뒤 플래그 없이 다시 돌리세요.\n",
    );
  }

  const ready = [];
  const stale = [];
  const problems = [];

  for (const key of approved) {
    const candidate = candidates[key];
    if (!candidate) {
      problems.push(`${key}: candidates.json 에 없음`);
      continue;
    }

    const localPath = path.join(IMAGE_DIR, candidate.localFile);
    if (!existsSync(localPath)) {
      problems.push(`${key}: 로컬 이미지 없음 (${candidate.localFile})`);
      continue;
    }

    // 판정 이후에 이미지가 교체됐다면 그 승인은 다른 사진에 대한 것입니다.
    const imageChangedAt = (await stat(localPath)).mtimeMs;
    if (imageChangedAt > reviewedAt) {
      stale.push(`${key} (${candidate.name}) — ${candidate.source}`);
      continue;
    }

    ready.push({ candidate, localPath });
  }

  // 후보 하나라도 누락되거나 검수 뒤 바뀌었다면 아무 산출물도 건드리지 않습니다.
  // 부분 카탈로그가 정상 배포처럼 보이는 것이 이미지 한 장의 실패보다 더 위험합니다.
  if (stale.length || problems.length) {
    console.log(
      (approveAll
        ? `검수 없이 전체 ${approved.length}건`
        : `검수 ${Object.keys(review).length}건 중 승인 ${approved.length}건`) +
        (dryRun ? "  (dry-run — 아무것도 쓰지 않습니다)" : ""),
    );
    console.log("\n구운 이미지 0건");

    if (stale.length) {
      console.log(`\n판정 이후 이미지가 바뀌어 배포를 중단한 항목 ${stale.length}건:`);
      for (const item of stale) console.log(`  ! ${item}`);
      console.log("  → node scripts/ingredients/contact-sheet.mjs 로 다시 판정하세요.");
    }

    if (problems.length) {
      console.log(`\n문제 ${problems.length}건 — 배포를 중단했습니다:`);
      for (const problem of problems) console.log(`  - ${problem}`);
    }

    process.exitCode = 1;
    return;
  }

  const baked = [];
  for (const { candidate, localPath } of ready) {
    if (dryRun) {
      baked.push({ candidate, bytes: 0, webp: null });
      continue;
    }

    const webp = await sharp(localPath)
      .resize(SIZE, SIZE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: QUALITY })
      .toBuffer();

    baked.push({ candidate, bytes: webp.length, webp });
  }

  if (!dryRun) {
    // 모든 변환과 생성 파일 포맷을 먼저 끝낸 뒤 실제 산출물을 갱신합니다.
    // 변환 실패 시 기존 서비스 카탈로그가 그대로 남도록 하기 위함입니다.
    const source = renderModule(baked.map((item) => item.candidate));
    const formattedSource = await format(source);

    for (const item of baked) {
      await writeFile(path.join(OUT_IMAGES, `${item.candidate.key}.webp`), item.webp);
    }
    await writeFile(OUT_MODULE, formattedSource);

    // 반려되거나 빠진 항목의 이미지가 public 에 남아 있으면 지웁니다.
    const keep = new Set(baked.map((item) => `${item.candidate.key}.webp`));
    for (const file of await readdir(OUT_IMAGES)) {
      if (file.endsWith(".webp") && !keep.has(file)) {
        await rm(path.join(OUT_IMAGES, file));
      }
    }
  }

  const totalBytes = baked.reduce((sum, item) => sum + item.bytes, 0);

  console.log(
    (approveAll
      ? `검수 없이 전체 ${approved.length}건`
      : `검수 ${Object.keys(review).length}건 중 승인 ${approved.length}건`) +
      (dryRun ? "  (dry-run — 아무것도 쓰지 않습니다)" : ""),
  );
  console.log(
    `\n구운 이미지 ${baked.length}건` +
      (dryRun ? "" : ` (${(totalBytes / 1024 / 1024).toFixed(2)}MB, ${SIZE}px WebP q${QUALITY})`),
  );

  if (!dryRun && baked.length) {
    console.log(`\n→ ${path.relative(PROJECT, OUT_IMAGES)}/`);
    console.log(`→ ${path.relative(PROJECT, OUT_MODULE)}`);
  }
}

const quote = (value) =>
  value === null || value === undefined ? "null" : JSON.stringify(String(value));

/**
 * 생성 파일도 프로젝트 포맷 규칙을 따르게 합니다.
 * 그러지 않으면 lint 가 매번 걸리고, 생성기를 고칠 때마다 diff 가 지저분해집니다.
 */
async function format(source) {
  const prettier = await import("prettier");
  const options = (await prettier.resolveConfig(OUT_MODULE)) ?? {};
  return prettier.format(source, { ...options, filepath: OUT_MODULE });
}

/** 사람이 고칠 파일이 아니므로 읽기 좋은 것보다 형식이 일정한 쪽을 택합니다. */
function renderModule(candidates) {
  const sorted = [...candidates].sort((a, b) => a.key.localeCompare(b.key));

  const entries = sorted
    .map((candidate) => {
      const aliases = (candidate.aliases ?? []).map((alias) => quote(alias)).join(", ");
      return `  {
    key: ${quote(candidate.key)},
    displayName: ${quote(candidate.name)},
    category: ${quote(candidate.category)},
    emoji: ${quote(candidate.emoji)},
    imageUrl: ${quote(`/ingredients/${candidate.key}.webp`)},
    aliases: [${aliases}],
    attribution: {
      source: ${quote(candidate.source)},
      sourceUrl: ${quote(candidate.sourceUrl)},
      originalUrl: ${quote(candidate.originalUrl)},
      author: ${quote(decodeHtmlEntities(candidate.author))},
      license: ${quote(candidate.license)},
      licenseUrl: ${quote(normalizePublishedLicenseUrl(candidate.licenseUrl))},
      attributionRequired: ${candidate.attributionRequired !== false},
      attributionText: ${quote(buildPublishedAttributionText(candidate))},
    },
  },`;
    })
    .join("\n");

  return `// 이 파일은 scripts/ingredients/publish-static.mjs 가 생성합니다. 직접 고치지 마세요.
// 다시 만들려면: node scripts/ingredients/publish-static.mjs
import type { IngredientImageEntry } from "./ingredient-catalog";

export const INGREDIENT_CATALOG_GENERATED_AT = ${quote(new Date().toISOString())};

export const INGREDIENT_CATALOG_ENTRIES: readonly IngredientImageEntry[] = [
${entries}
];
`;
}

await mkdir(OUT_IMAGES, { recursive: true });
await main();
