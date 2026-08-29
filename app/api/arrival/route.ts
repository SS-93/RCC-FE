import { NextResponse } from "next/server";
import { createOrReuseArrival, notifyArrivalTeam } from "@/lib/arrival/service";
import { memoryArrival } from "@/lib/arrival/memory";
import { readiness } from "@/lib/config";
import { maskPhone, normalizePhoneNumber } from "@/lib/phone";

/**
 * QR arrival intake.
 *
 * A lobby QR code is a fully public trigger, so spec §24 applies hard: the
 * recipient list is read from server env and can never be influenced by this
 * request body. All a caller controls is the text inside the alert.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// §25 — a blunt anti-script ceiling, deliberately NOT the duplicate guard.
//
// Every guest in the lobby shares the venue's public IP, so a per-IP limit
// tuned for one person throttles the whole building: at 5/min the sixth
// arrival in a busy stretch gets a 429 and cannot announce themselves. The
// real per-guest protection is `requestId` plus the phone/name cooldown, both
// of which are unaffected by traffic volume. So this is set high enough to
// pass a full arrival wave through one NAT and only catch automated abuse.
const RATE_LIMIT = { windowMs: 60_000, max: 60 };
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(key, recent);

  if (hits.size > 500) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= RATE_LIMIT.windowMs)) hits.delete(k);
    }
  }
  return recent.length > RATE_LIMIT.max;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Configuration check — open this from your phone before doors. */
export async function GET() {
  return NextResponse.json({ ok: true, ...readiness() });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many requests from this network. Please call the number below." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed request." }, { status: 400 });
  }

  const str = (key: string) =>
    typeof body[key] === "string" ? (body[key] as string).trim() : "";

  const requestId = str("requestId");
  const guestName = str("name");
  const guestPhone = str("phone");

  // Client-generated per submit; it's what makes a retry idempotent.
  if (!UUID.test(requestId)) {
    return NextResponse.json(
      { ok: false, error: "Missing request token.", field: "requestId" },
      { status: 400 },
    );
  }

  if (guestName.length > 120) {
    return NextResponse.json(
      { ok: false, error: "That name is too long.", field: "name" },
      { status: 400 },
    );
  }

  // A phone we can't parse is dropped, not rejected — the arrival matters
  // more than the metadata (§9).
  const normalizedPhone = normalizePhoneNumber(guestPhone);
  if (guestPhone && !normalizedPhone) {
    console.warn(`event=arrival_phone_unparseable raw_len=${guestPhone.length}`);
  }

  console.log(
    `event=arrival_received ip=${maskPhone(ip)} named=${Boolean(guestName)} phone=${maskPhone(normalizedPhone)}`,
  );

  let outcome;
  try {
    outcome = await createOrReuseArrival({
      guestName,
      guestPhone: normalizedPhone,
      requestId,
      source: "qr",
    });
  } catch (error) {
    // Supabase is configured but unreachable. §31: a database outage must not
    // strand a guest in the lobby, so fall back to the in-process log and
    // still page the team. We lose durability, not the escort.
    console.error(
      `event=arrival_db_failed falling_back=memory error=${error instanceof Error ? error.message : error}`,
    );
    try {
      outcome = memoryArrival({ guestName, guestPhone: normalizedPhone, requestId });
    } catch (fallbackError) {
      console.error(
        `event=arrival_create_failed error=${fallbackError instanceof Error ? fallbackError.message : fallbackError}`,
      );
      return NextResponse.json(
        {
          ok: false,
          error: "We couldn't log that automatically. Please call the number below.",
        },
        { status: 503 },
      );
    }
  }

  console.log(
    `event=arrival_created arrival_id=${outcome.arrival.id} created=${outcome.created} duplicate=${outcome.duplicate} cooldown=${outcome.cooldownReuse} guest_match=${outcome.matchedRsvp}`,
  );

  // Only page the team for a genuinely new arrival. A replay or a cooldown
  // reuse gets the same friendly screen without dispatching a second runner.
  let notified = { sent: 0, failed: 0 };
  if (outcome.created) {
    try {
      notified = await notifyArrivalTeam(outcome);
    } catch (error) {
      // §17/§20: the arrival is already committed. Never roll it back over a
      // downstream SMS failure.
      console.error(
        `event=arrival_notify_threw arrival_id=${outcome.arrival.id} error=${error instanceof Error ? error.message : error}`,
      );
    }
  }

  return NextResponse.json({
    ok: true,
    arrivalId: outcome.arrival.id,
    status: outcome.arrival.status,
    repeat: outcome.duplicate || outcome.cooldownReuse,
    notified,
  });
}
