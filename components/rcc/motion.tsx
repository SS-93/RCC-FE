"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Transition,
  type Variants,
} from "motion/react";
import { useOvertureDone } from "@/lib/overture";
import { cn } from "@/lib/utils";

/**
 * RCC motion primitives.
 *
 * Ethos §15: CEREMONY > SPECTACLE. Everything here is slow, eased out, and
 * gold — a curtain opening, a scorecard revealed, a crest being stamped.
 * Nothing bounces, nothing floats forever, nothing spins.
 *
 * Every primitive collapses to a no-op under prefers-reduced-motion.
 */

/**
 * Scroll tempo. The overture is deliberately slow (see opening-sequence),
 * but that pace reads as sluggish once someone is actually scrolling, so
 * every duration, stagger and scroll delay below is scaled by this. Base
 * values are the original ceremonial timings — 1 restores them.
 *
 * The target is "seamless, not instant": content should have essentially
 * finished arriving by the time it reaches comfortable reading position, so
 * scrolling never feels like waiting on the page. It still animates.
 */
const SCROLL_PACE = 0.35;

const CEREMONY: Transition = {
  duration: 1.1 * SCROLL_PACE,
  ease: [0.22, 1, 0.36, 1],
};
const CURTAIN: Transition = {
  duration: 1.4 * SCROLL_PACE,
  ease: [0.65, 0, 0.35, 1],
};

/**
 * Fire once, and early. Two changes do most of the "seamless" work:
 *
 *  - `amount: 0.08` — a sliver of the element is enough. Waiting for 35%
 *    visibility meant the reveal started when the element was already well
 *    into frame, so you watched it animate.
 *  - `margin` — grows the observer root 20% past the bottom of the viewport,
 *    so a reveal begins just *before* the element scrolls into view and is
 *    largely resolved when it gets there.
 */
const VIEWPORT = {
  once: true,
  amount: 0.08,
  margin: "0px 0px 20% 0px",
} as const;

// ---------------------------------------------------------------------------
// Gating
// ---------------------------------------------------------------------------

/**
 * Visibility is the wrong trigger inside the hero: it's in view from the first
 * paint, but hidden behind the curtain for several seconds, so every reveal
 * would run and finish before anyone saw it.
 *
 * Primitives therefore hold their initial state while the gate is closed.
 * Default open, so sections further down the page behave normally.
 */
const GateContext = React.createContext(true);

/**
 * Marks "we are inside the overture-gated region" (i.e. the hero), which is
 * NOT the same question as "has the gate opened" — GateContext goes true for
 * the hero too once the curtain lifts.
 *
 * It exists so caller `delay` props can be scaled by SCROLL_PACE for real
 * scroll reveals while the hero's ladder (0.15s → 2.8s, choreographed against
 * the curtain) keeps its intended spacing. Speeding that up would quietly
 * undo the slow intro.
 */
const OvertureRegion = React.createContext(false);

export function OvertureGate({ children }: { children: React.ReactNode }) {
  const done = useOvertureDone();
  return (
    <OvertureRegion.Provider value={true}>
      <GateContext.Provider value={done}>{children}</GateContext.Provider>
    </OvertureRegion.Provider>
  );
}

function useGate() {
  return React.useContext(GateContext);
}

/**
 * prefers-reduced-motion, but never true on the first client render.
 *
 * `useReducedMotion()` reports false during SSR and true immediately on the
 * client for a reduced-motion user. The primitives below branch on it to
 * render a *structurally different* tree — ScrollProgress returns null,
 * RevealWords returns a single span instead of one per word, DrawRule swaps
 * motion.span for span — so reading it during hydration made the client tree
 * disagree with the server HTML. React's response is to throw
 * "Hydration failed because the server rendered HTML didn't match the
 * client" and regenerate the whole tree, which cost reduced-motion users the
 * entire server render.
 *
 * Deferring the read by one commit costs them a single animated frame and
 * buys a clean hydration. Verified: hydration errors under
 * `prefers-reduced-motion: reduce` go 1 -> 0.
 */
export function useStill() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted && Boolean(reduce);
}

/** Scales a caller-supplied delay, except inside the hero. */
function useScrollDelay(delay: number) {
  const inOverture = React.useContext(OvertureRegion);
  return inOverture ? delay : delay * SCROLL_PACE;
}

