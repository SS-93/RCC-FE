/**
 * Inbound SMS recognition (Arrival PRD §14).
 *
 * NOT WIRED. Nothing calls this yet, and nothing can: the event line is a
 * TextNow number with no API and no webhook (see docs/ARRIVAL-BACKEND.md).
 * It lives here because §14 specifies the behaviour and it is pure and
 * testable, so the webhook that eventually lands has one obvious thing to
 * call rather than inventing its own matching.
 */

/** Uppercase, straighten apostrophes, drop punctuation, collapse whitespace. */
export function normalizeMessage(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[^A-Z0-9' ]+/g, " ")
    .replace(/'/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Phrases that mean "I am downstairs". Not an NLP system, on purpose — a
 * guest who types something unexpected should reach a human, not a parser.
 */
const ARRIVAL_PHRASES = [
  "IM HERE",
  "I AM HERE",
  "HERE",
  "DAY CAMP",
  "ARRIVED",
  "DOWNSTAIRS",
  "OUTSIDE",
  "LOBBY",
];

export function isArrivalMessage(raw: string): boolean {
  const text = normalizeMessage(raw);
  if (!text) return false;
  return ARRIVAL_PHRASES.some((phrase) => text.includes(phrase));
}
