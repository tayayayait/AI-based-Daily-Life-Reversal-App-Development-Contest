-- 승인 이미지가 아직 없는 식재료를 검수 대기열에 쌓습니다.
-- 재고 수량/소비기한은 저장하지 않고 이미지 검색에 필요한 최소 정보만 보관합니다.
create table public.ingredient_image_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (
    char_length(display_name) between 1 and 100
  ),
  normalized_name text not null check (
    char_length(normalized_name) between 1 and 100
  ),
  category text not null check (
    category in ('채소', '과일', '육류', '수산물', '유제품', '달걀', '양념', '가공식품', '기타')
  ),
  status text not null default 'pending' check (
    status in ('pending', 'in_review', 'resolved', 'dismissed')
  ),
  resolved_image_key text,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, normalized_name)
);

comment on table public.ingredient_image_requests is
  '승인 이미지가 없는 식재료의 비공개 검수 대기열';

create index ingredient_image_requests_status_created_idx
  on public.ingredient_image_requests (status, created_at);

-- 기존 프로젝트의 기본 권한 설정과 무관하게 앱에는 INSERT 열만 공개합니다.
revoke all on table public.ingredient_image_requests from anon, authenticated;
grant insert (user_id, display_name, normalized_name, category)
  on table public.ingredient_image_requests to authenticated;
grant select, insert, update, delete
  on table public.ingredient_image_requests to service_role;

alter table public.ingredient_image_requests enable row level security;

create policy "Users can queue their own missing ingredient images"
  on public.ingredient_image_requests
  for insert
  to authenticated
  with check (
    (select auth.uid()) is not null
    and (select auth.uid()) = user_id
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) is false
  );
