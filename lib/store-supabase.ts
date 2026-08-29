import "server-only";
import { supabase } from "./supabase";
import { normalizePhoneNumber } from "./phone";
import { DuplicateTrackError } from "./store-types";
import type { EventStore, Member, Rsvp, Track } from "./store-types";

/**
 * Supabase implementation of `EventStore`.
 *
 * Same interface the JSON file store satisfies, so nothing in the UI or the
 * route handlers changes. The file store stays as the local-dev fallback;
 * this is what runs anywhere the filesystem is ephemeral — which on Vercel
 * means production, where a lost contact is a lost contact forever.
 */

type RsvpRow = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  social: string | null;
  discipline: string;
  guest_count: number;
  status: string;
  source: string | null;
  created_at: string;
};

const toRsvp = (r: RsvpRow): Rsvp => ({
  id: r.id,
  name: r.name,
  email: r.email,
  mobile: r.mobile,
  social: r.social ?? undefined,
  discipline: r.discipline,
  guestCount: r.guest_count,
  status: r.status as Rsvp["status"],
  source: r.source ?? undefined,
  createdAt: r.created_at,
});

/**
 * Escapes LIKE metacharacters so a user-supplied value is matched literally.
 *
 * Without this, a `submittedBy` of "%" turns into a wildcard: the file store
 * compares exactly and returns 0, while Supabase matches every row and tells
 * that guest "one track each" having submitted nothing. Dev and production
 * disagreeing is worse than either behaviour on its own.
 */
function likeLiteral(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

export const supabaseStore: EventStore = {
  async listRsvps() {
    const { data, error } = await supabase()
      .from("rsvps")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data as RsvpRow[]).map(toRsvp);
  },

  async createRsvp(input) {
    const { data, error } = await supabase()
      .from("rsvps")
      .insert({
        name: input.name,
        email: input.email,
        mobile: input.mobile,
        // Stored alongside the raw value so a lobby arrival can be matched
        // back to this RSVP by phone (§15) without re-parsing every row.
        mobile_e164: normalizePhoneNumber(input.mobile),
        social: input.social ?? null,
        discipline: input.discipline,
        guest_count: input.guestCount,
        status: "REQUESTED",
        source: input.source ?? null,
      })
      .select()
      .single();
    // 23505 = unique_violation on rsvps_email_key. The route pre-checks for a
    // duplicate, but two simultaneous submits race past that check; the
    // constraint is what actually holds. Surface it as the duplicate path
    // rather than an unhandled 500.
    if (error) {
      if (error.code === "23505") {
        const existing = await this.findRsvpByEmail(input.email);
        if (existing) return existing;
      }
      throw error;
    }
    return toRsvp(data as RsvpRow);
  },

  async findRsvpByEmail(email) {
    // Targeted lookup against rsvps_email_key — the previous approach read
    // every row and filtered in JS, pulling the whole guest list's PII into
    // memory on each submit.
    const { data, error } = await supabase()
      .from("rsvps")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();
    if (error) throw error;
    return data ? toRsvp(data as RsvpRow) : null;
  },

  async listTracks() {
    const { data, error } = await supabase()
      .from("tracks")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data as Record<string, string>[]).map((t) => ({
      id: t.id,
      spotifyId: t.spotify_id,
      title: t.title,
      artist: t.artist,
      artwork: t.artwork ?? undefined,
      url: t.url,
      submittedBy: t.submitted_by,
      createdAt: t.created_at,
    })) as Track[];
  },

  async createTrack(input) {
    const { data, error } = await supabase()
      .from("tracks")
      .insert({
        spotify_id: input.spotifyId,
        title: input.title,
        artist: input.artist,
        artwork: input.artwork ?? null,
        url: input.url,
        submitted_by: input.submittedBy,
      })
      .select()
      .single();

    // 23505 = unique_violation on spotify_id. The DB constraint, not a
    // read-then-write, is what makes §9 hold under concurrent submissions.
    if (error) {
      if (error.code === "23505") throw new DuplicateTrackError(input.spotifyId);
      throw error;
    }

    const t = data as Record<string, string>;
    return {
      id: t.id,
      spotifyId: t.spotify_id,
      title: t.title,
      artist: t.artist,
      artwork: t.artwork ?? undefined,
      url: t.url,
      submittedBy: t.submitted_by,
      createdAt: t.created_at,
    } as Track;
  },

  async hasTrack(spotifyId) {
    const { count, error } = await supabase()
      .from("tracks")
      .select("id", { count: "exact", head: true })
      .eq("spotify_id", spotifyId);
    if (error) throw error;
    return (count ?? 0) > 0;
  },

  async countTracksBy(submittedBy) {
    const { count, error } = await supabase()
      .from("tracks")
      .select("id", { count: "exact", head: true })
      .ilike("submitted_by", likeLiteral(submittedBy.trim()));
    if (error) throw error;
    return count ?? 0;
  },

  async createMember(input) {
    const { data, error } = await supabase()
      .from("members")
      .insert({ name: input.name, email: input.email, note: input.note ?? null })
      .select()
      .single();
    if (error) {
      // Same race as createRsvp, against members_email_key.
      if (error.code === "23505") {
        const { data: existing } = await supabase()
          .from("members").select("*").eq("email", input.email.trim().toLowerCase()).maybeSingle();
        if (existing) {
          const e = existing as Record<string, string>;
          return { id: e.id, name: e.name, email: e.email, note: e.note ?? undefined, createdAt: e.created_at } as Member;
        }
      }
      throw error;
    }
    const m = data as Record<string, string>;
    return {
      id: m.id,
      name: m.name,
      email: m.email,
      note: m.note ?? undefined,
      createdAt: m.created_at,
    } as Member;
  },

  async hasMember(email) {
    const { count, error } = await supabase()
      .from("members")
      .select("id", { count: "exact", head: true })
      .ilike("email", likeLiteral(email.trim()));
    if (error) throw error;
    return (count ?? 0) > 0;
  },
};
