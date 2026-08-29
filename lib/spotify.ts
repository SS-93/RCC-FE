/**
 * Spotify metadata without credentials.
 *
 * PRD §8 leaves the door open: "If Spotify permissions make direct
 * collaborative modification undesirable, Buckets can maintain the
 * collaborative queue while the official Spotify playlist remains
 * organizer-controlled." That's the shape here — guests paste a track link,
 * we resolve public metadata, Buckets owns the queue.
 *
 * Full catalog search (PRD P1) needs a registered Spotify app and a client
 * secret. When those land, add a `searchTracks()` here; nothing else in the
 * UI has to change.
 */

export type ResolvedTrack = {
  spotifyId: string;
  title: string;
  artist: string;
  artwork?: string;
  previewUrl?: string;
  url: string;
};

const TRACK_ID = /^[A-Za-z0-9]{22}$/;

/** Accepts a share URL, an embed URL, a `spotify:track:` URI, or a bare ID. */
export function parseTrackId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  if (TRACK_ID.test(raw)) return raw;

  const uri = raw.match(/^spotify:track:([A-Za-z0-9]{22})$/);
  if (uri) return uri[1];

  try {
    const url = new URL(raw);
    if (!/(^|\.)spotify\.com$/.test(url.hostname)) return null;
    // /track/ID, /embed/track/ID, /intl-de/track/ID
    const match = url.pathname.match(/\/track\/([A-Za-z0-9]{22})/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export type ResolvedPlaylist = {
  playlistId: string;
  title: string;
  artwork?: string;
  /** Universal link. On iOS/Android this opens the native app directly. */
  webUrl: string;
  /** Custom scheme, for handing off to a desktop app install. */
  appUri: string;
  /** Read-only embed. Spotify exposes no way to add tracks from an iframe. */
  embedUrl: string;
};

/** Accepts a playlist share URL, a `spotify:playlist:` URI, or a bare ID. */
export function parsePlaylistId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  if (TRACK_ID.test(raw)) return raw;

  const uri = raw.match(/^spotify:playlist:([A-Za-z0-9]{22})$/);
  if (uri) return uri[1];

  try {
    const url = new URL(raw);
    if (!/(^|\.)spotify\.com$/.test(url.hostname)) return null;
    const match = url.pathname.match(/\/playlist\/([A-Za-z0-9]{22})/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Resolves the club playlist for the on-site port window.
 *
 * Note what this deliberately does not promise: guests cannot add tracks from
 * the embed. Spotify's iframe is playback-only, so the "add music" path is a
 * deep link out to the app, and it only works if the playlist is set to
 * Collaborative by its owner and the guest is signed into Spotify.
 */
export async function resolvePlaylist(
  input: string,
): Promise<ResolvedPlaylist | null> {
  const id = parsePlaylistId(input);
  if (!id) return null;

  const webUrl = `https://open.spotify.com/playlist/${id}`;

  let title = "Day Camp // Vol. 001";
  let artwork: string | undefined;

  try {
    const response = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(webUrl)}`,
      { headers: { accept: "application/json" }, next: { revalidate: 3600 } },
    );
    if (response.ok) {
      const data = (await response.json()) as {
        title?: string;
        thumbnail_url?: string;
      };
      if (data.title) title = data.title;
      artwork = data.thumbnail_url;
    }
  } catch {
    // Keep the fallback title; the port still works without metadata.
  }

  return {
    playlistId: id,
    title,
    artwork,
    webUrl,
    appUri: `spotify:playlist:${id}`,
    embedUrl: `https://open.spotify.com/embed/playlist/${id}?theme=0`,
  };
}

function metaContent(html: string, property: string): string | undefined {
  // Attribute order varies between Spotify's server-rendered variants.
  const patterns = [
    new RegExp(
      `<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${property}["']`,
      "i",
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return decodeEntities(m[1]);
  }
  return undefined;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/gi, "'");
}

/**
 * og:description reads "Artist · Album · Song · Year". Take the first
 * segment; if the shape ever changes, we fall back to an empty artist rather
 * than showing Spotify's raw string to a guest.
 */
function artistFromDescription(description?: string): string | undefined {
  if (!description) return undefined;
  const [first] = description.split("·");
  const artist = first?.trim();
  return artist && artist.length <= 120 ? artist : undefined;
}

export async function resolveTrack(
  input: string,
): Promise<ResolvedTrack | null> {
  const id = parseTrackId(input);
  if (!id) return null;

  const url = `https://open.spotify.com/track/${id}`;

  // oEmbed is the contract we trust: title and artwork.
  const oembed = await fetch(
    `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
    { headers: { accept: "application/json" }, next: { revalidate: 86400 } },
  );

  if (!oembed.ok) return null;

  const data = (await oembed.json()) as {
    title?: string;
    thumbnail_url?: string;
  };

  if (!data.title) return null;

  const resolved: ResolvedTrack = {
    spotifyId: id,
    title: data.title,
    artist: "",
    artwork: data.thumbnail_url,
    url,
  };

  // Artist and preview come from the page's OG tags. Best-effort: a scrape
  // failure costs us the artist line, not the submission.
  try {
    const page = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; RhinoCrestClub/1.0)" },
      next: { revalidate: 86400 },
    });
    if (page.ok) {
      const html = await page.text();
      resolved.artist =
        artistFromDescription(metaContent(html, "og:description")) ?? "";
      resolved.previewUrl = metaContent(html, "og:audio");
    }
  } catch {
    // keep the oEmbed-only result
  }

  return resolved;
}
