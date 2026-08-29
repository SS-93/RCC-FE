import Link from "next/link";
import { EVENT } from "@/lib/event";
import { Crest } from "./crest";
import { LetterSwap } from "./letter-swap";
import { CampLink, Eyebrow, campButtonClass } from "./primitives";
import { SectionGlass } from "./section-glass";
import {
  DrawRule,
  OvertureGate,
  Parallax,
  Reveal,
  Stagger,
  StaggerItem,
} from "./motion";

/**
 * PRD §5 + §15.
 *
 * Everything here is wrapped in OvertureGate: the hero is on screen from the
 * first paint but hidden behind the curtain, so its reveals wait for the
 * panels to part rather than for visibility. The title and the logistics
 * block flip character by character as they arrive — a tournament board
 * updating (ethos §15) — and stay hover-replayable afterwards.
 */
export function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-svh flex-col justify-between overflow-hidden px-6 pt-10 pb-8 sm:px-10 sm:pt-14"
    >
      <SectionGlass placement="center" crestOpacity={0.1} blur={12} />

      <OvertureGate>
        {/* Double-border stationery frame (ethos §07) */}
        <HeroFrame />

        {/* --- Briefing header ------------------------------------------- */}
        <header className="relative z-10 text-center">
          <Reveal delay={0.15} y={-14}>
            <Eyebrow className="text-cream">{EVENT.briefing}</Eyebrow>
          </Reveal>
          <DrawRule className="mx-auto mt-4 max-w-56" delay={0.5} />
        </header>

        {/* --- Ceremonial anchor ----------------------------------------- */}
        <div className="relative z-10 flex flex-1 flex-col justify-center py-10">
          <Parallax strength={26}>
            <LetterSwap
              as="h1"
              trigger="overture"
              delay={0.25}
              // Keeps turning over while nobody's touching it; yields to hover.
              idleReplay={7}
              staggerInterval={0.055}
              staggerOrigin="center"
              className="voice-ceremonial text-center text-[19vw] text-cream sm:text-[12vw] lg:text-[9rem]"
            >
              {EVENT.title}
            </LetterSwap>
          </Parallax>

          <Reveal delay={0.95} y={16} className="mt-6">
            <p className="voice-operational text-center text-[0.7rem] text-sage sm:text-sm">
              {EVENT.subtitle}
            </p>
          </Reveal>

          <Reveal delay={1.15} y={14}>
            <p className="voice-human mt-3 text-center text-base text-cream-dim sm:text-lg">
              {EVENT.tagline}
            </p>
          </Reveal>

          {/* --- Logistics as visual material (ethos §17) ---------------- */}
          <div className="relative mt-10 sm:mx-auto sm:max-w-2xl">
            <DrawRule delay={1.2} />
            <Stagger
              className="grid grid-cols-2 gap-x-6 gap-y-7 py-7 sm:grid-cols-4 sm:gap-x-4"
              stagger={0.14}
              delay={1.3}
            >
              <Stat
                label="Date"
                value={EVENT.dayOfWeek}
                sub={EVENT.dateLong}
                flipDelay={1.5}
              />
              <Stat
                label="Hours"
                value={EVENT.hoursCompact}
                sub="Rain or shine"
                flipDelay={1.7}
              />
              <Stat
                label="Golden Hour"
                value="5—7:30"
                sub="Peak light"
                flipDelay={1.9}
                accent
              />
              <Stat
                label="Location"
                value="RiNo"
                sub={EVENT.address}
                flipDelay={2.1}
              />
            </Stagger>
            <DrawRule delay={1.5} />
          </div>

          {/* --- ARRIVE: the day-of door, top of the hierarchy ---------
              next/link rather than CampLink so this is a client-side
              navigation. /arrive is static, and a full document reload is
              the last thing someone standing in a lobby on one bar of LTE
              needs. */}
          <Reveal delay={2.0} y={18} className="mt-10">
            {/* A flex wrapper does the centring: the button face is
                inline-flex, and mx-auto has no effect on an inline box. */}
            <div className="flex justify-center">
              <Link
                href="/arrive"
                prefetch
                className={campButtonClass({
                  size: "lg",
                  className: "w-full max-w-sm sm:max-w-md",
                })}
              >
                Arrive
              </Link>
            </div>
            <p className="voice-operational mt-4 text-center text-[0.55rem] text-cream-dim/60">
              Already here? Let the club know.
            </p>
          </Reveal>

          {/* --- Primary and secondary CTAs (PRD §5) -------------------- */}
          <Stagger
            className="mt-8 flex flex-col gap-3 sm:mx-auto sm:w-auto sm:flex-row sm:justify-center"
            stagger={0.16}
            delay={2.35}
          >
            <StaggerItem y={16}>
              <CampLink href="#rsvp" className="w-full sm:w-auto">
                RSVP
              </CampLink>
            </StaggerItem>
            <StaggerItem y={16}>
              <CampLink
                href="#playlist"
                variant="secondary"
                className="w-full sm:w-auto"
              >
                Build the Playlist
              </CampLink>
            </StaggerItem>
          </Stagger>

          <Reveal delay={2.6} y={10} blur={false} className="mt-7">
            <p className="voice-operational text-center text-[0.58rem] text-cream-dim/70">
              {EVENT.entry} · {EVENT.entryNote} · {EVENT.capacity}
            </p>
          </Reveal>
        </div>

        {/* --- Crest, lower-right golden-ratio region (ethos §06) -------- */}
        <footer className="relative z-10 flex items-end justify-between gap-6">
          <Reveal delay={2.8} y={8} blur={false}>
            <p className="voice-operational max-w-[9rem] text-[0.58rem] leading-relaxed text-cream-dim/70">
              {EVENT.district}
              <br />
              {EVENT.dateNumeric}
            </p>
          </Reveal>
          <Reveal delay={2.7} y={14}>
            <Crest
              className="w-14 opacity-95 sm:w-20"
              size={96}
              sweep
              sweepDelay="3.4s"
              sweepDuration="1.6s"
            />
          </Reveal>
        </footer>
      </OvertureGate>
    </section>
  );
}

