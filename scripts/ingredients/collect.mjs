/**
 * 재고 이미지 후보를 오프라인에서 1회 수집합니다.
 *
 *   node scripts/ingredients/collect.mjs [--only cabbage,tofu] [--force]
 *
 * seed.json 의 각 재료에 대해
 *   1) commonsFile 이 지정돼 있으면 그 파일을,
 *      없으면 Wikidata 한국어 라벨 → 엔티티 → P18(대표 이미지)로 후보를 정하고
 *   2) Commons 에서 512px 썸네일과 저작자/라이선스 메타데이터를 받아
 *   3) .cache/ 에 이미지와 candidates.json 을 남깁니다.
 *
 * 여기서는 아무것도 승인하지 않습니다. 검수는 contact-sheet.mjs 가 만든
 * HTML 을 사람이 보고 판단합니다.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(HERE, ".cache");
const IMAGE_DIR = path.join(CACHE_DIR, "images");
const UA = "ilsang-dwijibgi/1.0 (ingredient catalog build; contact: ymj620@gmail.com)";
const THUMB_WIDTH = 512;

const args = process.argv.slice(2);
const only = args.includes("--only")
  ? new Set(args[args.indexOf("--only") + 1].split(",").map((s) => s.trim()))
  : null;
const force = args.includes("--force");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 429 를 만나면 물러섰다가 다시 시도합니다. 한 번만 도는 스크립트라 느려도 됩니다. */
async function apiJson(url, attempt = 0) {
  const response = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });

  if (response.status === 429 || response.status >= 500) {
    if (attempt >= 4) throw new Error(`HTTP ${response.status} (재시도 초과): ${url}`);
    const waitMs = 2000 * 2 ** attempt;
    console.warn(`   ! HTTP ${response.status} — ${waitMs}ms 대기 후 재시도`);
    await sleep(waitMs);
    return apiJson(url, attempt + 1);
  }

  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response.json();
}

/** 한국어 라벨로 Wikidata 엔티티를 찾고 P18(대표 이미지) 파일명을 돌려줍니다. */
async function resolveViaWikidata(name) {
  const search = new URLSearchParams({
    action: "wbsearchentities",
    search: name,
    language: "ko",
    uselang: "ko",
    format: "json",
    limit: "1",
    type: "item",
  });
  const found = await apiJson(`https://www.wikidata.org/w/api.php?${search}`);
  const hit = found?.search?.[0];
  if (!hit) return null;

  await sleep(300);
  const claims = new URLSearchParams({
    action: "wbgetclaims",
    entity: hit.id,
    property: "P18",
    format: "json",
  });
  const claimData = await apiJson(`https://www.wikidata.org/w/api.php?${claims}`);
  const file = claimData?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;

  return file ? { file, qid: hit.id, label: hit.label, description: hit.description ?? "" } : null;
}

const stripHtml = (value) =>
  typeof value === "string"
    ? value
        .replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim()
    : null;

/** Commons 파일 하나의 썸네일 URL 과 저작자/라이선스 메타데이터를 읽습니다. */
async function fetchCommonsFile(fileName) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    titles: `File:${fileName}`,
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Credit|AttributionRequired|UsageTerms",
    iiurlwidth: String(THUMB_WIDTH),
  });
  const data = await apiJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  const page = data?.query?.pages?.[0];
  const info = page?.imageinfo?.[0];
  if (!info) return null;

  const meta = info.extmetadata ?? {};
  const value = (key) => stripHtml(meta[key]?.value);

  return {
    fileTitle: page.title,
    mime: info.mime,
    thumbUrl: (info.thumburl ?? info.url).split("?")[0],
    originalUrl: info.url.split("?")[0],
    sourceUrl: info.descriptionurl,
    author: value("Artist"),
    license: value("LicenseShortName") ?? value("UsageTerms"),
    licenseUrl: meta.LicenseUrl?.value ?? null,
    attributionRequired: value("AttributionRequired") !== "false",
    credit: value("Credit"),
  };
}

async function download(url, destination) {
  const response = await fetch(url, { headers: { "User-Agent": UA } });
  if (!response.ok) throw new Error(`이미지 내려받기 실패 HTTP ${response.status}: ${url}`);
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
  return (await import("node:fs/promises")).stat(destination);
}

const extensionFor = (mime) =>
  mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";

function attributionTextOf(candidate) {
  const parts = [candidate.author ?? "저작자 미상", candidate.license ?? "라이선스 미상"];
  return `${parts.join(", ")}, via Wikimedia Commons`;
}

async function main() {
  await mkdir(IMAGE_DIR, { recursive: true });

  const seed = JSON.parse(await readFile(path.join(HERE, "seed.json"), "utf8"));
  const targets = only ? seed.filter((entry) => only.has(entry.key)) : seed;

  const candidatesPath = path.join(CACHE_DIR, "candidates.json");
  const existing = existsSync(candidatesPath)
    ? JSON.parse(await readFile(candidatesPath, "utf8"))
    : {};

  let collected = 0;
  let skipped = 0;
  const failures = [];

  for (const [index, entry] of targets.entries()) {
    const prefix = `[${index + 1}/${targets.length}] ${entry.name}`;

    if (!force && existing[entry.key]?.thumbUrl) {
      skipped += 1;
      console.log(`${prefix} — 이미 수집됨, 건너뜀`);
      continue;
    }

    try {
      let fileName = entry.commonsFile ?? null;
      let wikidata = null;

      if (!fileName) {
        wikidata = await resolveViaWikidata(entry.name);
        fileName = wikidata?.file ?? null;
        await sleep(400);
      }

      if (!fileName) {
        failures.push({ key: entry.key, name: entry.name, reason: "후보 이미지를 찾지 못함" });
        console.log(`${prefix} — 후보 없음`);
        continue;
      }

      const file = await fetchCommonsFile(fileName);
      await sleep(400);

      if (!file) {
        failures.push({ key: entry.key, name: entry.name, reason: `파일 정보 없음: ${fileName}` });
        console.log(`${prefix} — 파일 정보 없음 (${fileName})`);
        continue;
      }

      const localName = `${entry.key}.${extensionFor(file.mime)}`;
      const stats = await download(file.thumbUrl, path.join(IMAGE_DIR, localName));

      existing[entry.key] = {
        ...entry,
        ...file,
        source: entry.commonsFile ? "wikimedia" : "wikidata",
        wikidataQid: wikidata?.qid ?? null,
        wikidataLabel: wikidata?.label ?? null,
        wikidataDescription: wikidata?.description ?? null,
        localFile: localName,
        bytes: stats.size,
        attributionText: attributionTextOf(file),
        // 검수 전에는 아무것도 승인 상태가 아닙니다.
        status: "pending",
      };

      collected += 1;
      console.log(
        `${prefix} — ${file.fileTitle} (${file.license ?? "라이선스 불명"}, ${Math.round(stats.size / 1024)}KB)`,
      );
    } catch (error) {
      failures.push({ key: entry.key, name: entry.name, reason: String(error.message ?? error) });
      console.log(`${prefix} — 실패: ${error.message ?? error}`);
    }
  }

  await writeFile(candidatesPath, JSON.stringify(existing, null, 2) + "\n");

  console.log(`\n수집 ${collected}건 / 건너뜀 ${skipped}건 / 실패 ${failures.length}건`);
  if (failures.length) {
    console.log("\n수동으로 채워야 하는 항목:");
    for (const failure of failures)
      console.log(`  - ${failure.name} (${failure.key}): ${failure.reason}`);
  }
  console.log(`\n다음: node scripts/ingredients/contact-sheet.mjs`);
}

await main();
