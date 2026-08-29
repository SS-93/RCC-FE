/**
 * Writes RCC's QR codes to docs/Assets/ and proves each one decodes back to
 * the URL it is supposed to encode.
 *
 *   npm run qr
 *
 * Two formats per code, because they have different jobs:
 *   .svg — vector. Use for anything printed. Scales to a banner without
 *          softening, which matters: a blurred QR module is an unreadable QR.
 *   .png — 2048px raster, for Canva / Docs / texting to whoever prints it.
 *
 * The arrival QR encodes ONLY a URL (Arrival PRD §27), never the phone
 * number, so the arrival line can change without reprinting anything.
 */
const fs = require("node:fs");
const path = require("node:path");
const QRCode = require("qrcode");
const sharp = require("sharp");
const jsQR = require("jsqr").default ?? require("jsqr");

require("dotenv").config({ path: ".env.local" });

const OUT = path.join(process.cwd(), "docs", "Assets");

const TARGETS = [
  {
    file: "rcc-arrival-qr",
    label: "ARRIVAL — lobby door + elevator",
    url: process.env.RCC_ARRIVE_URL || "https://rinocrestclub.com/arrive",
  },
  {
    // On-site only. PRD §12 keeps pricing off the landing page; this is a
    // table card at the event, not a web page, so there's no conflict.
    //
    // No fallback on purpose. This repo is public, and a payment handle in
    // committed source — or in a committed QR, which is just an encoded
    // string — is an open invitation to impersonation and scam DMs. It comes
    // from .env.local (git-ignored) or it doesn't get generated. The output
    // files are git-ignored for the same reason.
    file: "rcc-snacks-qr",
    label: "SNACKS / CAMP PASS — on-site payment",
    // `\$` in .env.local: the escape is there because @next/env expands
    // .env values and would otherwise eat the $cashtag (see lib/payment.ts).
    // Plain dotenv does not expand, so it keeps the backslash — strip it here
    // or the QR encodes a URL nobody can pay.
    url: process.env.RCC_PAYMENT_URL?.replace(/\\\$/g, "$"),
    optional: true,
  },
];

// Forest on white. High contrast with a white quiet zone scans far more
// reliably than brand-colour-on-brand-colour under bad lobby lighting.
const OPTS = {
  errorCorrectionLevel: "H", // survives a scuff, a thumbprint, tape on a corner
  margin: 2,
  color: { dark: "#082D20", light: "#FFFFFF" },
};

/** Decode an artifact at sizes a phone camera actually resolves from. */
async function proves(file, expected) {
  const buf = fs.readFileSync(path.join(OUT, file));
  const results = [];
  for (const width of [1024, 400, 200, 140]) {
    const { data, info } = await sharp(buf)
      .resize(width, width, { fit: "contain", background: "#fff" })
      .flatten({ background: "#fff" })
      .raw()
      .ensureAlpha()
      .toBuffer({ resolveWithObject: true });
    const got = jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
    results.push({ width, ok: got === expected, got });
  }
  return results;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let failed = false;

  console.log("RCC // QR CODES\n");

  for (const t of TARGETS) {
    if (!t.url) {
      console.log(`${t.label}\n  skipped — set RCC_PAYMENT_URL in .env.local\n`);
      continue;
    }
    const svg = await QRCode.toString(t.url, { ...OPTS, type: "svg", width: 1024 });
    fs.writeFileSync(path.join(OUT, `${t.file}.svg`), svg, "utf8");
    await QRCode.toFile(path.join(OUT, `${t.file}.png`), t.url, { ...OPTS, width: 2048 });

    console.log(`${t.label}\n  encodes: ${t.url}`);
    for (const ext of ["svg", "png"]) {
      const name = `${t.file}.${ext}`;
      const kb = (fs.statSync(path.join(OUT, name)).size / 1024).toFixed(1);
      const checks = await proves(name, t.url);
      const bad = checks.filter((c) => !c.ok);
      if (bad.length) failed = true;
      console.log(
        `  ${name.padEnd(22)} ${String(kb).padStart(7)} KB  ` +
          (bad.length
            ? `FAIL @ ${bad.map((b) => b.width + "px").join(", ")} → ${bad[0].got ?? "<no read>"}`
            : `OK @ ${checks.map((c) => c.width + "px").join(", ")}`),
      );
    }
    console.log();
  }

  if (failed) {
    console.error("At least one artifact did not decode. Do not print it.");
    process.exit(1);
  }
  console.log("All artifacts decode correctly.");
})();
