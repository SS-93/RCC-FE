# Rhino Crest Club — Day Camp Microsite
### Product Requirements Document · v0.1
**Event:** Day Camp  
**Date:** Saturday, August 29, 2026  
**Platform:** Buckets × Concierto  
**Organization:** Rhino Crest Club (RCC)

---

## 1. Product Vision

Build a highly polished, intentionally minimal event microsite for **Rhino Crest Club: Day Camp**.

The experience should feel less like visiting an event page and more like receiving access to a private club.

The website has four jobs:

1. Establish the RCC identity.
2. Convert interest into an RSVP.
3. Let confirmed guests collaboratively build the event's Spotify playlist.
4. Introduce RCC without over-explaining it.

**Design principle:**

> The flyer creates desire.  
> The website grants access.  
> The playlist creates participation.  
> Buckets + Concierto provide the infrastructure.

---

# 2. Experience Architecture

```text
VISITOR
   │
   ▼
RCC CREST
Animated Entrance
   │
   ▼
CURTAIN REVEAL
   │
   ▼
DAY CAMP
Hero / Event Information
   │
   ├───────────────┐
   ▼               ▼
RSVP            PLAYLIST
Concierto       Collaborative
   │            Spotify Queue
   ▼               │
CONFIRMATION       ▼
   │            ADD SONG
   ▼
EVENT ACCESS
   │
   ▼
ABOUT RCC
```

This should essentially be a **single-page experience**.

No traditional navigation is necessary for MVP.

---

# 3. Opening Sequence

## RCC Crest Intro

The RCC crest occupies the center of the screen against deep forest green.

Initial state:

**RHINO CREST CLUB**  
**FOUNDED 2026**

The crest should feel embossed rather than like a flat PNG pasted onto the screen.

### Animation

Target duration: **2–3 seconds maximum.**

Sequence:

**0.0s**  
Black/forest screen.

**0.3s**  
Gold perimeter of crest begins appearing.

**0.8s**  
RCC shield resolves.

**1.2s**  
Rhino / RCC details become visible.

**1.6s**  
Subtle gold illumination passes across crest.

**2.0s**  
Crest scales backward slightly.

**2.2s**  
Curtains begin opening.

Do not make users sit through a cinematic intro every time they interact with the site.

Returning visitors should be able to skip or receive an abbreviated animation.

Respect `prefers-reduced-motion`.

---

# 4. Curtain Reveal

Two deep forest-green panels occupy the viewport.

The RCC crest sits at their intersection.

After the crest animation:

```text
          RCC
           ◉

██████████ │ ██████████
██████████ │ ██████████
██████████ │ ██████████

       ↓ OPEN ↓

██████           ██████
████               ████
██                   ██

        DAY CAMP
```

The panels move horizontally outward.

Behind them is the event hero.

The animation should evoke **clubhouse curtains / tournament presentation**, not theater curtains or Vegas.

Movement should be restrained and premium.

---

# 5. Hero

Large typography:

# DAY CAMP

### THE ROOFTOP POP-UP EXPERIENCE

Supporting information:

**SATURDAY · AUGUST 29**

**3:00 PM — 9:00 PM**

Golden Hour  
**5:00 PM — 7:30 PM**

**3463 WALNUT ST.**  
Rooftop Deck · RiNo

Primary CTA:

### REQUEST ACCESS / RSVP

Secondary CTA:

### BUILD THE PLAYLIST

Small RCC crest in lower corner.

The hero can incorporate the existing rooftop editorial photography.

---

# 6. RSVP — Concierto Integration

Concierto should own the event object and RSVP state.

## Required Fields

- Name
- Email
- Mobile number
- Instagram / social handle — optional
- Creative discipline
- Guest count
- RSVP status
- Timestamp
- Referral/source

Creative discipline options:

- Artist / Musician
- Photographer
- Videographer
- Model
- Designer
- Producer
- Creative Director
- Engineer / Technologist
- Other

