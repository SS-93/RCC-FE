/**
 * Spec §9 — one phone utility, E.164 everywhere.
 *
 * Scoped to NANP (US/Canada) on purpose: this is a Denver rooftop event, and
 * a full libphonenumber dependency buys nothing tonight. Anything already in
 * +<country><digits> form is passed through, so an international guest still
 * works if they paste a complete number.
 */

/** Returns E.164 (`+13035551234`) or null if it can't be trusted. */
export function normalizePhoneNumber(input: string | null | undefined): string | null {
  if (!input) return null;

  const raw = input.trim();
  if (!raw) return null;

  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  // Already international and plausible — trust it.
  if (raw.startsWith("+")) {
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  // NANP: 10 digits, or 11 beginning with the country code.
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;

  return null;
}

/**
 * Spec §21 — mask in logs. Keeps enough to correlate a report with a row
 * without writing a full attendee number to a log aggregator.
 */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "unknown";
  if (phone.length <= 6) return "***";
  return `${phone.slice(0, 5)}***${phone.slice(-4)}`;
}

/** Operational display for the team SMS, where the runner needs to call back. */
export function displayPhone(phone: string | null | undefined): string {
  if (!phone) return "not provided";
  const m = phone.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : phone;
}
