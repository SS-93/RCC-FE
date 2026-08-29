"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import ColorLoops from "@/components/react-bits/color-loops";
import { useOvertureDone } from "@/lib/overture";
import { cn } from "@/lib/utils";

/**
 * I'VE ARRIVED — the day-of door, and the loudest thing on the page.
 *
 * Three layers under the label, painted in DOM order (all positioned, all
 * z-index auto, so the label being last is what puts it on top):
 *
 *   1. ColorLoops shader, greyscaled, then colorised gold by a
 *      mix-blend-mode: color layer (see note below)
 *   2. a cream gradient, translucent at the left and solid at the right, so
 *      the ripples read through one side and the face stays a button
 *   3. a pulsing gold border
 *
 * On touch/hover/focus the ripple speed and the pulse both amplify.
 */

/**
 * Ripple speed at rest, and while engaged. The engaged value is deliberately
 * tiny — a 2% lift, felt rather than seen. Raise it if you want the touch
 * response to actually read; anything past ~1.5 starts to look eager.
 */
const SPEED_IDLE = 1;
const SPEED_ENGAGED = 1.02;
/** Border pulse period, seconds. */
const PULSE_IDLE = 2.6;
const PULSE_ENGAGED = 0.85;

/**
 * Eases a number toward `target` over `ms`, then stops.
 *
 * The shader computes phase as `sin((r + uTime * uSpeed) / uScale)`, so uSpeed
 * multiplies elapsed time: any step change jumps the phase by
 * (elapsed × delta) radians and the rings tear. At the current 1.00 → 1.02 the
 * jump is small enough not to show, but the ramp is kept so the constants
 * above stay safe to raise — at 4.6 the tear was very visible. The rAF loop
 * only runs during a transition, so there is no steady-state render cost.
 */
function useRamped(target: number, ms = 420) {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;

    const started = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - started) / ms);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      current.current = from + (target - from) * eased;
      setValue(current.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);

  return value;
}

export function ArriveButton({ className }: { className?: string }) {
  const still = useReducedMotion();
  // Keeps a second WebGL context and a shader compile off the critical path
  // during the overture, and doubles as the client-only guard.
  const ready = useOvertureDone();
  const [engaged, setEngaged] = useState(false);

  const speed = useRamped(engaged ? SPEED_ENGAGED : SPEED_IDLE);
  const animated = !still && ready;

  const on = () => setEngaged(true);
  const off = () => setEngaged(false);

  return (
    <Link
      href="/arrive"
      prefetch
      // Pointer events cover mouse, pen and touch in one path; focus keeps the
      // keyboard route equivalent.
      onPointerEnter={on}
      onPointerLeave={off}
      onPointerDown={on}
      onPointerUp={off}
      onPointerCancel={off}
      onFocus={on}
      onBlur={off}
      className={cn(
        "voice-operational group relative isolate block overflow-hidden",
        "px-10 py-6 text-center sm:px-14 sm:py-7",
        "text-[0.85rem] tracking-[0.24em] text-forest sm:text-base",
        "transition-transform duration-500 active:scale-[0.985]",
        "focus-visible:outline-none",
        className,
      )}
    >
      {/* 1 // the ripple field, used as LUMINANCE ONLY.
             ColorLoops derives colour from UV coords — red ∝ x, green ∝ y,
             blue ∝ distance from centre — so its palette is a fixed RGB ramp
             and no combination of the influence props yields a brand colour;
             at defaults the left edge goes neon green. Greyscaling it here
             and colourising in the next layer is what makes it gold. All
             three influences are equal so the ramp stays neutral before the
             filter. */}
      {animated && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 [filter:grayscale(1)_brightness(1.12)]"
        >
          <ColorLoops
            speed={speed}
            scale={1.7}
            intensity={0.6}
            symmetric
            centerX={0.5}
            centerY={0.5}
            baseColor={0.3}
            redInfluence={0.7}
            greenInfluence={0.7}
            blueInfluence={0.7}
            opacity={1}
          />
        </span>
      )}

      {/* 1b // colourise: mix-blend-mode `color` takes hue and saturation
              from this layer and luminance from the ripples beneath, so the
              wave pattern survives and the palette becomes house gold. The
              `isolate` on the root is what keeps this blend from reaching
              the page behind the button. */}
      {animated && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gold-light mix-blend-color"
        />
      )}

      {/* 2 // cream face: translucent left so the ripples show, solid right.
             Under reduced motion there is nothing to show through, so it
             falls back to flat cream rather than a see-through button. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0",
          animated
            ? "bg-gradient-to-r from-cream/45 via-cream/80 to-cream"
            : "bg-cream",
        )}
      />

      {/* 3 // pulsing gold border. Changing `duration` restarts the loop,
             which is the intended snap-to-faster on engage. */}
      {animated ? (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 border border-gold"
          animate={{ opacity: [0.35, 1, 0.35] }}
          transition={{
            duration: engaged ? PULSE_ENGAGED : PULSE_IDLE,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ) : (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 border border-gold/60"
        />
      )}

      {/* 4 // label — last in DOM order, so it paints above every layer */}
      <span className="relative transition-[letter-spacing] duration-700 group-hover:tracking-[0.3em]">
        I&rsquo;ve Arrived
      </span>
    </Link>
  );
}
