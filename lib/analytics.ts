"use client";

/**
 * Analytics seam (Arrival PRD §35).
 *
 * This repository has no analytics provider wired up, and event night is not
 * the time to introduce one. So the call sites exist and name the events the
 * PRD asks for, and this function is the single place to point at Vercel
 * Analytics / PostHog / Segment later — one edit, not a hunt through
 * components.
 *
 * Never pass a full phone number or a guest name in here.
 */

type ArrivalEvent =
  | "arrival_page_view"
  | "arrival_text_clicked"
  | "arrival_call_clicked"
  | "arrival_sms_received"
  | "arrival_ack_sent"
  | "arrival_created"
  | "arrival_back_clicked"
  | "arrival_join_clicked";

declare global {
  interface Window {
    /** Escape hatch: set this from a <script> to capture without a redeploy. */
    rccTrack?: (event: string, props?: Record<string, unknown>) => void;
  }
}

export function track(event: ArrivalEvent, props?: Record<string, unknown>) {
  if (typeof window === "undefined") return;

  try {
    window.rccTrack?.(event, props);
  } catch {
    // Analytics must never break an arrival.
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug(`[ARRIVAL] ${event}`, props ?? {});
  }
}
