/**
 * 검수를 통과한 이미지만 Supabase Storage 에 올리고 카탈로그 행을 씁니다.
 *
 *   SUPABASE_SERVICE_ROLE_KEY=... node scripts/ingredients/publish.mjs [--dry-run]
 *
 * review.json 에서 'approved' 인 항목만 처리합니다. 그 외(rejected/pending)는
 * 건드리지 않으므로, 이미 올라간 행이 있다면 status 를 내려 앱에서 감춥니다.
 *
 * service_role 키는 RLS 를 우회하므로 절대 커밋하거나 클라이언트에 넣지 마세요.
 */
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(HERE, ".cache");
const BUCKET = "ingredient-images";
const dryRun = process.argv.includes("--dry-run");

function readEnvFile(file) {
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.trimStart().startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [
          line.slice(0, index).trim(),
          line
            .slice(index + 1)
            .trim()
            .replace(/^["']|["']$/g, ""),
        ];
      }),
  );
}

const env = {
  ...readEnvFile(path.join(HERE, "../../.env")),
  ...readEnvFile(path.join(HERE, "../../.env.local")),
  ...process.env,
};

const supabaseUrl = env.VITE_SUPABASE_URL;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) throw new Error("VITE_SUPABASE_URL 이 없습니다 (.env 확인).");

// --dry-run 은 아무것도 쓰지 않으므로 키 없이도 돌려볼 수 있습니다.
if (!serviceRoleKey && !dryRun) {
  throw new Error(
    "SUPABASE_SERVICE_ROLE_KEY 가 필요합니다.\n" +
      "Supabase 대시보드 → Project Settings → API → service_role 키를 환경변수로 넘기세요.\n" +
      "예) SUPABASE_SERVICE_ROLE_KEY=... node scripts/ingredients/publish.mjs\n" +
      "먼저 무엇이 올라갈지만 보려면 --dry-run 을 쓰세요.",
  );
}

const supabase = serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const candidates = JSON.parse(await readFile(path.join(CACHE_DIR, "candidates.json"), "utf8"));

const reviewPath = path.join(CACHE_DIR, "review.json");
if (!existsSync(reviewPath)) {
  throw new Error(
    `${reviewPath} 이 없습니다.\n` +
      "node scripts/ingredients/contact-sheet.mjs 로 검수 시트를 만들고, " +
      "브라우저에서 판정한 뒤 review.json 을 이 경로에 저장하세요.",
  );
}
const review = JSON.parse(await readFile(reviewPath, "utf8"));

const contentTypeFor = (file) =>
  file.endsWith(".png") ? "image/png" : file.endsWith(".webp") ? "image/webp" : "image/jpeg";

const approvedKeys = Object.entries(review)
  .filter(([, verdict]) => verdict === "approved")
  .map(([key]) => key);

console.log(
  `검수 결과: 승인 ${approvedKeys.length} / 전체 ${Object.keys(review).length}` +
    (dryRun ? "  (dry-run — 아무것도 쓰지 않습니다)" : ""),
);

let uploaded = 0;
let written = 0;
const problems = [];

for (const key of approvedKeys) {
  const candidate = candidates[key];
  if (!candidate) {
    problems.push(`${key}: candidates.json 에 없음`);
    continue;
  }

  const storagePath = candidate.localFile;
  const localPath = path.join(CACHE_DIR, "images", candidate.localFile);

  if (!existsSync(localPath)) {
    problems.push(`${key}: 로컬 이미지 없음 (${localPath})`);
    continue;
  }

  if (dryRun) {
    console.log(`  · ${candidate.name} → ${storagePath} (${candidate.license})`);
    continue;
  }

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, await readFile(localPath), {
      contentType: contentTypeFor(storagePath),
      upsert: true,
      cacheControl: "31536000",
    });

  if (uploadError) {
    problems.push(`${key}: 업로드 실패 — ${uploadError.message}`);
    continue;
  }
  uploaded += 1;

  const { error: rowError } = await supabase.from("ingredient_images").upsert(
    {
      key: candidate.key,
      display_name: candidate.name,
      category: candidate.category,
      emoji: candidate.emoji,
      storage_path: storagePath,
      status: "approved",
      source: candidate.source,
      source_url: candidate.sourceUrl,
      original_url: candidate.originalUrl,
      source_file_title: candidate.fileTitle,
      author: candidate.author,
      license: candidate.license,
      license_url: candidate.licenseUrl,
      attribution_required: candidate.attributionRequired !== false,
      attribution_text: candidate.attributionText,
    },
    { onConflict: "key" },
  );

  if (rowError) {
    problems.push(`${key}: 행 저장 실패 — ${rowError.message}`);
    continue;
  }

  const aliases = [candidate.name, ...(candidate.aliases ?? [])];
  const { error: aliasError } = await supabase.from("ingredient_aliases").upsert(
    aliases.map((alias) => ({ alias: normalize(alias), key: candidate.key })),
    { onConflict: "alias" },
  );

  if (aliasError) problems.push(`${key}: 별칭 저장 실패 — ${aliasError.message}`);

  written += 1;
  console.log(`  ✓ ${candidate.name} (${candidate.license})`);
}

/** src/lib/ingredient-catalog.ts 의 normalizeIngredientName 과 같은 규칙을 씁니다. */
function normalize(name) {
  const UNIT = "kg|mg|ml|리터|개|팩|봉지|봉|장|단|통|캔|병|줄|쪽|알|포기|인분|모|손|마리|g|l";
  const quantity = new RegExp(`(?:\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?)\\s*(?:${UNIT})?`, "giu");
  const descriptors = new Set([
    "국내산",
    "수입산",
    "유기농",
    "무농약",
    "친환경",
    "냉동",
    "냉장",
    "손질",
    "세척",
    "슬라이스",
    "다진",
    "생물",
    "자숙",
    "생",
    "간",
    "썬",
    "반",
    "한",
    "햇",
    "약간",
  ]);
  const prefixes = [
    "국내산",
    "수입산",
    "유기농",
    "무농약",
    "친환경",
    "슬라이스",
    "냉동",
    "냉장",
    "다진",
    "손질",
    "세척",
  ];

  return name
    .normalize("NFC")
    .toLocaleLowerCase("ko")
    .replace(/[()[\]{}<>,·/]/gu, " ")
    .split(/\s+/u)
    .map((token) => token.replace(quantity, "").replace(/[^\p{Letter}\p{Number}]+/gu, ""))
    .filter((token) => token.length > 0 && !descriptors.has(token))
    .map((token) => {
      for (const prefix of prefixes) {
        if (token.startsWith(prefix) && token.length - prefix.length >= 2)
          return token.slice(prefix.length);
      }
      return token;
    })
    .join("");
}

console.log(`\n업로드 ${uploaded}건 / 카탈로그 행 ${written}건`);
if (problems.length) {
  console.log("\n문제:");
  for (const problem of problems) console.log(`  - ${problem}`);
  process.exitCode = 1;
}