### RSVP States

```text
REQUESTED
    ↓
APPROVED
    ↓
CONFIRMED
    ↓
CHECKED-IN
```

Optional:

```text
REQUESTED → WAITLIST
REQUESTED → DECLINED
```

Because capacity is controlled, submitting the form should **not automatically imply admission** unless the organizers choose automatic approval.

Confirmation language:

### YOU'RE ON THE LIST.

or, when approval is required:

### REQUEST RECEIVED.

You'll receive confirmation once your spot is secured.

---

# 7. Collaborative Spotify Playlist

## Feature Concept

Guests collectively build the soundtrack before Day Camp happens.

This turns RSVP traffic into **pre-event participation**.

Section headline:

# PASS THE AUX.

Supporting copy:

**DAY CAMP // VOL. 001**

Help build the soundtrack.

### ADD A TRACK

Display Spotify playlist artwork or custom RCC playlist artwork.

Show:

- Track
- Artist
- Album artwork
- Submitted by
- Spotify link

---

# 8. Playlist Submission

MVP interaction:

```text
Search Spotify
      ↓
Search Results
      ↓
Select Track
      ↓
Preview Selection
      ↓
ADD TO DAY CAMP
      ↓
Track Added
```

If Spotify permissions make direct collaborative modification undesirable, Buckets can maintain the collaborative queue while the official Spotify playlist remains organizer-controlled.

Architecture:

```text
Spotify Catalog
      │
      ▼
Buckets Track Search
      │
      ▼
Day Camp Queue
      │
      ▼
Moderation / Rules
      │
      ▼
Official Playlist
```

This is preferable long-term because Buckets owns the social interaction rather than outsourcing the entire experience to Spotify.

---

# 9. Playlist Rules

MVP protections:

- One active submission per attendee initially.
- Prevent duplicate Spotify track IDs.
- Organizer can remove submissions.
- Explicit tracks allowed/blocked via event setting.
- RSVP identity attached internally to submission.
- Rate limiting.
- Playlist submissions can close automatically before the event.

Potential confirmation:

### TRACK LOCKED.

**You just added _[Song]_ by _[Artist]_ to Day Camp.**

Then:

**SEE WHAT EVERYONE'S PLAYING →**

---

# 10. Buckets Opportunity

This should be built as a reusable Buckets capability rather than hardcoded exclusively for RCC.

New primitive:

## Collaborative Event Playlist

```text
Event
 ├── Playlist
 │    ├── Track
 │    ├── Submitter
 │    ├── Votes
 │    ├── Timestamp
 │    └── Status
 │
 └── Attendees
```

Future Buckets expansion:

- Upvote tracks
- Downvote tracks
- Song ranking
- DJ queue
- Now Playing
- Track reactions
- Artist profiles
- Playlist history
- Event recap playlist
- Multiple playlist rooms
- Spotify / Apple Music export
- Coliseum voting integration

This could eventually become:

### **The crowd programs the room.**

That is much more interesting than simply embedding Spotify.

---

# 11. About RCC

Keep this intentionally short.

## RHINO CREST CLUB

**Founded 2026 · RiNo, Denver**

Rhino Crest Club is a creative social club built around music, design, technology, culture and shared experiences.

We create spaces where people don't just attend—

**they contribute.**

Crest underneath.

No long mission statement.

Mystery is currently an asset.

---

# 12. Hospitality

Small information module:

### ON THE ROOF

Editorial Content  
Golden Hour  
Creative Community  
Premium Grill  
BYOB

### CAMP PASS

Available for purchase.

Includes:

Mixers · Ice · Hydration · Glassware

Do not display the Camp Pass price on the primary landing page.

---

# 13. Visual System

### Primary

**Deep Forest Green**

### Secondary

**Cream Parchment**

### Accent

**Heritage Gold**

### Supporting

Sage  
Mustard

Typography should combine:

