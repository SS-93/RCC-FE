# Notes for the next engineer on RCC Arrival

You are picking up a system that was split across two sessions working the
same repo at the same time. Read this before you touch anything, because the
most dangerous thing in the tree looks like working code.

Companion docs: `ARRIVAL.md` (what shipped), `EVENT-DAY-RUNBOOK.md` (the human
protocol the software is currently standing in for).

---

## 1. There are two arrival flows. Only one is live.

**Live — Level 1–3 of the §30 ladder.** `/arrive` → `sms:` deep link → the
guest's own Messages app → a TextNow number in a human's pocket. No server, no
database, no provider. This is what guests will use tomorrow.

**Built, complete, and inert — Level 4–5.** A full server path: arrival rows,
RSVP phone matching, request-ID idempotency, a 15-minute duplicate cooldown, a
Supabase store with an in-memory fallback, and team SMS fan-out.

```
components/rcc/arrive-form.tsx   →  POST /api/arrival
                                      ↓
                                 lib/arrival/service.ts
                                    createOrReuseArrival()   ← idempotent
                                    notifyArrivalTeam()      ← fan-out
                                      ↓
                                 lib/bird/client.ts sendSMS()
```

It is genuinely good work. It is not wired to `/arrive` because of §2.

## 2. ⚠️ The trap: `sendSMS()` succeeds when it sends nothing

`lib/bird/client.ts`:

```ts
if (!bird.configured) {
  console.warn(`event=sms_stubbed reason=bird_not_configured ...`);
  return { ok: true };          // ← succeeds having sent nothing
}
```

And `ARRIVAL_TEAM` in `lib/config.ts` filters to `[]` because no
`RCC_ARRIVAL_*_PHONE` vars are set. So if you switch `/arrive` to `ArriveForm`
today, the guest sees a confident **"A member of the RCC team is coming to
meet you at the elevator"** while:

- no SMS is sent to anyone,
- the recipient list is empty,
- `/api/arrival` returns `notified: {sent: 0, failed: 0}`,
- and every log line says success.

A guest stands in a lobby believing they have been received. **This is the one
change that must not be made casually.** The no-op is correct for local
testing and correctly documented as such — it is only dangerous the moment it
faces a real guest.

Before flipping the import in `app/arrive/page.tsx`, all three must be true:

1. A provider is configured and a **live test message has actually arrived**
   on a real handset.
2. `readiness()` at `GET /api/arrival` reports `bird: true` and
   `teamRecipients: 3`.
3. `sendSMS()` returns `{ok: false}` — not `{ok: true}` — when unconfigured,
   *or* the route refuses to promise an escort it can't dispatch.

Recommended hardening: make the stub return `{ok: false, error: "provider not
configured"}` when `NODE_ENV === "production"`. Silent success is fine on a
laptop and unacceptable in a lobby.

## 3. Why TextNow, and what it costs

TextNow can send and receive SMS from its app. It has **no public API and no
inbound webhook**. Nothing in this repo can observe an inbound message.

Google Voice was attempted and *works* — it just requires identity
verification that takes days, so it could not be ready for August 29. Bird was
attempted and abandoned the same evening. Both remain viable later.

Do not assume a real provider is a quick swap. Any new US 10DLC brand and
campaign registration takes days to weeks (§31), and unregistered A2P traffic
to US numbers gets filtered — often silently, which is the worst failure mode
for this exact use case. Sequence it as: register the brand → get a number
provisioned → *then* wire the code. The code is the easy part and it is
already written.

## 4. The seam to attach to

`lib/arrival/inbound.ts` exists, is pure, and nothing calls it:

```ts
isArrivalMessage("im here")            // true
isArrivalMessage("I'M HERE — DAY CAMP")  // true
isArrivalMessage("HERE")               // true
```

A webhook has four jobs (§13) in this order:

1. Verify the signature. Reject unsigned in production.
2. Normalize to an internal message object — **do not let a provider's payload
   shape reach `service.ts`.** That is what `lib/bird/client.ts` is for.
3. Dedupe on the provider's message ID. `arrivals.provider_message_id` is
   `UNIQUE` in the migration; let the database be the lock, don't check-then-insert.
4. Return 200 fast, then do the sends. Providers retry aggressively.

Suggested route: `app/api/arrival/webhook/route.ts`. `POST /api/arrival`
already handles the QR-originated path and its idempotency via a
client-generated `requestId`.

## 5. Landmines found while working in here

Not introduced by this work — flagged because they will bite someone.

1. **`docs/Assets/RCCDEV.md` contains a plaintext React Bits license key.**
   `.gitignore` carefully excludes `.env.local` with the comment *"never commit
   it"* — and the same key sits in `docs/`, which is not ignored. **This repo
   is not yet a git repo. Rotate the key or delete that file before
   `git init`,** or the leak is permanent in history.
2. **`npm run lint` is broken repo-wide.** `next lint` was removed in Next 16
   and there is no ESLint config. It fails with *"Invalid project directory
   provided, no such directory: .../lint"*. Pre-existing. Don't fix it the
   night before an event; do fix it after.
3. **`npm run arrival:selftest` doesn't exist.** `lib/bird/client.ts` tells
   you to run it. Either write it or drop the comment.
4. **`Arrival.status` is typed `string`** in `lib/arrival/service.ts`. Narrow
   it to `ArrivalState` from `lib/arrival/states.ts` and the dispatcher's
   transitions become compile-checked. `canTransition()` is there for it.
5. **`CHECKED-IN` vs `CHECKED_IN`.** `lib/event.ts` uses a hyphen; the Arrival
   PRD uses an underscore. Same state, two spellings, and both can currently
   reach a database column. Pick one at the persistence boundary and map.
6. **`maskPhone(ip)` in `app/api/arrival/route.ts`** is masking an IP address
   with a phone-number masker. Harmless, but the log field is mislabeled and
   will confuse whoever reads it under pressure.
7. **`.data/day-camp.json` is not durable on serverless.** `lib/store.ts` writes
   to the filesystem; on Vercel that is lost on redeploy and not shared across
   instances. `lib/store-supabase.ts` and `supabase/migrations/0001_rcc_arrival.sql`
   are the intended replacement — the migration has not been run.
8. **`/api/playlist` rate limiting is per-process** (in-memory `Map`).
   Documented in-file. Fine at one instance, wrong when it scales out.
9. **Something wrote and removed a `.aurora-backup/` directory** during this
   session. If a third process is touching this tree, find it before you trust
   the working directory.

## 6. Do not, before the event

- Do not run the Supabase migration and repoint `lib/store.ts` on event day.
  The RSVP and playlist paths currently work.
- Do not swap `/arrive` to the form flow without §2 satisfied.
- Do not build the dispatcher (§23) yet. `ARRIVED → CLAIMED` is a human
  protocol tonight and the runbook covers it.
- Do not make `/arrive` dynamic. Static is the reliability property.

## 7. Where this goes

The domain model is already shaped for it (`lib/arrival/states.ts`):

```
REQUESTED → APPROVED → CONFIRMED → ARRIVED → CLAIMED → ESCORTED → CHECKED_IN
            └── RSVP owns ──┘      └────── Arrival owns ──────┘
```

One system, not two (§24). The RSVP record is the guest; the arrival record is
one physical entry event against it. When Concierto lands, `guest_id` stops
being nullable for anyone who RSVP'd and `guest_phone` stays as the walk-in
and +1 identity — never reject an arrival because a match failed (§25).

The dispatcher at `/arrival/dispatch` is the first thing worth building after
the event, and the first thing that needs `CLAIMED` to be real: three people
with phones will otherwise all walk down for the same guest.
