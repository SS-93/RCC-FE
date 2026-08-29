const { chromium } = require("playwright");

const URL = process.env.URL || "http://localhost:3000";

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });

  for (const s of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1440, height: 900 },
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      deviceScaleFactor: 2,
      // Headless Chrome reports "reduce" by default, which short-circuits
      // every motion primitive and hides the whole opening sequence.
      reducedMotion: "no-preference",
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });

    // Fresh profile each run, so we always get the full first-visit intro.
    await page.goto(URL, { waitUntil: "domcontentloaded" });
    const t0 = Date.now();

    // Sample the ceremony on its actual beats.
    for (const beat of [900, 2000, 3600, 5200, 6400]) {
      const wait = beat - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
      await page.screenshot({ path: `/tmp/rcc-${s.name}-t${beat}.png`, caret: "initial" });
    }

    await page.waitForTimeout(2200);
    await page.screenshot({ path: `/tmp/rcc-${s.name}-hero.png`, caret: "initial" });

    // Verify the three type voices actually resolved to their webfonts.
    const fonts = await page.evaluate(() => {
      const pick = (sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).fontFamily : "(not found)";
      };
      return {
        ceremonial: pick("h1"),
        operational: pick(".text-operational"),
        human: pick(".text-human"),
        loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
      };
    });
    console.log(`\n[${s.name}] fonts:`);
    console.log("  ceremonial :", fonts.ceremonial);
    console.log("  operational:", fonts.operational);
    console.log("  human      :", fonts.human);
    console.log("  loaded     :", [...new Set(fonts.loaded)].join(", ") || "(none)");

    // Scroll the whole page so every whileInView section fires, then capture.
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.75;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 420));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 600));
    });
    await page.screenshot({ path: `/tmp/rcc-${s.name}-full.png`, fullPage: true, caret: "initial" });

    const real = errors.filter((e) => !e.includes("chrome-extension://"));
    for (const e of real) {
      if (e.includes("hydrated")) {
        console.log("  HYDRATION DIFF:");
        e.split("\n")
          .filter((l) => /^\s*[+-]\s/.test(l))
          .slice(0, 14)
          .forEach((l) => console.log("    " + l.trim().slice(0, 150)));
      } else {
        console.log("  error      :", e.slice(0, 160));
      }
    }
    if (!real.length) console.log("  errors     : none");
    await ctx.close();
  }

  await browser.close();
  console.log("\ndone");
})();
