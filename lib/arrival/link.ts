/**
 * The outbound tap: what /arrive hands to the guest's own phone.
 *
 * No provider, no network, no database — a `sms:` and a `tel:` URI. This is
 * Level 1–3 of the reliability ladder (§30), and it is the whole of P0.
 * Deliberately client-safe: no "server-only", no secrets.
 *
 * Phone parsing/display comes from lib/phone.ts rather than being reimplemented
 * here (§37: no parallel architecture).
 */

import { normalizePhoneNumber } from "../phone";

/**
 * The club's public arrival line — the only number a guest ever sees (§18).
 *
 * Kept as a named fallback rather than env-only on purpose. §9's rule is not
 * to hard-code the number *throughout the application*, and its reason is
 * changeability; one named constant satisfies that. §30's rule is that
 * physical access must not depend on a stack of new things all working, and
 * an unset production env var is exactly that failure — a page that loads
 * perfectly with a dead button. RCC_ARRIVAL_PHONE overrides this when set.
 *
 * This is not a secret. It is printed on a lobby sign and dialled by strangers.
 */
export const FALLBACK_ARRIVAL_PHONE = "+17206238070";

/**
 * Resolve the arrival line. Server-side only in practice: RCC_ARRIVAL_PHONE
 * has no NEXT_PUBLIC_ prefix, so on the client it reads as undefined and this
 * returns the fallback. Call it in the page and pass the result down as a
 * prop — never call it from a client component.
 */
export function arrivalPhone(): string {
  return (
    normalizePhoneNumber(process.env.RCC_ARRIVAL_PHONE) ?? FALLBACK_ARRIVAL_PHONE
  );
}

/** "(720) 623-8070" — for the screen and the printed sign. */
export function formatArrivalPhone(e164: string): string {
  const m = e164.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164;
}

/**
 * Straight apostrophe, plain em dash. The guest's keyboard never types this,
 * but SMS transports mangle smart punctuation, and this same text is what an
 * inbound webhook would pattern-match on the way back (see ./inbound.ts).
 */
export const ARRIVAL_MESSAGE = "I'M HERE — DAY CAMP";

/**
 * `sms:` with a prefilled body.
 *
 * The `?&` is not a typo. Android wants `?body=`, older iOS wanted `&body=`,
 * and `?&body=` is the form both accept — the `?` opens the query for Android
 * and the stray `&` satisfies iOS. Verify on one iPhone and one Android
 * before doors; if a body fails to populate, this line is the only fix.
 */
export function smsHref(phone: string, body: string = ARRIVAL_MESSAGE): string {
  return `sms:${phone}?&body=${encodeURIComponent(body)}`;
}

/** The escape hatch. Texting fails, the guest calls (§10, §29). */
export function telHref(phone: string): string {
  return `tel:${phone}`;
}
