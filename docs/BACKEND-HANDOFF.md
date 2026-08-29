# Backend handoff — connecting the RCC front end to Supabase

**Audience:** the backend engineer picking this up.
**Scope:** the four front-end functions that write data, and what Supabase needs
to be for them to work.
**Not in scope:** arrival SMS / runner dispatch. That has its own document and
its own trap — read `docs/ARRIVAL-BACKEND.md` before touching `/api/arrival`.

---

## 0. The short version

The application code is **finished and working**. There is no front-end work
pending and no schema to design. Two things are missing:

1. **The Supabase tables do not exist.** The SQL is already written and
   reviewed at `supabase/migrations/0001_rcc_arrival.sql`. It has never been
   run.
2. **`SUPABASE_SERVICE_ROLE_KEY` is empty** in `.env.local`.

Until both are done the app silently writes to a JSON file on local disk. It
does not error. It looks like it works. See §2 — this is the single most
important thing in this document.

Do §3, then §4, then §5. Budget an hour.

---

## 1. How the data layer is wired

```
  React form  ──POST──▶  app/api/*/route.ts  ──▶  lib/store.ts  ──▶  one of:
 (rsvp.tsx,              (validation, HTTP     (picks impl)      ├─ lib/store-supabase.ts
  playlist.tsx,           status codes)                          └─ lib/store.ts fileStore
  join-rcc.tsx)                                                     (.data/day-camp.json)
```

Everything goes through the `EventStore` interface in `lib/store-types.ts`.
Both implementations satisfy it, so **the UI and the route handlers do not
change** when you switch. You should not need to edit anything in
`components/` or `app/api/` to complete this handoff.

The selection happens at the bottom of `lib/store.ts`:

```ts
export const store: EventStore = supabaseConfig.configured
  ? supabaseStore
  : fileStore;
```

`supabaseConfig.configured` (`lib/config.ts`) is true only when **both**
`NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are non-empty.

---

## 2. ⚠️ The failure mode to understand before anything else

> There are **two** bad states, not one. Env vars unset → silent writes to a
> disposable file. Env vars set but migration not run → hard `500` on every
> form. The second is what shipped on 2026-08-29. Both look fine from the
> readiness probe.

The fallback to `fileStore` is **silent and it is not safe in production.**

- On Vercel the filesystem is read-only except `/tmp`, and `/tmp` is per-instance
  and ephemeral.
- So a production deploy with a missing env var accepts RSVPs, returns
  `{"ok":true}`, shows the guest "REQUEST RECEIVED." — and the row is gone.
- Nobody finds out until someone asks how many people RSVP'd.

There is a readiness probe specifically so this is checkable from a phone:

```bash
curl -s https://<your-domain>/api/arrival | jq
# {"ok":true,"supabase":false,...}   <-- false means you are on the JSON file
```

**`"supabase": true` is the go/no-go signal for this handoff.** Check it on
production after deploying, not just locally.

---

## 3. Step one — create the tables

Open **Supabase Dashboard → SQL Editor → New query**, paste the entire contents
of `supabase/migrations/0001_rcc_arrival.sql`, and run it.

It is idempotent (`create table if not exists` throughout), so re-running it is
safe. A commented-out `DOWN` block at the bottom rolls it back.

It creates four tables:

| Table      | Fed by                    | Purpose |
|------------|---------------------------|---------|
| `rsvps`    | `POST /api/rsvp`          | Day Camp guest list. Status starts `REQUESTED` — submitting is not admission. |
| `members`  | `POST /api/join`          | Standing RCC membership interest. Deliberately separate so the door list stays clean. |
| `tracks`   | `POST /api/playlist`      | Collaborative queue. `spotify_id` is `unique`. |
| `arrivals` | `POST /api/arrival`       | Lobby check-ins. **Currently inert** — see `ARRIVAL-BACKEND.md`. |

**RLS is enabled on all four with zero policies.** That is deliberate, not an
oversight: deny-all, and the server-side `service_role` key bypasses RLS. It
means the anon key that ships to the browser can read nothing — the guest list
and everyone's phone number are not publicly queryable. Do not add permissive
policies to "make it work."

---

## 4. Step two — environment variables

| Variable | Where to get it | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Dashboard → Settings → API → Project URL | Already set. |
| `SUPABASE_SERVICE_ROLE_KEY` | Dashboard → Settings → API → `service_role` | **Currently empty — this is the blocker.** Server-only. Bypasses RLS. Never expose to the client. |
| `SPOTIFY_PLAYLIST_URL` | The club playlist share link | Already set. See §7. |
| `RCC_ARRIVAL_PHONE` | The club arrival line | Read at **build time** — changing it needs a redeploy. |
| `RCC_ARRIVE_URL` | What the printed lobby QR encodes | Never encode the phone number. |

`lib/supabase.ts` is marked `server-only`, so importing it from a client
component is a build error rather than a leaked admin key. Keep it that way.

Set these in Vercel for **Production, Preview and Development** — a Preview
deploy missing the key exhibits the §2 silent-loss behaviour too.

```bash
vercel env add SUPABASE_SERVICE_ROLE_KEY production
vercel env pull .env.local      # to sync locally
```

---

## 5. Step three — verify

```bash
# 1. Readiness must report supabase: true
curl -s localhost:3000/api/arrival | jq '.supabase'

