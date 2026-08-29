/**
 * The arrival state machine (Arrival PRD §19).
 *
 * Pure constants, no imports — safe on either side of the network boundary.
 * `lib/arrival/service.ts` currently types `Arrival.status` as `string`;
 * narrowing it to `ArrivalState` is the one-line change that makes the
 * dispatcher's transitions checkable at compile time.
 */

/**
 * What an *arrival record* can be. A guest only gets a row once they are
 * physically downstairs, so REQUESTED/CONFIRMED never appear on one — those
 * belong to the RSVP (lib/event.ts) and are mirrored in GUEST_LIFECYCLE.
 */
export const ARRIVAL_STATES = [
  "ARRIVED", // told us they're downstairs
  "CLAIMED", // an escort took the job — stops all three going down at once
  "ESCORTED", // walked up
  "CHECKED_IN", // on the roof, counted
] as const;

export type ArrivalState = (typeof ARRIVAL_STATES)[number];

/**
 * The unified guest lifecycle across RSVP + Arrival (§24). One system, not
 * two: Arrival expands the physical-access tail of the RSVP, it doesn't
 * replace it.
 *
 * NOTE for the persistence layer: lib/event.ts spells the terminal state
 * "CHECKED-IN" (hyphen); this PRD spells it "CHECKED_IN" (underscore). Same
 * state. Pick one for the database and map at the boundary — do not let both
 * spellings reach a column.
 */
export const GUEST_LIFECYCLE = [
  "REQUESTED",
  "APPROVED",
  "CONFIRMED",
  "ARRIVED",
  "CLAIMED",
  "ESCORTED",
  "CHECKED_IN",
] as const;

export type GuestLifecycleState = (typeof GUEST_LIFECYCLE)[number];

/** How we learned the guest was downstairs (§21). Only sms/qr are real. */
export type ArrivalSource = "sms" | "qr" | "manual" | "nfc" | "wallet" | "staff";

/** Legal forward transitions. The dispatcher (§23) should consult this. */
export const ARRIVAL_TRANSITIONS: Record<ArrivalState, ArrivalState[]> = {
  ARRIVED: ["CLAIMED"],
  CLAIMED: ["ESCORTED"],
  ESCORTED: ["CHECKED_IN"],
  CHECKED_IN: [],
};

export function canTransition(from: ArrivalState, to: ArrivalState): boolean {
  return ARRIVAL_TRANSITIONS[from].includes(to);
}
