"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useStill } from "./motion";
import { cn } from "@/lib/utils";

type Placement = "center" | "left" | "right" | "bottom-right" | "top-left";

const PLACEMENT: Record<Placement, string> = {
  center: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2",
  left: "-left-[18%] top-1/2 -translate-y-1/2",
  right: "-right-[18%] top-[38%] -translate-y-1/2",
  "bottom-right": "-right-[12%] -bottom-[22%]",
  "top-left": "-left-[12%] -top-[18%]",
};

/**
 * A section's background: the crest, large and low, behind a sheet of frosted
 * glass — so the surface reads as glass over the seal rather than flat forest.
 *
 * Ethos §06 warns against enlarging the crest into empty space, which is why
 * this sits at low opacity under blur: it's a watermark in the paper, not a
 * logo placement. Content must be given its own stacking context above it.
 */
export function SectionGlass({
  placement = "center",
  className,
  size = "w-[300px] sm:w-[520px] lg:w-[660px]",
  crestOpacity = 0.13,
  blur = 10,
  tint = "bg-cream/[0.018]",
}: {
  placement?: Placement;
  className?: string;
  size?: string;
  crestOpacity?: number;
  /** Glass blur radius in px. Keep modest — this paints over a large area. */
  blur?: number;
  tint?: string;
}) {
  const still = useStill();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const raw = useTransform(scrollYProgress, [0, 1], [40, -40]);
  const y = useSpring(raw, { stiffness: 110, damping: 24, mass: 0.5 });

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {/* The glass comes FIRST: it frosts the page's golden-hour gradient
          behind the section. Painting it over the crest instead turned the
          seal into an unreadable blob. */}
      <div
        className={cn("absolute inset-0", tint)}
        style={{
          backdropFilter: `blur(${blur}px) saturate(115%)`,
          WebkitBackdropFilter: `blur(${blur}px) saturate(115%)`,
        }}
      />

      {/* The seal sits ON the glass — low opacity but still sharp, so it
          reads as the crest rather than as a glow. */}
      <motion.div
        className={cn("absolute aspect-square", PLACEMENT[placement], size)}
        style={still ? undefined : { y }}
      >
        <Image
          src="/crest.webp"
          alt=""
          width={660}
          height={660}
          sizes="660px"
          className="h-full w-full object-contain"
          style={{ opacity: crestOpacity }}
        />
      </motion.div>

      {/* Hairline gold at the glass edges, catching the light */}
      <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/25 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/15 to-transparent" />
    </div>
  );
}
