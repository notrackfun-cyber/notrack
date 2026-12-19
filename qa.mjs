import { chromium } from "playwright";
import assert from "node:assert/strict";
for (const fallback of [true, false]) {
  const browser = await chromium.launch({
    args: [fallback ? "--disable-webgl" : "--enable-unsafe-swiftshader"],
  });
  try {
    const errors = [];
    const page = await browser.newPage({
      reducedMotion: fallback ? "reduce" : "no-preference",
      viewport: { width: 1366, height: 768 },
    });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("http://127.0.0.1:8137/");
    await page.waitForFunction(
      () => typeof journey !== "undefined" && !journey.dirty,
    );
    async function go(n) {
      await page.evaluate(
        (n) => window.scrollTo({ top: centers[n], behavior: "instant" }),
        n,
      );
      await page.waitForFunction((n) => Math.abs(journey.p - n) < 0.005, n);
    }
    assert.equal(await page.evaluate(() => typeof audio), "undefined");
    assert.equal(await page.locator("#quality, #motion, #sound").count(), 0);
    await go(5);
    assert.equal(await page.locator("#gateway").count(), 0);
    for (const [i, btn] of (
      await page.locator(".node button").all()
    ).entries()) {
      await go(7 + i);
      await btn.click();
      assert.equal(await btn.getAttribute("aria-expanded"), "true");
      await btn.click();
    }
    await go(10);
    for (const q of await page.locator("#faq summary").all()) {
      await q.click();
      await page.waitForFunction(
        () => !document.querySelector("[data-animating]"),
      );
      assert.equal(await page.locator("#faq details[open]").count(), 1);
      await q.click();
      await page.waitForFunction(
        () => !document.querySelector("[data-animating]"),
      );
      assert.equal(await page.locator("#faq details[open]").count(), 0);
    }
    console.log("FAQ and roadmap passed");
    await go(12);
    await page.click("#return");
    await page.waitForFunction(() => scrollY === 0 && !journey.loop);
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      await page.waitForTimeout(300);
      for (const link of await page.locator('a[href^="#"]').all()) {
        const fromFooter = await link.evaluate((el) => !!el.closest("footer"));
        await go(fromFooter ? 12 : 0);
        if (width === 390 && (await link.evaluate((el) => !!el.closest("nav"))))
          await page.click("#menu");
        if (!(await link.isVisible())) continue;
        const target = await link.getAttribute("href");
        await link.click();
        await page.waitForFunction(
          (hash) =>
            location.hash === hash &&
            Math.abs(document.querySelector(hash).getBoundingClientRect().top) <
              2,
          target,
        );
      }
    }
    if (!fallback) {
      const phone = await browser.newPage({
        viewport: { width: 430, height: 932 },
        deviceScaleFactor: 3,
        hasTouch: true,
        isMobile: true,
      });
      phone.on("pageerror", (e) => errors.push(e.message));
      phone.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await phone.goto("http://127.0.0.1:8137/");
      await phone.waitForSelector("#world[data-level]");
      await phone.tap("#menu");
      await phone.tap('#links a[href="#faq"]');
      await phone.waitForFunction(() => Math.abs(journey.p - 10) < 0.015);
      await phone.locator("#faq summary").first().tap();
      await phone.waitForSelector("details[open]");
      await phone.evaluate(() =>
        scrollTo({ top: centers[5], behavior: "instant" }),
      );
      assert.ok(await phone.isVisible("#privacy"));
      await phone.evaluate(() =>
        scrollTo({ top: centers[5], behavior: "instant" }),
      );
      await phone.touchscreen.tap(205, 204);
      await phone.screenshot({
        path: "shots/journey/phone-3x.jpg",
        scale: "css",
      });
      assert.equal(
        await phone.evaluate(() => document.documentElement.scrollWidth),
        430,
      );
      console.log("Touch and 3x scale passed");
    }
    assert.deepEqual(errors, []);
    console.log("Navigation passed, no console errors");
  } finally {
    await browser.close();
  }
}