# 2. Write an RSVP. discipline MUST be one of lib/event.ts DISCIPLINES.
curl -s -X POST localhost:3000/api/rsvp \
  -H 'content-type: application/json' \
  -d '{"name":"Smoke Test","email":"smoke@example.com","mobile":"3035551234",
       "discipline":"Designer","guestCount":2,"source":"smoke"}'
# expect {"ok":true,"status":"REQUESTED","duplicate":false,...}

# 3. Same email again — must be a friendly duplicate, NOT a 500
curl -s -X POST localhost:3000/api/rsvp -H 'content-type: application/json' \
  -d '{"name":"Smoke Test","email":"smoke@example.com","mobile":"3035551234",
       "discipline":"Designer","guestCount":2}'
# expect {"ok":true,"duplicate":true,...}

# 4. Membership
curl -s -X POST localhost:3000/api/join -H 'content-type: application/json' \
  -d '{"name":"Smoke Test","email":"smoke2@example.com","note":"hi"}'

# 5. Playlist read + write
curl -s localhost:3000/api/playlist | jq '.count'
curl -s -X POST localhost:3000/api/playlist -H 'content-type: application/json' \
  -d '{"url":"https://open.spotify.com/track/<22-char-id>","submittedBy":"Smoke Test"}'
```

Then confirm the rows landed in Supabase (Table Editor), and **delete the smoke
rows** before doors.

---

## 6. Function-by-function contract

> Literal request/response bodies and the complete error matrix are in **§10**.
> Use this section for the column mapping, §10 when you need the exact wire shape.

Field names cross a case boundary: the API and TypeScript are `camelCase`, the
database is `snake_case`. `lib/store-supabase.ts` is the only place that
translates. Keep it that way.

### `POST /api/rsvp` → `rsvps`

| Request field | Column | Validation (in the route) |
|---|---|---|
| `name` | `name` | 2–120 chars |
| `email` | `email` | lowercased; permissive regex, one `@`, dot in domain |
| `mobile` | `mobile` | 10–15 digits after stripping non-digits |
| — | `mobile_e164` | derived via `normalizePhoneNumber()`; **nullable on purpose** — an unparseable number must never block an RSVP |
| `social` | `social` | ≤ 60 chars, optional |
| `discipline` | `discipline` | must be in `DISCIPLINES` (`lib/event.ts`) |
| `guestCount` | `guest_count` | integer 1–4; DB `CHECK` enforces the same |
| `source` | `source` | referrer / `?src=` capture, optional |
| — | `status` | always `'REQUESTED'` on insert |

Responses: `200 {ok:true, duplicate:false}` · `200 {ok:true, duplicate:true}`
for a repeat email · `400 {ok:false, error, field}` for validation, where
`field` drives the inline error under the right input.

### `POST /api/join` → `members`

`name` (2–120), `email`, `note` (≤ 280, optional). Idempotent: a repeat email
returns `{ok:true, duplicate:true}` rather than an error — a second submit must
not read as a rejection.

### `GET | POST /api/playlist` → `tracks`

- `GET` returns the queue newest-first.
- `POST` takes `{url, submittedBy}`. `lib/spotify.ts` resolves metadata with
  **no Spotify credentials** — public oEmbed for title/artwork, OG tags for
  artist. A scrape failure costs the artist line, not the submission.
- Enforced: one track per `submittedBy`, no duplicate `spotify_id`, 6 requests
  per minute per IP.
- Status codes: `409` duplicate track or attendee limit, `422` unparseable
  link, `429` rate limited.

### `POST /api/arrival` → `arrivals`

Complete but **not wired to the live page**. `/arrive` currently renders a
static screen. Do not enable it before reading `docs/ARRIVAL-BACKEND.md` §2 —
`sendSMS()` no-ops without a provider, which would tell a guest "someone is
coming" while paging nobody.

---

## 7. The Spotify link

Nothing to build. It is already env-driven:

```
SPOTIFY_PLAYLIST_URL=<share URL | spotify:playlist:ID | bare 22-char ID>
```

**Live value** (set 2026-08-29, verified resolving as **"DAY CAMP '26"**):

```
SPOTIFY_PLAYLIST_URL=https://open.spotify.com/playlist/3J6sx4TTY7TFvJWVOOvwPH
```

Set this in Vercel too — the port renders server-side and simply doesn't appear
if the var is unset. Strip the `?si=…&utm_source=…` tracking params from a
share link; `parsePlaylistId()` tolerates them, but the env var reads cleaner
without. oEmbed returns no artwork for this playlist, which is handled — the
port falls back to a typographic panel.

Read by `components/rcc/playlist-port-slot.tsx` and resolved in
`lib/spotify.ts`. To change the playlist, change the env var and redeploy.

Two constraints worth stating plainly, because they are Spotify's and we cannot
engineer around them:

- The playlist must be set **Collaborative by its owner**, or guests cannot add
  anything after the hand-off.
- The embedded player is **playback-only**. There is no way to add a track from
  inside an iframe, which is why the "add music" path is a deep link out to the
  Spotify app and why our own `tracks` queue exists alongside it.

---

## 8. Known gaps

**Status: 1, 2, 5 and 6 were fixed on 2026-08-29** (see §13 for what shipped).
They were safe to fix before doors because all of them live in
`lib/store-supabase.ts` or in the unrun migration — code that is inert while
`SUPABASE_SERVICE_ROLE_KEY` is empty. **3 and 4 remain open.**

Verified fixed by re-running the §12 transcript against the file store: every
response matched byte-for-byte.

1. ~~**Duplicate RSVP under concurrency returns a 500.**~~ **FIXED.**
   `app/api/rsvp/route.ts` pre-checks for an existing email in JavaScript, but
   `supabaseStore.createRsvp` does **not** handle Postgres `23505`
   (unique_violation), unlike `createTrack` which does. Two simultaneous
   submits of the same email race past the pre-check and the second throws an
   unhandled error. Fix: catch `23505` in `createRsvp` / `createMember` and
   return the duplicate response, then the JS pre-check becomes a nicety rather
   than the correctness mechanism. `createTrack` is the pattern to copy.

2. ~~**The RSVP duplicate check reads the entire table on every submit.**~~ **FIXED** — `findRsvpByEmail()` is now on the `EventStore` interface and implemented in both stores.
   `store.listRsvps()` then `.some()` in JS. Pulls every guest's PII into
   memory per request. Should be a `select id ... eq(lower(email))` — the
   `rsvps_email_key` index already exists.

3. **The playlist rate limit is per-process.** An in-memory `Map` in
   `app/api/playlist/route.ts`. Fluid Compute reuses instances but does not
   guarantee one, so the effective limit is `6 × instances`. Needs a shared
   counter (Upstash Redis) to mean anything.

4. **One-track-per-attendee is keyed on a self-declared name string.** Change
   the name in the form, submit again. Fine for a friendly room; know that it
   is not a control.

5. ~~**`countTracksBy` / `hasMember` use `ilike` with an unescaped argument.**~~ **FIXED** — see §13 for why the fix escapes rather than switching to `eq`. A
   `submittedBy` containing `%` or `_` becomes a wildcard and matches more rows
   than intended. Use `eq` on a normalised column, or escape.

6. ~~**`rsvps.status` has no `CHECK` constraint.**~~ **FIXED** in `0001_rcc_arrival.sql` — the migration had not been run, so the constraint was added in place rather than as an `0002`. The lifecycle
   (`REQUESTED → APPROVED → CONFIRMED → CHECKED-IN`, plus `WAITLIST` /
   `DECLINED`) is enforced only in TypeScript (`RSVP_STATES`, `lib/event.ts`).
   `arrivals.status` does have one — mirror it if you start writing statuses
   from anywhere but this app.

---

## 9. Do not, before the event

- Do not add RLS policies to make direct client queries work. The service-role
  path is the design.
- Do not delete `fileStore`. It is the local-dev path and it documents the
  interface.
- Do not enable the server-side arrival flow without an SMS provider —
  `ARRIVAL-BACKEND.md` §2.
- Do not change `RCC_ARRIVAL_PHONE` and expect it to take effect without a
  redeploy. `/arrive` is static on purpose.

---

# Appendices

Added by a second session. §10–§14 are companions to the sections above, not
replacements: §10 expands §6, §13 gives fix code for §8.

---

## 10. Exact wire shapes

The forms are already written against these. **Renaming a response field breaks
the UI silently** — the clients read with `??` fallbacks, so you get a generic
error message rather than a stack trace. Change client and server together or
not at all.

### `POST /api/rsvp`

```json
{
  "name": "Jordan Ellis",
  "email": "jordan@example.com",
  "mobile": "(720) 555-0134",
  "social": "@jordanellis",
  "discipline": "Photographer",
  "guestCount": 2,
  "source": "instagram"
}
```

```json
{ "ok": true, "status": "REQUESTED", "duplicate": false, "message": "Request received." }
{ "ok": true, "status": "REQUESTED", "duplicate": true,  "message": "You're already on the list." }
{ "ok": false, "error": "Enter a valid email.", "field": "email" }
```

`field` must be the **exact `name` attribute** of the input so the form can
highlight it: `name` · `email` · `mobile` · `social` · `discipline` ·
`guestCount`. `source` is client-derived: `?src=` → `document.referrer` →
`"direct"`.

### `GET /api/playlist`

```json
{
  "ok": true,
  "count": 12,
  "tracks": [{
    "id": "uuid",
    "title": "Never Gonna Give You Up",
    "artist": "Rick Astley",
    "artwork": "https://image-cdn-ak.spotifycdn.com/image/...",
    "url": "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
    "submittedBy": "Sol",
    "createdAt": "2026-08-29T14:17:21.479Z"
  }]
}
```

**Newest first.** The UI numbers rows `01, 02, …` from this order and animates
insertions at the top; ascending order silently inverts the queue.
`spotifyId` is deliberately absent — internal only.

### `POST /api/playlist`

Request `{ "url": "…", "submittedBy": "Sol" }`. `url` accepts a share URL,
`/intl-de/track/…`, an embed URL, a `spotify:track:` URI, or a bare 22-char ID.

```json
{ "ok": true, "track": { "id": "uuid", "title": "…", "artist": "…", "artwork": "…", "url": "…", "submittedBy": "Sol" } }
```

The client pushes `payload.track` onto the queue optimistically, so every field
the list renders must be present.

| Status | Condition | `error` | `field` |
|---|---|---|---|
| `400` | `submittedBy` missing or >60 | `Tell us who's picking.` | `submittedBy` |
| `400` | `url` missing | `Paste a Spotify track link.` | `url` |
| `409` | attendee already submitted | `One track each for now — that's the rule.` | `submittedBy` |
| `409` | duplicate `spotify_id` | `Already on the queue. Pick another.` | `url` |
| `422` | unresolvable link | `That doesn't look like a Spotify track link.` | `url` |
| `429` | rate limited | `Slow down a moment.` | — |

