import type { RsvpState } from "./event";

/**
 * Shared store contract.
 *
 * Lives apart from any implementation so `store.ts` and `store-supabase.ts`
 * can both depend on it without depending on each other — a cycle between
 * them would put `DuplicateTrackError` in the temporal dead zone depending on
 * which module got imported first.
 */

export type Rsvp = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  social?: string;
  discipline: string;
  guestCount: number;
  status: RsvpState;
  source?: string;
  createdAt: string;
};

export type Track = {
  id: string;
  spotifyId: string;
  title: string;
  artist: string;
  artwork?: string;
  url: string;
  submittedBy: string;
  createdAt: string;
};

/** Membership interest, captured by the hidden Join RCC panel. */
export type Member = {
  id: string;
  name: string;
  email: string;
  note?: string;
  createdAt: string;
};

export interface EventStore {
  listRsvps(): Promise<Rsvp[]>;
  createRsvp(input: Omit<Rsvp, "id" | "status" | "createdAt">): Promise<Rsvp>;
  /** Targeted lookup, so duplicate detection doesn't read the whole table. */
  findRsvpByEmail(email: string): Promise<Rsvp | null>;
  listTracks(): Promise<Track[]>;
  createTrack(input: Omit<Track, "id" | "createdAt">): Promise<Track>;
  hasTrack(spotifyId: string): Promise<boolean>;
  countTracksBy(submittedBy: string): Promise<number>;
  createMember(input: Omit<Member, "id" | "createdAt">): Promise<Member>;
  hasMember(email: string): Promise<boolean>;
}

export class DuplicateTrackError extends Error {
  constructor(spotifyId: string) {
    super(`Track ${spotifyId} is already on the Day Camp queue`);
    this.name = "DuplicateTrackError";
  }
}
