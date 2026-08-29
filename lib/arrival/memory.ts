import "server-only";
import type { Arrival, ArrivalOutcome } from "./service";
import { EVENT_ID } from "../config";
import { normalizePhoneNumber } from "../phone";

/**
 * Last-resort arrival store, used when Supabase is unreachable or not yet
 * configured.
 *
 * Spec §31: backend failure must not break the physical arrival protocol. A
 * guest in the lobby needs a runner far more than we need a durable row, so
 * this keeps the dispatch working and accepts that the log is lost on
 * restart. Idempotency and cooldown still hold within the process, which is
 * what actually prevents duplicate human work during a single event.
 */

const COOLDOWN_MS = 15 * 60_000;
const arrivals: Arrival[] = [];

export function memoryArrival(input: {
  guestName?: string | null;
  guestPhone?: string | null;
  requestId: string;
}): ArrivalOutcome {
  const guestName = input.guestName?.trim() || null;
  const guestPhone = normalizePhoneNumber(input.guestPhone);

  const replay = arrivals.find((a) => a.request_id === input.requestId);
  if (replay) {
    return { arrival: replay, created: false, duplicate: true, cooldownReuse: false, matchedRsvp: false };
  }

  const cutoff = Date.now() - COOLDOWN_MS;
  const recent = arrivals.find((a) => {
    if (Date.parse(a.arrived_at) < cutoff) return false;
    if (guestPhone) return a.guest_phone === guestPhone;
    if (guestName) return a.guest_name?.trim().toLowerCase() === guestName.toLowerCase();
    return false;
  });
  if (recent) {
    return { arrival: recent, created: false, duplicate: false, cooldownReuse: true, matchedRsvp: false };
  }

  const arrival: Arrival = {
    id: crypto.randomUUID(),
    event_id: EVENT_ID,
    guest_id: null,
    guest_name: guestName,
    guest_phone: guestPhone,
    status: "ARRIVED",
    request_id: input.requestId,
    arrived_at: new Date().toISOString(),
  };
  arrivals.push(arrival);

  return { arrival, created: true, duplicate: false, cooldownReuse: false, matchedRsvp: false };
}

/** Read-only view, so a degraded event still has a lobby log to work from. */
export function memoryArrivals(): Arrival[] {
  return arrivals.slice().reverse();
}
