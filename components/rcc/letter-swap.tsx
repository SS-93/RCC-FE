"use client";

import { type ElementType, useEffect, useRef, useState } from "react";
import ThreeDLetterSwap from "@/components/react-bits/3d-letter-swap";
import { useOvertureDone } from "@/lib/overture";

type Trigger = "overture" | "scroll";

type LetterSwapProps = {
  children: React.ReactNode;
  as?: ElementType;
  className?: string;
  /**
   * "overture" waits for the curtain to open — for anything in the hero.
   * "scroll" fires on entering the viewport, for sections further down.
   */
  trigger?: Trigger;
  /** Seconds to hold after the gate opens, so elements cascade. */
  delay?: number;
  /**
   * Seconds between idle replays. The flip repeats on its own while nobody is
   * touching it, and yields the moment a pointer arrives. Omit to play once.
   */
  idleReplay?: number;
  staggerInterval?: number;
  staggerOrigin?: "first" | "last" | "center" | "random";
  flipDirection?: "top" | "bottom";
  blur?: boolean;
};

/**
 * The React Bits 3D letter swap, wired into the RCC timeline.
 *
 * Two things the upstream component doesn't do on its own:
 *
 *  - `playOnScroll` and hover are mutually exclusive there, so this plays once
 *    automatically and then releases the effect to hover for replays.
 *  - It will only ever scroll-play once (`hasPlayedOnScroll` latches). To keep
 *    a headline alive while idle we remount it on a counter, which resets that
 *    latch. The resting state is identical either way, so the remount is
 *    invisible.
 */
export function LetterSwap({
  children,
  as = "span",
  className,
  trigger = "scroll",
  delay = 0,
  idleReplay,
  staggerInterval = 0.045,
  staggerOrigin = "first",
  flipDirection = "top",
  blur = false,
}: LetterSwapProps) {
  const overtureDone = useOvertureDone();
  const gateOpen = trigger === "overture" ? overtureDone : true;

  const [phase, setPhase] = useState<"idle" | "auto" | "hover">("idle");
  const [cycle, setCycle] = useState(0);
  const hovering = useRef(false);

  // First play, once the gate is open.
  useEffect(() => {
    if (!gateOpen || phase !== "idle") return;
    const id = window.setTimeout(() => setPhase("auto"), delay * 1000);
    return () => window.clearTimeout(id);
  }, [gateOpen, phase, delay]);

  // Idle loop. Skips while a pointer is on the text, and while the tab is in
  // the background — no point animating to an empty room.
  useEffect(() => {
    if (!idleReplay || !gateOpen) return;

    const id = window.setInterval(() => {
      if (hovering.current) return;
      if (document.visibilityState !== "visible") return;
      setCycle((c) => c + 1);
      setPhase("auto");
    }, idleReplay * 1000);

    return () => window.clearInterval(id);
  }, [idleReplay, gateOpen]);

  return (
    <div
      onMouseEnter={() => {
        hovering.current = true;
      }}
      onMouseLeave={() => {
        hovering.current = false;
      }}
    >
      <ThreeDLetterSwap
        // Remounting resets the upstream scroll latch so the idle loop can
        // fire again.
        key={cycle}
        as={as}
        className={className}
        // Only true during an automatic pass; flipping it back off afterwards
        // is what re-enables hover in the upstream component.
        playOnScroll={phase === "auto"}
        scrollThreshold={0.05}
        staggerInterval={staggerInterval}
        staggerOrigin={staggerOrigin}
        flipDirection={flipDirection}
        blur={blur}
        animation={{ type: "spring", damping: 26, stiffness: 190 }}
        onAnimationComplete={() => setPhase("hover")}
      >
        {children}
      </ThreeDLetterSwap>
    </div>
  );
}
