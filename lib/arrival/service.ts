import "server-only";
import { supabase } from "../supabase";
import { ARRIVAL_TEAM, EVENT_ID, supabaseConfig } from "../config";
import { memoryArrival } from "./memory";
import { sendSMS } from "../bird/client";
import { maskPhone, normalizePhoneNumber } from "../phone";
import { teamAlert } from "./messages";

/**
 * Spec §16 — arrival capture, and §18/§19 — team fan-out.
 *
 * The governing principle from the brief: capture the arrival once,
 * acknowledge fast, fan the alert out reliably, and never let a duplicate
 * create duplicate human work.
 */

/** §12 — three impatient taps must not dispatch three runners. */
const COOLDOWN_MINUTES = 15;

export type Arrival = {
  id: string;
  event_id: string;
  guest_id: string | null;
  guest_name: string | null;
  guest_phone: string | null;
  status: string;
  request_id: string;
  arrived_at: string;
};

export type ArrivalOutcome = {
  arrival: Arrival;
  created: boolean;
  duplicate: boolean;
  cooldownReuse: boolean;
  matchedRsvp: boolean;
};

/** §15 — match to an RSVP if we can, never require it. */
async function findGuestByPhone(phoneE164: string | null): Promise<string | null> {
  if (!phoneE164) return null;
  try {
    const { data, error } = await supabase()
      .from("rsvps")
      .select("id")
      .eq("mobile_e164", phoneE164)
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data?.id ?? null;
  } catch (error) {
    // §22: an RSVP lookup failure is recoverable. Log and continue unmatched —
    // a guest standing in the lobby is not the moment to fail closed.
    console.error(
      `event=arrival_rsvp_lookup_failed phone=${maskPhone(phoneE164)} error=${
        error instanceof Error ? error.message : error
      }`,
    );
    return null;
  }
}

async function findCooldownArrival(
  phoneE164: string | null,
  name: string | null,
): Promise<Arrival | null> {
  const since = new Date(Date.now() - COOLDOWN_MINUTES * 60_000).toISOString();

  let query = supabase()
    .from("arrivals")
    .select("*")
    .eq("event_id", EVENT_ID)
    .in("status", ["ARRIVED", "CLAIMED"])
    .gte("arrived_at", since)
    .order("arrived_at", { ascending: false })
    .limit(1);

  // Phone is the stronger key; fall back to name only when there's no phone,
  // so two different guests both named "Chris" aren't collapsed into one.
  if (phoneE164) {
    query = query.eq("guest_phone", phoneE164);
  } else if (name) {
    query = query.ilike("guest_name", name.trim());
  } else {
    // Anonymous tap with neither key — nothing safe to dedupe against, so
    // treat it as a fresh arrival. request_id still stops double-submits.
    return null;
  }

  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return (data as Arrival) ?? null;
}

export async function createOrReuseArrival(input: {
  guestName?: string | null;
  guestPhone?: string | null;
  requestId: string;
  source?: string;
}): Promise<ArrivalOutcome> {
  // No database configured — keep dispatching runners anyway (§31).
  if (!supabaseConfig.configured) {
    console.warn("event=arrival_memory_fallback reason=supabase_not_configured");
    return memoryArrival(input);
  }

  const db = supabase();
  const guestName = input.guestName?.trim() || null;
  const guestPhone = normalizePhoneNumber(input.guestPhone);

  // 1 // Idempotency. A retry or double-tap replays the same request_id.
  const { data: existing, error: existingError } = await db
    .from("arrivals")
    .select("*")
    .eq("request_id", input.requestId)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing) {
    return {
      arrival: existing as Arrival,
      created: false,
      duplicate: true,
      cooldownReuse: false,
      matchedRsvp: Boolean((existing as Arrival).guest_id),
    };
  }

  // 2 // Cooldown. A distinct submit, but the same human, minutes apart.
  const recent = await findCooldownArrival(guestPhone, guestName);
  if (recent) {
    return {
      arrival: recent,
      created: false,
      duplicate: false,
      cooldownReuse: true,
      matchedRsvp: Boolean(recent.guest_id),
    };
  }

  // 3 // Match, then insert.
  const guestId = await findGuestByPhone(guestPhone);

  const { data, error } = await db
    .from("arrivals")
    .insert({
      event_id: EVENT_ID,
      guest_id: guestId,
      guest_name: guestName,
      guest_phone: guestPhone,
      status: "ARRIVED",
      source: input.source ?? "qr",
      request_id: input.requestId,
    })
    .select()
    .single();

  if (error) {
    // Lost a race on the unique index: another request inserted this exact
    // request_id between our check and our insert. Re-read and treat as dup.
    if (error.code === "23505") {
      const { data: raced } = await db
        .from("arrivals")
        .select("*")
        .eq("request_id", input.requestId)
        .single();
      if (raced) {
        return {
          arrival: raced as Arrival,
          created: false,
          duplicate: true,
          cooldownReuse: false,
          matchedRsvp: Boolean((raced as Arrival).guest_id),
        };
      }
    }
    throw error;
  }

  return {
    arrival: data as Arrival,
    created: true,
    duplicate: false,
    cooldownReuse: false,
    matchedRsvp: Boolean(guestId),
  };
}

/**
 * §18/§19 — fan out to every configured recipient in parallel, and let one
 * bad number fail without taking the others down. Deliberately called AFTER
 * the arrival row is committed (§20), so a total SMS outage still leaves a
 * complete lobby log to work from.
 */
export async function notifyArrivalTeam(
  outcome: ArrivalOutcome,
): Promise<{ sent: number; failed: number }> {
  const { arrival, matchedRsvp } = outcome;

  if (ARRIVAL_TEAM.length === 0) {
    console.error(
      "event=arrival_team_empty reason=no_recipient_env_vars arrival_id=" + arrival.id,
    );
    return { sent: 0, failed: 0 };
  }

  const body = teamAlert({
    guestName: arrival.guest_name,
    guestPhone: arrival.guest_phone,
    matchedRsvp,
  });

  const results = await Promise.allSettled(
    ARRIVAL_TEAM.map(async (recipient) => {
      const result = await sendSMS({ to: recipient.phone, body });
      if (!result.ok) throw new Error(`${recipient.role}: ${result.error}`);
      return recipient.role;
    }),
  );

  const detail = results.map((r, i) => ({
    role: ARRIVAL_TEAM[i].role,
    ok: r.status === "fulfilled",
    error: r.status === "rejected" ? String(r.reason?.message ?? r.reason) : undefined,
  }));

  for (const d of detail) {
    if (!d.ok) {
      console.error(
        `event=arrival_team_notification_failed recipient_role=${d.role} arrival_id=${arrival.id} error=${d.error}`,
      );
    }
  }

  const sent = detail.filter((d) => d.ok).length;

  // Best-effort audit trail. A failure to record the outcome must not
  // propagate — the humans have already been paged.
  try {
    if (!supabaseConfig.configured) throw new Error("no database");
    await supabase()
      .from("arrivals")
      .update({ notified_at: new Date().toISOString(), notify_result: detail })
      .eq("id", arrival.id);
  } catch {
    /* logged above; nothing actionable here */
  }

  console.log(
    `event=arrival_team_notified arrival_id=${arrival.id} sent=${sent} failed=${detail.length - sent}`,
  );

  return { sent, failed: detail.length - sent };
}
