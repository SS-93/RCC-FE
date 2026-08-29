"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DISCIPLINES } from "@/lib/event";
import { ArrowLink, ArrowNav } from "./arrow-nav";
import { CampButton, Eyebrow } from "./primitives";
import { SectionGlass } from "./section-glass";
import { DrawRule, Reveal, RevealWords, Stagger, StaggerItem } from "./motion";
import { cn } from "@/lib/utils";

type Result =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "confirmed"; duplicate: boolean }
  | { kind: "error"; message: string; field?: string };

/**
 * PRD §6. Because capacity is controlled, the confirmation reads
 * "REQUEST RECEIVED." rather than "YOU'RE ON THE LIST." — submitting is not
 * admission. The form → confirmation handoff is a crossfade, so the state
 * change feels like a stamp landing rather than a page swap.
 */
export function Rsvp() {
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const formId = useId();

  const field = (name: string) => `${formId}-${name}`;
  const errorFor = (name: string) =>
    result.kind === "error" && result.field === name ? result.message : undefined;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult({ kind: "sending" });

    try {
      const response = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          mobile: data.get("mobile"),
          social: data.get("social"),
          discipline: data.get("discipline"),
          guestCount: Number(data.get("guestCount") ?? 1),
          // PRD §17 — referral/source, for the funnel
          source:
            new URLSearchParams(window.location.search).get("src") ||
            document.referrer ||
            "direct",
        }),
      });

      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setResult({
          kind: "error",
          message: payload.error ?? "Something went wrong. Try again.",
          field: payload.field,
        });
        return;
      }

      setResult({ kind: "confirmed", duplicate: Boolean(payload.duplicate) });
    } catch {
      setResult({
        kind: "error",
        message: "Couldn't reach the club. Check your connection.",
      });
    }
  }

  const sending = result.kind === "sending";

  return (
    <section
      id="rsvp"
      className="relative scroll-mt-8 overflow-hidden border-y border-gold/25 px-6 py-24 sm:px-10"
    >
      <SectionGlass placement="left" crestOpacity={0.13} blur={11} />
      <AnimatePresence mode="wait">
        {result.kind === "confirmed" ? (
          <motion.div
            key="confirmed"
            // relative z-10 lifts content above SectionGlass, which is
            // absolute and therefore paints over static in-flow text — its
            // backdrop-filter was blurring the headline. Matches roof /
            // playlist / about / the hero footer.
            className="relative z-10 mx-auto max-w-md text-center"
            initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <Eyebrow className="text-gold">Concierto // RSVP</Eyebrow>

            {/* The confirmation lands like a stamp */}
            <motion.h2
              className="voice-ceremonial mt-6 text-[13vw] text-cream sm:text-5xl"
              initial={{ opacity: 0, scale: 1.14, letterSpacing: "0.06em" }}
              animate={{ opacity: 1, scale: 1, letterSpacing: "-0.02em" }}
              transition={{ delay: 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            >
              {result.duplicate ? "ALREADY IN." : "REQUEST RECEIVED."}
            </motion.h2>

            <DrawRule className="mx-auto mt-8 max-w-40" delay={0.7} />

            <Reveal delay={0.9}>
              <p className="voice-human mt-8 text-lg text-cream-dim">
                You&rsquo;ll receive confirmation once your spot is secured.
              </p>
              <p className="voice-operational mt-8 text-[0.6rem] text-sage">
                See you on the roof.
              </p>
            </Reveal>

            {/* A choice has been made — give them somewhere to go next. */}
            <Reveal delay={1.15}>
              <ArrowNav className="mt-12">
                <ArrowLink href="#top" direction="back">
                  Back to the top
                </ArrowLink>
                <ArrowLink href="#playlist">Now pass the aux</ArrowLink>
              </ArrowNav>
            </Reveal>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            className="relative z-10 mx-auto max-w-xl"
            exit={{ opacity: 0, y: -20, filter: "blur(8px)" }}
            transition={{ duration: 0.55 }}
          >
            <header className="text-center">
              <Reveal y={-12}>
                <Eyebrow className="text-gold">Concierto // RSVP</Eyebrow>
              </Reveal>

              <h2 className="voice-ceremonial mt-5 text-[14vw] text-cream sm:text-5xl">
                <RevealWords text="RSVP" delay={0.2} stagger={0.14} />
              </h2>

              <Reveal delay={0.6}>
                <p className="voice-operational mt-5 text-[0.6rem] leading-relaxed text-cream-dim">
                  Complimentary · Creatives only · Strict capacity control
                </p>
              </Reveal>

              <DrawRule className="mx-auto mt-7 max-w-40" delay={0.75} />
            </header>

            <form onSubmit={onSubmit} className="mt-12" noValidate>
              <Stagger className="space-y-7" stagger={0.1} delay={0.3}>
                <Field
                  id={field("name")}
                  name="name"
                  label="Name"
                  autoComplete="name"
                  required
                  error={errorFor("name")}
                />
                <Field
                  id={field("email")}
                  name="email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  required
                  error={errorFor("email")}
                />
                <Field
                  id={field("mobile")}
                  name="mobile"
                  label="Mobile"
                  type="tel"
                  autoComplete="tel"
                  required
                  error={errorFor("mobile")}
                />
                <Field
                  id={field("social")}
                  name="social"
                  label="Instagram"
                  placeholder="@"
                  optional
                  error={errorFor("social")}
                />

                <StaggerItem className="grid grid-cols-1 gap-7 sm:grid-cols-[1fr_auto]">
                  <div className="field-rule space-y-2">
                    <FieldLabel htmlFor={field("discipline")}>
                      Discipline
                    </FieldLabel>
                    <select
                      id={field("discipline")}
                      name="discipline"
                      required
                      defaultValue=""
                      className={inputClasses(Boolean(errorFor("discipline")))}
                    >
                      <option value="" disabled>
                        Select
                      </option>
                      {DISCIPLINES.map((d) => (
                        <option key={d} value={d} className="bg-forest text-cream">
                          {d}
                        </option>
                      ))}
                    </select>
                    <FieldError>{errorFor("discipline")}</FieldError>
                  </div>

                  <div className="field-rule space-y-2">
                    <FieldLabel htmlFor={field("guests")}>Guests</FieldLabel>
                    <select
                      id={field("guests")}
                      name="guestCount"
                      defaultValue="1"
                      className={cn(
                        inputClasses(Boolean(errorFor("guestCount"))),
                        "sm:w-24",
                      )}
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n} className="bg-forest text-cream">
                          {n}
                        </option>
                      ))}
                    </select>
                    <FieldError>{errorFor("guestCount")}</FieldError>
                  </div>
                </StaggerItem>
              </Stagger>

              <AnimatePresence>
                {result.kind === "error" && !result.field && (
                  <motion.p
                    role="alert"
                    className="voice-operational mt-7 text-[0.6rem] text-mustard"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    {result.message}
                  </motion.p>
                )}
              </AnimatePresence>

              <Reveal delay={0.9} className="pt-9">
                <CampButton type="submit" disabled={sending} className="w-full">
                  {sending ? "Sending…" : "RSVP"}
                </CampButton>
                <p className="voice-operational mt-5 text-center text-[0.55rem] leading-relaxed text-cream-dim/60">
                  Submitting does not confirm admission.
                  <br />
                  Guest-list confirmation required.
                </p>
              </Reveal>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function inputClasses(hasError: boolean) {
  return cn(
    "font-operational w-full appearance-none rounded-none border-0 border-b bg-transparent",
    "px-0 py-2.5 text-base tracking-wide text-cream transition-colors duration-500",
    "placeholder:text-cream-dim/40 focus:outline-none",
    hasError
      ? "border-mustard focus:border-mustard"
      : "border-gold/35 focus:border-gold",
  );
}

function FieldLabel({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="voice-operational block text-[0.55rem] text-sage transition-colors duration-500"
    >
      {children}
    </label>
  );
}

function FieldError({ children }: { children?: string }) {
  return (
    <AnimatePresence>
      {children && (
        <motion.p
          role="alert"
          className="voice-operational text-[0.55rem] text-mustard"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function Field({
  id,
  name,
  label,
  optional,
  error,
  ...props
}: React.ComponentProps<"input"> & {
  id: string;
  name: string;
  label: string;
  optional?: boolean;
  error?: string;
}) {
  return (
    <StaggerItem className="field-rule space-y-2">
      <FieldLabel htmlFor={id}>
        {label}
        {optional && <span className="text-cream-dim/45"> — optional</span>}
      </FieldLabel>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        className={inputClasses(Boolean(error))}
        {...props}
      />
      <FieldError>{error}</FieldError>
    </StaggerItem>
  );
}
