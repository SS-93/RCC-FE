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
 * The club's payment destination, as a named constant.
 *
 * Same reasoning as FALLBACK_ARRIVAL_PHONE in lib/arrival/link.ts: an unset
 * production env var is a page that loads perfectly with a dead button, and
 * for something a guest uses while standing at a grill that is the failure
 * that matters. One named constant means the board works on any deploy.
 *
 * This is not a secret — it is a public payment handle, printed on a table
 * card and typed by strangers. RCC_PAYMENT_URL still overrides it, so the
 * destination can change without touching code.
 */
export const FALLBACK_PAYMENT_URL = "https://cash.app/$SesughSolomon";

/**
 * Returns the payment URL. Always a usable value.
 *
 * A set-but-mangled env var falls through to the constant rather than
 * disabling payment: the `$cashtag` expansion problem above is silent and
 * easy to reintroduce (`vercel env pull` rewrites .env.local unescaped), and
 * the right response to it is a working board, not a warning.
 */
export function paymentUrl(): string {
  const raw = process.env.RCC_PAYMENT_URL?.trim();
  if (!raw) return FALLBACK_PAYMENT_URL;

  // `\$` survives plain dotenv as a literal backslash; drop it.
  const normalised = raw.replace(/\\\$/g, "$");
  if (CASHTAG.test(normalised)) return normalised;

  console.warn(
    `[PAYMENT] RCC_PAYMENT_URL is set but not a valid cash.app URL (likely $cashtag expansion) — using ${FALLBACK_PAYMENT_URL}`,
  );
  return FALLBACK_PAYMENT_URL;
}

/** "$rhinocrest" — shown as text so payment is possible without the QR. */
export function paymentHandle(url: string): string {
  const tail = url.split("/").pop() ?? "";
  return decodeURIComponent(tail);
}
