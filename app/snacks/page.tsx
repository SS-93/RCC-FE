import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import {
  A_LA_CARTE,
  COMBOS,
  COMPLIMENTARY,
  GOLDEN_HOUR,
  price,
  type SnackItem,
} from "@/lib/snacks";
import { paymentHandle, paymentUrl } from "@/lib/payment";
import { AuroraBackdrop } from "@/components/rcc/aurora-backdrop";
import { Crest } from "@/components/rcc/crest";

/**
 * /snacks — the RCC Grill board.
 *
 * Static by design. No cart, no quantities, no totals: a guest at a grill
 * reads a price, taps OPEN CASH APP, and types the amount. Every piece of
 * state we could add is a thing that can be wrong while somebody waits for a
 * burger.
 *
 * The QR is generated at BUILD TIME from the payment URL rather than served
 * from public/. The pre-rendered artifacts in docs/Assets/ are git-ignored —
 * this repo is public and a QR is just an encoded string, so committing one
 * publishes a personal payment handle. Building the SVG from env keeps the
 * handle out of the repo while still working in production.
 *
 * See lib/payment.ts for why reading that env var is not as simple as it
 * looks (a `$cashtag` and an expanding env loader).
 */
export const metadata: Metadata = {
  title: "RCC GRILL // Day Camp",
  description: "Grab a plate. Stay awhile.",
  // Not indexable: an on-site board, and it carries a payment handle.
  robots: { index: false, follow: false },
};

