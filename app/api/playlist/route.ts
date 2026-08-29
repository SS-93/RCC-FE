import { NextResponse } from "next/server";
import { DuplicateTrackError, store } from "@/lib/store";
import { resolveTrack } from "@/lib/spotify";

/**
 * PRD §8/§9 — collaborative queue. Buckets owns the social interaction; the
 * official Spotify playlist stays organizer-controlled.
 *
 * Rules enforced here: one active submission per attendee, no duplicate
 * Spotify track IDs, rate limiting.
 */

const MAX_PER_ATTENDEE = 1;

// Per-process rate limit. Adequate for a single-event microsite; a
// multi-instance deploy needs a shared counter (Upstash/Redis).
const RATE_LIMIT = { windowMs: 60_000, max: 6 };
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter(
    (t) => now - t < RATE_LIMIT.windowMs,
  );
  recent.push(now);
  hits.set(key, recent);

  // Opportunistic sweep so the map can't grow without bound.
  if (hits.size > 500) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= RATE_LIMIT.windowMs)) hits.delete(k);
    }
  }

  return recent.length > RATE_LIMIT.max;
}

export async function GET() {
  const tracks = await store.listTracks();
  return NextResponse.json({
    ok: true,
    count: tracks.length,
    tracks: tracks
      .slice()
      .reverse()
      .map(({ id, title, artist, artwork, url, submittedBy, createdAt }) => ({
        id,
        title,
        artist,
        artwork,
        url,
        submittedBy,
        createdAt,
      })),
  });
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

  if (rateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: "Slow down a moment." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request." },
      { status: 400 },
    );
  }

  const url = typeof body.url === "string" ? body.url.trim() : "";
  const submittedBy =
    typeof body.submittedBy === "string" ? body.submittedBy.trim() : "";

  if (!submittedBy || submittedBy.length > 60) {
    return NextResponse.json(
      { ok: false, error: "Tell us who's picking.", field: "submittedBy" },
      { status: 400 },
    );
  }

  if (!url) {
    return NextResponse.json(
      { ok: false, error: "Paste a Spotify track link.", field: "url" },
      { status: 400 },
    );
  }

  const already = await store.countTracksBy(submittedBy);
  if (already >= MAX_PER_ATTENDEE) {
    return NextResponse.json(
      {
        ok: false,
        error: "One track each for now — that's the rule.",
        field: "submittedBy",
      },
      { status: 409 },
    );
  }

  const track = await resolveTrack(url);
  if (!track) {
    return NextResponse.json(
      {
        ok: false,
        error: "That doesn't look like a Spotify track link.",
        field: "url",
      },
      { status: 422 },
    );
  }

  try {
    const created = await store.createTrack({
      spotifyId: track.spotifyId,
      title: track.title,
      artist: track.artist,
      artwork: track.artwork,
      url: track.url,
      submittedBy,
    });

    return NextResponse.json({
      ok: true,
      track: {
        id: created.id,
        title: created.title,
        artist: created.artist,
        artwork: created.artwork,
        url: created.url,
        submittedBy: created.submittedBy,
      },
    });
  } catch (error) {
    if (error instanceof DuplicateTrackError) {
      return NextResponse.json(
        { ok: false, error: "Already on the queue. Pick another.", field: "url" },
        { status: 409 },
      );
    }
    throw error;
  }
}
