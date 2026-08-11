import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "../..");

test("지정한 무료 검수 목록만 정적 카탈로그 배포 대상으로 사용한다", () => {
  const result = spawnSync(
    process.execPath,
    [
      "scripts/ingredients/publish-static.mjs",
      "--dry-run",
      "--review-file",
      "scripts/ingredients/review-free.json",
    ],
    { cwd: projectRoot, encoding: "utf8" },
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /검수 97건 중 승인 97건/);
});

test("검수 뒤 후보 이미지가 바뀌면 일부 카탈로그를 쓰지 않고 배포를 실패시킨다", async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "ingredient-review-"));
  const reviewPath = path.join(tempDir, "stale-review.json");

  try {
    await writeFile(reviewPath, JSON.stringify({ garlic: "approved" }), "utf8");
    await utimes(reviewPath, new Date(0), new Date(0));

    const result = spawnSync(
      process.execPath,
      ["scripts/ingredients/publish-static.mjs", "--dry-run", "--review-file", reviewPath],
      { cwd: projectRoot, encoding: "utf8" },
    );

    assert.equal(result.status, 1);
    assert.match(result.stdout, /판정 이후 이미지가 바뀌어/);
    assert.match(result.stdout, /구운 이미지 0건/);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
