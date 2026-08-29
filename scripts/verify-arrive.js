const { chromium, devices } = require("playwright");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const fails = [];

  // Real iPhone 14 profile: correct viewport, DPR and touch.
  const ctx = await browser.newContext({
    ...devices["iPhone 14"],
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));

  await page.goto("http://localhost:3111/arrive", { waitUntil: "load" });
  await page.waitForTimeout(1400);

  // --- The two CTAs -------------------------------------------------------
  const smsLink = page.getByRole("link", { name: /text .*i.?m here/i });
  const callLink = page.getByRole("link", { name: /call rcc/i });

  const smsHref = await smsLink.getAttribute("href");
  const telHref = await callLink.getAttribute("href");
  console.log("SMS href :", smsHref);
  console.log("TEL href :", telHref);

  if (!/^sms:\+17206238070\?&body=/.test(smsHref || "")) fails.push("SMS href malformed: " + smsHref);
  if (telHref !== "tel:+17206238070") fails.push("TEL href malformed: " + telHref);

  const decoded = decodeURIComponent((smsHref || "").split("body=")[1] || "");
  console.log("SMS body :", JSON.stringify(decoded));
  if (decoded !== "I'M HERE — DAY CAMP") fails.push("SMS body wrong: " + decoded);

  // --- Touch targets (PRD §8: large targets) ------------------------------
  for (const [name, loc] of [["TEXT", smsLink], ["CALL", callLink]]) {
    const box = await loc.boundingBox();
    console.log(`${name} target: ${Math.round(box.width)}x${Math.round(box.height)}`);
    if (box.height < 44) fails.push(`${name} target too short: ${box.height}`);
  }

  // --- No horizontal scroll (§8) ------------------------------------------
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  console.log("h-overflow:", overflow, "px");
  if (overflow > 1) fails.push("horizontal scroll: " + overflow + "px");

  // --- CTA visible without scrolling (§4: two taps) -----------------------
  const inView = await smsLink.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  });
  console.log("SMS CTA above the fold:", inView);
  if (!inView) fails.push("primary CTA not visible without scrolling");

  // --- Plain-text number is present and dialable (§29) --------------------
  const plain = await page.getByText("(720) 623-8070").first().isVisible();
  console.log("plain number visible:", plain);
  if (!plain) fails.push("plain-text number missing");

  await page.screenshot({ path: "/tmp/arrive-before.png" });

  // --- Post-tap acknowledgment -------------------------------------------
  // Grab the handle first: stripping href changes the element's ARIA role,
  // so a role-based locator stops resolving after the attribute is removed.
  const smsEl = await smsLink.elementHandle();
  await smsEl.evaluate((el) => el.removeAttribute("href"));
  await smsEl.click();
  await page.waitForTimeout(900);
  const ackShown = await page.getByText(/SEND IT AND STAY PUT/i).isVisible();
  console.log("post-tap ack shown:", ackShown);
  if (!ackShown) fails.push("post-tap acknowledgment did not render");
  await page.screenshot({ path: "/tmp/arrive-after.png" });

  // --- The printable sign -------------------------------------------------
  const sign = await ctx.newPage();
  await sign.goto("http://localhost:3111/arrive/sign", { waitUntil: "load" });
  await sign.waitForTimeout(800);
  const qrCount = await sign.locator(".sign-qr svg").count();
  const urlText = await sign.getByText("rinocrestclub.com/arrive").first().isVisible();
  console.log("sign QR svg count:", qrCount, "| URL printed:", urlText);
  if (qrCount !== 1) fails.push("sign QR missing");
  if (!urlText) fails.push("sign URL text missing (PRD §29)");
  await sign.screenshot({ path: "/tmp/sign.png", fullPage: true });

  console.log("\nconsole errors:", errors.length ? errors : "none");
  console.log(fails.length ? "\nFAILURES:\n- " + fails.join("\n- ") : "\nALL CHECKS PASSED");
  await browser.close();
  process.exit(fails.length ? 1 : 0);
})();