// ---------------------------------------------------------------------------
// Reveal — the workhorse. Fade up, slowly.
// ---------------------------------------------------------------------------

/**
 * Props are declared rather than borrowed from motion.div: motion's own
 * `children` type admits MotionValue, which the reduced-motion branch below
 * cannot render into a plain <div>.
 */
type RevealProps = {
  children?: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
  y?: number;
  blur?: boolean;
};

export function Reveal({
  children,
  className,
  id,
  delay = 0,
  y = 16,
  blur = true,
}: RevealProps) {
  const still = useStill();
  const gate = useGate();
  const d = useScrollDelay(delay);

  if (still)
    return (
      <div className={className} id={id}>
        {children}
      </div>
    );

  return (
    <motion.div
      id={id}
      className={className}
      initial={{ opacity: 0, y, filter: blur ? "blur(5px)" : "blur(0px)" }}
      whileInView={gate ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
      viewport={VIEWPORT}
      transition={{ ...CEREMONY, delay: d }}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// RevealWords — ceremonial headlines rise out of a mask, word by word.
// ---------------------------------------------------------------------------

export function RevealWords({
  text,
  className,
  wordClassName,
  delay = 0,
  stagger = 0.09 * SCROLL_PACE,
  as: Tag = "span",
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  as?: "span" | "h1" | "h2" | "h3" | "p";
}) {
  const still = useStill();
  const gate = useGate();
  const d = useScrollDelay(delay);
  const words = text.split(" ");

  if (still) return <Tag className={className}>{text}</Tag>;

  const container: Variants = {
    hidden: {},
    shown: { transition: { staggerChildren: stagger, delayChildren: d } },
  };

  const word: Variants = {
    hidden: { y: "115%", opacity: 0, skewY: 3 },
    shown: {
      y: "0%",
      opacity: 1,
      skewY: 0,
      transition: { duration: 1.15 * SCROLL_PACE, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <motion.span
      className={cn("inline-block", className)}
      variants={container}
      initial="hidden"
      whileInView={gate ? "shown" : undefined}
      viewport={VIEWPORT}
      // Tag is applied by the caller's wrapper; keeps the DOM honest for a11y
      role={Tag === "span" ? undefined : "heading"}
    >
      {words.map((w, i) => (
        <span
          key={`${w}-${i}`}
          // The mask each word rises out of
          className="inline-block overflow-hidden pb-[0.12em] align-bottom"
        >
          <motion.span
            variants={word}
            className={cn("inline-block", wordClassName)}
          >
            {w}
            {i < words.length - 1 && " "}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

// ---------------------------------------------------------------------------
// DrawRule — a thin gold rule drawn from the centre out.
// ---------------------------------------------------------------------------

export function DrawRule({
  className,
  delay = 0,
  origin = "center",
}: {
  className?: string;
  delay?: number;
  origin?: "center" | "left";
}) {
  const still = useStill();
  const gate = useGate();
  const d = useScrollDelay(delay);

  // `block` is load-bearing: a bare inline span ignores h-px/w-full entirely
  // and the rule renders as nothing at all.
  const base = cn(
    "block h-px w-full bg-gradient-to-r from-transparent via-gold/60 to-transparent",
    className,
  );

  if (still) return <span className={base} />;

  return (
    <motion.span
      className={base}
      style={{ transformOrigin: origin === "center" ? "50% 50%" : "0% 50%" }}
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={gate ? { scaleX: 1, opacity: 1 } : undefined}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ ...CURTAIN, delay: d }}
    />
  );
}

// ---------------------------------------------------------------------------
// DrawFrame — four rules that draw a box in, corner to corner. Ethos §07:
// double borders and thin rules are the house detail, so the border itself
// becomes the animation rather than a fade.
// ---------------------------------------------------------------------------

export function DrawFrame({
  children,
  className,
  delay = 0,
  inset = "inset-0",
}: {
  children?: React.ReactNode;
  className?: string;
  delay?: number;
  inset?: string;
}) {
  const still = useStill();
  const base = useScrollDelay(delay);

  const edge = "absolute bg-gold/45";
  const t = (d: number): Transition => ({
    duration: 0.9 * SCROLL_PACE,
    ease: [0.65, 0, 0.35, 1],
    delay: base + d * SCROLL_PACE,
  });

  return (
    <div className={cn("relative", className)}>
      <div className={cn("pointer-events-none absolute", inset)}>
        {still ? (
          <span className="absolute inset-0 border border-gold/45" />
        ) : (
          <>
            <motion.span
              className={cn(edge, "top-0 left-0 h-px w-full origin-left")}
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={VIEWPORT}
              transition={t(0)}
            />
            <motion.span
              className={cn(edge, "top-0 right-0 h-full w-px origin-top")}
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={VIEWPORT}
              transition={t(0.18)}
            />
            <motion.span
              className={cn(edge, "right-0 bottom-0 h-px w-full origin-right")}
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={VIEWPORT}
              transition={t(0.36)}
            />
            <motion.span
              className={cn(edge, "bottom-0 left-0 h-full w-px origin-bottom")}
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={VIEWPORT}
              transition={t(0.54)}
            />
          </>
        )}
      </div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Stagger — a container whose children arrive in sequence.
// ---------------------------------------------------------------------------

export function Stagger({
  children,
  className,
  stagger = 0.12 * SCROLL_PACE,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}) {
  const still = useStill();
  const gate = useGate();
  const d = useScrollDelay(delay);
  if (still) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView={gate ? "shown" : undefined}
      viewport={VIEWPORT}
      variants={{
        hidden: {},
        shown: { transition: { staggerChildren: stagger, delayChildren: d } },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  y = 14,
}: {
  children: React.ReactNode;
  className?: string;
  y?: number;
}) {
  const still = useStill();
  if (still) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y, filter: "blur(4px)" },
        shown: {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          transition: { duration: 1 * SCROLL_PACE, ease: [0.22, 1, 0.36, 1] },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Parallax — slow image/element drift on scroll (PRD §14).
// ---------------------------------------------------------------------------

export function Parallax({
  children,
  className,
  strength = 60,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const still = useStill();
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const raw = useTransform(scrollYProgress, [0, 1], [-strength, strength]);
  // Stiffer than the old 60/24: the parallax now tracks the scroll position
  // closely instead of lagging behind it by a beat.
  const y = useSpring(raw, { stiffness: 120, damping: 26, mass: 0.5 });

  return (
    <div ref={ref} className={className}>
      {still ? children : <motion.div style={{ y }}>{children}</motion.div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// GoldenHourBackdrop — the site's living background. Golden hour is a brand
// colour (ethos §10), so the page breathes between forest shadow and amber
// horizon over a very long cycle. Fixed, behind everything, non-interactive.
// ---------------------------------------------------------------------------

export function GoldenHourBackdrop() {
  const still = useStill();

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Amber horizon glow, drifting */}
      <motion.div
        className="absolute -inset-1/4"
        style={{
          background:
            "radial-gradient(45% 38% at 50% 88%, rgba(196,138,36,0.30) 0%, rgba(196,138,36,0.09) 42%, transparent 72%)",
        }}
        animate={
          still ? undefined : { x: ["-6%", "6%", "-6%"], y: ["3%", "-3%", "3%"] }
        }
        transition={{ duration: 48, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Sage cast from the upper left */}
      <motion.div
        className="absolute -inset-1/4"
        style={{
          background:
            "radial-gradient(38% 34% at 12% 8%, rgba(135,148,90,0.20) 0%, transparent 68%)",
        }}
        animate={
          still ? undefined : { x: ["4%", "-4%", "4%"], y: ["-2%", "4%", "-2%"] }
        }
        transition={{ duration: 62, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Gold shimmer, barely there — the 5% of the colour ratio */}
      <motion.div
        className="absolute -inset-1/4"
        style={{
          background:
            "radial-gradient(30% 26% at 82% 34%, rgba(184,134,50,0.16) 0%, transparent 66%)",
        }}
        animate={still ? undefined : { opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// ScrollProgress — a hairline gold rule tracking read position. Reads as a
// tournament board updating rather than a web progress bar.
// ---------------------------------------------------------------------------

export function ScrollProgress() {
  const still = useStill();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 30,
    mass: 0.3,
  });

  if (still) return null;

  return (
    <motion.div
      aria-hidden
      className="fixed top-0 left-0 z-40 h-px w-full origin-left bg-gradient-to-r from-gold/70 via-gold-light to-mustard/70"
      style={{ scaleX }}
    />
  );
}