**Display serif**  
for DAY CAMP / RCC / major statements.

**Condensed athletic sans-serif**  
for logistics and metadata.

**Restrained script**  
only for occasional country-club flourishes.

The website should inherit the visual grammar already established by the flyers.

---

# 14. Motion Language

Motion should communicate **reveal, access and ceremony**.

Use:

- Curtain opening
- Crest illumination
- Slow image parallax
- Text reveals
- Thin gold rule animations
- Gentle button states

Avoid:

- Excessive scroll animations
- Constant floating elements
- Particle effects
- Aggressive zooms
- Generic SaaS animation

Target:

**Ralph Lauren campaign × private tournament program × modern creative collective.**

---

# 15. Mobile First

The majority of traffic will likely arrive from:

Instagram → link → site.

Therefore the primary design target is:

**390 × 844-ish mobile viewport**

before desktop.

Critical content should appear within approximately the first two mobile screens:

```text
RCC CREST

DAY CAMP

AUG 29
3—9 PM
RINO

[ RSVP ]

[ BUILD THE PLAYLIST ]
```

Everything else is secondary.

---

# 16. Suggested Technical Architecture

```text
DAY CAMP MICROSITE
        │
        ├── RCC Design System
        │
        ├── Animation Layer
        │
        ├── Event Hero
        │
        │
        ├── Concierto
        │      ├── Event
        │      ├── RSVP
        │      ├── Capacity
        │      └── Check-In
        │
        ├── Buckets
        │      ├── Identity
        │      ├── Playlist Queue
        │      ├── Track Submission
        │      └── Event Participation
        │
        └── Spotify
               ├── Search
               ├── Metadata
               ├── Artwork
               └── Playlist Export
```

---

# 17. Analytics

Track:

- Landing-page views
- Unique visitors
- Intro completion
- RSVP CTA clicks
- RSVP starts
- RSVP completions
- Approval rate
- Playlist CTA clicks
- Spotify searches
- Track submissions
- Returning visitors
- Referral source

Important funnel:

```text
VISIT
 ↓
RSVP
 ↓
PLAYLIST PARTICIPATION
 ↓
CONFIRMED ATTENDANCE
 ↓
CHECK-IN
```

This gives Buckets/Concierto a real-world behavioral dataset rather than merely an RSVP count.

---

# 18. MVP Scope

### P0 — Ship for Day Camp

- RCC crest intro
- Curtain reveal
- Responsive hero
- Event details
- RSVP
- Concierto event connection
- RSVP confirmation
- Spotify playlist link
- Collaborative track submission
- Short RCC description
- Mobile optimization
- Analytics

### P1 — If Time Allows

- Spotify catalog search
- Submission identity
- Playlist artwork
- Track previews
- Admin moderation
- Animated playlist interactions

### P2 — After Day Camp

- Voting
- Coliseum integration
- Live event queue
- DJ mode
- Now Playing
- attendee profiles
- MediaID
- post-event recap
- reusable Buckets Collaborative Playlist component

---

# 19. Success Criteria

Day Camp should prove three things simultaneously:

**RCC:**  
Can a new cultural identity attract the right people?

**Concierto:**  
Can the system successfully manage a curated physical gathering?

**Buckets:**  
Can attendees participate digitally in an event before they physically arrive?

The collaborative playlist is especially valuable because it creates the bridge:

**Discovery → RSVP → Contribution → Attendance → Memory**

---

# 20. Product Principle

Do not overbuild the website.

The experience should take approximately **30 seconds to understand**.

Someone arriving from Instagram should immediately know:

**What is happening?**  
Day Camp.

**When?**  
August 29.

**Where?**  
RiNo rooftop.

**Can I come?**  
Request access.

**What can I do right now?**  
Add something to the soundtrack.

Then get out of their way.

### RHINO CREST CLUB

**THE INFRASTRUCTURE IS READY.  
CHOOSE YOUR ALIGNMENT.**