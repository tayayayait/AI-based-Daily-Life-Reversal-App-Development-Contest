/**
 * 수집한 후보를 한 화면에 깔아 눈으로 검수합니다.
 *
 *   node scripts/ingredients/contact-sheet.mjs
 *   → .cache/contact-sheet.html 을 브라우저로 열고 판정한 뒤
 *     'review.json 내려받기' 를 눌러 .cache/review.json 으로 저장하세요.
 *
 * 이 단계가 카탈로그 품질의 전부입니다. 자동 수집은 '옥수수 수술 사진'처럼
 * 식물학적으로는 맞지만 냉장고 안의 그 재료는 아닌 것을 자주 물어옵니다.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(HERE, ".cache");

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

const candidates = JSON.parse(await readFile(path.join(CACHE_DIR, "candidates.json"), "utf8"));
const entries = Object.values(candidates).sort((a, b) =>
  a.category === b.category
    ? a.name.localeCompare(b.name, "ko")
    : a.category.localeCompare(b.category, "ko"),
);

const cards = entries
  .map(
    (entry) => `
  <figure class="card" data-key="${escapeHtml(entry.key)}" data-verdict="pending" tabindex="0">
    <div class="thumb"><img src="images/${escapeHtml(entry.localFile)}" alt="${escapeHtml(entry.name)}" loading="lazy" /></div>
    <figcaption>
      <strong>${escapeHtml(entry.name)}</strong>
      <span class="key">${escapeHtml(entry.key)} · ${escapeHtml(entry.category)}</span>
      <span class="lic">${escapeHtml(entry.license ?? "라이선스 불명")} · ${escapeHtml(entry.author ?? "저작자 미상")}</span>
      <a href="${escapeHtml(entry.sourceUrl)}" target="_blank" rel="noreferrer">원본 파일 →</a>
    </figcaption>
    <div class="verdict"></div>
  </figure>`,
  )
  .join("\n");

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<title>재고 이미지 검수 (${entries.length}건)</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; padding: 24px; font: 14px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  header { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; gap: 12px;
           align-items: center; padding: 12px 16px; margin: -24px -24px 20px; backdrop-filter: blur(8px);
           background: color-mix(in srgb, Canvas 85%, transparent); border-bottom: 1px solid color-mix(in srgb, CanvasText 15%, transparent); }
  h1 { font-size: 16px; margin: 0 auto 0 0; }
  button { padding: 7px 13px; border-radius: 8px; border: 1px solid color-mix(in srgb, CanvasText 25%, transparent);
           background: Canvas; color: CanvasText; cursor: pointer; font: inherit; }
  button.primary { background: #16a34a; border-color: #16a34a; color: #fff; font-weight: 600; }
  .counts { font-variant-numeric: tabular-nums; opacity: .8; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 14px; }
  .card { position: relative; margin: 0; border: 2px solid color-mix(in srgb, CanvasText 15%, transparent);
          border-radius: 12px; overflow: hidden; cursor: pointer; outline-offset: 2px; }
  .card[data-verdict="approved"] { border-color: #16a34a; }
  .card[data-verdict="rejected"] { border-color: #dc2626; opacity: .45; }
  .thumb { aspect-ratio: 1; background: #eef2f1; display: grid; place-items: center; }
  .thumb img { width: 100%; height: 100%; object-fit: contain; }
  figcaption { display: grid; gap: 2px; padding: 8px 10px 10px; }
  figcaption strong { font-size: 15px; }
  .key, .lic { font-size: 11px; opacity: .7; }
  figcaption a { font-size: 11px; }
  .verdict { position: absolute; top: 8px; right: 8px; font-size: 20px; }
  .card[data-verdict="approved"] .verdict::after { content: "✅"; }
  .card[data-verdict="rejected"] .verdict::after { content: "❌"; }
</style>
</head>
<body>
<header>
  <h1>재고 이미지 검수 — 카드를 클릭하면 승인 → 반려 → 보류 순서로 바뀝니다</h1>
  <span class="counts" id="counts"></span>
  <button id="approve-all">전부 승인</button>
  <button id="reset">초기화</button>
  <button class="primary" id="download">review.json 내려받기</button>
</header>
<div class="grid">${cards}</div>
<script>
  const order = { pending: "approved", approved: "rejected", rejected: "pending" };
  const cards = [...document.querySelectorAll(".card")];

  function refresh() {
    const tally = { approved: 0, rejected: 0, pending: 0 };
    for (const card of cards) tally[card.dataset.verdict] += 1;
    document.getElementById("counts").textContent =
      \`승인 \${tally.approved} · 반려 \${tally.rejected} · 보류 \${tally.pending}\`;
  }

  for (const card of cards) {
    card.addEventListener("click", () => {
      card.dataset.verdict = order[card.dataset.verdict];
      refresh();
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "a") card.dataset.verdict = "approved";
      else if (event.key === "r") card.dataset.verdict = "rejected";
      else return;
      event.preventDefault();
      refresh();
    });
  }

  document.getElementById("approve-all").addEventListener("click", () => {
    for (const card of cards) card.dataset.verdict = "approved";
    refresh();
  });
  document.getElementById("reset").addEventListener("click", () => {
    for (const card of cards) card.dataset.verdict = "pending";
    refresh();
  });
  document.getElementById("download").addEventListener("click", () => {
    const review = {};
    for (const card of cards) review[card.dataset.key] = card.dataset.verdict;
    const blob = new Blob([JSON.stringify(review, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "review.json";
    link.click();
  });

  refresh();
</script>
</body>
</html>
`;

const outputPath = path.join(CACHE_DIR, "contact-sheet.html");
await writeFile(outputPath, html);

console.log(`검수 시트 생성: ${outputPath}`);
console.log(`후보 ${entries.length}건`);
console.log(
  `\n브라우저로 열어 판정한 뒤 review.json 을 ${path.join(CACHE_DIR, "review.json")} 로 저장하세요.`,
);
console.log(`그다음: node scripts/ingredients/publish.mjs`);
