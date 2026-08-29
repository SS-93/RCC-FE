"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import {
  ARRIVAL_MESSAGE,
  arrivalBody,
  formatArrivalPhone,
  smsHref,
  telHref,
} from "@/lib/arrival/link";
import { rememberGuestName } from "@/lib/arrival/guest";
import { track } from "@/lib/analytics";
import { ArrowButton } from "./arrow-nav";
import { Crest } from "./crest";

/**
 * RCC ARRIVAL — the lobby screen (Arrival PRD §5, §6, §8).
 *
 * Two taps, maximum: open the page, tap TEXT "I'M HERE". No typing, no
 * account, no auth, no install. The phone number arrives as a prop because
 * it is resolved from the environment on the server (app/arrive/page.tsx) —
 * this component never reads process.env.
 *
 * There is deliberately no automatic SMS acknowledgment in P0: the event
 * line is a TextNow number with no inbound API, so nothing can reply to the
 * guest programmatically. That "the system worked" beat (§15) therefore has
 * to happen here, on the page, the moment the guest hands off to Messages.
 * Note the copy below never claims we *received* anything — we can't know
 * that. It confirms the handoff and tells them what to do next.
 *
 * The name field is OPTIONAL and stays optional. It exists so the runner has
 * someone to ask for, but the original two-tap, zero-typing path has to
 * survive for a guest who is in a hurry or holding a drink — so an empty name
 * sends the original message unchanged.
 */