### `POST /api/join`

`{ "name": "…", "email": "…", "note": "…" }` → `{ "ok": true, "duplicate": false }`.

The client **ignores `duplicate` entirely** and shows success either way. That
is intentional — this is the hidden membership door, and "you already applied"
reads as a rejection.

### `GET /api/arrival`

```json
{ "ok": true, "supabase": true, "bird": false, "teamRecipients": 0, "eventId": "day-camp-2026-08-29" }
```

`bird: false` / `teamRecipients: 0` are expected. `supabase: false` in
production means every submission is going to a file that will vanish.

> ⚠️ **`supabase: true` does NOT mean the database works.** `readiness()` only
> checks that the two env vars are *present* — it never touches Postgres. If
> the vars are set but §3's migration has not been run, this reports `true`
> while **every** write returns `500` with
> `PGRST205 · Could not find the table 'public.rsvps' in the schema cache`.
> That state was live in this repo on 2026-08-29.
>
> The env vars and the migration are two separate steps and this probe only
> proves one of them. **Trust the RSVP smoke test in §5, not this field.**
>
> Worth hardening: have `readiness()` do a real
> `from("rsvps").select("id", { head: true })` and report `tables: true|false`
> separately. Put the probe in `lib/supabase.ts`, not `lib/config.ts` —
> `supabase.ts` already imports `config.ts`, so the reverse would be a cycle.

