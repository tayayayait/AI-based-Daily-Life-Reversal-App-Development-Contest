/**
 * src/lib/ingredient-catalog.ts 의 normalizeIngredientName 과 같은 규칙입니다.
 * 빌드 스크립트(.mjs)에서 TS 를 그대로 못 읽어서 옮겨 둔 것이므로,
 * 저쪽 규칙을 고치면 여기도 같이 고쳐야 합니다.
 */
const UNIT = "kg|mg|ml|리터|개|팩|봉지|봉|장|단|통|캔|병|줄|쪽|알|포기|인분|모|손|마리|g|l";

const QUANTITY_PATTERN = new RegExp(
  `(?:\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?)\\s*(?:${UNIT})?`,
  "giu",
);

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

export function normalizeIngredientName(name) {
  return name
    .normalize("NFC")
    .toLocaleLowerCase("ko")
    .replace(/[()[\]{}<>,·/]/gu, " ")
    .split(/\s+/u)
    .map((token) => token.replace(QUANTITY_PATTERN, "").replace(/[^\p{Letter}\p{Number}]+/gu, ""))
    .filter((token) => token.length > 0 && !DESCRIPTOR_TOKENS.has(token))
    .map((token) => {
      for (const prefix of DESCRIPTOR_PREFIXES) {
        if (token.startsWith(prefix) && token.length - prefix.length >= 2) {
          return token.slice(prefix.length);
        }
      }
      return token;
    })
    .join("");
}