/** The two nested rules that bracket the hero, drawn corner to corner. */
function HeroFrame() {
  return (
    <>
      <div className="pointer-events-none absolute inset-3 z-10 sm:inset-5">
        <FrameEdges opacity="bg-gold/25" delay={0.1} />
      </div>
      <div className="pointer-events-none absolute inset-[0.85rem] z-10 sm:inset-[1.6rem]">
        <FrameEdges opacity="bg-gold/12" delay={0.35} />
      </div>
    </>
  );
}

function FrameEdges({ opacity, delay }: { opacity: string; delay: number }) {
  // Plain CSS animation rather than motion: these are decorative and there is
  // no reason to ship four more motion nodes for them.
  const edge = `absolute ${opacity}`;
  const style = (d: number) => ({
    animation: `rule-in 1.2s var(--ease-curtain) ${delay + d}s both`,
  });

  return (
    <>
      <span
        className={`${edge} top-0 left-0 h-px w-full origin-left`}
        style={style(0)}
      />
      <span
        className={`${edge} top-0 right-0 h-full w-px origin-top`}
        style={{ ...style(0.2), animationName: "rule-in-y" }}
      />
      <span
        className={`${edge} right-0 bottom-0 h-px w-full origin-right`}
        style={style(0.4)}
      />
      <span
        className={`${edge} bottom-0 left-0 h-full w-px origin-bottom`}
        style={{ ...style(0.6), animationName: "rule-in-y" }}
      />
    </>
  );
}

function Stat({
  label,
  value,
  sub,
  flipDelay,
  accent = false,
}: {
  label: string;
  value: string;
  sub: string;
  flipDelay: number;
  accent?: boolean;
}) {
  return (
    <StaggerItem className="text-center sm:text-left">
      <p className="voice-operational text-[0.55rem] text-gold">{label}</p>
      <LetterSwap
        as="p"
        trigger="overture"
        delay={flipDelay}
        staggerInterval={0.035}
        className={`font-operational mt-2 text-lg leading-none font-medium tracking-wide uppercase sm:text-xl ${
          accent ? "text-mustard" : "text-cream"
        }`}
      >
        {value}
      </LetterSwap>
      <p className="voice-operational mt-1.5 text-[0.52rem] text-cream-dim/75">
        {sub}
      </p>
    </StaggerItem>
  );
}
