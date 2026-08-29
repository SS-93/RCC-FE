import type { Metadata } from "next";
import QRCode from "qrcode";
import { arrivalPhone, formatArrivalPhone } from "@/lib/arrival/link";
import { Crest } from "@/components/rcc/crest";

/**
 * /arrive/sign — the printable lobby sign.
 *
 * Open it, Cmd+P, letter portrait. The print stylesheet in globals.css
 * flips the sheet to ink-on-white and drops the on-screen instructions.
 *
 * Two rules from the PRD are load-bearing here:
 *
 *   §27 — the QR encodes only the /arrive URL, never the phone number. The
 *         telephone provider can change without reprinting the sign.
 *   §29 — a physical sign must never contain only a QR code. The URL and
 *         the number are both printed in plain, readable text.
 */
export const metadata: Metadata = {
  title: "RCC // ARRIVAL — Lobby Sign",
  robots: { index: false, follow: false },
};

const ARRIVE_URL = process.env.RCC_ARRIVE_URL ?? "https://rinocrestclub.com/arrive";

export default async function SignPage() {
  const phone = arrivalPhone();

  // Dark modules on a pure white quiet zone: maximum scan reliability under
  // whatever lighting the lobby happens to have.
  const qr = await QRCode.toString(ARRIVE_URL, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    width: 720,
    color: { dark: "#082D20", light: "#FFFFFF" },
  });

  const displayUrl = ARRIVE_URL.replace(/^https?:\/\//, "");

  return (
    <div className="min-h-svh px-4 py-8">
      <p className="sign-noprint voice-operational mx-auto mb-8 max-w-md text-center text-[0.6rem] leading-loose text-cream-dim">
        Print this page &mdash; letter, portrait. Tape it at the lobby door and
        by the elevator. Test the scan from about six feet before you leave it.
      </p>

      <div className="sign-sheet mx-auto flex max-w-2xl flex-col items-center border border-gold/50 bg-cream px-10 py-12 text-forest">
        <Crest className="w-20" size={128} />

        <p className="voice-operational mt-6 text-[0.6rem] text-forest/70">
          Rhino Crest Club
        </p>

        <h1 className="voice-ceremonial mt-4 text-center text-6xl text-forest">
          DAY CAMP
        </h1>

        <span className="mt-6 h-px w-full max-w-sm bg-gold" />

        <p className="voice-operational mt-8 max-w-sm text-center text-xs leading-loose text-forest">
          The rooftop is escorted access.
          <br />
          Scan to let us know you&rsquo;ve arrived.
        </p>

        {/* The QR, on its own white panel */}
        <div
          className="sign-qr mt-8 w-full max-w-[19rem] bg-white p-4 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: qr }}
        />

        {/* §29 — never only a QR code. */}
        <p className="font-operational mt-6 text-2xl font-medium tracking-wide text-forest uppercase">
          {displayUrl}
        </p>

        <span className="mt-8 h-px w-full max-w-xs bg-gold/60" />

        <p className="voice-operational mt-6 text-[0.6rem] text-forest/70">
          Can&rsquo;t scan? Text or call
        </p>
        <p className="font-operational mt-2 text-3xl font-medium tracking-wider text-forest tabular-nums">
          {formatArrivalPhone(phone)}
        </p>

        <p className="voice-operational mt-10 text-[0.55rem] text-forest/50">
          RCC // Arrival &mdash; 08.29.26
        </p>
      </div>
    </div>
  );
}
