import Image from "next/image";
import { cn } from "@/lib/utils";

type CrestProps = {
  className?: string;
  /** Renders the gold illumination pass (PRD §3, 1.6s beat). */
  sweep?: boolean;
  /** Hint the loader — the intro crest is the LCP element. */
  priority?: boolean;
  /** Rendered pixel width, for correct srcset selection. */
  size?: number;
  /** When the illumination pass starts, e.g. "3.4s". */
  sweepDelay?: string;
  /** How long the pass takes to cross the crest. */
  sweepDuration?: string;
};

/**
 * The RCC crest — the real embossed seal, keyed to transparency from the
 * supplied render. Ethos §06: a signature, not a logo to enlarge into empty
 * space. It is already dimensional, so nothing here fakes an emboss; the only
 * treatment is the ceremonial illumination sweep.
 */
export function Crest({
  className,
  sweep = false,
  priority = false,
  size = 512,
  sweepDelay = "1.6s",
  sweepDuration = "1.1s",
}: CrestProps) {
  return (
    <div className={cn("relative aspect-square select-none", className)}>
      <Image
        src="/crest.webp"
        alt="Rhino Crest Club, founded 2026"
        width={size}
        height={size}
        priority={priority}
        sizes={`${size}px`}
        className="h-full w-full object-contain"
        style={{
          // Seat the seal on the surface rather than letting it float.
          filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.45))",
        }}
      />

      {sweep && (
        // Outer element clips; inner element travels. Animating the clipper
        // itself would just move the sweep out of its own bounds.
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <span
            className="crest-sweep absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, transparent 40%, rgba(244,230,200,0.6) 50%, transparent 60%)",
              mixBlendMode: "overlay",
              ["--sweep-delay" as string]: sweepDelay,
              ["--sweep-duration" as string]: sweepDuration,
            }}
          />
        </span>
      )}
    </div>
  );
}
