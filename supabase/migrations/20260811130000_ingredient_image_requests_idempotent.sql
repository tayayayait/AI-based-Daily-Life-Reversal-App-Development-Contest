-- PostgreSQL의 ON CONFLICT는 충돌 대상 열에 SELECT 권한이 필요합니다.
-- 앱에는 중복 판정에 필요한 두 열만 공개하고, 각 사용자는 자신의 행만 볼 수 있게 합니다.
grant select (user_id, normalized_name)
  on table public.ingredient_image_requests to authenticated;

create policy "Users can inspect their own ingredient image request keys"
  on public.ingredient_image_requests
  for select
  to authenticated
  using (
    (select auth.uid()) is not null
    and (select auth.uid()) = user_id
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) is false
  );
