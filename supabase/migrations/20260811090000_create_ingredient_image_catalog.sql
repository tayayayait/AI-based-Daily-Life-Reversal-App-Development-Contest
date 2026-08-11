-- 재고 이미지를 런타임 외부 검색 대신 사전 검수한 카탈로그로 제공합니다.
-- 이미지 파일은 Supabase Storage 의 ingredient-images 버킷에 보관하고,
-- 이 테이블은 그 파일의 출처/저작자/라이선스를 함께 기록합니다.
-- 앱은 status = 'approved' 인 행만 조회할 수 있습니다.

create table public.ingredient_images (
  key text primary key check (key ~ '^[a-z0-9-]+$'),
  display_name text not null,
  category text not null check (
    category in ('채소', '과일', '육류', '수산물', '유제품', '달걀', '양념', '가공식품', '기타')
  ),
  emoji text not null,
  -- ingredient-images 버킷 기준 상대 경로 (예: 'cabbage.webp')
  storage_path text not null unique,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,

  -- 출처 및 라이선스 --------------------------------------------------------
  -- original: 직접 제작/촬영, manual: 그 외 직접 확보한 소재
  source text not null check (source in ('wikimedia', 'wikidata', 'manual', 'original')),
  -- 파일 설명 페이지 (예: https://commons.wikimedia.org/wiki/File:Witte_kool.jpg)
  source_url text,
  -- 내려받은 원본 이미지 직링크
  original_url text,
  source_file_title text,
  author text,
  license text,
  license_url text,
  attribution_required boolean not null default true,
  attribution_text text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- 외부에서 가져온 이미지는 출처와 라이선스를 반드시 남기도록 강제합니다.
  constraint ingredient_images_external_needs_license check (
    source in ('manual', 'original')
    or (
      source_url is not null
      and original_url is not null
      and author is not null
      and license is not null
    )
  ),
  -- 승인된 행은 저작자 표시 문구가 준비되어 있어야 합니다.
  constraint ingredient_images_approved_needs_attribution check (
    status <> 'approved'
    or attribution_required is false
    or attribution_text is not null
  )
);

comment on table public.ingredient_images is
  '사전 검수된 재고 이미지 카탈로그. 앱은 approved 행만 읽습니다.';

-- 재료명 표기 변형을 정규화된 별칭으로 흡수합니다. ('쌈양배추', '양배추 1통' → cabbage)
create table public.ingredient_aliases (
  alias text primary key,
  key text not null references public.ingredient_images (key) on delete cascade,
  created_at timestamptz not null default now()
);

create index ingredient_aliases_key_idx on public.ingredient_aliases (key);
create index ingredient_images_status_idx on public.ingredient_images (status);

-- 읽기 전용 공개 카탈로그입니다. 쓰기는 service_role(오프라인 배포 스크립트)만 수행합니다.
grant select on table public.ingredient_images to anon, authenticated;
grant select on table public.ingredient_aliases to anon, authenticated;

alter table public.ingredient_images enable row level security;
alter table public.ingredient_aliases enable row level security;

create policy "Anyone can read approved ingredient images"
  on public.ingredient_images
  for select
  to anon, authenticated
  using (status = 'approved');

create policy "Anyone can read aliases of approved ingredient images"
  on public.ingredient_aliases
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.ingredient_images images
      where images.key = ingredient_aliases.key
        and images.status = 'approved'
    )
  );

create function public.set_ingredient_images_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger ingredient_images_set_updated_at
  before update on public.ingredient_images
  for each row execute function public.set_ingredient_images_updated_at();

-- Storage ------------------------------------------------------------------
-- 검수를 통과한 이미지 파일 전용 공개 버킷입니다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ingredient-images',
  'ingredient-images',
  true,
  1048576,
  array['image/webp', 'image/png', 'image/jpeg']
)
on conflict (id) do nothing;

create policy "Anyone can read ingredient image files"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'ingredient-images');
