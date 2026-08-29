"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useStill } from "./motion";

/**
 * Ambient rooftop footage behind the hero.
 *
 * Ethos §10: golden hour is effectively a brand colour, so the footage is
 * pushed under a forest wash and heavy grain — it should read as light and
 * movement, never as a video player. Clips crossfade slowly, one into the
 * next, on a ceremonial cadence.
 */
export function VideoBackdrop({ sources }: { sources: string[] }) {
  const still = useStill();
  const [index, setIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Advance through the clips. A single clip just loops.
  useEffect(() => {
    if (still || sources.length < 2) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % sources.length),
      12_000,
    );
    return () => window.clearInterval(id);
  }, [still, sources.length]);

  // Autoplay is refused on some devices until a gesture; failing silently is
  // correct here — the gradient beneath carries the composition.
  useEffect(() => {
    videoRef.current?.play().catch(() => {});
  }, [index]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.video
        key={sources[index]}
        ref={videoRef}
        src={sources[index]}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        initial={{ opacity: 0, scale: 1.08 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ opacity: { duration: 2.4 }, scale: { duration: 14 } }}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Forest wash — the footage sits under the palette, not beside it */}
      <div className="absolute inset-0 bg-forest/72" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 60% at 50% 40%, transparent 0%, rgba(4,26,18,0.55) 70%, rgba(4,26,18,0.9) 100%)",
        }}
      />
      {/* Amber horizon, holding the golden-hour cast */}
      <div
        className="breathe absolute inset-0"
        style={{
          background:
            "radial-gradient(45% 35% at 50% 92%, rgba(196,138,36,0.28) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}
