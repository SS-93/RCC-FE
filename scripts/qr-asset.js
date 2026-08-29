/**
 * Writes the lobby QR to docs/Assets/ as real files, and proves each one
 * decodes back to the URL it is supposed to encode.
 *
 *   npm run qr
 *
 * Two formats because they have different jobs:
 *   .svg — vector. Use this for anything printed. Scales to a banner with no
 *          softening, which matters: a blurred QR module is an unreadable QR.
 *   .png — 2048px raster, for Canva / Google Docs / a text message to whoever
 *          is making the sign.
 *
 * The QR encodes ONLY the URL (Arrival PRD §27), never the phone number, so
 * the arrival line can change without reprinting anything.
 */
const fs = require("node:fs");
const path = require("node:path");
const QRCode = require("qrcode");
const sharp = require("sharp");
const jsQR = require("jsqr").default ?? require("jsqr");

require("dotenv").config({ path: ".env.local" });

const URL_TARGET = process.env.RCC_ARRIVE_URL || "https://rinocrestclub.com/arrive";
const OUT = path.join(process.cwd(), "docs", "Assets");
const BASE = "rcc-arrival-qr";

// Forest on white. High contrast and a white quiet zone scan far more
// reliably than brand-colour-on-brand-colour under bad lobby lighting.
const OPTS = {
  errorCorrectionLevel: "H", // survives a scuff, a thumbprint, tape over a corner
  margin: 2,
  color: { dark: "#082D20", light: "#FFFFFF" },
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  const svg = await QRCode.toString(URL_TARGET, { ...OPTS, type: "svg", width: 1024 });
  fs.writeFileSync(path.join(OUT, `${BASE}.svg`), svg, "utf8");

  await QRCode.toFile(path.join(OUT, `${BASE}.png`), URL_TARGET, { ...OPTS, width: 2048 });

  console.log(`RCC // ARRIVAL QR\n\nencodes: ${URL_TARGET}\n`);

  // Decode every artifact we just wrote, at sizes a phone camera actually
  // resolves from across a lobby.
  let failed = false;
  for (const file of [`${BASE}.svg`, `${BASE}.png`]) {
    const buf = fs.readFileSync(path.join(OUT, file));
    for (const width of [1024, 400, 200, 140]) {
      const { data, info } = await sharp(buf)
        .resize(width, width, { fit: "contain", background: "#fff" })
        .flatten({ background: "#fff" })
        .raw()
        .ensureAlpha()
        .toBuffer({ resolveWithObject: true });
      const got = jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
      const ok = got === URL_TARGET;
      if (!ok) failed = true;
      console.log(`  ${file.padEnd(20)} ${String(width).padStart(4)}px  ${ok ? "OK" : `FAIL → ${got ?? "<no read>"}`}`);
    }
  }

  const stat = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1);
  console.log(`\nwrote docs/Assets/${BASE}.svg (${stat(`${BASE}.svg`)} KB)`);
  console.log(`wrote docs/Assets/${BASE}.png (${stat(`${BASE}.png`)} KB)`);

  if (failed) {
    console.error("\nAt least one artifact did not decode. Do not print it.");
    process.exit(1);
  }
  console.log("\nAll artifacts decode correctly.");
})();
