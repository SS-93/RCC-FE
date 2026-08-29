"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PLAYLIST } from "@/lib/event";
import { ArrowButton, ArrowLink, ArrowNav } from "./arrow-nav";
import { CampButton, Eyebrow, Rule } from "./primitives";
import { SectionGlass } from "./section-glass";
import { DrawRule, Reveal, RevealWords, Stagger, StaggerItem } from "./motion";

type QueueTrack = {
  id: string;
  title: string;
  artist: string;
  artwork?: string;
  url: string;
  submittedBy: string;
};

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "locked"; track: QueueTrack }
  | { kind: "error"; message: string };

/**
 * PRD §7–§9 — PASS THE AUX.
 *
 * Guests paste a Spotify track link; Buckets holds the queue and the official
 * playlist stays organizer-controlled (§8). Full catalog search is P1 and
 * needs Spotify credentials — see lib/spotify.ts.
 */
export function Playlist({ port }: { port?: React.ReactNode }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [queue, setQueue] = useState<QueueTrack[]>([]);
  const [loaded, setLoaded] = useState(false);
  const formId = useId();

  useEffect(() => {
    let active = true;
    fetch("/api/playlist")
      .then((r) => r.json())
      .then((d) => {
        if (active && d.ok) setQueue(d.tracks);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setState({ kind: "sending" });

    try {
      const response = await fetch("/api/playlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          url: data.get("url"),
          submittedBy: data.get("submittedBy"),
        }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setState({
          kind: "error",
          message: payload.error ?? "Couldn't add that one.",
        });
        return;
      }

      setState({ kind: "locked", track: payload.track });
      setQueue((prev) => [payload.track, ...prev]);
    } catch {
      setState({ kind: "error", message: "Couldn't reach the club." });
    }
  }

  return (
    <section
      id="playlist"
      className="relative scroll-mt-8 overflow-hidden px-6 py-24 sm:px-10"
    >
      <SectionGlass placement="bottom-right" crestOpacity={0.12} blur={10} />
      <div className="relative z-10 mx-auto max-w-3xl">
        <header className="text-center">
          <Reveal y={-12}>
            <Eyebrow className="text-gold">{PLAYLIST.volume}</Eyebrow>
          </Reveal>

          <h2 className="voice-ceremonial mt-5 text-[16vw] text-cream sm:text-6xl">
            <RevealWords text={PLAYLIST.headline} delay={0.2} stagger={0.16} />
          </h2>

          <Reveal delay={0.65}>
            <p className="voice-human mt-5 text-lg text-cream-dim">
              {PLAYLIST.support}
            </p>
          </Reveal>

          <DrawRule className="mx-auto mt-8 max-w-40" delay={0.8} />
        </header>

        {/* --- Submission ------------------------------------------------ */}
        <AnimatePresence mode="wait">
          {state.kind === "locked" ? (
            <motion.div
              key="locked"
              className="mt-14 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* TRACK LOCKED lands hard, then settles */}
              <motion.p
                className="voice-ceremonial text-4xl text-cream sm:text-5xl"
                initial={{ opacity: 0, scale: 1.2, letterSpacing: "0.08em" }}
                animate={{ opacity: 1, scale: 1, letterSpacing: "-0.02em" }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              >
                {PLAYLIST.confirmation}
              </motion.p>

              {state.track.artwork && (
                <motion.div
                  className="mx-auto mt-9 w-28"
                  initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{ delay: 0.35, duration: 1 }}
                >
                  <Image
                    src={state.track.artwork}
                    alt=""
                    width={112}
                    height={112}
                    className="w-full border border-gold/40"
                    unoptimized
                  />
                </motion.div>
              )}

              <Reveal delay={0.6}>
                <p className="voice-human mt-6 text-lg text-cream-dim">
                  You just added{" "}
                  <span className="text-cream">{state.track.title}</span>
                  {state.track.artist && (
                    <>
                      {" "}
                      by <span className="text-cream">{state.track.artist}</span>
                    </>
                  )}{" "}
                  to Day Camp.
                </p>
              </Reveal>

              {/* A choice has been made — arrows out in both directions. */}
              <Reveal delay={0.85}>
                <ArrowNav className="mt-10">
                  <ArrowLink href="#rsvp" direction="back">
                    Back to the guest list
                  </ArrowLink>
                  <ArrowButton onClick={() => setState({ kind: "idle" })}>
                    See what everyone&rsquo;s playing
                  </ArrowButton>
                </ArrowNav>
              </Reveal>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={onSubmit}
              className="mt-14 sm:mx-auto sm:max-w-lg"
              noValidate
              exit={{ opacity: 0, y: -16, filter: "blur(8px)" }}
              transition={{ duration: 0.5 }}
            >
              <Stagger className="space-y-7" stagger={0.12} delay={0.2}>
                <StaggerItem className="field-rule space-y-2">
                  <label
                    htmlFor={`${formId}-by`}
                    className="voice-operational block text-[0.55rem] text-sage"
                  >
                    Selected by
                  </label>
                  <input
                    id={`${formId}-by`}
                    name="submittedBy"
                    required
                    autoComplete="nickname"
                    placeholder="Your name"
                    className="font-operational w-full border-0 border-b border-gold/35 bg-transparent px-0 py-2.5 text-base tracking-wide text-cream transition-colors duration-500 placeholder:text-cream-dim/40 focus:border-gold focus:outline-none"
                  />
                </StaggerItem>

                <StaggerItem className="field-rule space-y-2">
                  <label
                    htmlFor={`${formId}-url`}
                    className="voice-operational block text-[0.55rem] text-sage"
                  >
                    Spotify track link
                  </label>
                  <input
                    id={`${formId}-url`}
                    name="url"
                    required
                    inputMode="url"
                    placeholder="open.spotify.com/track/…"
                    className="font-operational w-full border-0 border-b border-gold/35 bg-transparent px-0 py-2.5 text-base tracking-wide text-cream transition-colors duration-500 placeholder:text-cream-dim/40 focus:border-gold focus:outline-none"
                  />
                  <p className="voice-operational text-[0.52rem] text-cream-dim/55">
                    One track each. No repeats.
                  </p>
                </StaggerItem>
              </Stagger>

              <AnimatePresence>
                {state.kind === "error" && (
                  <motion.p
                    role="alert"
                    className="voice-operational mt-7 text-[0.6rem] text-mustard"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45 }}
                  >
                    {state.message}
                  </motion.p>
                )}
              </AnimatePresence>

              <Reveal delay={0.5} className="pt-9">
                <CampButton
                  type="submit"
                  disabled={state.kind === "sending"}
                  className="w-full"
                >
                  {state.kind === "sending" ? "Adding…" : PLAYLIST.cta}
                </CampButton>
              </Reveal>
            </motion.form>
          )}
        </AnimatePresence>

        {/* --- The queue -------------------------------------------------- */}
        <div className="mt-20">
          <Rule label={`The Queue · ${queue.length}`} />

          {!loaded ? (
            <div className="mt-10 space-y-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse bg-cream/[0.04]"
                  style={{ animationDelay: `${i * 160}ms` }}
                />
              ))}
            </div>
          ) : queue.length === 0 ? (
            <Reveal delay={0.2}>
              <p className="voice-human mt-10 text-center text-base text-cream-dim/70">
                Nothing on the queue yet. Set the tone.
              </p>
            </Reveal>
          ) : (
            <ul className="mt-10 divide-y divide-gold/15">
              <AnimatePresence initial={false}>
                {queue.map((track, index) => (
                  <motion.li
                    key={track.id}
                    layout
                    initial={{ opacity: 0, x: -24, filter: "blur(6px)" }}
                    animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, x: 24 }}
                    transition={{
                      duration: 0.85,
                      ease: [0.22, 1, 0.36, 1],
                      delay: Math.min(index * 0.05, 0.4),
                    }}
                  >
                    <a
                      href={track.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="group flex items-center gap-4 py-4 transition-colors duration-500 hover:bg-gold/5"
                    >
                      <span className="voice-operational w-6 shrink-0 text-[0.6rem] text-gold/70 transition-colors duration-500 group-hover:text-gold">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {track.artwork ? (
                        <Image
                          src={track.artwork}
                          alt=""
                          width={48}
                          height={48}
                          className="size-12 shrink-0 border border-gold/25 object-cover transition-transform duration-700 group-hover:scale-105"
                          unoptimized
                        />
                      ) : (
                        <span className="size-12 shrink-0 border border-gold/25 bg-forest-light" />
                      )}

                      <span className="min-w-0 flex-1">
                        <span className="font-operational block truncate text-sm tracking-wide text-cream uppercase transition-[letter-spacing] duration-700 group-hover:tracking-wider">
                          {track.title}
                        </span>
                        <span className="voice-operational block truncate text-[0.55rem] text-cream-dim/70">
                          {track.artist || "—"}
                        </span>
                      </span>

                      <span className="voice-operational hidden shrink-0 text-[0.52rem] text-sage sm:block">
                        {track.submittedBy}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {/* The official, organizer-controlled playlist (PRD §8). Resolved on
            the server, so it's absent unless SPOTIFY_PLAYLIST_URL is set. */}
        {port}
      </div>
    </section>
  );
}
