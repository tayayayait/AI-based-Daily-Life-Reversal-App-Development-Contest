-- AI 코치의 대화 목록과 메시지를 사용자별로 보관합니다.
create table public.coach_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.coach_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.coach_conversations (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(btrim(content)) > 0),
  created_at timestamptz not null default now()
);

create index coach_conversations_user_updated_at_idx
  on public.coach_conversations (user_id, updated_at desc);

create index coach_messages_conversation_created_at_idx
  on public.coach_messages (conversation_id, created_at asc);

create index coach_messages_user_id_idx on public.coach_messages (user_id);

grant select, insert, update, delete on table public.coach_conversations to authenticated;
grant select, insert, update, delete on table public.coach_messages to authenticated;

alter table public.coach_conversations enable row level security;
alter table public.coach_messages enable row level security;

create policy "Users can read their own coach conversations"
  on public.coach_conversations
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own coach conversations"
  on public.coach_conversations
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own coach conversations"
  on public.coach_conversations
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own coach conversations"
  on public.coach_conversations
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own coach messages"
  on public.coach_messages
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create messages in their own coach conversations"
  on public.coach_messages
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and conversation_id in (
      select id
      from public.coach_conversations
      where user_id = (select auth.uid())
    )
  );

create policy "Users can delete their own coach messages"
  on public.coach_messages
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
