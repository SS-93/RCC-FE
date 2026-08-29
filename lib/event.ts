/**
 * DAY CAMP — single source of truth for event copy and logistics.
 * Values transcribed from the PRD and Production Briefing // 001 flyer.
 * Concierto owns RSVP state (PRD §6); this file owns presentation only.
 */

export const EVENT = {
  briefing: "RCC PRODUCTION BRIEFING // 001",
  title: "DAY CAMP",
  subtitle: "THE ROOFTOP POP-UP EXPERIENCE",
  tagline: "Augusta National Casual / Retro Country Club",
  season: "LATE SUMMER TO EARLY FALL",

  // 17 // INFORMATION AS DESIGN — dates and numbers are visual material
  dayOfWeek: "SATURDAY",
  dateLong: "AUGUST 29",
  dateNumeric: "08.29.26",
  isoDate: "2026-08-29T15:00:00-06:00",
  hours: "3:00 PM — 9:00 PM",
  hoursCompact: "3—9 PM",
  goldenHour: "5:00 PM — 7:30 PM",
  address: "3463 WALNUT ST.",
  venue: "Rooftop Deck · RiNo",
  district: "RINO // DENVER",

  entry: "COMPLIMENTARY",
  entryNote: "CREATIVES ONLY",
  capacity: "GUEST-LIST CONFIRMATION REQUIRED",
} as const;

/** PRD §12 — On The Roof hospitality module. */
export const ON_THE_ROOF = [
  { icon: "camera", label: "EDITORIAL SHOOTING" },
  { icon: "sun", label: "GOLDEN-HOUR SESSIONS" },
  { icon: "people", label: "CREATIVE NETWORKING" },
  { icon: "grill", label: "PREMIUM GRILL" },
  { icon: "cocktail", label: "BYOB + MIXERS" },
] as const;

/** PRD §12 — Camp Pass. Price is deliberately withheld from the landing page. */
export const CAMP_PASS = {
  name: "CAMP PASS",
  includes: ["Mixers", "Ice", "Hydration", "Glassware"],
  note: "Available for purchase.",
} as const;

/** PRD §6 — creative discipline options, in flyer order. */
export const DISCIPLINES = [
  "Artist / Musician",
  "Photographer",
  "Videographer",
  "Model",
  "Designer",
  "Producer",
  "Creative Director",
  "Engineer / Technologist",
  "Other",
] as const;

/** PRD §6 — RSVP lifecycle. Submitting does not imply admission. */
export const RSVP_STATES = [
  "REQUESTED",
  "APPROVED",
  "CONFIRMED",
  "CHECKED-IN",
] as const;

export type RsvpState = (typeof RSVP_STATES)[number] | "WAITLIST" | "DECLINED";

/** PRD §7 — playlist identity. */
export const PLAYLIST = {
  headline: "PASS THE AUX.",
  volume: "DAY CAMP // VOL. 001",
  support: "Help build the soundtrack.",
  cta: "ADD A TRACK",
  confirmation: "TRACK LOCKED.",
} as const;
