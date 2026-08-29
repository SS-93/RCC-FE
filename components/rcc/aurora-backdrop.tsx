"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import AuroraBlur from "@/components/react-bits/aurora-blur";
import { useOvertureDone } from "@/lib/overture";

/**
 * Aurora wash sitting behind every section, layered *underneath* the existing
 * Backdrop (video or golden-hour gradient) rather than replacing it.
 *
 * Deliberately ONE fixed full-viewport canvas rather than an <AuroraBlur> per
 * section: each instance mounts its own <Canvas>, and therefore its own WebGL
 * context. Browsers cap live contexts (Safari lowest, ~8–16 elsewhere) and
 * silently kill the oldest when you pass it, so six section-level auroras
 * would both flicker out and cost six shader compiles and six render loops.
 * Fixed and full-bleed reads as "behind all sections" for the price of one.
 *
 * Retinted off the stock neon green/blue/purple, which fought the house
 * palette — these are gold, sage and mustard over a forest sky (ethos §10),
 * so the aurora reads as golden-hour haze rather than northern lights.
 */

/** Ethos §10 — house colours only. Slow speeds: ceremony, not spectacle. */
const LAYERS = [
  { color: "#d9a94e", speed: 0.1, intensity: 0.3 }, // gold-light
  { color: "#87945a", speed: 0.06, intensity: 0.22 }, // sage
  { color: "#c48a24", speed: 0.13, intensity: 0.16 }, // mustard
  { color: "#b88632", speed: 0.04, intensity: 0.12 }, // gold
];

/** The sky the aurora sits in — keeps the base reading as forest. */
const SKY = [
  { color: "#041a12", blend: 0.5 }, // forest-deep
  { color: "#082d20", blend: 0.45 }, // forest
];

/**
 * `immediate` is for pages with no opening sequence (/snacks, /arrive). The
 * overture gate never opens there — nothing ever calls markOvertureDone() —
 * so without this the aurora would simply never mount.
 */
export function AuroraBackdrop({ immediate = false }: { immediate?: boolean }) {
  const still = useReducedMotion();
  // Two jobs: keeps a shader compile off the critical path during the 9.9s
  // overture, and doubles as the client-only guard — R3F's <Canvas> needs a
  // DOM, and this is false on the server and on first paint.
  const overtureDone = useOvertureDone();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const ready = immediate ? mounted : overtureDone;

  if (still || !ready) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-20 overflow-hidden"
    >
      <AuroraBlur
        className="h-full w-full"
        // Low and slow. At stock brightness/opacity the shader is opaque and
        // buries the forest background entirely; this leaves it as a haze.
        speed={0.5}
        layers={LAYERS}
        skyLayers={SKY}
        noiseScale={3}
        movementX={-1.2}
        movementY={-1.8}
        verticalFade={0.85}
        bloomIntensity={1.6}
        brightness={0.55}
        saturation={0.9}
        opacity={0.4}
      />
    </div>
  );
}