export function ArrivalScreen({ phone }: { phone: string }) {
  const [handedOff, setHandedOff] = useState(false);
  const [name, setName] = useState("");
  const nameId = useId();

  useEffect(() => {
    track("arrival_page_view");
  }, []);

  /** Greeting uses the name as typed; only the SMS body is uppercased. */
  const firstName = name.trim().split(/\s+/)[0] ?? "";

  return (
    <main className="relative flex min-h-svh flex-col justify-between px-6 py-7 sm:px-10 sm:py-10">
      {/* --- Back to the site -------------------------------------------
          A plain link to "/" rather than router.back(): most guests reach
          this page by scanning a lobby QR, so there is no history entry to
          go back to. */}
      <Link
        href="/"
        onClick={() => track("arrival_back_clicked")}
        className="voice-operational group absolute top-7 left-6 inline-flex items-center gap-2 text-[0.58rem] text-cream-dim/55 transition-colors duration-500 hover:text-cream sm:top-10 sm:left-10"
      >
        <span className="inline-block transition-transform duration-500 group-hover:-translate-x-1">
          &larr;
        </span>
        Back
      </Link>

      {/* --- Crest + event ------------------------------------------------ */}
      <header className="flex flex-col items-center pt-6">
        <div className="arrive-in" style={{ ["--arrive-delay" as string]: "0s" }}>
          <Crest className="w-14 sm:w-20" size={96} priority sweep sweepDelay="0.6s" />
        </div>

        <h1
          className="voice-ceremonial arrive-in mt-5 text-center text-[13vw] text-cream sm:text-6xl"
          style={{ ["--arrive-delay" as string]: "0.1s" }}
        >
          DAY CAMP
        </h1>

        <span
          className="arrive-in mt-4 block h-px w-full max-w-48 bg-gradient-to-r from-transparent via-gold to-transparent"
          style={{ ["--arrive-delay" as string]: "0.2s" }}
        />
      </header>

      {/* --- The operational middle --------------------------------------- */}
      <div className="flex flex-1 flex-col justify-center py-6">
        {handedOff ? (
          <HandedOff
            phone={phone}
            name={name}
            firstName={firstName}
            onRetry={() => setHandedOff(false)}
          />
        ) : (
          <Waiting />
        )}
      </div>

      {/* --- Actions ------------------------------------------------------ */}
      <div className="flex flex-col items-stretch gap-5">
        {!handedOff && (
          <div
            className="arrive-in field-rule space-y-2"
            style={{ ["--arrive-delay" as string]: "0.5s" }}
          >
            <label
              htmlFor={nameId}
              className="voice-operational block text-[0.55rem] text-sage"
            >
              Your name
              <span className="text-cream-dim/45"> — optional</span>
            </label>
            <input
              id={nameId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="done"
              maxLength={40}
              placeholder="So we know who to ask for"
              className="font-operational min-h-14 w-full border-0 border-b border-gold/35 bg-transparent px-0 py-2 text-base tracking-wide text-cream transition-colors duration-500 placeholder:text-cream-dim/35 focus:border-gold focus:outline-none"
            />
          </div>
        )}

        {!handedOff && (
          <a
            href={smsHref(phone, arrivalBody(name))}
            onClick={() => {
              rememberGuestName(name);
              track("arrival_text_clicked");
              setHandedOff(true);
            }}
            className="btn-ceremony voice-operational arrive-pulse arrive-in flex min-h-16 items-center justify-center bg-cream px-6 text-center text-sm text-forest transition-transform duration-500 active:scale-[0.985] sm:text-base"
            style={{ ["--arrive-delay" as string]: "0.55s" }}
          >
            Text &ldquo;I&rsquo;m Here&rdquo;
          </a>
        )}

        <div
          className="arrive-in flex flex-col items-center gap-3"
          style={{ ["--arrive-delay" as string]: "0.7s" }}
        >
          <p className="voice-operational text-[0.6rem] text-cream-dim/70">
            Having trouble?
          </p>

          {/* The number lives inside the button rather than on its own line:
              §29 wants it in plain readable text, and one element means it is
              on screen wherever the button is — no second thing to fit. */}
          <a
            href={telHref(phone)}
            onClick={() => track("arrival_call_clicked")}
            className="voice-operational flex min-h-16 w-full flex-col items-center justify-center gap-1 border border-gold/60 px-6 text-center text-cream transition-colors duration-500 active:border-gold"
          >
            <span className="text-[0.7rem]">Call RCC</span>
            <span className="font-operational text-sm tracking-widest text-cream-dim/70 tabular-nums normal-case">
              {formatArrivalPhone(phone)}
            </span>
          </a>
        </div>

        <footer className="flex items-center justify-between pt-1">
          <p className="voice-operational text-[0.55rem] text-cream-dim/45">
            RCC // Arrival
          </p>
          <p className="voice-operational text-[0.55rem] text-cream-dim/45">
            08.29.26
          </p>
        </footer>
      </div>
    </main>
  );
}

/** Before the tap (§6 copy). */
function Waiting() {
  return (
    <div className="text-center">
      <h2
        className="voice-ceremonial arrive-in text-[7.5vw] text-cream sm:text-4xl"
        style={{ ["--arrive-delay" as string]: "0.3s" }}
      >
        YOU&rsquo;RE IN THE RIGHT PLACE.
      </h2>

      <p
        className="voice-human arrive-in mt-4 text-lg text-cream-dim sm:text-xl"
        style={{ ["--arrive-delay" as string]: "0.4s" }}
      >
        We&rsquo;re upstairs.
      </p>

      <p
        className="voice-operational arrive-in mx-auto mt-4 max-w-[17rem] text-[0.62rem] leading-loose text-cream"
        style={{ ["--arrive-delay" as string]: "0.48s" }}
      >
        Let us know you&rsquo;ve arrived and we&rsquo;ll meet you at the
        elevator.
      </p>
    </div>
  );
}

/**
 * After the tap. The guest has been thrown out to Messages; this is what
 * they come back to.
 *
 * The retry path stays open because a `sms:` link can be refused silently —
 * an iPad without a SIM, a locked-down handset, a browser-in-app webview.
 *
 * This is also the one genuinely idle moment in the whole experience — the
 * guest is standing by an elevator with nothing to do — so it is where the
 * club ask lives. The name they just typed is carried over in sessionStorage,
 * so the form on the other end is one field, not five.
 */
function HandedOff({
  phone,
  name,
  firstName,
  onRetry,
}: {
  phone: string;
  name: string;
  firstName: string;
  onRetry: () => void;
}) {
  return (
    <div className="text-center" aria-live="polite">
      <p className="voice-operational text-[0.6rem] text-gold">Message ready</p>

      <h2 className="voice-ceremonial mt-5 text-3xl text-cream sm:text-4xl">
        SEND IT AND STAY PUT.
      </h2>

      <p className="voice-human mt-6 text-lg text-cream-dim">
        {firstName
          ? `We\u2019re coming down for you, ${firstName}.`
          : "Someone from RCC is coming down to meet you."}
      </p>

      <p className="voice-operational mx-auto mt-6 max-w-xs text-[0.65rem] leading-loose text-cream">
        Please remain near the lobby elevator.
      </p>

      <span className="mx-auto mt-8 block h-px w-full max-w-32 bg-gradient-to-r from-transparent via-gold/60 to-transparent" />

      {/* --- The waiting-room ask --------------------------------------- */}
      <div className="mx-auto mt-8 max-w-xs">
        <p className="voice-operational text-[0.55rem] text-gold">
          While you wait
        </p>
        <p className="voice-human mt-3 text-base leading-relaxed text-cream-dim">
          The next one won&rsquo;t be announced publicly.
        </p>
        <Link
          href="/#rsvp"
          onClick={() => track("arrival_join_clicked")}
          className="voice-operational group mt-5 inline-flex items-center gap-2 border-b border-gold/40 pb-1 text-[0.62rem] text-gold transition-all duration-700 hover:border-gold hover:tracking-[0.28em] hover:text-gold-light"
        >
          Join the club
          <span className="inline-block transition-transform duration-700 group-hover:translate-x-1">
            &rarr;
          </span>
        </Link>
        {name.trim() && (
          <p className="voice-operational mt-3 text-[0.5rem] text-cream-dim/45">
            We&rsquo;ll bring your name with you.
          </p>
        )}
      </div>

      {/* --- Back / retry ----------------------------------------------- */}
      <div className="mt-10 flex justify-center">
        <ArrowButton
          direction="back"
          onClick={onRetry}
          className="text-cream-dim/60 hover:text-cream-dim"
        >
          Messages didn&rsquo;t open &mdash; go back
        </ArrowButton>
      </div>

      {/* If the SMS app never opened, the guest can send it by hand. */}
      <p className="voice-operational mt-7 text-[0.55rem] leading-relaxed text-cream-dim/50">
        Or text &ldquo;{ARRIVAL_MESSAGE}&rdquo; to {formatArrivalPhone(phone)}
      </p>
    </div>
  );
}
