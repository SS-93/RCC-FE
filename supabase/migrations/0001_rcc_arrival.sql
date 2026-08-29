-- ============================================================================
-- RCC ARRIVAL — initial schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New query).
-- Reversible: see the DOWN block at the bottom, commented out.
--
-- Three tables mirror the existing `EventStore` interface in lib/store.ts
-- (rsvps / members / tracks) so the swap from the JSON file store is a
-- like-for-like replacement. `arrivals` is new.
-- ============================================================================

create extension if not exists "pgcrypto";

-- --- 1 // CONTACT CAPTURE ---------------------------------------------------
-- PRD §6. Submitting is not admission; status starts at REQUESTED.
create table if not exists public.rsvps (
  id           uuid primary key default gen_random_uuid(),
  name         text        not null,
  email        text        not null,
  mobile       text        not null,
  -- E.164 form of `mobile`, used to match a lobby arrival back to an RSVP.
  -- Nullable: a number we can't parse must never block the RSVP itself.
  mobile_e164  text,
  social       text,
  discipline   text        not null,
  guest_count  integer     not null default 1 check (guest_count between 1 and 4),
  -- Mirrors RSVP_STATES in lib/event.ts. Without this the lifecycle is
  -- enforced only in TypeScript, and anything writing from outside this app
  -- (SQL editor, Concierto, an import) can invent a status silently.
  status       text        not null default 'REQUESTED'
    check (status in ('REQUESTED','APPROVED','CONFIRMED','CHECKED-IN','WAITLIST','DECLINED')),
  source       text,
  created_at   timestamptz not null default now()
);

-- One request per email — a second submit must not create a second door entry.
create unique index if not exists rsvps_email_key on public.rsvps (lower(email));
-- The lookup path for arrival → guest matching (§15).
create index if not exists rsvps_mobile_e164_idx on public.rsvps (mobile_e164);

-- --- 2 // RCC MEMBERSHIP INTEREST -------------------------------------------
-- Distinct from the Day Camp guest list, so the door list stays clean.
create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  name       text        not null,
  email      text        not null,
  note       text,
  created_at timestamptz not null default now()
);

create unique index if not exists members_email_key on public.members (lower(email));

-- --- 3 // COLLABORATIVE PLAYLIST --------------------------------------------
-- PRD §9: no duplicate Spotify track IDs.
create table if not exists public.tracks (
  id           uuid primary key default gen_random_uuid(),
  spotify_id   text        not null unique,
  title        text        not null,
  artist       text        not null default '',
  artwork      text,
  url          text        not null,
  submitted_by text        not null,
  created_at   timestamptz not null default now()
);

create index if not exists tracks_submitted_by_idx
  on public.tracks (lower(btrim(submitted_by)));

-- --- 4 // ARRIVALS ----------------------------------------------------------
-- A guest scans the lobby QR, taps ARRIVED, a runner gets dispatched.
create table if not exists public.arrivals (
  id           uuid primary key default gen_random_uuid(),
  event_id     text        not null,

  -- Set when the name/phone matches an RSVP. Null is expected and fine:
  -- §15, plus-ones, performers and walk-ins must never be turned away.
  guest_id     uuid        references public.rsvps (id) on delete set null,
  -- Optional by design: a guest in a hurry taps ARRIVED without typing.
  -- The team SMS degrades to "a guest" rather than blocking the dispatch.
  guest_name   text,
  guest_phone  text,

  status       text        not null default 'ARRIVED'
    check (status in ('ARRIVED','CLAIMED','ESCORTED','CHECKED_IN')),

  source       text        not null default 'qr',

  -- Browser-generated per submit. A double-tap or a network retry replays the
  -- same token, so the unique constraint — not application logic — is what
  -- guarantees one runner per arrival.
  request_id   text        not null unique,

  claimed_by   text,

  arrived_at    timestamptz not null default now(),
  claimed_at    timestamptz,
  escorted_at   timestamptz,
  checked_in_at timestamptz,

  -- Per-recipient SMS outcomes, so a partial fan-out failure is visible after
  -- the fact rather than lost in logs.
  notified_at   timestamptz,
  notify_result jsonb,

  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Drives the §12 cooldown lookup: most recent arrival for this guest tonight.
create index if not exists arrivals_cooldown_idx
  on public.arrivals (event_id, guest_phone, arrived_at desc);
create index if not exists arrivals_name_cooldown_idx
  on public.arrivals (event_id, lower(btrim(guest_name)), arrived_at desc);
-- The live lobby queue, newest first.
create index if not exists arrivals_queue_idx
  on public.arrivals (event_id, status, arrived_at desc);

-- --- 5 // updated_at --------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists arrivals_touch_updated_at on public.arrivals;
create trigger arrivals_touch_updated_at
  before update on public.arrivals
  for each row execute function public.touch_updated_at();

-- --- 6 // ROW LEVEL SECURITY ------------------------------------------------
-- RLS on with NO policies = deny all by default. Every one of these tables is
-- reached only from server-side route handlers using the service_role key,
-- which bypasses RLS. So the anon key — the one that ships to the browser —
-- can read nothing here, even if it leaks. That is the intent: the guest list
-- and everyone's phone number must not be publicly queryable.
alter table public.rsvps    enable row level security;
alter table public.members  enable row level security;
alter table public.tracks   enable row level security;
alter table public.arrivals enable row level security;

-- ============================================================================
-- DOWN (§26 reversibility) — uncomment to roll back.
-- ============================================================================
-- drop trigger if exists arrivals_touch_updated_at on public.arrivals;
-- drop function if exists public.touch_updated_at();
-- drop table if exists public.arrivals;
-- drop table if exists public.tracks;
-- drop table if exists public.members;
-- drop table if exists public.rsvps;
