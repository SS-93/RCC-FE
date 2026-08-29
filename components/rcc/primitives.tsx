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
  "transition-[color,background-color,border-color,letter-spacing,transform] duration-700",
  "hover:tracking-[0.26em] active:scale-[0.985]",
  "focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2",
  "focus-visible:ring-offset-forest focus-visible:outline-none",
);

const buttonSizes = {
  default: "px-8 py-4 text-[0.7rem] sm:text-xs",
  /** The door. Bigger tap target and more tracking — it should read from
      across a lobby, on a phone, one-handed. */
  lg: "px-10 py-6 text-[0.85rem] tracking-[0.24em] sm:px-14 sm:py-7 sm:text-base",
} as const;

export type CampSize = keyof typeof buttonSizes;
export type CampVariant = "primary" | "secondary";

/**
 * The button face as a class string, so an element that is neither a
 * <button> nor a bare <a> — a next/link, most usefully — can wear it without
 * duplicating the styling or losing client-side navigation.
 */
export function campButtonClass({
  variant = "primary",
  size = "default",
  className,
}: {
  variant?: CampVariant;
  size?: CampSize;
  className?: string;
} = {}) {
  return cn(
    buttonBase,
    buttonSizes[size],
    variant === "primary"
      ? "bg-cream text-forest"
      : "border border-gold/60 text-cream hover:border-gold",
    className,
  );
}

/**
 * Ethos §14 — "REQUEST ACCESS", not "Submit Form". On hover a gold pass
 * crosses the face and the tracking opens up: a gentle state, not a bounce.
 */
export function CampButton({
  className,
  variant = "primary",
  size = "default",
  children,
  ...props
}: React.ComponentProps<"button"> & {
  variant?: CampVariant;
  size?: CampSize;
}) {
  return (
    <button
      className={campButtonClass({
        variant,
        size,
        className: cn("disabled:pointer-events-none disabled:opacity-45", className),
      })}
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
  size = "default",
  children,
  ...props
}: React.ComponentProps<"a"> & {
  variant?: CampVariant;
  size?: CampSize;
}) {
  return (
    <a
      className={campButtonClass({ variant, size, className })}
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
