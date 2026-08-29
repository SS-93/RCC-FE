"use client";

import { useEffect, useState } from "react";

/**
 * The opening sequence covers the hero for several seconds, but an
 * IntersectionObserver doesn't care about what's painted on top of it — any
 * scroll-triggered animation in the hero would fire behind the curtain and be
 * over before anyone saw it.
 *
 * So the overture announces when it's finished, and hero-level effects wait
 * for that instead of for visibility.
 */

export const OVERTURE_DONE = "rcc:overture-done";

// Module-scope flag so a component mounting after the event still knows.
let finished = false;

export function markOvertureDone() {
  if (finished) return;
  finished = true;
  window.dispatchEvent(new Event(OVERTURE_DONE));
}

export function useOvertureDone(): boolean {
  const [done, setDone] = useState(finished);

  useEffect(() => {
    if (finished) {
      setDone(true);
      return;
    }
    const onDone = () => setDone(true);
    window.addEventListener(OVERTURE_DONE, onDone);
    return () => window.removeEventListener(OVERTURE_DONE, onDone);
  }, []);

  return done;
}
