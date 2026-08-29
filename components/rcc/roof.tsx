import {
  Camera,
  Flame,
  GlassWater,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";
import { CAMP_PASS, EVENT } from "@/lib/event";
import { LetterSwap } from "./letter-swap";
import { Eyebrow, Rule } from "./primitives";
import { SectionGlass } from "./section-glass";
import {
  DrawFrame,
  DrawRule,
  Reveal,
  RevealWords,
  Stagger,
  StaggerItem,
} from "./motion";

/**
 * PRD §12 — hospitality. Single-weight line icons in gold, resembling
 * vintage institutional signage (ethos §13). The Camp Pass price is
 * deliberately absent from the landing page.
 */

const ROOF: { icon: LucideIcon; label: string }[] = [
  { icon: Camera, label: "Editorial Shooting" },
  { icon: Sun, label: "Golden-Hour Sessions" },
  { icon: Users, label: "Creative Networking" },
  { icon: Flame, label: "Premium Grill" },
  { icon: GlassWater, label: "BYOB + Mixers" },
];

export function Roof() {
  return (
    <section className="relative overflow-hidden border-t border-gold/25 px-6 py-24 sm:px-10">
      <SectionGlass placement="right" crestOpacity={0.14} blur={9} />
      <div className="relative z-10 mx-auto max-w-4xl">
        <Rule label="The Assignment" />

        <Reveal delay={0.15}>
          <p className="voice-operational mx-auto mt-10 max-w-xl text-center text-[0.7rem] leading-loose text-cream sm:text-xs">
            An open-air creative workspace for photographers, models, recording
            artists, filmmakers, designers &amp; creative directors.
          </p>
        </Reveal>

        <p className="voice-ceremonial mt-12 text-center text-4xl text-cream sm:text-5xl">
          <RevealWords text="COME TO CREATE." stagger={0.13} />
        </p>

        <Reveal delay={0.5}>
          <p className="voice-human mt-4 text-center text-base text-gold sm:text-lg">
            Shoot. Model. Direct. Network. Build.
          </p>
        </Reveal>

        <div className="mt-20 grid gap-16 sm:grid-cols-2 sm:gap-12">
          {/* --- On the roof ------------------------------------------- */}
          <div>
            <Reveal y={16}>
              <Eyebrow className="text-gold">On the Roof</Eyebrow>
            </Reveal>
            <Stagger className="mt-7 space-y-4" stagger={0.11} delay={0.2}>
              {ROOF.map(({ icon: Icon, label }) => (
                <StaggerItem key={label} y={14}>
                  <div className="group flex items-center gap-4">
                    <Icon
                      className="size-4 shrink-0 text-gold transition-transform duration-700 group-hover:scale-110"
                      strokeWidth={1.25}
                      aria-hidden
                    />
                    <span className="voice-operational text-[0.65rem] text-cream transition-[letter-spacing] duration-700 group-hover:tracking-[0.26em]">
                      {label}
                    </span>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>

          {/* --- Dress code + camp pass -------------------------------- */}
          <div className="space-y-14">
            <div>
              <Reveal y={16}>
                <Eyebrow className="text-gold">Dress Code</Eyebrow>
              </Reveal>
              <p className="font-operational mt-6 text-xl leading-tight tracking-wide text-cream uppercase sm:text-2xl">
                <RevealWords
                  text="Retro Country Club × Streetwear"
                  delay={0.2}
                  stagger={0.1}
                />
              </p>
              <DrawRule className="mt-5 max-w-40" delay={0.5} origin="left" />
              <Reveal delay={0.6}>
                <p className="voice-operational mt-5 text-[0.55rem] text-sage">
                  Forest · Cream · Sage · Mustard
                </p>
                <p className="voice-human mt-4 text-base text-cream-dim">
                  The wardrobe is part of the set.
                </p>
              </Reveal>
            </div>

            <DrawFrame inset="inset-0" delay={0.2}>
              <div className="p-6">
                <Eyebrow className="text-gold">{CAMP_PASS.name}</Eyebrow>
                <Reveal delay={0.5}>
                  <p className="voice-operational mt-5 text-[0.6rem] leading-relaxed text-cream">
                    {CAMP_PASS.includes.join(" · ")}
                  </p>
                  <p className="voice-operational mt-5 text-[0.55rem] text-cream-dim/70">
                    {CAMP_PASS.note}
                  </p>
                </Reveal>
              </div>
            </DrawFrame>
          </div>
        </div>

        {/* --- Entry terms -------------------------------------------- */}
        <div className="mt-20">
          <DrawRule />
          <Stagger
            className="grid grid-cols-1 gap-8 pt-10 sm:grid-cols-3"
            stagger={0.15}
            delay={0.2}
          >
            <Term
              label="Entry"
              value={EVENT.entry}
              note={EVENT.entryNote}
              flipDelay={0.3}
            />
            <Term
              label="Guest List"
              value="CONFIRMATION"
              note="Required"
              flipDelay={0.45}
            />
            <Term
              label="Capacity"
              value="STRICT"
              note="Controlled"
              flipDelay={0.6}
            />
          </Stagger>
        </div>
      </div>
    </section>
  );
}

function Term({
  label,
  value,
  note,
  flipDelay,
}: {
  label: string;
  value: string;
  note: string;
  flipDelay: number;
}) {
  return (
    <StaggerItem>
      <p className="voice-operational text-[0.55rem] text-gold">{label}</p>
      <LetterSwap
        as="p"
        delay={flipDelay}
        staggerInterval={0.03}
        className="font-operational mt-2 text-base tracking-wide text-cream uppercase"
      >
        {value}
      </LetterSwap>
      <p className="voice-operational mt-1 text-[0.52rem] text-cream-dim/70">
        {note}
      </p>
    </StaggerItem>
  );
}
