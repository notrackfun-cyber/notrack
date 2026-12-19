import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const issues = [],
  stats = [];
const sizes = [
  [1440, 900],
  [390, 844],
  [1920, 1080],
  [2560, 1440],
  [1366, 768],
  [430, 932],
  [428, 926],
  [375, 812],
];
fs.mkdirSync("shots/journey", { recursive: true });
try {
  for (const [width, height] of sizes) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
    });
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") issues.push(m.text());
    });
    await page.goto("http://127.0.0.1:8137/");
    await page.waitForSelector("#world[data-level]");
    // Capture the assembled title during its hold phase.
    await page.waitForFunction(() => t % 5 > 2.4 && t % 5 < 3.7);
    const info = await page.evaluate(() => {
      const gl = document.querySelector("#world").getContext("webgl2");
      return gl.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    });
    console.log(width, height, info);
    async function go(n) {
      await page.evaluate(
        (n) =>
          window.scrollTo({
            top:
              centers[Math.floor(n)] +
              (n % 1) * (centers[Math.ceil(n)] - centers[Math.floor(n)]),
            behavior: "instant",
          }),
        n,
      );
      await page.waitForFunction((n) => Math.abs(journey.p - n) < 0.005, n, {
        timeout: 5000,
      });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
    }
    const full = width === 1440 || width === 390;
    for (const n of full
      ? [...Array.from({ length: 25 }, (_, i) => i / 2), 1.65, 1.8, 2.2, 2.35].sort((a,b) => a-b)
      : Array.from({ length: 13 }, (_, i) => i)) {
      await go(n);
      if (n === 1) await page.waitForTimeout(750);
      const measurements = await page.evaluate((n) => {
        const el = panels[n]?.querySelector(".copy");
        const r = el?.getBoundingClientRect();
        return [
          document.documentElement.scrollWidth,
          r && [r.x, r.y, r.right, r.bottom],
          document.querySelector(".hud").getClientRects()[0]?.top ?? innerHeight,
        ];
      }, n);
      if (measurements[0] > width)
        issues.push([width, n, "overflow", measurements]);
      const r = measurements[1];
      if (
        r &&
        (r[0] < -1 ||
          r[1] < 0 ||
          r[2] > width + 1 ||
          r[3] > measurements[2] + 1)
      )
        issues.push([width, n, "bounds", measurements]);
      if (full || [0, 5, 6, 12].includes(n))
        await page.screenshot({
          path: "shots/journey/" + width + "-" + n + ".jpg",
          quality: 90,
        });
      if ((full && [0, 3, 5, 6, 9, 12].includes(n)) || (!full && n === 6)) {
        const perf = await page.evaluate(
          () =>
            new Promise((resolve) => {
              let frames = 0,
                start = performance.now();
              function count(now) {
                frames++;
                if (now - start > 1200)
                  resolve([
                    +((frames * 1000) / (now - start)).toFixed(1),
                    document.querySelector("#world").dataset.level,
                  ]);
                else requestAnimationFrame(count);
              }
              requestAnimationFrame(count);
            }),
        );
        stats.push({ width, height, n, fps: perf[0], level: perf[1] });
      }
    }
    for (let n = 11; n >= 0; n--) await go(n);
    if (full) {
      await go(5);
      await page.click("#sign");
      await page.waitForSelector('.proof[data-state="valid"]');
      await page.click("#change");
      await page.waitForSelector('.proof[data-state="invalid"]');
      await page.click("#change");
      await page.waitForSelector('.proof[data-state="valid"]');
      await page.click("#receipt summary");
      assert.equal((await page.innerText("#bytes")).length,128);
      await page.waitForTimeout(500);
      await page.screenshot({path: 'shots/journey/' + width + '-proof.jpg'});
      await page.click("#receipt summary");
      await go(0);
      if (width === 390) await page.click("#menu");
      await page.click('#links a[href="#features"]');
      await page.waitForFunction(() => Math.abs(journey.p - 2) < 0.005);
      if (width === 1440) {
        await page.click('.scene-index button:has-text("Privacy")');
        await page.waitForFunction(() => Math.abs(journey.p - 5) < 0.005);
        await go(2);
      }
      const cards = page.locator(".tile");
      assert.equal(await cards.count(), 6);
      const urls = await cards.evaluateAll(links => links.map(a => a.href));
      await cards.first().click();
      await page.waitForURL(urls[0]);
      for (const url of urls) {
        const hash = new URL(url).hash;
        await page.locator('nav a[href="' + hash + '"]').click();
        await page.waitForURL(url);
        assert.equal(await page.locator(hash).count(), 1);
      }
      await page.locator('nav a[href="#start"]').click();
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({path: 'shots/journey/' + width + '-docs.jpg'});
    }
    console.log("verified", width, issues, stats.at(-1));
    fs.writeFileSync(
      "shots/journey/results.json",
      JSON.stringify({ info, stats, issues }, null, 2),
    );
    await page.close();
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
