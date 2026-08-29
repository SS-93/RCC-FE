import { NextResponse } from "next/server";
import { store } from "@/lib/store";

/**
 * Membership interest from the hidden Join RCC panel.
 *
 * Distinct from /api/rsvp: that's the Day Camp guest list, this is standing
 * interest in the club itself. Kept separate so the door list stays clean.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request." },
      { status: 400 },
    );
  }

  const str = (key: string) =>
    typeof body[key] === "string" ? (body[key] as string).trim() : "";

  const name = str("name");
  const email = str("email").toLowerCase();
  const note = str("note");

  if (name.length < 2 || name.length > 120)
    return NextResponse.json(
      { ok: false, error: "Enter your name.", field: "name" },
      { status: 400 },
    );

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    return NextResponse.json(
      { ok: false, error: "Enter a valid email.", field: "email" },
      { status: 400 },
    );

  if (note.length > 280)
    return NextResponse.json(
      { ok: false, error: "Keep it under 280 characters.", field: "note" },
      { status: 400 },
    );

  // Silently idempotent — a second submit shouldn't read as a rejection.
  if (await store.hasMember(email)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  await store.createMember({ name, email, note: note || undefined });

  return NextResponse.json({ ok: true, duplicate: false });
}
