"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { markOvertureDone } from "@/lib/overture";
import { Crest } from "./crest";

const SEEN_KEY = "rcc-intro-seen-001";

/**
 * PRD §3 + §4 — crest intro into curtain reveal.
 *
 * The PRD's original 2–3s target read as rushed against the crest's
 * detail, so the ceremony runs 15.6s on a first visit. The crest itself is
 * the centrepiece: it emerges out of blur over a full 6.6s, and every other
 * beat is spaced around that. Timeline:
 *
 *    0.8s  gold perimeter begins drawing
 *    1.4s  outer ring joins it
 *    1.8s  crest begins emerging — 6.6s resolve, sharp at 8.4s
 *    6.2s  "Rhino Crest Club" letters out
 *    7.2s  gold rule draws
 *    8.0s  "Founded 2026"
 *    8.6s  illumination sweep crosses the now-sharp crest
 *   11.2s  crest settles backward
 *   12.4s  curtains part (2.9s travel, clearing at 15.3s)
 *   15.6s  cutoff, then a 0.6s fade
 *
 * "Do not make users sit through a cinematic intro every time." Returning
 * visitors get a 3.9s run; reduced-motion users go straight to the hero.
 */

/**
 * Global tempo. Every delay and duration below is multiplied by this via
 * `t`, so the ceremony stays in proportion — beats in the JSX are written
 * as the real second values above at PACE 1.
 */
const PACE = 1;