export default async function SnacksPage() {
  const pay = paymentUrl();

  let qrSvg: string | null = null;
  if (pay) {
    qrSvg = await QRCode.toString(pay, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 1,
      width: 480,
      // Forest on cream: house palette, and enough contrast to scan in direct
      // daylight, which is where this gets used.
      color: { dark: "#082d20", light: "#e9d7b2" },
    });
  } else {
    console.warn(
      "[SNACKS] No usable RCC_PAYMENT_URL — the board renders a configuration warning instead of a payment path.",
    );
  }

  return (
    <>
      {/* `immediate` because this page has no opening sequence to wait on. */}
      <AuroraBackdrop immediate />

      <main className="relative mx-auto flex min-h-svh max-w-5xl flex-col px-6 py-7 sm:px-8 sm:py-10">
        <Link
          href="/"
          className="voice-operational group inline-flex items-center gap-2 self-start text-[0.58rem] text-cream-dim/55 transition-colors duration-500 hover:text-cream"
        >
          <span className="inline-block transition-transform duration-500 group-hover:-translate-x-1">
            &larr;
          </span>
          Back
        </Link>

        {/* --- Masthead -------------------------------------------------- */}
        <header className="mt-8 flex flex-col items-center text-center">
          <Crest className="w-12" size={96} priority />
          <h1 className="voice-ceremonial mt-4 text-[15vw] leading-none text-cream sm:text-6xl">
            RCC GRILL
          </h1>
          <p className="voice-operational mt-3 text-[0.6rem] text-gold">
            Day Camp // 001
          </p>
          <span className="mt-5 block h-px w-full max-w-40 bg-gradient-to-r from-transparent via-gold to-transparent" />
          <p className="voice-operational mt-5 text-[0.58rem] text-cream-dim/70">
            Grab a plate. Stay awhile.
          </p>
        </header>

        {/* --- Board left, payment right -------------------------------
            One column on a phone: at 390px two columns would put the total
            below the fold and halve the tap targets. The divider is the
            grid gap, so it only exists once the columns do. */}
        <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-0">
          <section className="md:pr-10">
            <Board title="À la Carte" items={A_LA_CARTE} />
            <Board title="Combos" items={COMBOS} />

            {/* The house punch: priced, and carrying its own non-alcoholic
                label so the board can never imply RCC is selling alcohol. */}
            <div className="mt-10 border border-gold/40 px-5 py-6 text-center">
              <p className="voice-operational text-[0.55rem] text-gold">
                From the Punch Bowl
              </p>
              <p className="voice-ceremonial mt-4 text-xl text-cream">
                {GOLDEN_HOUR.name}
              </p>
              <p className="voice-human mt-3 text-sm text-cream-dim">
                {GOLDEN_HOUR.detail}
              </p>
              <p className="font-operational mt-4 text-lg tracking-wide text-gold-light tabular-nums">
                {price(GOLDEN_HOUR.cents)}
                <span className="voice-operational ml-2 text-[0.55rem] text-cream-dim/70">
                  {GOLDEN_HOUR.unit}
                </span>
              </p>
              <p className="voice-operational mt-3 text-[0.5rem] text-sage">
                {GOLDEN_HOUR.note}
              </p>
            </div>

            {/* Complimentary sits apart from every priced row on purpose —
                nothing free is ever rendered beside a price. */}
            <div className="mt-6 border border-sage/30 px-5 py-5">
              <p className="voice-operational text-center text-[0.55rem] text-sage">
                On the House
              </p>
              {COMPLIMENTARY.map((item) => (
                <div key={item.id} className="mt-4 text-center">
                  <p className="voice-ceremonial text-lg text-cream">
                    {item.name}
                  </p>
                  <p className="voice-human mt-1 text-sm text-cream-dim">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* The thin gold rule: a left border on the second column, so it
              spans exactly the taller of the two and never orphans. */}
          <section className="md:border-l md:border-gold/30 md:pl-10">
            <Payment pay={pay} qrSvg={qrSvg} />
          </section>
        </div>

        <footer className="mt-auto flex items-center justify-between pt-12">
          <p className="voice-operational text-[0.55rem] text-cream-dim/45">
            RCC // Grill
          </p>
          <p className="voice-operational text-[0.55rem] text-cream-dim/45">
            08.29.26
          </p>
        </footer>
      </main>
    </>
  );
}

function Board({ title, items }: { title: string; items: SnackItem[] }) {
  return (
    <section className="mt-10 first:mt-0">
      <h2 className="voice-operational text-[0.55rem] text-sage">{title}</h2>
      <ul className="mt-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-baseline justify-between gap-4 border-b border-gold/20 py-4"
          >
            <span
              className={
                item.available
                  ? "voice-human text-lg text-cream"
                  : "voice-human text-lg text-cream-dim/40 line-through"
              }
            >
              {item.name}
            </span>
            {item.available ? (
              <span className="font-operational text-lg tracking-wide text-gold-light tabular-nums">
                {price(item.cents)}
              </span>
            ) : (
              <span className="voice-operational text-[0.55rem] text-mustard">
                Sold out
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Payment({ pay, qrSvg }: { pay: string | null; qrSvg: string | null }) {
  if (!pay) {
    // Loud on purpose. A silently missing payment path is a guest standing at
    // a grill with no way to pay.
    return (
      <div className="flex flex-col items-center">
        <p className="voice-operational text-[0.55rem] text-gold">Pay</p>
        <p
          role="alert"
          className="voice-operational mt-6 border border-mustard px-5 py-4 text-center text-[0.6rem] leading-loose text-mustard"
        >
          Payment link not configured.
          <br />
          Set RCC_PAYMENT_URL and redeploy.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center md:sticky md:top-10">
      <p className="voice-operational text-[0.55rem] text-gold">
        Pay with Cash App
      </p>

      {/* Primary. cash.app/$handle opens the app directly on a phone, which
          is the path that works when the guest is looking at the QR on the
          same device they would otherwise have to scan it with. */}
      <a
        href={pay}
        className="btn-ceremony voice-operational mt-6 flex min-h-16 w-full max-w-xs items-center justify-center bg-cream px-6 text-center text-sm text-forest transition-transform duration-500 active:scale-[0.985]"
      >
        Open Cash App
      </a>

      {/* Third path, for when the app is not installed and the QR cannot be
          scanned from the device displaying it: type the handle by hand. */}
      <p className="font-operational mt-5 text-base tracking-widest text-cream normal-case">
        {paymentHandle(pay)}
      </p>

      <p className="voice-operational mt-8 text-[0.55rem] text-cream-dim/60">
        Or scan from another device
      </p>

      {qrSvg && (
        <div
          className="mt-4 w-40 bg-cream p-3 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full sm:w-44"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
      )}

      <p className="voice-operational mt-8 max-w-[15rem] text-center text-[0.55rem] leading-loose text-cream">
        Send the price shown on the board.
      </p>
    </div>
  );
}
