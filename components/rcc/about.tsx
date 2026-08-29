import { EVENT } from "@/lib/event";
import { Crest } from "./crest";
import { Eyebrow } from "./primitives";
import { SectionGlass } from "./section-glass";
import { DrawRule, Reveal, RevealWords } from "./motion";

/**
 * PRD §11 — intentionally short. No long mission statement; mystery is
 * currently an asset. Crest underneath, arriving last.
 */
export function About() {
  return (
    <section className="relative overflow-hidden border-t border-gold/25 bg-forest-deep/40 px-6 py-28 sm:px-10">
      {/* Lower opacity here — this section already carries a real crest in its
          content, and two at full strength would compete (ethos §06). */}
      <SectionGlass placement="top-left" crestOpacity={0.08} blur={12} />
      <div className="relative z-10 mx-auto max-w-lg text-center">
        <Reveal y={-12}>
          <Eyebrow className="text-gold">Rhino Crest Club</Eyebrow>
        </Reveal>

        <Reveal delay={0.15}>
          <p className="voice-operational mt-5 text-[0.6rem] text-sage">
            Founded 2026 · RiNo, Denver
          </p>
        </Reveal>

        <DrawRule className="mx-auto mt-10 max-w-32" delay={0.35} />

        {/* One statement, nothing else. The mission paragraph and the
            "they contribute" beat both came out — mystery is the asset
            (PRD §11) and the crest below carries the rest. */}
        <p className="voice-ceremonial mt-12 text-4xl text-cream sm:text-5xl">
          <RevealWords text="JOIN THE CLUB." delay={0.5} stagger={0.14} />
        </p>

        <Reveal delay={1.1} y={20}>
          <Crest
            className="mx-auto mt-16 w-24 sm:w-28"
            size={160}
            sweep
            sweepDelay="1.8s"
            sweepDuration="1.8s"
          />
        </Reveal>

        <Reveal delay={1.3}>
          <p className="voice-operational mt-16 text-[0.6rem] leading-loose text-cream">
            The club is open.
            <br />
            <span className="text-gold">Le Cercle.</span>
          </p>
        </Reveal>

        <DrawRule className="mx-auto mt-14 max-w-24" delay={1.5} />

        <Reveal delay={1.6} blur={false}>
          <p className="voice-operational mt-6 text-[0.5rem] text-cream-dim/50">
            {EVENT.district} · {EVENT.dateNumeric} · {EVENT.briefing}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
