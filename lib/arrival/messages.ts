import { displayPhone } from "../phone";

/** Spec §17/§18 — canonical copy. Kept short; SMS segments cost money. */

export const GUEST_ACK = `RCC // ARRIVAL

You're in the right place.

A member of the RCC team is coming to meet you at the elevator.

Please hang tight.`;

export function teamAlert({
  guestName,
  guestPhone,
  matchedRsvp,
}: {
  guestName: string | null;
  guestPhone: string | null;
  matchedRsvp: boolean;
}): string {
  const who = guestName?.trim() || "A guest";
  return [
    "RCC // ARRIVAL",
    "",
    `${who} is in the lobby.`,
    "",
    `FROM: ${displayPhone(guestPhone)}`,
    `GUEST LIST: ${matchedRsvp ? "confirmed RSVP" : "no match — walk-in or +1"}`,
    "",
    "Lobby escort requested.",
  ].join("\n");
}
