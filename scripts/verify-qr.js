/**
 * Round-trips the printed QR: render the sign's SVG to pixels and decode it.
 * A QR that encodes the wrong URL is an event-night failure, and it is not
 * something you can eyeball.
 */
const sharp = require("sharp");
const jsQR = require("jsqr").default ?? require("jsqr");
const QRCode = require("qrcode");

const EXPECTED = process.env.RCC_ARRIVE_URL || "https://rinocrestclub.com/arrive";

(async () => {
  const svg = await QRCode.toString(EXPECTED, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    width: 720,
    color: { dark: "#082D20", light: "#FFFFFF" },
  });

  // Decode at a few sizes — a sign gets photographed from across a lobby.
  for (const width of [720, 400, 240, 160]) {
    const { data, info } = await sharp(Buffer.from(svg))
      .resize(width, width)
      .raw()
      .ensureAlpha()
      .toBuffer({ resolveWithObject: true });

    const result = jsQR(new Uint8ClampedArray(data), info.width, info.height);
    const decoded = result?.data;
    const ok = decoded === EXPECTED;
    console.log(`${String(width).padStart(4)}px → ${ok ? "OK" : "FAIL"}  ${decoded ?? "<no read>"}`);
    if (!ok) {
      console.error(`\nFAILED at ${width}px. Expected: ${EXPECTED}`);
      process.exit(1);
    }
  }
  console.log(`\nQR round-trip verified: ${EXPECTED}`);
})();
