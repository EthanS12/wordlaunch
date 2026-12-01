-- Wordlaunch leaderboard database. Paste all of this into Supabase > SQL Editor and press Run (once).

-- Every Claude judgment, cached so a word always scores the same for everyone and is only paid for once.
create table if not exists judgments (
  target   text not null,
  word_key text not null,
  tier     smallint not null check (tier between 0 and 5),
  created_at timestamptz not null default now(),
  primary key (target, word_key)
);

-- One row per finished daily run. Each name can be used once per day.
create table if not exists runs (
  id         bigint generated always as identity primary key,
  day        date not null,
  device     text not null,
  name_key   text not null,
  name       text not null,
  score      integer not null,
  words      integer not null default 0,
  rounds     jsonb not null default '[]',
  created_at timestamptz not null default now(),
  unique (day, name_key)
);
create index if not exists runs_day_score on runs (day, score desc);

-- All-time ranking: every name that has played a daily, by average score.
create or replace view players with (security_invoker = true) as
  select device, name_key,
         (array_agg(name order by created_at desc))[1] as name,
         count(*)::int as games,
         round(avg(score))::int as avg,
         max(score) as best
  from runs group by device, name_key;

-- Lock the tables: with RLS on and no policies, only the site's server (secret key) can read or write.
alter table judgments enable row level security;
alter table runs enable row level security;

-- Let the site's server (secret key) use the tables. New Supabase projects no longer do this automatically.
grant select, insert on public.judgments to service_role;
grant select, insert on public.runs to service_role;
grant select on public.players to service_role;