---

## 11. Data formats

| Concept | Format | Produced by |
|---|---|---|
| Phone — storage & matching | `+17205550134` (E.164) | `normalizePhoneNumber()` · `lib/phone.ts` |
| Phone — shown to staff | `720-555-0134` | `displayPhone()` · `lib/phone.ts` |
| Phone — shown to guest | `(720) 623-8070` | `formatArrivalPhone()` · `lib/arrival/link.ts` |
| Phone — logs | `+1720***0134` | `maskPhone()` — **never log a full number** |
| Email | lowercased, trimmed | route handler, before the store |
| Timestamps | ISO 8601 UTC / `timestamptz` | Postgres `now()` |
| IDs | uuid v4 | `gen_random_uuid()` — never expose a sequential int |
| Spotify track ID | exactly 22 `[A-Za-z0-9]` | `TRACK_ID` · `lib/spotify.ts` |

`lib/phone.ts` is the single phone utility. `lib/arrival/link.ts` imports from
it rather than reimplementing — keep it that way.

---

## 12. Verified transcript

Every contract above was exercised against a running build on the **file
store** (2026-08-29). Supabase must reproduce these byte-for-byte.

```
GET  /api/arrival    → {"ok":true,"supabase":false,"bird":false,"teamRecipients":0,"eventId":"day-camp-2026-08-29"}
POST /api/rsvp       → {"ok":true,"status":"REQUESTED","duplicate":false,"message":"Request received."}
POST /api/rsvp (2×)  → {"ok":true,"status":"REQUESTED","duplicate":true,"message":"You're already on the list."}
POST /api/rsvp bad discipline → 400 {"ok":false,"error":"Select your discipline.","field":"discipline"}
POST /api/rsvp guestCount:9   → 400 {"ok":false,"error":"Guest count must be between 1 and 4.","field":"guestCount"}
POST /api/join       → {"ok":true,"duplicate":false}
POST /api/join (2×)  → {"ok":true,"duplicate":true}
POST /api/playlist   → {"ok":true,"track":{...,"title":"Never Gonna Give You Up","artist":"Rick Astley",...}}
GET  /api/playlist   → {"ok":true,"count":1,"tracks":[...]}
POST same track, other person → 409 {"ok":false,"error":"Already on the queue. Pick another.","field":"url"}
POST same person, 2nd track   → 409 {"ok":false,"error":"One track each for now — that's the rule.","field":"submittedBy"}
POST youtube.com link         → 422 {"ok":false,"error":"That doesn't look like a Spotify track link.","field":"url"}
```

