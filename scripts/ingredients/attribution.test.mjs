import assert from "node:assert/strict";
import test from "node:test";

let attributionModule = {};
try {
  attributionModule = await import("./attribution.mjs");
} catch {
  // RED 단계에서는 구현 파일이 아직 없습니다.
}

test("표시 의무가 있는 이미지는 WebP 변환 사실을 크레딧에 남긴다", () => {
  assert.equal(typeof attributionModule.buildPublishedAttributionText, "function");
  assert.equal(
    attributionModule.buildPublishedAttributionText({
      attributionRequired: true,
      attributionText: "Sous Chef, CC BY 2.0, via Wikimedia Commons",
    }),
    "Sous Chef, CC BY 2.0, via Wikimedia Commons (크기 조정·WebP 변환)",
  );
});

test("표시 의무가 없는 CC0 이미지는 기존 크레딧 문구를 유지한다", () => {
  assert.equal(
    attributionModule.buildPublishedAttributionText({
      attributionRequired: false,
      attributionText: "Fumikas Sagisavas, CC0 1.0, via Wikimedia Commons",
    }),
    "Fumikas Sagisavas, CC0 1.0, via Wikimedia Commons",
  );
});

test("Commons 메타데이터의 HTML 엔티티를 사람이 읽는 크레딧으로 복원한다", () => {
  assert.equal(typeof attributionModule.decodeHtmlEntities, "function");
  assert.equal(
    attributionModule.decodeHtmlEntities("Korea Agro-Fisheries &amp; Food Trade Corporation"),
    "Korea Agro-Fisheries & Food Trade Corporation",
  );
  assert.equal(
    attributionModule.buildPublishedAttributionText({
      attributionRequired: true,
      attributionText:
        "Korea Agro-Fisheries &amp; Food Trade Corporation, KOGL Type 1, via Wikimedia Commons",
    }),
    "Korea Agro-Fisheries & Food Trade Corporation, KOGL Type 1, via Wikimedia Commons (크기 조정·WebP 변환)",
  );
});

test("HTTPS를 지원하는 라이선스 링크는 보안 연결로 배포한다", () => {
  assert.equal(typeof attributionModule.normalizePublishedLicenseUrl, "function");
  assert.equal(
    attributionModule.normalizePublishedLicenseUrl(
      "http://creativecommons.org/licenses/by-sa/3.0/",
    ),
    "https://creativecommons.org/licenses/by-sa/3.0/",
  );
  assert.equal(
    attributionModule.normalizePublishedLicenseUrl("http://www.kogl.or.kr/info/licenseType1.do"),
    "https://www.kogl.or.kr/info/licenseType1.do",
  );
});
