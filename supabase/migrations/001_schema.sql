-- Docker Playground schema. Run in the Supabase SQL editor (or `supabase db push`).
-- Reusable model: topics -> games -> (questions | config) -> game_sessions -> game_answers

create extension if not exists pgcrypto;

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'participant' check (role in ('participant','admin')),
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics(id) on delete cascade,
  slug text unique not null,
  title text not null,
  description text not null default '',
  type text not null check (type in ('memory_match','whats_missing','odd_one_out','bingo','scenario_cards')),
  difficulty text not null default 'Beginner' check (difficulty in ('Beginner','Intermediate','Advanced')),
  duration_min int not null default 5,
  status text not null default 'coming_soon' check (status in ('available','coming_soon')),
  config jsonb not null default '{}'::jsonb,   -- engine-specific content, e.g. memory pairs
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- For question-based games (prepared for games 2, 3, 5)
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  correct_index int not null default 0,
  explanation text not null default '',
  sort_order int not null default 0
);

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  difficulty text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_seconds int,
  score int not null default 0,
  correct_count int not null default 0,
  incorrect_count int not null default 0,
  moves int,
  status text not null default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  details jsonb not null default '{}'::jsonb
);
create index on public.game_sessions (user_id, started_at desc);
create index on public.game_sessions (game_id, score desc);

-- One row per answer / match attempt
create table public.game_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  question_id uuid references public.questions(id) on delete set null,
  answer jsonb not null default '{}'::jsonb,
  is_correct boolean not null,
  created_at timestamptz not null default now()
);
create index on public.game_answers (session_id);

-- ---------- Helpers ----------
create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Every new auth user becomes a participant. Admins are promoted manually (see bottom).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''), 'participant');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles      enable row level security;
alter table public.topics        enable row level security;
alter table public.games         enable row level security;
alter table public.questions     enable row level security;
alter table public.game_sessions enable row level security;
alter table public.game_answers  enable row level security;

-- profiles: read own (or all if admin). No client update/insert => role cannot be self-escalated.
create policy "profiles read own or admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());

-- topics/games/questions: any signed-in user reads; only admins write
create policy "topics read" on public.topics for select to authenticated using (true);
create policy "topics admin write" on public.topics for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "games read" on public.games for select to authenticated using (true);
create policy "games admin write" on public.games for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "questions read" on public.questions for select to authenticated using (true);
create policy "questions admin write" on public.questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- sessions: participants see/create/finish only their own; admins read everything
create policy "sessions read own or admin" on public.game_sessions for select
  using (user_id = auth.uid() or public.is_admin());
create policy "sessions insert own" on public.game_sessions for insert to authenticated
  with check (user_id = auth.uid() and status = 'in_progress');
create policy "sessions update own in progress" on public.game_sessions for update to authenticated
  using (user_id = auth.uid() and status = 'in_progress') with check (user_id = auth.uid());

create policy "answers read own or admin" on public.game_answers for select
  using (public.is_admin() or exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = auth.uid()));
create policy "answers insert own" on public.game_answers for insert to authenticated
  with check (exists (select 1 from public.game_sessions s where s.id = session_id and s.user_id = auth.uid() and s.status = 'in_progress'));

-- ---------- Seed: Docker Fundamentals ----------
insert into public.topics (slug, name, description) values
  ('docker-fundamentals', 'Docker Fundamentals', 'Containers, images, networks, volumes and Compose.');

insert into public.games (topic_id, slug, title, description, type, difficulty, duration_min, status, sort_order, config)
select t.id, g.slug, g.title, g.description, g.type, g.difficulty, g.duration_min, g.status, g.sort_order, g.config
from public.topics t,
(values
  ('docker-memory-match', 'Docker Memory Match', 'Flip cards and pair each Docker term with its meaning.', 'memory_match', 'Beginner', 5, 'available', 1,
   '{"pairs":[
      {"id":"p1","term":"Bridge","match":"Network"},
      {"id":"p2","term":"Volume","match":"Persistent Storage"},
      {"id":"p3","term":"Image","match":"Application Template"},
      {"id":"p4","term":"Container","match":"Running Instance"},
      {"id":"p5","term":"Dockerfile","match":"Build Instructions"},
      {"id":"p6","term":"Registry","match":"Image Repository"},
      {"id":"p7","term":"Port Mapping","match":"External Access"},
      {"id":"p8","term":"Docker Compose","match":"Multi-container Application"}]}'::jsonb),
  ('whats-missing', 'What''s Missing?', 'Spot the Docker term that disappeared from a sequence.', 'whats_missing', 'Beginner', 5, 'coming_soon', 2, '{}'::jsonb),
  ('odd-one-out', 'Find the Odd One Out', 'Pick the term that does not belong with the other three.', 'odd_one_out', 'Beginner', 5, 'coming_soon', 3, '{}'::jsonb),
  ('docker-bingo', 'Docker Bingo', 'Mark concepts on your card as the instructor reads descriptions.', 'bingo', 'Intermediate', 15, 'coming_soon', 4, '{}'::jsonb),
  ('scenario-cards', 'Docker Scenario Cards', 'Choose the best Docker solution for a real-world situation.', 'scenario_cards', 'Intermediate', 10, 'coming_soon', 5, '{}'::jsonb)
) as g(slug, title, description, type, difficulty, duration_min, status, sort_order, config)
where t.slug = 'docker-fundamentals';

-- ---------- Promote an instructor (run manually after they register) ----------
-- update public.profiles set role = 'admin' where email = 'instructor@example.com';
