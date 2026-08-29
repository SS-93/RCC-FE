import { resolvePlaylist } from "@/lib/spotify";
import { PlaylistPort } from "./playlist-port";

/**
 * Resolves the club playlist server-side so the link isn't hardcoded.
 *
 * Set SPOTIFY_PLAYLIST_URL in .env.local to any playlist share URL,
 * `spotify:playlist:…` URI, or bare ID. With it unset the port simply doesn't
 * render — the paste-a-track queue above stands on its own.
 */
export async function PlaylistPortSlot() {
  const raw = process.env.SPOTIFY_PLAYLIST_URL;
  if (!raw) return null;

  const playlist = await resolvePlaylist(raw);

  if (!playlist) {
    console.warn(
      `[rcc] SPOTIFY_PLAYLIST_URL is set but not a recognisable Spotify playlist: ${raw}`,
    );
    return null;
  }

  return <PlaylistPort playlist={playlist} />;
}
