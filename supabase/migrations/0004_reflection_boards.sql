-- TEACHER LAB — «Рефлексия тақтасы»: QR арқылы тіркелусіз пікір қалдыру.
-- Supabase → SQL Editor ішінде бір рет орындаңыз.

create table if not exists public.reflection_boards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(code) between 4 and 12),
  title text not null check (char_length(title) between 1 and 160),
  prompt text not null default '' check (char_length(prompt) <= 400),
  owner_id uuid not null references auth.users(id) on delete cascade,
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reflection_notes (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.reflection_boards(id) on delete cascade,
  ornament smallint not null check (ornament between 0 and 19),
  author_name text not null default '' check (char_length(author_name) <= 40),
  text text not null check (char_length(text) between 2 and 600),
  created_at timestamptz not null default now()
);

create index if not exists idx_reflection_boards_owner on public.reflection_boards(owner_id, created_at desc);
create index if not exists idx_reflection_notes_board on public.reflection_notes(board_id, created_at);

-- Only the Next.js server (service role) reads and writes these tables; anonymous visitors
-- post through a server action that validates and rate-limits every comment.
alter table public.reflection_boards enable row level security;
alter table public.reflection_notes enable row level security;
drop policy if exists reflection_boards_owner on public.reflection_boards;
create policy reflection_boards_owner on public.reflection_boards for select using (owner_id = auth.uid() or public.is_admin());

grant all privileges on public.reflection_boards, public.reflection_notes to service_role;
notify pgrst, 'reload schema';
select 'TEACHER LAB: рефлексия тақтасы дайын' as result;
