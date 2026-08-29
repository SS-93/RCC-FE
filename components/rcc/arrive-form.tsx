"use client";

import { useState } from "react";
import { CampButton, Eyebrow, Rule } from "./primitives";

/**
 * Lobby arrival. Scan → (optionally) name → ARRIVED.
 *
 * Designed for someone standing in a badly lit lobby holding a drink: one
 * primary action, thumb-height, and a visible fallback phone number if
 * anything at all goes wrong (§31 — the physical protocol must survive a
 * backend outage).
 */

type Phase = "idle" | "sending" | "done" | "error";

export function ArriveForm({ callNumber }: { callNumber?: string }) {
  const [name, setName] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");

  // One token per page load. A double-tap or an offline retry replays the
  // same value, so the server collapses it instead of paging a second runner.
  const [requestId] = useState(() => crypto.randomUUID());

  async function announce() {
    if (phase === "sending" || phase === "done") return;
    setPhase("sending");

    try {
      const response = await fetch("/api/arrival", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, name }),
      });
      const data = await response.json();

      if (!response.ok || !data.ok) {
        setPhase("error");
        setMessage(data.error ?? "Something went wrong on our end.");
        return;
      }
      setPhase("done");
    } catch {
      setPhase("error");
      setMessage("No connection. Use the number below and we'll come find you.");
    }
  }

  if (phase === "done") {
    return (
      <div className="space-y-6 text-center">
        <Rule label="ARRIVED" />
        <h1 className="voice-ceremonial text-4xl text-cream sm:text-5xl">
          YOU&rsquo;RE IN THE RIGHT PLACE.
        </h1>
        <p className="voice-human mx-auto max-w-sm text-lg text-cream-dim">
          A member of the RCC team is coming to meet you at the elevator.
          Please hang tight.
        </p>
        {callNumber && (
          <Eyebrow className="pt-4">
            STILL WAITING? CALL{" "}
            <a href={`tel:${callNumber}`} className="text-gold underline">
              RCC
            </a>
          </Eyebrow>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3 text-center">
        <Eyebrow>RCC // ARRIVAL</Eyebrow>
        <h1 className="voice-ceremonial text-4xl text-cream sm:text-5xl">
          WELCOME TO DAY CAMP
        </h1>
        <p className="voice-human text-lg text-cream-dim">
          Let us know you&rsquo;re here and we&rsquo;ll come escort you up.
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="arrival-name"
          className="voice-operational block text-[0.6rem] text-sage"
        >
          YOUR NAME <span className="text-cream-dim">(OPTIONAL)</span>
        </label>
        <input
          id="arrival-name"
          type="text"
          autoComplete="name"
          enterKeyHint="go"
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && announce()}
          placeholder="So we know who to look for"
          className="w-full border border-gold/40 bg-forest-deep/60 px-4 py-4 font-operational text-lg tracking-wide text-cream placeholder:text-cream-dim/45 focus:border-gold focus:outline-none"
        />
      </div>

      <CampButton
        onClick={announce}
        disabled={phase === "sending"}
        className="w-full py-6 text-sm"
      >
        {phase === "sending" ? "TELLING THE TEAM…" : "I'M HERE"}
      </CampButton>

      {phase === "error" && (
        <div className="space-y-3 border border-gold/30 bg-forest-deep/60 p-4 text-center">
          <p className="voice-human text-cream">{message}</p>
          {callNumber && (
            <a
              href={`tel:${callNumber}`}
              className="voice-operational inline-block text-xs text-gold underline"
            >
              CALL RCC
            </a>
          )}
        </div>
      )}
    </div>
  );
}
