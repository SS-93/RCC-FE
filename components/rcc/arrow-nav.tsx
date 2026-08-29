"use client";

import { cn } from "@/lib/utils";

/**
 * Directional links shown once someone has made a choice — after an RSVP
 * lands, after a track locks. The arrow travels on hover and the tracking
 * opens up: a gentle state (ethos §14), never a SaaS "Next" button.
 */
export function ArrowLink({
  children,
  direction = "forward",
  className,
  ...props
}: React.ComponentProps<"a"> & { direction?: "forward" | "back" }) {
  const arrow = direction === "forward" ? "→" : "←";

  return (
    <a
      className={cn(
        "voice-operational group inline-flex items-center gap-2 border-b border-gold/40 pb-1",
        "text-[0.62rem] text-gold transition-all duration-700",
        "hover:border-gold hover:tracking-[0.28em] hover:text-gold-light",
        "focus-visible:border-gold focus-visible:text-gold-light focus-visible:outline-none",
        className,
      )}
      {...props}
    >
      {direction === "back" && (
        <span className="inline-block transition-transform duration-700 group-hover:-translate-x-1">
          {arrow}
        </span>
      )}
      {children}
      {direction === "forward" && (
        <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">
          {arrow}
        </span>
      )}
    </a>
  );
}

/** Button-flavoured twin, for in-place state changes rather than navigation. */
export function ArrowButton({
  children,
  direction = "forward",
  className,
  ...props
}: React.ComponentProps<"button"> & { direction?: "forward" | "back" }) {
  const arrow = direction === "forward" ? "→" : "←";

  return (
    <button
      type="button"
      className={cn(
        "voice-operational group inline-flex items-center gap-2 border-b border-gold/40 pb-1",
        "text-[0.62rem] text-gold transition-all duration-700",
        "hover:border-gold hover:tracking-[0.28em] hover:text-gold-light",
        "focus-visible:border-gold focus-visible:text-gold-light focus-visible:outline-none",
        className,
      )}
      {...props}
    >
      {direction === "back" && (
        <span className="inline-block transition-transform duration-700 group-hover:-translate-x-1">
          {arrow}
        </span>
      )}
      {children}
      {direction === "forward" && (
        <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">
          {arrow}
        </span>
      )}
    </button>
  );
}

/** A pair of arrows, back on the left and forward on the right. */
export function ArrowNav({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-5 sm:flex-row",
        className,
      )}
    >
      {children}
    </div>
  );
}
