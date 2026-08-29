/**
 * The RCC Cash App destination.
 *
 * ⚠️ Why this file exists at all — a Cash App URL contains a `$cashtag`, and
 * `$` is the one character an env loader will eat.
 *
 *   RCC_PAYMENT_URL=https://cash.app/$rhinocrest
 *
 * `@next/env` runs .env files through variable expansion, so `$rhinocrest` is
 * read as an undefined variable and dropped, yielding a perfectly valid,
 * completely wrong `https://cash.app/`. Plain `dotenv` (scripts/qr-asset.js)
 * does not expand, so the generated QR artifact was correct while the app was
 * broken — the two disagreed silently.
 *
 * Escaping as `\$` fixes the app and leaves a literal backslash in the
 * script's value, so neither form is safe on its own. Hence: normalise both
 * shapes here, and validate that a cashtag actually survived. A missing
 * handle must surface as "not configured" rather than as a live button that
 * takes a guest to a blank Cash App page.
 *
 * Only affects values loaded from .env files. Env vars set directly in the
 * Vercel dashboard are already in process.env and are not expanded.
 */

/** Cash App cashtags: letters, digits, hyphen/underscore, 1–20 chars. */
const CASHTAG = /^https:\/\/cash\.app\/%24[A-Za-z0-9_-]{1,20}$|^https:\/\/cash\.app\/\$[A-Za-z0-9_-]{1,20}$/;

/**
 * Returns the payment URL, or null when it is missing or was mangled.
 *
 * Never throws: a broken payment link must degrade to a visible message on
 * the board, not a 500 on a page somebody is holding at a grill.
 */
export function paymentUrl(): string | null {
  const raw = process.env.RCC_PAYMENT_URL?.trim();
  if (!raw) return null;

  // `\$` survives plain dotenv as a literal backslash; drop it.
  const normalised = raw.replace(/\\\$/g, "$");

  if (!CASHTAG.test(normalised)) return null;
  return normalised;
}

/** "$rhinocrest" — shown as text so payment is possible without the QR. */
export function paymentHandle(url: string): string {
  const tail = url.split("/").pop() ?? "";
  return decodeURIComponent(tail);
}
