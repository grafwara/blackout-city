-- BLACKOUT CITY – Rangliste
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen.
-- Gespeichert werden nur Gamertag, Klasse, Avatar-Nummer und Spielergebnisse – keine echten Namen.

create table if not exists public.scores (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text     not null check (char_length(name) between 2 and 16),
  klasse      text     not null check (char_length(klasse) between 2 and 12),
  avatar      smallint not null default 0 check (avatar between 0 and 15),
  score       integer  not null check (score between 0 and 50000),
  missions    smallint not null default 0 check (missions between 0 and 6),
  accuracy    smallint not null default 0 check (accuracy between 0 and 100),
  duration_s  integer  not null default 0 check (duration_s between 0 and 7200),
  stats       jsonb    not null default '{}'::jsonb check (pg_column_size(stats) < 8000)
);

create index if not exists scores_score_idx        on public.scores (score desc);
create index if not exists scores_klasse_score_idx on public.scores (klasse, score desc);
create index if not exists scores_created_idx      on public.scores (created_at desc);

-- Row Level Security: alle dürfen lesen und eintragen, aber niemand darf ändern oder löschen
-- (Löschen geht nur im Supabase-Dashboard durch dich).
alter table public.scores enable row level security;

drop policy if exists "Rangliste lesen" on public.scores;
create policy "Rangliste lesen" on public.scores
  for select to anon, authenticated using (true);

drop policy if exists "Ergebnis eintragen" on public.scores;
create policy "Ergebnis eintragen" on public.scores
  for insert to anon, authenticated with check (true);

grant select, insert on public.scores to anon, authenticated;

-- ============ Version 2: Escape-Modus (eigene Rangliste) ============
create table if not exists public.escape_scores (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  name         text     not null check (char_length(name) between 2 and 16),
  klasse       text     not null check (char_length(klasse) between 2 and 12),
  avatar       smallint not null default 0 check (avatar between 0 and 15),
  score        integer  not null check (score between 0 and 40000),
  escaped      boolean  not null default false,
  time_left_s  integer  not null default 0 check (time_left_s between 0 and 1200),
  rooms        smallint not null default 0 check (rooms between 0 and 5),
  accuracy     smallint not null default 0 check (accuracy between 0 and 100),
  duration_s   integer  not null default 0 check (duration_s between 0 and 7200),
  stats        jsonb    not null default '{}'::jsonb check (pg_column_size(stats) < 8000)
);
create index if not exists escape_scores_score_idx        on public.escape_scores (score desc);
create index if not exists escape_scores_klasse_score_idx on public.escape_scores (klasse, score desc);
create index if not exists escape_scores_created_idx      on public.escape_scores (created_at desc);
alter table public.escape_scores enable row level security;
drop policy if exists "Fluchtrekorde lesen" on public.escape_scores;
create policy "Fluchtrekorde lesen" on public.escape_scores for select to anon, authenticated using (true);
drop policy if exists "Fluchtrekord eintragen" on public.escape_scores;
create policy "Fluchtrekord eintragen" on public.escape_scores for insert to anon, authenticated with check (true);
grant select, insert on public.escape_scores to anon, authenticated;
revoke update, delete, truncate, references, trigger on public.escape_scores from anon, authenticated;
