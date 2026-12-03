-- ════════════════════════════════════════════════════════════════════
-- TEACHER LAB — database schema, indexes and Row Level Security
-- Apply with: supabase db push   (or paste into the Supabase SQL editor)
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Enums ───────────────────────────────────────────────────────────
do $$ begin
  create type app_role as enum ('student', 'teacher', 'admin');
  create type content_status as enum ('draft', 'published', 'archived');
  create type difficulty as enum ('easy', 'medium', 'hard');
exception when duplicate_object then null; end $$;

-- ── updated_at trigger ─────────────────────────────────────────────
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ── Core: users & groups ───────────────────────────────────────────
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  year smallint check (year between 1 and 6),
  teacher_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null unique,
  group_id uuid references public.groups(id) on delete set null,
  avatar_color text,
  bio text check (bio is null or char_length(bio) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null default 'student',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- ── Courses & lectures ─────────────────────────────────────────────
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 150),
  slug text not null unique,
  description text not null default '',
  color text not null default '#244538',
  position int not null default 0,
  owner_id uuid references auth.users(id) on delete set null,
  status content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create table if not exists public.case_studies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  difficulty difficulty not null default 'medium',
  situation text not null,
  problem text not null,
  task text not null,
  rubric jsonb not null default '[]',
  suggested_solution text not null default '',
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lectures (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  summary text not null default '',
  objectives text[] not null default '{}',
  content text not null default '',
  key_terms jsonb not null default '[]',
  additional_reading text[] not null default '{}',
  video_url text,
  self_check jsonb not null default '[]',
  related_case_ids uuid[] not null default '{}',
  xp_reward int not null default 20 check (xp_reward between 0 and 200),
  position int not null default 0,
  duration_minutes int not null default 40,
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lecture_attachments (
  id uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  file_name text not null,
  file_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.lecture_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (user_id, lecture_id)
);

-- ── Gamification ───────────────────────────────────────────────────
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete set null,
  lecture_id uuid references public.lectures(id) on delete set null,
  title text not null,
  description text not null default '',
  instructions text not null default '',
  activity_type text not null check (activity_type in ('quiz','matching','ordering','find_mistake','puzzle','crossword','timed_quiz','lesson_builder','scenario','reflection')),
  difficulty difficulty not null default 'medium',
  xp_reward int not null default 50 check (xp_reward between 0 and 500),
  time_limit_seconds int check (time_limit_seconds is null or time_limit_seconds between 30 and 7200),
  pass_threshold numeric(3,2) not null default 0.6 check (pass_threshold between 0.1 and 1),
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignment_questions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  position int not null default 0,
  type text not null check (type in ('single_choice','multi_choice','matching','ordering','find_mistake','fill_blank','crossword','lesson_builder','scenario_choice','reflection')),
  prompt text not null,
  payload jsonb not null default '{}',
  answer jsonb not null default '{}',   -- answer key: never exposed to students (see RLS)
  explanation text not null default '',
  points int not null default 1 check (points between 1 and 20),
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_attempts (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress','submitted')),
  responses jsonb not null default '{}',
  results jsonb not null default '[]',
  score int not null default 0 check (score between 0 and 100),
  passed boolean not null default false,
  xp_awarded int not null default 0,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  teacher_feedback text,
  created_at timestamptz not null default now()
);

create table if not exists public.assignment_targets (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  due_date timestamptz,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (assignment_id, group_id)
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null,
  icon text not null default 'award',
  criteria jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.student_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

-- XP ledger. One row per (user, source): repeating an activity can only raise it.
create table if not exists public.student_xp (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount int not null check (amount >= 0),
  source_type text not null check (source_type in ('assignment','lecture','simulation','case','classroom','diagnostic','mission','manual')),
  source_id text not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, source_type, source_id)
);

-- ── AI Situation Lab ───────────────────────────────────────────────
create table if not exists public.simulation_bots (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('parent','student','colleague','administration','assistant')),
  name text not null,
  role_description text not null default '',
  personality text not null default '',
  system_prompt text not null default '',
  avatar_color text not null default '#B99A60',
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.simulation_scenarios (
  id uuid primary key default gen_random_uuid(),
  bot_id uuid not null references public.simulation_bots(id) on delete restrict,
  title text not null,
  description text not null default '',
  category text not null default '',
  persona text not null default '',
  persona_traits text not null default '',
  difficulty difficulty not null default 'medium',
  initial_message text not null,
  rules text not null default '',
  max_turns int not null default 10 check (max_turns between 2 and 30),
  criteria jsonb not null default '[]',
  learning_outcomes text[] not null default '{}',
  feedback_instructions text not null default '',
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.simulation_sessions (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.simulation_scenarios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','abandoned')),
  mode text not null default 'demo' check (mode in ('ai','demo')),
  is_preview boolean not null default false,
  turn_count int not null default 0,
  resolved boolean not null default false,
  end_reason text check (end_reason in ('resolved','user_ended','max_turns')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.simulation_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.simulation_sessions(id) on delete cascade,
  role text not null check (role in ('bot','user')),
  content text not null check (char_length(content) <= 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.simulation_evaluations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.simulation_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  scores jsonb not null,
  total int not null check (total between 0 and 100),
  summary text not null default '',
  strengths text[] not null default '{}',
  mistakes text[] not null default '{}',
  alternatives jsonb not null default '[]',
  recommendations text[] not null default '{}',
  mode text not null default 'demo' check (mode in ('ai','demo')),
  created_at timestamptz not null default now()
);

-- ── Cases, library, heritage ───────────────────────────────────────
create table if not exists public.case_submissions (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.case_studies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answer text not null check (char_length(answer) between 1 and 6000),
  analysis jsonb,
  score int not null default 0 check (score between 0 and 100),
  teacher_feedback text,
  created_at timestamptz not null default now()
);

create table if not exists public.methodology_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  description text not null default '',
  content text not null default '',
  grade_level text not null default '',
  tags text[] not null default '{}',
  file_path text,
  file_name text,
  file_size bigint,
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resource_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_id uuid not null references public.methodology_resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, resource_id)
);

create table if not exists public.heritage_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  summary text not null default '',
  content text not null default '',
  pedagogical_use text not null default '',
  age_group text not null default '',
  lecture_ids uuid[] not null default '{}',
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Diagnostics & virtual classroom ────────────────────────────────
create table if not exists public.diagnostics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  stage text not null check (stage in ('initial','intermediate','final')),
  description text not null default '',
  items jsonb not null default '[]',
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.diagnostic_results (
  id uuid primary key default gen_random_uuid(),
  diagnostic_id uuid not null references public.diagnostics(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  stage text not null check (stage in ('initial','intermediate','final')),
  answers jsonb not null default '{}',
  competency_scores jsonb not null,
  total int not null check (total between 0 and 100),
  mode text not null default 'auto' check (mode in ('ai','demo','auto')),
  created_at timestamptz not null default now(),
  unique (diagnostic_id, user_id)
);

create table if not exists public.classroom_scenarios (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  grade text not null,
  topic text not null,
  description text not null default '',
  suggested_objectives text[] not null default '{}',
  pupils jsonb not null default '[]',
  max_turns int not null default 8 check (max_turns between 2 and 20),
  status content_status not null default 'draft',
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.classroom_sessions (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.classroom_scenarios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  objectives text[] not null default '{}',
  methods text[] not null default '{}',
  transcript jsonb not null default '[]',
  engagement jsonb not null default '{}',
  status text not null default 'active' check (status in ('active','completed')),
  mode text not null default 'demo' check (mode in ('ai','demo')),
  feedback jsonb,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

-- ── Notifications & settings ───────────────────────────────────────
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ── Indexes ────────────────────────────────────────────────────────
create index if not exists idx_profiles_group on public.profiles(group_id);
create index if not exists idx_user_roles_user on public.user_roles(user_id);
create index if not exists idx_groups_teacher on public.groups(teacher_id);
create index if not exists idx_lectures_course on public.lectures(course_id, position);
create index if not exists idx_lectures_status on public.lectures(status);
create index if not exists idx_attachments_lecture on public.lecture_attachments(lecture_id);
create index if not exists idx_progress_user on public.lecture_progress(user_id);
create index if not exists idx_assignments_lecture on public.assignments(lecture_id);
create index if not exists idx_questions_assignment on public.assignment_questions(assignment_id, position);
create index if not exists idx_attempts_user on public.assignment_attempts(user_id, assignment_id);
create index if not exists idx_targets_group on public.assignment_targets(group_id);
create index if not exists idx_xp_user on public.student_xp(user_id, created_at);
create index if not exists idx_scenarios_bot on public.simulation_scenarios(bot_id);
create index if not exists idx_sessions_user on public.simulation_sessions(user_id, started_at desc);
create index if not exists idx_messages_session on public.simulation_messages(session_id, created_at);
create index if not exists idx_evaluations_user on public.simulation_evaluations(user_id);
create index if not exists idx_case_subs_user on public.case_submissions(user_id, case_id);
create index if not exists idx_resources_category on public.methodology_resources(category);
create index if not exists idx_diag_results_user on public.diagnostic_results(user_id);
create index if not exists idx_class_sessions_user on public.classroom_sessions(user_id);
create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

-- ── updated_at triggers ────────────────────────────────────────────
do $$ declare t text; begin
  foreach t in array array['profiles','courses','lectures','assignments','case_studies','simulation_bots','simulation_scenarios','methodology_resources','heritage_materials','diagnostics','classroom_scenarios','app_settings'] loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$s; create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at();', t);
  end loop;
end $$;

-- ════════════════════════════════════════════════════════════════════
-- Row Level Security
-- The Next.js server uses the service role (bypasses RLS) and enforces
-- authorization in code; these policies protect any direct access made
-- with the anon key + a user JWT (defence in depth).
-- ════════════════════════════════════════════════════════════════════

create or replace function public.has_role(r app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r);
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$ select public.has_role('admin'); $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$ select public.has_role('teacher') or public.has_role('admin'); $$;

-- True when the current user teaches the group of `student` (or is admin).
create or replace function public.can_view_student(student uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = student or public.is_admin() or exists (
    select 1 from public.profiles p join public.groups g on g.id = p.group_id
    where p.id = student and g.teacher_id = auth.uid()
  );
$$;

-- Enable RLS everywhere
do $$ declare t text; begin
  foreach t in array array['groups','profiles','user_roles','courses','enrollments','case_studies','lectures','lecture_attachments','lecture_progress','assignments','assignment_questions','assignment_attempts','assignment_targets','achievements','student_achievements','student_xp','simulation_bots','simulation_scenarios','simulation_sessions','simulation_messages','simulation_evaluations','case_submissions','methodology_resources','resource_favorites','heritage_materials','diagnostics','diagnostic_results','classroom_scenarios','classroom_sessions','notifications','app_settings'] loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;

-- Profiles & roles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (public.can_view_student(id) or public.is_staff());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_admin on public.profiles;
create policy profiles_admin on public.profiles for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists roles_select on public.user_roles;
create policy roles_select on public.user_roles for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists roles_admin on public.user_roles;
create policy roles_admin on public.user_roles for all using (public.is_admin()) with check (public.is_admin());

-- Groups
drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select using (auth.role() = 'authenticated');
drop policy if exists groups_manage on public.groups;
create policy groups_manage on public.groups for all using (teacher_id = auth.uid() or public.is_admin()) with check ((public.is_staff() and teacher_id = auth.uid()) or public.is_admin());

-- Authored content: published content is readable; authors/admins manage.
do $$ declare t text; owner_col text; begin
  foreach t in array array['courses','lectures','assignments','case_studies','simulation_bots','simulation_scenarios','methodology_resources','heritage_materials','diagnostics','classroom_scenarios'] loop
    owner_col := case when t = 'courses' then 'owner_id' else 'author_id' end;
    execute format('drop policy if exists %1$s_read on public.%1$s;', t);
    execute format('create policy %1$s_read on public.%1$s for select using (status = ''published'' or %2$I = auth.uid() or public.is_admin());', t, owner_col);
    execute format('drop policy if exists %1$s_insert on public.%1$s;', t);
    execute format('create policy %1$s_insert on public.%1$s for insert with check (public.is_staff() and %2$I = auth.uid());', t, owner_col);
    execute format('drop policy if exists %1$s_modify on public.%1$s;', t);
    execute format('create policy %1$s_modify on public.%1$s for update using (%2$I = auth.uid() or public.is_admin()) with check (%2$I = auth.uid() or public.is_admin());', t, owner_col);
    execute format('drop policy if exists %1$s_delete on public.%1$s;', t);
    execute format('create policy %1$s_delete on public.%1$s for delete using (%2$I = auth.uid() or public.is_admin());', t, owner_col);
  end loop;
end $$;

-- Questions contain answer keys: staff only.
drop policy if exists questions_staff on public.assignment_questions;
create policy questions_staff on public.assignment_questions for all
  using (public.is_admin() or exists (select 1 from public.assignments a where a.id = assignment_id and a.author_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.assignments a where a.id = assignment_id and a.author_id = auth.uid()));

drop policy if exists attachments_read on public.lecture_attachments;
create policy attachments_read on public.lecture_attachments for select using (exists (select 1 from public.lectures l where l.id = lecture_id and (l.status = 'published' or l.author_id = auth.uid() or public.is_admin())));
drop policy if exists attachments_manage on public.lecture_attachments;
create policy attachments_manage on public.lecture_attachments for all
  using (exists (select 1 from public.lectures l where l.id = lecture_id and (l.author_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.lectures l where l.id = lecture_id and (l.author_id = auth.uid() or public.is_admin())));

drop policy if exists targets_read on public.assignment_targets;
create policy targets_read on public.assignment_targets for select using (public.is_staff() or group_id = (select group_id from public.profiles where id = auth.uid()));
drop policy if exists targets_manage on public.assignment_targets;
create policy targets_manage on public.assignment_targets for all
  using (public.is_admin() or exists (select 1 from public.groups g where g.id = group_id and g.teacher_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.groups g where g.id = group_id and g.teacher_id = auth.uid()));

-- Personal learning records: owner, their group's teacher, or admin can read.
-- Writes that affect grading/XP (attempt results, evaluations, XP, achievements, results)
-- are performed only by the server with the service role: no insert policies for users.
do $$ declare t text; begin
  foreach t in array array['enrollments','lecture_progress','assignment_attempts','student_achievements','student_xp','simulation_sessions','simulation_evaluations','case_submissions','diagnostic_results','classroom_sessions','notifications','resource_favorites'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s;', t);
    execute format('create policy %1$s_read on public.%1$s for select using (public.can_view_student(user_id));', t);
  end loop;
end $$;

drop policy if exists messages_read on public.simulation_messages;
create policy messages_read on public.simulation_messages for select using (exists (select 1 from public.simulation_sessions s where s.id = session_id and public.can_view_student(s.user_id)));

drop policy if exists favorites_own on public.resource_favorites;
create policy favorites_own on public.resource_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists notifications_own_update on public.notifications;
create policy notifications_own_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Achievements & settings: readable by all signed-in users, managed by admins.
drop policy if exists achievements_read on public.achievements;
create policy achievements_read on public.achievements for select using (auth.role() = 'authenticated');
drop policy if exists achievements_admin on public.achievements;
create policy achievements_admin on public.achievements for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists settings_read on public.app_settings;
create policy settings_read on public.app_settings for select using (auth.role() = 'authenticated');
drop policy if exists settings_admin on public.app_settings;
create policy settings_admin on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

-- ── Storage: private bucket, accessed only through the authenticated server route ──
insert into storage.buckets (id, name, public, file_size_limit)
values ('teacher-lab-files', 'teacher-lab-files', false, 15728640)
on conflict (id) do nothing;

-- Explicit API privileges (newer projects may not expose new tables automatically)
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated, service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- Make the new tables visible to the Supabase API immediately
notify pgrst, 'reload schema';

select 'TEACHER LAB: кестелер сәтті құрылды' as result;
