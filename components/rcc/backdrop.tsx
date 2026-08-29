import { promises as fs } from "node:fs";
import path from "node:path";
import { GoldenHourBackdrop } from "./motion";
import { VideoBackdrop } from "./video-backdrop";

const VIDEO_DIR = path.join(process.cwd(), "public", "video");
const PLAYABLE = /\.(mp4|webm|mov)$/i;

/**
 * Chooses the page's background layer.
 *
 * Drop rooftop / golden-hour / streetwear clips into `public/video/` and they
 * become the backdrop automatically, in filename order. With the folder empty
 * we fall back to the animated golden-hour gradient, which is the intended
 * look on its own — not a placeholder.
 */
export async function Backdrop() {
  let clips: string[] = [];

  try {
    const entries = await fs.readdir(VIDEO_DIR);
    clips = entries
      .filter((f) => PLAYABLE.test(f) && !f.startsWith("."))
      .sort()
      .map((f) => `/video/${encodeURIComponent(f)}`);
  } catch {
    // No video directory — gradient it is.
  }

  if (clips.length === 0) return <GoldenHourBackdrop />;
  return <VideoBackdrop sources={clips} />;
}
