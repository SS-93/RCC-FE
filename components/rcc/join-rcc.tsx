"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowButton } from "./arrow-nav";
import { CampButton } from "./primitives";
import { DrawRule } from "./motion";

type State =
  | { kind: "closed" }
  | { kind: "open" }
  | { kind: "sending" }
  | { kind: "done" }
  | { kind: "error"; message: string; field?: string };

/**
 * The secret door. Ethos §01: "the viewer feels they have discovered an
 * entrance into something" — so this is deliberately quiet. A single gold
 * diamond at the very foot of the page, which only names itself on hover.
 *
 * Distinct from the Day Camp RSVP: this is standing interest in the club.
 */
export function JoinRcc() {
  const [state, setState] = useState<State>({ kind: "closed" });
  const formId = useId();

  const errorFor = (field: string) =>
    state.kind === "error" && state.field === field ? state.message : undefined;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setState({ kind: "sending" });

    try {
      const response = await fetch("/api/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          note: data.get("note"),
        }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setState({
          kind: "error",
          message: payload.error ?? "Something went wrong.",
          field: payload.field,
        });
        return;
      }

      setState({ kind: "done" });
    } catch {
      setState({ kind: "error", message: "Couldn't reach the club." });
    }
  }

  return (
    <section className="relative overflow-hidden px-6 pb-20 sm:px-10">
      <div className="mx-auto max-w-md">
        <AnimatePresence mode="wait">
          {/* --- The closed door ------------------------------------- */}
          {state.kind === "closed" && (
            <motion.div
              key="closed"
              className="flex justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            >
              <button
                type="button"
                onClick={() => setState({ kind: "open" })}
                aria-label="Join Rhino Crest Club"
                className="group flex flex-col items-center gap-3 py-4 focus-visible:outline-none"
              >
                {/* The mark: always there, never advertised */}
                <span className="text-[0.6rem] leading-none text-gold/45 transition-all duration-700 group-hover:text-gold group-focus-visible:text-gold">
                  ◆
                </span>
                <span className="voice-operational text-[0.5rem] text-cream/0 transition-colors duration-700 group-hover:text-cream/55 group-focus-visible:text-cream/55">
                  Join RCC
                </span>
              </button>
            </motion.div>
          )}

          {/* --- Opened ---------------------------------------------- */}
          {(state.kind === "open" ||
            state.kind === "sending" ||
            state.kind === "error") && (
            <motion.div
              key="open"
              initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="frame-double p-7"
            >
              <p className="voice-operational text-center text-[0.55rem] text-gold">
                Membership // Sur Invitation
              </p>
              <p className="voice-ceremonial mt-4 text-center text-2xl text-cream">
                JOIN RCC
              </p>
              <DrawRule className="mx-auto mt-5 max-w-24" />
              <p className="voice-human mt-5 text-center text-base text-cream-dim">
                Not for Day Camp. For what comes after.
              </p>

              <form onSubmit={onSubmit} className="mt-8 space-y-6" noValidate>
                <Field
                  id={`${formId}-name`}
                  name="name"
                  label="Name"
                  autoComplete="name"
                  error={errorFor("name")}
                />
                <Field
                  id={`${formId}-email`}
                  name="email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  error={errorFor("email")}
                />
                <Field
                  id={`${formId}-note`}
                  name="note"
                  label="What do you make?"
                  optional
                  error={errorFor("note")}
                />

                {state.kind === "error" && !state.field && (
                  <p
                    role="alert"
                    className="voice-operational text-[0.6rem] text-mustard"
                  >
                    {state.message}
                  </p>
                )}

                <CampButton
                  type="submit"
                  disabled={state.kind === "sending"}
                  className="w-full"
                >
                  {state.kind === "sending" ? "Sending…" : "Request an invitation"}
                </CampButton>
              </form>

              <div className="mt-6 flex justify-center">
                <ArrowButton
                  direction="back"
                  onClick={() => setState({ kind: "closed" })}
                  className="border-b-0 text-cream-dim/50 hover:text-cream-dim"
                >
                  Never mind
                </ArrowButton>
              </div>
            </motion.div>
          )}

          {/* --- Noted ----------------------------------------------- */}
          {state.kind === "done" && (
            <motion.div
              key="done"
              className="text-center"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="voice-ceremonial text-3xl text-cream sm:text-4xl">
                NOTED.
              </p>
              <DrawRule className="mx-auto mt-6 max-w-24" />
              <p className="voice-human mt-6 text-base text-cream-dim">
                The club will find you.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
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
    <div className="field-rule space-y-2">
      <label
        htmlFor={id}
        className="voice-operational block text-[0.52rem] text-sage"
      >
        {label}
        {optional && <span className="text-cream-dim/45"> — optional</span>}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        className={`font-operational w-full border-0 border-b bg-transparent px-0 py-2 text-base tracking-wide text-cream transition-colors duration-500 placeholder:text-cream-dim/40 focus:outline-none ${
          error ? "border-mustard" : "border-gold/35 focus:border-gold"
        }`}
        {...props}
      />
      {error && (
        <p role="alert" className="voice-operational text-[0.52rem] text-mustard">
          {error}
        </p>
      )}
    </div>
  );
}
