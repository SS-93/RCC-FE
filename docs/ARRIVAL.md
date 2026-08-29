# RCC ARRIVAL — P0 as shipped

**Event:** Day Camp · Saturday, August 29, 2026 · 3–9 PM · 3463 Walnut St., RiNo
**Arrival line:** `+1 (720) 623-8070` (TextNow)
**Status:** P0 complete and verified. P0.5 (auto-acknowledgment, auto team alert) **not shipped** — see the blocker below.

---

## 1. What a guest actually experiences

```
scan QR at lobby door
        ↓
rinocrestclub.com/arrive          ← static HTML, no server, no database
        ↓
"YOU'RE IN THE RIGHT PLACE."
        ↓
tap  TEXT "I'M HERE"
        ↓
their own Messages app opens
  to: +17206238070
  body: I'M HERE — DAY CAMP
        ↓
they hit send
        ↓
the message lands in TextNow — on a phone in someone's pocket
        ↓
page shows "SEND IT AND STAY PUT."
        ↓
a human reads it and walks down
```

Two taps after the page opens. No typing, no account, no auth, no install.

## 2. The blocker you must plan around

**TextNow has no API and no webhook.** Nothing in this codebase can see an
inbound message. That means two things the PRD asks for are **human tasks**
tomorrow, not software:

| PRD | Requirement | Reality |
|---|---|---|
| §15 | Guest gets an automatic acknowledgment SMS | ❌ Someone must reply by hand |
| §17 | Arrival team gets an automatic alert | ❌ Whoever holds the phone must relay |

The consequence: **somebody owns that phone for the entire event.** If nobody
is watching the TextNow thread, a guest can stand in the lobby indefinitely
having done everything right. That is the single largest operational risk
tomorrow — see `EVENT-DAY-RUNBOOK.md`.

Because the auto-ack can't happen over SMS, the "the system worked" beat was
moved onto the page itself: the moment the guest taps, `/arrive` swaps to a
confirmation state telling them to stay by the elevator. Note the copy never
claims we *received* anything — we can't know that. It confirms the handoff.

## 3. Files

| Path | Role |
|---|---|
| `app/arrive/page.tsx` | The route behind the QR. Static, server-reads the phone. |
| `app/arrive/sign/page.tsx` | Printable lobby sign with the QR. |
| `components/rcc/arrival-screen.tsx` | The screen itself, both states. |
| `lib/arrival/link.ts` | `sms:` / `tel:` builders, phone constant. |
| `lib/arrival/states.ts` | State machine (§19), transitions. |
| `lib/arrival/inbound.ts` | Inbound phrase matching (§14). Not wired. |
| `lib/analytics.ts` | `track()` seam. No provider attached. |

Untouched and still inert: `app/api/arrival/route.ts`, `lib/arrival/service.ts`,
`lib/arrival/memory.ts`, `lib/arrival/messages.ts`, `lib/bird/client.ts`,
`lib/config.ts`, `lib/store-supabase.ts`, `supabase/migrations/`. See
`ARRIVAL-BACKEND.md`.

## 4. Configuration

```bash
RCC_ARRIVAL_PHONE=+17206238070          # the club line
RCC_ARRIVE_URL=https://rinocrestclub.com/arrive  # what the QR encodes
```

Both are in `.env.local`; `.env.example` documents the full set.

Two things to know:

- **`/arrive` is prerendered static.** The phone number is baked in at build
  time, so changing `RCC_ARRIVAL_PHONE` needs a **redeploy**, not just an env
  edit. This is deliberate: static CDN HTML has no server, no database and no
  runtime that can fail while someone stands in a lobby on one bar of LTE.
- **There is a fallback constant.** `FALLBACK_ARRIVAL_PHONE` in
  `lib/arrival/link.ts` holds the number too. §9 says don't hard-code the
  number *throughout the app* — one named constant satisfies that, and §30
  says physical access must not depend on a stack of new things all working.
  An unset production env var is exactly that failure mode: a page that loads
  perfectly with a dead button. Env wins when set.

## 5. Printing the sign

```bash
npm run build && npm start
open http://localhost:3111/arrive/sign   # then Cmd+P → Letter, Portrait
```

The print stylesheet flips the sheet to ink-on-white and hides the on-screen
instructions. Tape one at the lobby door and one by the elevator.

**The sign carries the URL and the phone number in plain type, not just the
QR** (§29). A guest with a dead camera, a cracked lens, or a QR-hostile
Android browser can still type the URL or dial the number.

## 6. Verification — all passing

```bash
npm run typecheck     # clean
npm run build         # clean; /arrive and /arrive/sign both static
npm run verify:arrive # needs `npm start` on :3111
npm run verify:qr
```

`verify:arrive` drives a real Chrome on an iPhone 14 profile and asserts:

```
SMS href : sms:+17206238070?&body=I'M%20HERE%20%E2%80%94%20DAY%20CAMP
TEL href : tel:+17206238070
SMS body : "I'M HERE — DAY CAMP"
TEXT target: 342x64      CALL target: 342x64      (≥44px, PRD §8)
h-overflow: 0 px
SMS CTA above the fold: true
plain number visible: true
post-tap ack shown: true
sign QR svg count: 1 | URL printed: true
console errors: none
```

`verify:qr` renders the sign's QR to pixels and decodes it back, at 720 /
400 / 240 / 160 px — all four read `https://rinocrestclub.com/arrive`. A QR that
encodes the wrong thing is not something you can eyeball.

Fit across viewports, content vs. available height:

| Device | Viewport | Content | Overflow |
|---|---|---|---|
| iPhone SE | 568 | 587 | 19px |
| iPhone 14 | 664 | 664 | **0** |
| Pixel 7 | 839 | 839 | **0** |

## 7. Still to do by hand — do not skip

1. **Deploy** and confirm `https://rinocrestclub.com/arrive` serves over HTTPS.
   Set `RCC_ARRIVAL_PHONE` in the Vercel project *before* the build.
2. **Verify the `sms:` body on a real iPhone and a real Android.** The
   `?&body=` form in `smsHref()` is the cross-platform one, but emulators
   don't prove it. If the body arrives empty, that one line is the fix — the
   number still prefills, so it degrades to "guest types the message".
3. **Print and physically scan** the sign from the distance it will hang at.
4. **Test with Wi-Fi off**, on cellular only.
5. **Test on someone else's phone**, not the one that built this.
6. **Decide who holds the TextNow phone** and who backs them up.

## 8. Deviations from the PRD, and why

| PRD | Deviation | Reason |
|---|---|---|
| §9 | A fallback number constant exists | §30 reliability; an unset env var is a dead button. Env still overrides. |
| §11 | No `BIRD_*` vars set | No provider integrated; they'd be decorative. |
| §15, §17 | No automatic SMS ack or team alert | TextNow has no API. Moved the ack onto the page. |
| §19 | Full state machine defined but unused | Nothing persists arrivals in the live path. |
| §34, §35 | No arrival rows written, no analytics provider | §30: physical access must not depend on a new database. `track()` is a seam. |

The cost of the last one: **no `ARRIVED → ESCORTED` timing data from Day Camp.**
Accepted — a guest getting upstairs beats a metric.
