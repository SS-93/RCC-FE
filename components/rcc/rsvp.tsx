"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { readGuestName } from "@/lib/arrival/guest";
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
 * Membership capture — reframed from the original PRD §6 RSVP.
 *
 * Day Camp ticketing moved to Eventbrite, so this form is no longer the door
 * list and no longer gates admission. Its job now is standing interest: hear
 * about what the club does next. Hence "YOU'RE ON THE LIST." rather than the
 * old "REQUEST RECEIVED.", no guest count, and no capacity language.
 *
 * Still POSTs /api/rsvp into the `rsvps` table — the discipline and mobile
 * capture is worth keeping, and the endpoint contract is unchanged. The
 * separate ◆ Join RCC panel at the foot of the page is a different thing
 * writing to `members`; see join-rcc.tsx.
 *
 * The form → confirmation handoff is a crossfade, so the state change feels
 * like a stamp landing rather than a page swap.
 */
export function Rsvp() {
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const formId = useId();

  /**
   * Carried over from /arrive when the guest typed a name in the lobby, so
   * the ask here is one field instead of two.
   *
   * Read in an effect rather than a lazy useState initialiser: sessionStorage
   * does not exist during SSR, so initialising from it would make the first
   * client render disagree with the server HTML and blow up hydration. The
   * field is controlled so it can still fill in after mount — a defaultValue
   * would be ignored by then.
   */
  const [name, setName] = useState("");
  const [carriedOver, setCarriedOver] = useState(false);

  useEffect(() => {
    const remembered = readGuestName();
    if (remembered) {
      setName(remembered);
      setCarriedOver(true);
    }
  }, []);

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
          // No guest-count field any more; the route defaults it to 1.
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
            <Eyebrow className="text-gold">Le Cercle // Membership</Eyebrow>

            {/* The confirmation lands like a stamp */}
            <motion.h2
              className="voice-ceremonial mt-6 text-[13vw] text-cream sm:text-5xl"
              initial={{ opacity: 0, scale: 1.14, letterSpacing: "0.06em" }}
              animate={{ opacity: 1, scale: 1, letterSpacing: "-0.02em" }}
              transition={{ delay: 0.2, duration: 1, ease: [0.22, 1, 0.36, 1] }}
            >
              {result.duplicate ? "ALREADY IN." : "YOU\u2019RE ON THE LIST."}
            </motion.h2>

            <DrawRule className="mx-auto mt-8 max-w-40" delay={0.7} />

            <Reveal delay={0.9}>
              <p className="voice-human mt-8 text-lg text-cream-dim">
                We&rsquo;ll be in touch about what&rsquo;s next.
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
                <Eyebrow className="text-gold">Le Cercle // Membership</Eyebrow>
              </Reveal>

              <h2 className="voice-ceremonial mt-5 text-[13vw] text-cream sm:text-5xl">
                <RevealWords text="JOIN THE CLUB" delay={0.2} stagger={0.14} />
              </h2>

              <Reveal delay={0.6}>
                <p className="voice-operational mt-5 text-[0.6rem] leading-relaxed text-cream-dim">
                  Creatives only · Hear about what&rsquo;s next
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  note={carriedOver ? "Carried over from the lobby" : undefined}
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

                {/* Guest count came out with the RSVP framing — this is a
                    mailing list, not a door list. The API defaults
                    guestCount to 1 when it is absent, so the contract and
                    the guest_count CHECK constraint are both still met. */}
                <StaggerItem className="field-rule space-y-2">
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
                  {sending ? "Sending…" : "Join the Club"}
                </CampButton>
                <p className="voice-operational mt-5 text-center text-[0.55rem] leading-relaxed text-cream-dim/60">
                  Day Camp tickets are on Eventbrite.
                  <br />
                  This is the list for everything after.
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
  note,
  ...props
}: React.ComponentProps<"input"> & {
  id: string;
  name: string;
  label: string;
  optional?: boolean;
  error?: string;
  /** Quiet annotation under the label — e.g. a value we filled in for them. */
  note?: string;
}) {
  return (
    <StaggerItem className="field-rule space-y-2">
      <FieldLabel htmlFor={id}>
        {label}
        {optional && <span className="text-cream-dim/45"> — optional</span>}
        {note && <span className="text-gold/70"> — {note}</span>}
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
