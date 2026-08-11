import type { Category } from "./types";

/** Supabase 에서 내려온, 검수를 통과한 재고 이미지 한 건입니다. */
export interface IngredientImageEntry {
  key: string;
  displayName: string;
  category: Category;
  emoji: string;
  imageUrl: string;
  /** 별칭은 이미 정규화된 형태로 보관합니다. */
  aliases: readonly string[];
  attribution: IngredientAttribution | null;
}

export interface IngredientAttribution {
  source: "wikimedia" | "wikidata" | "themealdb" | "manual" | "original";
  sourceUrl: string | null;
  originalUrl: string | null;
  author: string | null;
  license: string | null;
  licenseUrl: string | null;
  attributionRequired: boolean;
  attributionText: string | null;
}

export interface IngredientCatalog {
  readonly entries: readonly IngredientImageEntry[];
  lookup: (name: string) => IngredientImageEntry | null;
}

const UNIT = "kg|mg|ml|리터|개|팩|봉지|봉|장|단|통|캔|병|줄|쪽|알|포기|인분|모|손|마리|g|l";

/** '500g', '1/2통', '2단', '1.5l' 처럼 수량으로만 이루어진 조각을 지웁니다. */
const QUANTITY_PATTERN = new RegExp(
  `(?:\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?)\\s*(?:${UNIT})?`,
  "giu",
);

/** 공백으로 분리된 토큰 전체가 이것과 같으면 버립니다. */
const DESCRIPTOR_TOKENS = new Set([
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

/**
 * 접두사로 붙어 있어도 떼어내는 수식어입니다.
 * '간장' → '장', '생강' → '강' 같은 사고를 막기 위해 두 글자 이상만 넣습니다.
 */
const DESCRIPTOR_PREFIXES = [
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

function stripDescriptorPrefix(token: string): string {
  for (const prefix of DESCRIPTOR_PREFIXES) {
    if (token.startsWith(prefix) && token.length - prefix.length >= 2) {
      return token.slice(prefix.length);
    }
  }
  return token;
}

/**
 * 표기 변형을 흡수하기 위해 재료명을 정규화합니다.
 * 예: '유기농 양배추 1/2통' → '양배추', '우유 1L' → '우유', '냉동 새우 (자숙)' → '새우'
 *
 * 토큰 단위로 처리합니다. 수식어를 문자열 전체에서 지우면
 * '간장' → '장', '생강' → '강' 처럼 멀쩡한 재료명이 깨지기 때문입니다.
 */
export function normalizeIngredientName(name: string): string {
  const tokens = name
    .normalize("NFC")
    .toLocaleLowerCase("ko")
    .replace(/[()[\]{}<>,·/]/gu, " ")
    .split(/\s+/u)
    .map((token) => token.replace(QUANTITY_PATTERN, ""))
    .map((token) => token.replace(/[^\p{Letter}\p{Number}]+/gu, ""))
    .filter((token) => token.length > 0 && !DESCRIPTOR_TOKENS.has(token))
    .map(stripDescriptorPrefix);

  return tokens.join("");
}

function isCategory(value: unknown): value is Category {
  return (
    typeof value === "string" &&
    ["채소", "과일", "육류", "수산물", "유제품", "달걀", "양념", "가공식품", "기타"].includes(value)
  );
}

/**
 * 별칭 → 항목 색인을 만들어 O(1) 조회를 제공합니다.
 * 정확히 일치하는 별칭이 없으면 null 을 돌려주고, 호출부는 이모지 fallback 을 씁니다.
 * 부분 일치나 추측 매칭은 하지 않습니다. 잘못된 이미지를 띄우지 않는 것이 우선입니다.
 */
export function createIngredientCatalog(
  entries: readonly IngredientImageEntry[],
): IngredientCatalog {
  const byAlias = new Map<string, IngredientImageEntry>();

  for (const entry of entries) {
    for (const alias of [entry.key, entry.displayName, ...entry.aliases]) {
      const normalized = normalizeIngredientName(alias);
      if (normalized && !byAlias.has(normalized)) byAlias.set(normalized, entry);
    }
  }

  return {
    entries,
    lookup(name: string) {
      const normalized = normalizeIngredientName(name);
      return normalized ? (byAlias.get(normalized) ?? null) : null;
    },
  };
}

export const EMPTY_INGREDIENT_CATALOG = createIngredientCatalog([]);

interface CatalogRow {
  key?: unknown;
  display_name?: unknown;
  category?: unknown;
  emoji?: unknown;
  image_url?: unknown;
  aliases?: unknown;
  source?: unknown;
  source_url?: unknown;
  original_url?: unknown;
  author?: unknown;
  license?: unknown;
  license_url?: unknown;
  attribution_required?: unknown;
  attribution_text?: unknown;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function toAttribution(row: CatalogRow): IngredientAttribution | null {
  const source = row.source;
  if (
    source !== "wikimedia" &&
    source !== "wikidata" &&
    source !== "themealdb" &&
    source !== "manual" &&
    source !== "original"
  ) {
    return null;
  }

  return {
    source,
    sourceUrl: optionalString(row.source_url),
    originalUrl: optionalString(row.original_url),
    author: optionalString(row.author),
    license: optionalString(row.license),
    licenseUrl: optionalString(row.license_url),
    attributionRequired: row.attribution_required !== false,
    attributionText: optionalString(row.attribution_text),
  };
}

/** Supabase 응답 행을 카탈로그 항목으로 변환합니다. 형식이 어긋난 행은 조용히 버립니다. */
export function parseIngredientCatalogRows(rows: readonly unknown[]): IngredientImageEntry[] {
  const entries: IngredientImageEntry[] = [];

  for (const raw of rows) {
    if (typeof raw !== "object" || raw === null) continue;
    const row = raw as CatalogRow;

    const key = optionalString(row.key);
    const displayName = optionalString(row.display_name);
    const emoji = optionalString(row.emoji);
    const imageUrl = optionalString(row.image_url);
    if (!key || !displayName || !emoji || !imageUrl || !isCategory(row.category)) continue;

    entries.push({
      key,
      displayName,
      category: row.category,
      emoji,
      imageUrl,
      aliases: Array.isArray(row.aliases)
        ? row.aliases.filter((alias): alias is string => typeof alias === "string")
        : [],
      attribution: toAttribution(row),
    });
  }

  return entries;
}

/** 크레딧 페이지에 노출할, 저작자 표시가 필요한 항목만 추립니다. */
export function collectAttributions(
  catalog: IngredientCatalog,
): Array<IngredientImageEntry & { attribution: IngredientAttribution }> {
  return catalog.entries
    .filter(
      (entry): entry is IngredientImageEntry & { attribution: IngredientAttribution } =>
        entry.attribution !== null && entry.attribution.attributionRequired,
    )
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "ko"));
}
