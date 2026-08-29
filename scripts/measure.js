const { chromium, devices } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const name of ["iPhone SE", "iPhone 14", "Pixel 7"]) {
    const ctx = await browser.newContext({ ...devices[name], reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3111/arrive", { waitUntil: "load" });
    await page.waitForTimeout(1200);
    const m = await page.evaluate(() => ({
      inner: window.innerHeight,
      scroll: document.documentElement.scrollHeight,
    }));
    const footer = await page.getByText(/RCC \/\/ Arrival/i).first().boundingBox();
    console.log(
      `${name.padEnd(11)} viewport=${m.inner} content=${m.scroll} overflow=${m.scroll - m.inner}px  footerBottom=${Math.round(footer.y + footer.height)}`
    );
    await ctx.close();
  }
  await browser.close();
})();
