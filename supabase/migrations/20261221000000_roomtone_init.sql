-- Roomtone: accounts and persistence.
--
-- Every table belongs to one person. Row level security limits each signed-in
-- user to their own rows, and anonymous requests see nothing.
--
-- Row ids are generated on the device (the app is local-first), so primary keys
-- are (user_id, id): two people can never collide, and importing the demo data
-- into several accounts is safe.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles: one row per account, holding settings and goals.
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'friend' check (char_length(display_name) <= 80),
  theme text not null default 'cream' check (theme in ('cream', 'plum', 'sky')),
  scene text not null default 'auto' check (scene in ('auto', 'morning', 'afternoon', 'golden', 'night', 'rainy')),
  bedtime text not null default '23:00' check (bedtime ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  goals jsonb not null default '{"guitarMin":30,"codeMin":180,"pages":20,"sleepHours":7.5,"water":6,"walkMin":20}'::jsonb
    check (jsonb_typeof(goals) = 'object'),
  -- Null until the person chooses "start fresh" or "bring this device's data".
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a profile when someone signs up, named from their Google account when there is one.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(split_part(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), ' ', 1), ''),
      'friend'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Activity: everything that earns XP and changes the meadow.
-- ---------------------------------------------------------------------------

create table public.activity_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  category text not null check (category in ('guitar', 'code', 'reading', 'life')),
  type text not null check (type in ('guitar', 'singing', 'coding', 'ship', 'reading', 'sleep', 'water', 'walk', 'mood', 'little')),
  date date not null,
  minutes double precision check (minutes >= 0),
  value double precision,
  note text check (char_length(note) <= 500),
  xp integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index activity_logs_user_date_idx on public.activity_logs (user_id, date);

create table public.tasks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  title text not null check (char_length(title) between 1 and 200),
  category text not null check (category in ('guitar', 'code', 'reading', 'life')),
  minutes double precision not null default 0 check (minutes >= 0),
  date date not null,
  done boolean not null default false,
  done_at timestamptz,
  log_id text,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------------------
-- Music
-- ---------------------------------------------------------------------------

create table public.songs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  title text not null check (char_length(title) between 1 and 200),
  artist text check (char_length(artist) <= 200),
  status text not null check (status in ('learning', 'polishing', 'performable')),
  progress double precision not null default 0 check (progress between 0 and 100),
  tone_notes text check (char_length(tone_notes) <= 500),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.tone_presets (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 120),
  amp text not null default '',
  drive double precision not null default 0,
  bass double precision not null default 5,
  mid double precision not null default 5,
  treble double precision not null default 5,
  fx text not null default '',
  pickup text not null default '',
  notes text check (char_length(notes) <= 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------------------
-- Reading
-- ---------------------------------------------------------------------------

create table public.books (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  title text not null check (char_length(title) between 1 and 300),
  author text check (char_length(author) <= 200),
  total_pages integer check (total_pages >= 0),
  current_page integer not null default 0 check (current_page >= 0),
  status text not null check (status in ('reading', 'finished', 'want')),
  finished_on date,
  hue integer check (hue between 0 and 360),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.book_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  book_id text not null,
  kind text not null check (kind in ('note', 'highlight')),
  text text not null check (char_length(text) between 1 and 4000),
  page integer check (page >= 0),
  date date not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------------------
-- Code
-- ---------------------------------------------------------------------------

create table public.projects (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 120),
  next_action text not null default '' check (char_length(next_action) <= 300),
  status text not null check (status in ('active', 'paused', 'shipped')),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.shipped (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  project_id text,
  title text not null check (char_length(title) between 1 and 300),
  date date not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.learning_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  title text not null check (char_length(title) between 1 and 300),
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------------------------------------------------------------------------
-- Life and journal
-- ---------------------------------------------------------------------------

create table public.daily_check_ins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  mood smallint not null check (mood between 1 and 5),
  energy double precision not null check (energy between 1 and 5),
  reflection text check (char_length(reflection) <= 4000),
  gratitude text[] not null default '{}' check (cardinality(gratitude) <= 10),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.journal_entries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  date date not null,
  text text not null check (char_length(text) between 1 and 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.reminders (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  text text not null check (char_length(text) between 1 and 200),
  -- A free-text cue such as "Before guitar" or "22:30".
  cue text check (char_length(cue) <= 60),
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Per-day odds and ends: the intention, warm-ups sung, shutdown steps done.
create table public.day_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  intention text check (char_length(intention) <= 200),
  singing_done text[] not null default '{}',
  shutdown_done text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- ---------------------------------------------------------------------------
-- updated_at triggers, privileges and row level security for every table
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'activity_logs', 'tasks', 'songs', 'tone_presets', 'books', 'book_notes',
    'projects', 'shipped', 'learning_items', 'daily_check_ins', 'journal_entries', 'reminders', 'day_notes'
  ]
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
  end loop;
end;
$$;

-- Profiles are keyed by id; everything else by user_id.
create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- No delete policy: a profile goes away with its auth user.

do $$
declare
  t text;
begin
  foreach t in array array[
    'activity_logs', 'tasks', 'songs', 'tone_presets', 'books', 'book_notes',
    'projects', 'shipped', 'learning_items', 'daily_check_ins', 'journal_entries', 'reminders', 'day_notes'
  ]
  loop
    execute format(
      'create policy "%1$s: read own" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)',
      t
    );
    execute format(
      'create policy "%1$s: insert own" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)',
      t
    );
    execute format(
      'create policy "%1$s: update own" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)',
      t
    );
    execute format(
      'create policy "%1$s: delete own" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)',
      t
    );
  end loop;
end;
$$;
