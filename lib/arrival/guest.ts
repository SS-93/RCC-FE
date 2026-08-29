/**
 * Carries the lobby-typed name from /arrive to the Join the Club form.
 *
 * sessionStorage rather than a `?name=` query param: both pages are the same
 * origin so it works either way, and this keeps a guest's name out of URLs,
 * referrer headers, server logs and analytics payloads. Session-scoped, so it
 * does not outlive the visit.
 *
 * Client-safe: no secrets, no "server-only".
 */

export const GUEST_NAME_KEY = "rcc-guest-name";

/**
 * Every access is guarded. Safari in Lockdown/private mode throws on
 * sessionStorage rather than returning null, and a guest standing in a lobby
 * must never hit a crash because of a nice-to-have prefill.
 */
export function rememberGuestName(name: string): void {
  try {
    const value = name.trim();
    if (value) window.sessionStorage.setItem(GUEST_NAME_KEY, value);
  } catch {
    // Storage unavailable — the prefill is optional, so this is not an error.
  }
}

export function readGuestName(): string {
  try {
    return window.sessionStorage.getItem(GUEST_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}