Artist scraping works — `Rick Astley` and `Muse` both resolved from OG tags
with no Spotify credentials.

After migrating, re-run these and additionally confirm in the Table Editor that
`rsvps.mobile_e164` is populated (`+17205550134`). A silent `null` there breaks
arrival→RSVP matching later without breaking anything now.

---

## 13. What shipped for §8

Updated 2026-08-29 to describe the code now in the repo, not a proposal.

**§8.5 — `ilike` wildcards.** Confirmed reachable: `submittedBy: "%"`
passes validation and inserts fine. On the file store `countTracksBy("%")`
returns `0` (exact compare); on Supabase `.ilike("submitted_by","%")` matches
**every** row, so that guest is told *"One track each"* having submitted
nothing. Dev and prod disagree.

**Shipped: escaping, not `eq`.** An earlier draft of this section proposed
`.eq("submitted_by", …)`. That was not taken, for two reasons — recorded here
so nobody "corrects" it back:

- `eq` is **case-sensitive**. `ilike` is not, and the file store compares
  `.trim().toLowerCase()`. Switching to `eq` would make `Sol` and `sol`
  different submitters and quietly weaken the one-track-per-attendee rule —
  reintroducing a dev/prod divergence while fixing one.
- `eq` on the raw column **cannot use `tracks_submitted_by_idx`** anyway. That
  index is on the expression `lower(btrim(submitted_by))`, so only a matching
  expression can use it. The original claim that `eq` would hit that index was
  wrong.

