"use client";

import { useEffect, useState } from "react";
import {
  ARRIVAL_MESSAGE,
  formatArrivalPhone,
  smsHref,
  telHref,
} from "@/lib/arrival/link";
import { track } from "@/lib/analytics";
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
 */
export function ArrivalScreen({ phone }: { phone: string }) {
  const [handedOff, setHandedOff] = useState(false);

  useEffect(() => {
    track("arrival_page_view");
  }, []);

  return (
    <main className="relative flex min-h-svh flex-col justify-between px-6 py-7 sm:px-10 sm:py-10">
      {/* --- Crest + event ------------------------------------------------ */}
      <header className="flex flex-col items-center">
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
          <HandedOff phone={phone} onRetry={() => setHandedOff(false)} />
        ) : (
          <Waiting />
        )}
      </div>

      {/* --- Actions ------------------------------------------------------ */}
      <div className="flex flex-col items-stretch gap-5">
        {!handedOff && (
          <a
            href={smsHref(phone)}
            onClick={() => {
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
 */
function HandedOff({ phone, onRetry }: { phone: string; onRetry: () => void }) {
  return (
    <div className="text-center" aria-live="polite">
      <p className="voice-operational text-[0.6rem] text-gold">
        Message ready
      </p>

      <h2 className="voice-ceremonial mt-5 text-3xl text-cream sm:text-4xl">
        SEND IT AND STAY PUT.
      </h2>

      <p className="voice-human mt-6 text-lg text-cream-dim">
        Someone from RCC is coming down to meet you.
      </p>

      <p className="voice-operational mx-auto mt-6 max-w-xs text-[0.65rem] leading-loose text-cream">
        Please remain near the lobby elevator.
      </p>

      <span className="mx-auto mt-8 block h-px w-full max-w-32 bg-gradient-to-r from-transparent via-gold/60 to-transparent" />

      <button
        type="button"
        onClick={onRetry}
        className="voice-operational mt-8 min-h-12 border-b border-gold/40 px-2 pb-1 text-[0.62rem] text-gold transition-colors duration-500 active:text-gold-light"
      >
        Messages didn&rsquo;t open &mdash; try again
      </button>

      {/* If the SMS app never opened, the guest can send it by hand. */}
      <p className="voice-operational mt-7 text-[0.55rem] leading-relaxed text-cream-dim/50">
        Or text &ldquo;{ARRIVAL_MESSAGE}&rdquo; to{" "}
        {formatArrivalPhone(phone)}
      </p>
    </div>
  );
}
