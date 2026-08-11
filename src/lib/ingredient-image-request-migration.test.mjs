import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const migrationsDirectory = path.resolve("supabase/migrations");

async function requestQueueMigration() {
  const migrationNames = await readdir(migrationsDirectory);
  const matchingName = migrationNames.find((name) => name.includes("ingredient_image_requests"));
  assert.ok(matchingName, "ingredient_image_requests migration is missing");
  return readFile(path.join(migrationsDirectory, matchingName), "utf8");
}

async function allRequestQueueMigrations() {
  const migrationNames = (await readdir(migrationsDirectory))
    .filter((name) => name.includes("ingredient_image_requests"))
    .sort();
  return Promise.all(
    migrationNames.map((name) => readFile(path.join(migrationsDirectory, name), "utf8")),
  );
}

test("이미지 검수 대기열은 사용자별 중복을 막고 RLS를 활성화한다", async () => {
  const sql = await requestQueueMigration();

  assert.match(sql, /create table public\.ingredient_image_requests/i);
  assert.match(sql, /primary key\s*\(user_id, normalized_name\)/i);
  assert.match(sql, /enable row level security/i);
});

test("인증 사용자는 자신의 요청 열만 추가할 수 있다", async () => {
  const sql = await requestQueueMigration();

  assert.match(
    sql,
    /grant insert\s*\(user_id, display_name, normalized_name, category\)[\s\S]*to authenticated/i,
  );
  assert.match(sql, /for insert[\s\S]*to authenticated[\s\S]*auth\.uid\(\)[\s\S]*user_id/i);
  assert.doesNotMatch(sql, /grant (?:select|update|delete)[^;]*to authenticated/i);
});

test("중복 요청 무시에는 충돌 키만 최소 조회 권한과 사용자별 SELECT RLS를 부여한다", async () => {
  const sql = (await allRequestQueueMigrations()).join("\n");

  assert.match(
    sql,
    /grant select\s*\(user_id, normalized_name\)[\s\S]*on table public\.ingredient_image_requests[\s\S]*to authenticated/i,
  );
  assert.match(
    sql,
    /on public\.ingredient_image_requests[\s\S]*for select[\s\S]*to authenticated[\s\S]*auth\.uid\(\)[\s\S]*user_id/i,
  );
  assert.doesNotMatch(
    sql,
    /grant (?:select|update|delete)\s+on table public\.ingredient_image_requests to authenticated/i,
  );
});