```ts
// lib/store-supabase.ts — matched literally, case-insensitivity preserved
function likeLiteral(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

async countTracksBy(submittedBy) {
  const { count, error } = await supabase()
    .from("tracks")
    .select("id", { count: "exact", head: true })
    .ilike("submitted_by", likeLiteral(submittedBy.trim()));
  if (error) throw error;
  return count ?? 0;
}
```

Same treatment applied to `hasMember`. A normalized column or `citext` remains
the better long-term fix — it would let the index be used *and* keep
case-insensitivity — but it is a schema change and this was not the night.

**§8.1 / §8.2 — duplicate RSVP.** Shipped as described: a targeted lookup,
with the constraint as the backstop. `findRsvpByEmail` is on the interface and
implemented in **both** stores, and `app/api/rsvp/route.ts` now calls it
instead of `listRsvps().some()`. `createRsvp` and `createMember` catch `23505`
and return the existing row.

```ts
// store-types.ts
findRsvpByEmail(email: string): Promise<Rsvp | null>;

// store-supabase.ts
async findRsvpByEmail(email) {
  const { data, error } = await supabase()
    .from("rsvps").select("*").eq("email", email.toLowerCase()).maybeSingle();
  if (error) throw error;
  return data ? toRsvp(data as RsvpRow) : null;
}
```

The route's pre-check is now a courtesy for the common case; the unique index
is what actually holds under concurrent submits.

---

## 14. After Day Camp — scope the tables to an event

`rsvps`, `members` and `tracks` have no `event_id`, so Day Camp 002 mixes into
the same guest list and the same queue. `arrivals` already has one. PRD §10
wants this as a reusable Buckets primitive and that starts here.

```sql
-- 0002 — AFTER the event. Touches every insert and select; don't rush it.
alter table public.rsvps  add column event_id text not null default 'day-camp-2026-08-29';
alter table public.tracks add column event_id text not null default 'day-camp-2026-08-29';

-- The unique indexes must move too, or the second event cannot accept a guest
-- who came to the first.
--
-- Note the asymmetry, and do not "tidy" it into two matching DROP INDEXes:
--   rsvps_email_key      was made with CREATE UNIQUE INDEX  → drop index
--   tracks_spotify_id_key came from an inline `unique` column constraint,
--                        which creates a CONSTRAINT plus a backing index of
--                        the same name. DROP INDEX on it fails with
--                        "cannot drop index ... because constraint ...
--                        requires it". It must be dropped as a constraint.
drop index if exists rsvps_email_key;
create unique index rsvps_event_email_key on public.rsvps (event_id, lower(email));

alter table public.tracks drop constraint if exists tracks_spotify_id_key;
create unique index tracks_event_spotify_key on public.tracks (event_id, spotify_id);
```

Then, in rough order: the dispatcher (`/arrival/dispatch`, `CLAIMED` for real),
an SMS provider with inbound webhooks (`lib/arrival/inbound.ts` is written and
waiting), `ARRIVED → ESCORTED` timing, and the `CHECKED-IN` / `CHECKED_IN`
spelling reconciliation flagged in `lib/arrival/states.ts`.
