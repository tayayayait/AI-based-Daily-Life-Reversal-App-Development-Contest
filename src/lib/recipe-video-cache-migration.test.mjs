import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const migrationUrl = new URL(
  "../../supabase/migrations/20260811144500_create_recipe_video_cache.sql",
  import.meta.url,
);

assert.equal(existsSync(migrationUrl), true, "recipe video cache migration should exist");

const sql = readFileSync(migrationUrl, "utf8");

assert.match(sql, /create table public\.recipe_video_cache/i);
assert.match(sql, /alter table public\.recipe_video_cache enable row level security/i);
assert.match(sql, /revoke all on table public\.recipe_video_cache from anon, authenticated/i);
assert.match(
  sql,
  /grant select, insert, update on table public\.recipe_video_cache to service_role/i,
);

const functionSource = readFileSync(
  new URL("../../supabase/functions/youtube-video-search/index.ts", import.meta.url),
  "utf8",
);

assert.match(functionSource, /recipe_video_cache/);
assert.match(functionSource, /SUPABASE_SERVICE_ROLE_KEY/);

console.log("recipe video cache is private and writable only by the Edge Function");