/** First-visit and returning-visit run lengths, in seconds. */
const FULL_SECONDS = 15.6;
const SHORT_SECONDS = 3.9;
export function OpeningSequence() {
  const reduceMotion = useReducedMotion();
  // Starts "playing" so the curtain is server-rendered and is genuinely the
  // first thing painted. Mounting it in an effect instead let the hero flash
  // for a beat before the panels dropped over it.
  const [phase, setPhase] = useState<"playing" | "done">("playing");
  const [abbreviated, setAbbreviated] = useState(false);

  useEffect(() => {
    if (reduceMotion) {
      setPhase("done");
      return;
    }
    const seen = window.localStorage.getItem(SEEN_KEY);
    setAbbreviated(Boolean(seen));
    setPhase("playing");
    window.localStorage.setItem(SEEN_KEY, "1");
  }, [reduceMotion]);

  // Hero-level effects wait on this rather than on visibility.
  useEffect(() => {
    if (phase === "done") markOvertureDone();
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  // One knob scales the whole timeline. Returning visitors run the same
  // choreography compressed to SHORT_SECONDS, so nothing gets clipped.
  const t = (abbreviated ? SHORT_SECONDS / FULL_SECONDS : 1) * PACE;

  useEffect(() => {
    if (phase !== "playing") return;
    const total = (abbreviated ? SHORT_SECONDS : FULL_SECONDS) * PACE * 1000;
    const timer = window.setTimeout(() => setPhase("done"), total);
    return () => window.clearTimeout(timer);
  }, [phase, abbreviated]);

  // Let anyone out early — keyboard included.
  useEffect(() => {
    if (phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ")
        setPhase("done");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase]);

  return (
    <AnimatePresence>
      {phase === "playing" && (
        <motion.div
          id="rcc-overture"
          className="fixed inset-0 z-50 overflow-hidden bg-forest-deep"
          exit={{ opacity: 0, transition: { duration: 0.6, ease: "easeInOut" } }}
        >
          {/* Without JS the ceremony can't run, and nobody should be left
              standing behind a curtain that will never open. */}
          <noscript>
            <style>{`#rcc-overture{display:none}`}</style>
          </noscript>

          {/* --- Curtain panels (§4): clubhouse, not theatre ------------- */}
          {(["left", "right"] as const).map((side) => (
            <motion.div
              key={side}
              className="absolute top-0 h-full w-1/2 bg-forest"
              style={{
                [side]: 0,
                boxShadow:
                  side === "left"
                    ? "inset -40px 0 70px -30px rgba(0,0,0,.75)"
                    : "inset 40px 0 70px -30px rgba(0,0,0,.75)",
              }}
              initial={{ x: 0 }}
              animate={{ x: side === "left" ? "-100%" : "100%" }}
              transition={{
                delay: 12.4 * t,
                duration: 2.9 * t,
                ease: [0.65, 0, 0.35, 1],
              }}
            >
              {/* Woven turf texture, very faint */}
              <div
                className="absolute inset-0 opacity-[0.05]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(90deg, transparent 0 3px, rgba(233,215,178,.5) 3px 4px)",
                }}
              />
              {/* Seam rule — glows just before the panels move */}
              <motion.div
                className={`absolute top-0 h-full w-px ${
                  side === "left" ? "right-0" : "left-0"
                }`}
                initial={{ opacity: 0.25, backgroundColor: "#b8863255" }}
                animate={{
                  opacity: [0.25, 1, 0.4],
                  backgroundColor: ["#b8863255", "#d9a94e", "#b8863255"],
                }}
                transition={{ delay: 11.8 * t, duration: 1.6 * t }}
              />
            </motion.div>
          ))}

          {/* --- Crest, at the panels' intersection ---------------------- */}
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center gap-9 px-8"
            initial={{ scale: 1 }}
            animate={{ scale: 0.9 }}
            transition={{
              delay: 11.2 * t,
              duration: 2.0 * t,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div className="relative w-44 sm:w-56">
              {/* 0.8s — the perimeter arrives first, alone */}
              <motion.span
                className="absolute inset-0 rounded-full border border-gold"
                initial={{ opacity: 0, scale: 1.2 }}
                animate={{ opacity: [0, 0.9, 0.35], scale: 1 }}
                transition={{
                  delay: 0.8 * t,
                  duration: 2.4 * t,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
              {/* A second, wider ring for depth */}
              <motion.span
                className="absolute -inset-5 rounded-full border border-gold/30"
                initial={{ opacity: 0, scale: 1.1 }}
                animate={{ opacity: [0, 0.6, 0.2], scale: 1 }}
                transition={{ delay: 1.4 * t, duration: 2.8 * t }}
              />

              {/* 1.8s — the crest emerges. This is the centrepiece: a 6.6s
                  resolve out of 14px of blur, sharp at 8.4s.

                  Deliberately NOT the house ease-out-expo used elsewhere —
                  over 6.6s that curve dumps almost all the change into the
                  first second and then holds a nearly-sharp crest for five
                  more, which reads as a stall rather than an emergence. This
                  gentle S-curve keeps the crest visibly arriving throughout. */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, filter: "blur(14px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                transition={{
                  delay: 1.8 * t,
                  duration: 6.6 * t,
                  ease: [0.4, 0.05, 0.25, 1],
                }}
              >
                {/* 8.6s illumination pass — after the crest is fully sharp,
                    so the sweep has detail to travel across */}
                <Crest
                  sweep
                  priority
                  size={256}
                  sweepDelay={`${8.6 * t}s`}
                  sweepDuration={`${2.4 * t}s`}
                />
              </motion.div>
            </div>

            {/* Lettering, tracking outward as it fades up */}
            <div className="overflow-hidden text-center">
              <motion.p
                className="voice-operational text-[0.7rem] text-cream sm:text-xs"
                initial={{ opacity: 0, y: 14, letterSpacing: "0.02em" }}
                animate={{ opacity: 1, y: 0, letterSpacing: "0.32em" }}
                transition={{
                  delay: 6.2 * t,
                  duration: 2.2 * t,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                Rhino Crest Club
              </motion.p>

              <motion.span
                className="mx-auto mt-4 block h-px w-full max-w-[11rem] bg-gradient-to-r from-transparent via-gold to-transparent"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 7.2 * t, duration: 1.8 * t }}
              />

              <motion.p
                className="voice-operational mt-4 text-[0.6rem] text-gold sm:text-[0.65rem]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 8.0 * t, duration: 1.6 * t }}
              >
                Founded 2026
              </motion.p>
            </div>
          </motion.div>

          {/* Briefing stamp, lower left */}
          <motion.p
            className="voice-operational absolute bottom-8 left-6 text-[0.55rem] text-cream/30 sm:left-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 3.2 * t, duration: 1.2 * t }}
          >
            Briefing // 001
          </motion.p>

          {/* Escape hatch — never trap anyone in the ceremony */}
          <motion.button
            type="button"
            onClick={() => setPhase("done")}
            className="voice-operational absolute right-6 bottom-8 text-[0.6rem] text-cream/45 transition-colors hover:text-cream focus-visible:text-cream focus-visible:outline-none sm:right-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 * t, duration: 0.8 * t }}
          >
            Skip →
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
