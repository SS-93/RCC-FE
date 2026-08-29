import * as React from "react";
import { cn } from "@/lib/utils";
import { DrawRule } from "./motion";

/** Thin gold rule — the house divider (ethos §07). Draws in on scroll. */
export function Rule({
  className,
  label,
}: {
  className?: string;
  label?: string;
}) {
  if (!label) return <DrawRule className={className} />;

  return (
    <div className={cn("flex w-full items-center gap-4", className)}>
      <DrawRule className="flex-1 bg-gradient-to-r from-transparent to-gold/55" />
      <span className="voice-operational shrink-0 text-[0.65rem] text-gold">
        {label}
      </span>
      <DrawRule className="flex-1 bg-gradient-to-l from-transparent to-gold/55" />
    </div>
  );
}

/** Operational voice label — briefing numbers, statuses, metadata. */
export function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "voice-operational text-[0.65rem] text-cream-dim sm:text-xs",
        className,
      )}
    >
      {children}
    </p>
  );
}

const buttonBase = cn(
  "btn-ceremony voice-operational inline-flex items-center justify-center",
  "px-8 py-4 text-[0.7rem] sm:text-xs",
  "transition-[color,background-color,border-color,letter-spacing,transform] duration-700",
  "hover:tracking-[0.26em] active:scale-[0.985]",
  "focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2",
  "focus-visible:ring-offset-forest focus-visible:outline-none",
);

/**
 * Ethos §14 — "REQUEST ACCESS", not "Submit Form". On hover a gold pass
 * crosses the face and the tracking opens up: a gentle state, not a bounce.
 */
export function CampButton({
  className,
  variant = "primary",
  children,
  ...props
}: React.ComponentProps<"button"> & { variant?: "primary" | "secondary" }) {
  return (
    <button
      className={cn(
        buttonBase,
        "disabled:pointer-events-none disabled:opacity-45",
        variant === "primary"
          ? "bg-cream text-forest"
          : "border border-gold/60 text-cream hover:border-gold",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Anchor-flavoured twin of CampButton, for in-page navigation. */
export function CampLink({
  className,
  variant = "primary",
  children,
  ...props
}: React.ComponentProps<"a"> & { variant?: "primary" | "secondary" }) {
  return (
    <a
      className={cn(
        buttonBase,
        variant === "primary"
          ? "bg-cream text-forest"
          : "border border-gold/60 text-cream hover:border-gold",
        className,
      )}
      {...props}
    >
      {children}
    </a>
  );
}

/**
 * A field of operational data — date, time, address. Ethos §17: operational
 * information is not fine print.
 */
export function DataField({
  label,
  value,
  note,
  className,
}: {
  label: string;
  value: string;
  note?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <p className="voice-operational text-[0.6rem] text-sage">{label}</p>
      <p className="font-operational text-xl leading-none font-medium tracking-wide text-cream uppercase sm:text-2xl">
        {value}
      </p>
      {note && (
        <p className="voice-operational text-[0.6rem] text-cream-dim">{note}</p>
      )}
    </div>
  );
}
