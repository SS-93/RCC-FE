import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { supabaseConfig } from "./config";
import { supabaseStore } from "./store-supabase";
import { DuplicateTrackError } from "./store-types";
import type { EventStore, Member, Rsvp, Track } from "./store-types";

// Re-exported so existing importers of `@/lib/store` keep working unchanged.
export { DuplicateTrackError };
export type { EventStore, Member, Rsvp, Track };

/**
 * Local persistence for Day Camp.
 *
 * PRD §6 says Concierto owns the event object and RSVP state, and §8 says
 * Buckets owns the collaborative queue. Neither is reachable from this repo
 * yet, so this module is the stand-in — deliberately kept behind the narrow
 * `EventStore` interface below. Pointing it at the real services means
 * writing one more implementation, not touching the UI.
 */

type Db = { rsvps: Rsvp[]; tracks: Track[]; members: Member[] };

const DB_PATH = path.join(process.cwd(), ".data", "day-camp.json");
const EMPTY: Db = { rsvps: [], tracks: [], members: [] };

/**
 * Serialise all writes. Route handlers can run concurrently and a
 * read-modify-write on a single JSON file would otherwise drop submissions
 * under any real traffic.
 */
let writeQueue: Promise<unknown> = Promise.resolve();

function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(job, job);
  writeQueue = run.catch(() => {});
  return run;
}

async function read(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<Db>;
    return {
      rsvps: parsed.rsvps ?? [],
      tracks: parsed.tracks ?? [],
      members: parsed.members ?? [],
    };
  } catch {
    return { ...EMPTY };
  }
}

async function write(db: Db): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  // Write-then-rename so a crash mid-write cannot truncate the guest list.
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

export const fileStore: EventStore = {
  async listRsvps() {
    return (await read()).rsvps;
  },

  async createRsvp(input) {
    return enqueue(async () => {
      const db = await read();
      const rsvp: Rsvp = {
        ...input,
        id: crypto.randomUUID(),
        // §6: submitting does not imply admission.
        status: "REQUESTED",
        createdAt: new Date().toISOString(),
      };
      db.rsvps.push(rsvp);
      await write(db);
      return rsvp;
    });
  },

  async findRsvpByEmail(email) {
    const key = email.trim().toLowerCase();
    return (await read()).rsvps.find((r) => r.email.toLowerCase() === key) ?? null;
  },

  async listTracks() {
    return (await read()).tracks;
  },

  async createTrack(input) {
    return enqueue(async () => {
      const db = await read();
      // §9: prevent duplicate Spotify track IDs. Re-checked inside the queue
      // so two simultaneous submissions of the same track cannot both pass.
      if (db.tracks.some((t) => t.spotifyId === input.spotifyId)) {
        throw new DuplicateTrackError(input.spotifyId);
      }
      const track: Track = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      db.tracks.push(track);
      await write(db);
      return track;
    });
  },

  async hasTrack(spotifyId) {
    return (await read()).tracks.some((t) => t.spotifyId === spotifyId);
  },

  async countTracksBy(submittedBy) {
    const key = submittedBy.trim().toLowerCase();
    return (await read()).tracks.filter(
      (t) => t.submittedBy.trim().toLowerCase() === key,
    ).length;
  },

  async createMember(input) {
    return enqueue(async () => {
      const db = await read();
      const member: Member = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      db.members.push(member);
      await write(db);
      return member;
    });
  },

  async hasMember(email) {
    const key = email.trim().toLowerCase();
    return (await read()).members.some((m) => m.email === key);
  },
};

/**
 * Supabase in any environment that has credentials, the JSON file otherwise.
 *
 * The fallback is for local dev only. On Vercel the filesystem is read-only
 * and ephemeral, so an unconfigured production deploy would silently drop
 * every contact — `/api/arrival` (GET) reports which store is live so that
 * can be confirmed before doors rather than discovered afterwards.
 */
export const store: EventStore = supabaseConfig.configured
  ? supabaseStore
  : fileStore;
