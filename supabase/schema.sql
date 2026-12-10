-- Santa Clown chat storage. Run once in the Supabase SQL editor.
-- Also turn on anonymous sign-ins: Authentication > Sign In / Providers > Anonymous.

create table public.santa_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  role text not null check (role in ('user', 'santa')),
  content text not null check (char_length(content) between 1 and 4000),
  mood text not null check (mood in (
    'jolly', 'mischievous', 'thinking', 'concerned', 'surprised', 'grumpy', 'laughing',
    'sad', 'anxious', 'angry', 'lonely', 'tired', 'bored', 'happy', 'excited', 'rude', 'neutral', 'crisis'
  )),
  created_at timestamptz not null default now()
);

create index santa_messages_owner on public.santa_messages (user_id, created_at);

alter table public.santa_messages enable row level security;

revoke all on public.santa_messages from anon, authenticated;
grant select, insert, delete on public.santa_messages to authenticated;

create policy "Read own messages" on public.santa_messages
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Save own messages" on public.santa_messages
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete own messages" on public.santa_messages
  for delete to authenticated using ((select auth.uid()) = user_id);
