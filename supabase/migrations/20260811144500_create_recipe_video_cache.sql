-- YouTube search.list requests are expensive, so cache each normalized recipe result
-- for reuse across users and Edge Function isolates.
create table public.recipe_video_cache (
  cache_key text primary key check (cache_key ~ '^[0-9a-f]{64}$'),
  recipe_title text not null check (char_length(recipe_title) between 1 and 120),
  query text not null,
  search_url text not null,
  video jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recipe_video_cache_expires_at_idx
  on public.recipe_video_cache (expires_at);

alter table public.recipe_video_cache enable row level security;

-- Only the Edge Function's server-side secret may read or update cached metadata.
revoke all on table public.recipe_video_cache from anon, authenticated;
grant select, insert, update on table public.recipe_video_cache to service_role;

comment on table public.recipe_video_cache is
  'Private seven-day cache for YouTube recipe video search results.';
