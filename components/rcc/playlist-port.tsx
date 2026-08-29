"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { ResolvedPlaylist } from "@/lib/spotify";
import { CampButton, Eyebrow } from "./primitives";
import { DrawRule, Reveal } from "./motion";

/**
 * THE PORT — the on-site window onto the club playlist.
 *
 * Two honest halves:
 *
 *  1. The embed. Spotify's iframe is playback-only; there is no supported way
 *     to add a track from inside it, so this half is for listening.
 *  2. The hand-off. "Add music" deep-links out to Spotify proper. The web URL
 *     is a universal link, so on iOS/Android it opens the native app; the
 *     `spotify:` URI is offered as a second door for desktop installs.
 *
 * Adding only works if the owner has set the playlist to Collaborative and
 * the guest is signed into Spotify — the copy says so rather than letting
 * someone bounce off a dead end.
 */
export function PlaylistPort({ playlist }: { playlist: ResolvedPlaylist }) {
  const [isTouch, setIsTouch] = useState(false);
  const [handedOff, setHandedOff] = useState(false);

  useEffect(() => {
    // Coarse pointer is the closest honest proxy for "the app is probably
    // here". There is no reliable way to detect an installed app.
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  return (
    <div className="mt-20">
      <DrawRule />

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        {/* --- The window ------------------------------------------- */}
        <Reveal>
          <div className="frame-double overflow-hidden p-2">
            <iframe
              src={playlist.embedUrl}
              title={`${playlist.title} on Spotify`}
              width="100%"
              height="420"
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              // Spotify sends no frame-ancestors restriction, so this is safe
              // to embed; sandboxing is kept loose enough for its own player.
              className="block w-full border-0"
              style={{ colorScheme: "dark" }}
            />
          </div>
        </Reveal>

        {/* --- The hand-off ----------------------------------------- */}
        <Reveal delay={0.2} className="flex flex-col justify-center">
          <Eyebrow className="text-gold">The Port</Eyebrow>

          <p className="voice-ceremonial mt-4 text-3xl text-cream sm:text-4xl">
            TAKE THE AUX.
          </p>

          <p className="voice-human mt-5 text-base text-cream-dim sm:text-lg">
            Open {playlist.title} on your device and add what you want heard on
            the roof.
          </p>

          <div className="mt-9 flex flex-col gap-3">
            <CampButton
              onClick={() => {
                setHandedOff(true);
                window.open(playlist.webUrl, "_blank", "noopener,noreferrer");
              }}
            >
              {isTouch ? "Open in Spotify" : "Open the playlist"}
            </CampButton>

            {/* Desktop installs often need the scheme rather than the
                universal link. Hidden on touch, where the link already wins. */}
            {!isTouch && (
              <a
                href={playlist.appUri}
                onClick={() => setHandedOff(true)}
                className="voice-operational group inline-flex items-center justify-center gap-2 border border-gold/50 px-8 py-4 text-[0.68rem] text-cream transition-all duration-700 hover:border-gold hover:tracking-[0.24em] hover:bg-gold/10"
              >
                Open in the desktop app
                <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">
                  ↗
                </span>
              </a>
            )}
          </div>

          {/* The two conditions, stated plainly rather than discovered. */}
          <div className="mt-8 space-y-2">
            <p className="voice-operational text-[0.52rem] leading-relaxed text-cream-dim/60">
              Requires a Spotify account · Playlist must be collaborative
            </p>
            {handedOff && (
              <motion.p
                className="voice-operational text-[0.55rem] text-sage"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                Handed off. Nothing to do here — add it over there.
              </motion.p>
            )}
          </div>

          {playlist.artwork && (
            <div className="mt-10 flex items-center gap-4">
              <Image
                src={playlist.artwork}
                alt=""
                width={56}
                height={56}
                unoptimized
                className="size-14 border border-gold/30 object-cover"
              />
              <div className="min-w-0">
                <p className="font-operational truncate text-sm tracking-wide text-cream uppercase">
                  {playlist.title}
                </p>
                <p className="voice-operational text-[0.5rem] text-cream-dim/60">
                  Official playlist · Organizer controlled
                </p>
              </div>
            </div>
          )}
        </Reveal>
      </div>
    </div>
  );
}
