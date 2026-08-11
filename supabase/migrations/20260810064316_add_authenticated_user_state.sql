-- 각 로그인 사용자의 냉장고, 식단, 장보기 등 앱 상태를 하나의 사용자 문서로 보관합니다.
-- 채팅 기록은 기존 coach_conversations / coach_messages 테이블에서 별도로 관리합니다.
create table public.user_app_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update on table public.user_app_states to authenticated;

alter table public.user_app_states enable row level security;

create policy "Users can read their own app state"
  on public.user_app_states
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own app state"
  on public.user_app_states
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own app state"
  on public.user_app_states
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 이 앱은 이메일 계정만 사용하므로 익명 로그인 토큰은 데이터에 접근할 수 없게 합니다.
create policy "Only permanent users can access app state"
  on public.user_app_states
  as restrictive
  for all
  to authenticated
  using ((select (auth.jwt() ->> 'is_anonymous')::boolean) is false)
  with check ((select (auth.jwt() ->> 'is_anonymous')::boolean) is false);

create policy "Only permanent users can access coach conversations"
  on public.coach_conversations
  as restrictive
  for all
  to authenticated
  using ((select (auth.jwt() ->> 'is_anonymous')::boolean) is false)
  with check ((select (auth.jwt() ->> 'is_anonymous')::boolean) is false);

create policy "Only permanent users can access coach messages"
  on public.coach_messages
  as restrictive
  for all
  to authenticated
  using ((select (auth.jwt() ->> 'is_anonymous')::boolean) is false)
  with check ((select (auth.jwt() ->> 'is_anonymous')::boolean) is false);

create function public.set_user_app_state_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger user_app_states_set_updated_at
  before update on public.user_app_states
  for each row execute function public.set_user_app_state_updated_at();

-- 새 메시지가 추가될 때 대화 목록의 최근 활동 시각도 갱신합니다.
create function public.touch_coach_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.coach_conversations
  set updated_at = now()
  where id = new.conversation_id
    and user_id = new.user_id;
  return new;
end;
$$;

revoke all on function public.touch_coach_conversation_on_message() from public, anon, authenticated;

create trigger coach_messages_touch_conversation
  after insert on public.coach_messages
  for each row execute function public.touch_coach_conversation_on_message();
