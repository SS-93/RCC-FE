import { About } from "@/components/rcc/about";
import { AuroraBackdrop } from "@/components/rcc/aurora-backdrop";
import { Backdrop } from "@/components/rcc/backdrop";
import { Hero } from "@/components/rcc/hero";
import { JoinRcc } from "@/components/rcc/join-rcc";
import { ScrollProgress } from "@/components/rcc/motion";
import { OpeningSequence } from "@/components/rcc/opening-sequence";
import { Playlist } from "@/components/rcc/playlist";
import { PlaylistPortSlot } from "@/components/rcc/playlist-port-slot";
import { Roof } from "@/components/rcc/roof";
import { Rsvp } from "@/components/rcc/rsvp";

/**
 * PRD §2 — a single-page experience. No traditional navigation for MVP.
 *
 *   CREST → CURTAIN → HERO → { RSVP | PLAYLIST } → ABOUT
 *
 * §20: the experience should take roughly 30 seconds to understand. Resist
 * adding to this page.
 */
export default function DayCampPage() {
  return (
    <>
      {/* Aurora sits under the Backdrop, not instead of it: -z-20 behind
          the gradient/video at -z-10. Both layers are visible. */}
      <AuroraBackdrop />
      <Backdrop />
      <ScrollProgress />
      <OpeningSequence />
      <main>
        <Hero />
        <Roof />
        <Rsvp />
        <Playlist port={<PlaylistPortSlot />} />
        <About />
        <JoinRcc />
      </main>
    </>
  );
}
