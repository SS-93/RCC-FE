import { NextResponse } from "next/server";
import { DISCIPLINES } from "@/lib/event";
import { store } from "@/lib/store";

/**
 * PRD §6 — RSVP intake. Concierto is meant to own this object; until it's
 * reachable, submissions land in the local store with status REQUESTED.
 * Submitting is explicitly not admission.
 */

const MAX_GUESTS = 4;

function bad(message: string, field?: string) {
  return NextResponse.json({ ok: false, error: message, field }, { status: 400 });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return bad("Malformed request.");
  }

  const str = (key: string) =>
    typeof body[key] === "string" ? (body[key] as string).trim() : "";

  const name = str("name");
  const email = str("email").toLowerCase();
  const mobile = str("mobile");
  const social = str("social");
  const discipline = str("discipline");
  const source = str("source");

  if (name.length < 2 || name.length > 120) return bad("Enter your full name.", "name");

  // Deliberately permissive: one @, a dot in the domain, no spaces. Anything
  // stricter rejects real addresses, and the confirmation email is the real
  // check anyway.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    return bad("Enter a valid email.", "email");

  const digits = mobile.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15)
    return bad("Enter a valid mobile number.", "mobile");

  if (!(DISCIPLINES as readonly string[]).includes(discipline))
    return bad("Select your discipline.", "discipline");

  const guestCount = Number(body.guestCount ?? 1);
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > MAX_GUESTS)
    return bad(`Guest count must be between 1 and ${MAX_GUESTS}.`, "guestCount");

  if (social.length > 60) return bad("That handle is too long.", "social");

  // One request per email — a second submit shouldn't create a duplicate
  // entry on the door list. This is a courtesy check for the common case;
  // the unique index is what actually holds under concurrent submits, and
  // createRsvp returns the existing row if two race past this point.
  const existing = await store.findRsvpByEmail(email);
  if (existing) {
    return NextResponse.json({
      ok: true,
      status: "REQUESTED",
      duplicate: true,
      message: "You're already on the list.",
    });
  }

  const rsvp = await store.createRsvp({
    name,
    email,
    mobile,
    social: social || undefined,
    discipline,
    guestCount,
    source: source || undefined,
  });

  return NextResponse.json({
    ok: true,
    status: rsvp.status,
    duplicate: false,
    message: "Request received.",
  });
}
