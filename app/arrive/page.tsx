import type { Metadata } from "next";
import { arrivalPhone } from "@/lib/arrival/link";
import { ArrivalScreen } from "@/components/rcc/arrival-screen";

/**
 * /arrive — the URL behind the physical lobby QR code (Arrival PRD §5).
 *
 * Prerendered static HTML on purpose. This page's whole job is to load
 * instantly and correctly for someone standing in a concrete lobby on one
 * bar of LTE, and static CDN HTML has no server, no database and no runtime
 * to fail (§30, Level 1). The consequence is that RCC_ARRIVAL_PHONE is read
 * at build time — changing the number needs a redeploy, not just an env
 * edit. That is the right trade for tonight.
 *
 * Not in the sitemap and not indexable: it is an operational screen for
 * people already standing in the building.
 *
 * ALTERNATIVE FLOW: components/rcc/arrive-form.tsx + /api/arrival is the
 * server-side path (arrival row, RSVP match, team fan-out). It is complete
 * but inert — with no SMS provider configured, sendSMS() no-ops and nobody
 * gets paged, so it would show a guest "someone is coming" while no one was
 * told. Swap the import below to activate it once a provider is live and
 * RCC_ARRIVAL_*_PHONE are set. See docs/ARRIVAL-BACKEND.md.
 */
export const metadata: Metadata = {
  title: "RCC // ARRIVAL — Day Camp",
  description: "Let Rhino Crest Club know you've arrived.",
  robots: { index: false, follow: false },
};

export default function ArrivePage() {
  const phone = arrivalPhone();

  if (!process.env.RCC_ARRIVAL_PHONE) {
    // Visible at build/dev time, so a missing env var is noticed here rather
    // than by a guest tapping a dead button.
    console.warn(
      `[ARRIVAL] RCC_ARRIVAL_PHONE is not set — falling back to the constant in lib/arrival/link.ts (${phone}).`,
    );
  }

  return <ArrivalScreen phone={phone} />;
}
