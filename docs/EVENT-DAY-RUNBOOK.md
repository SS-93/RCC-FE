# DAY CAMP — Arrival Runbook

**Saturday, August 29, 2026 · 3:00–9:00 PM · 3463 Walnut St., Rooftop Deck**
~75 confirmed, plus +1s, performers and walk-ins.

Arrival line: **(720) 623-8070** · Guest page: **rinocrestclub.com/arrive**

---

## The one thing that matters

**The software does not tell anyone a guest has arrived. A person does.**

Guests text `(720) 623-8070`. That message lands in TextNow and nowhere else.
There is no automatic reply to the guest and no automatic alert to the team —
TextNow has no API (`docs/ARRIVAL-BACKEND.md` §3).

So: **one person owns that phone at all times, and hands it off explicitly.**

If nobody is watching the thread, a guest can stand in the lobby indefinitely
having done everything correctly, and nothing anywhere will flag it. That is
the failure mode to design the evening around.

## Before doors (do today)

- [ ] `rinocrestclub.com/arrive` loads over HTTPS on a phone on **cellular, Wi-Fi off**
- [ ] Tap `TEXT "I'M HERE"` on an **iPhone** → Messages opens, number *and*
      body prefilled
- [ ] Tap it on an **Android** → same
- [ ] Send one for real → it arrives in TextNow
- [ ] Tap `CALL RCC` → the phone rings
- [ ] Signs printed (`/arrive/sign`), scanned from the distance they'll hang at
- [ ] Signs taped: **lobby door** and **by the elevator**
- [ ] TextNow phone charged, **ringer and vibrate ON**, notifications not muted
- [ ] TextNow phone has a **charger at the host station**
- [ ] All three of you have each other's numbers, and the guest page open once
- [ ] Decide the **phone holder** and their **backup**

## The team

| Role | Position | Job |
|---|---|---|
| **HOST** | Upstairs | Owns the room. Escorts only when both runners are out. |
| **RUNNER 01** | Upstairs, on call | Escorts. |
| **RUNNER 02** | Upstairs, on call | Escorts. |

The host disappearing repeatedly is the thing to avoid. **Runners escort;
the host stays with the event.** During a surge that rule matters more, not less.

## Per arrival

```
1. Phone buzzes — someone has texted "I'M HERE"
2. Phone holder reads it out loud:  "ARRIVAL — [name or last 4 digits]"
3. FIRST AVAILABLE RUNNER SAYS "MINE" OUT LOUD          ← this is the CLAIM
4. Phone holder replies to the guest:  "On our way down."
5. Runner goes to the lobby, brings them up
6. Runner says "BACK" out loud                          ← back in rotation
```

Step 3 is doing the job `ARRIVED → CLAIMED` will do in software later. Say it
out loud, every time. Two runners in the same elevator for the same guest is
the exact waste the state machine exists to prevent.

Step 4 matters more than it looks. It is the only acknowledgment the guest
gets over SMS — the page already told them to stay put, but a human reply is
what makes it feel like a front desk instead of a void.

## Saved replies — put these in TextNow now

```
On our way down.
```

```
RCC // ARRIVAL
You're in the right place. Someone is coming to meet you at the elevator.
Please hang tight.
```

```
Give us 5 — we're mid-escort. Stay by the elevator, you're next.
```

## When it breaks

| Symptom | Do this |
|---|---|
| Guest says the QR won't scan | Tell them to type `rinocrestclub.com/arrive`. It's printed on the sign. |
| Page won't load | Have them call **(720) 623-8070**. |
| Text arrives with no message body | Fine — a bare text still means "I'm here". Reply and dispatch. |
| Guest called instead of texting | Fine. Answer it. Dispatch a runner. |
| TextNow stops delivering | Switch to voice: the sign has the number, and calls use a different path than SMS. |
| Phone dies | Backup holder's phone becomes the station; the *number* is the thing on the sign, so post a runner in the lobby until it's back. |
| A surge — 5+ waiting | Post one runner **in the lobby** and run continuous loops instead of dispatching per guest. Stop reading the thread one at a time. |
| Nobody has looked at the phone in 10 minutes | Send a runner to the lobby immediately. Assume someone is waiting. |

**Set a 10-minute recurring alarm on the TextNow phone.** It is a cheap guard
against the only silent failure in this system: an unread thread.

## Deliberately not automated tonight

Guest auto-acknowledgment (§15), team auto-alert (§17), arrival records (§34),
the dispatcher UI (§23), and arrival analytics (§35). Every one needs an SMS
provider or a database that isn't live yet. Levels 1–3 get people upstairs
without them — that was the point of building it in layers.

The cost: **no wait-time data from Day Camp.** Worth it.
