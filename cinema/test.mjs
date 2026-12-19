import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("shots/trailer", { recursive: true });
const browser = await chromium.launch({
  executablePath: "/opt/google/chrome/google-chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [768, 1024],
    [320, 700],
    [844, 390],
    [1920, 1080],
  ]) {
    const mobile = width < 600 || height < 500;
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: 1,
    });
    page.setDefaultTimeout(7500);
    const errors = [],
      requests = [];
    page.on("request", (r) => requests.push(r.url()));
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const shot = async (name) =>
      page.screenshot({
        path: "shots/trailer/" + width + "-" + name + ".jpg",
        quality: 91,
      });
    const click = (id) => (mobile ? page.tap(id) : page.click(id));
    await page.goto("http://127.0.0.1:8137/");
    if (width <= 760) await click("#menu");
    await shot("nav");
    assert.equal(
      requests.some((path) => path.includes("/trailer/")),
      false,
    );
    await click(".film-link");
    await page.waitForSelector("#play");
    await page.waitForTimeout(1550);
    await shot("cover");
    assert.equal(
      requests.some((path) => path.includes(".mp4")),
      false,
    );
    console.log(width, "cover", errors);
    if ([1440, 390, 844].includes(width)) {
      await click("#play");
      await page.waitForFunction(
        () => document.querySelector("video").currentTime > 0.4,
      );
      await click("#toggle");
      await page.waitForFunction(() => document.querySelector("video").paused);
      await page.locator("#seek").fill("15.8");
      await page.waitForFunction(
        () =>
          !document.querySelector("video").seeking &&
          document.querySelector("video").currentTime > 15,
      );
      await shot("film");
      await click("#mute");
      assert.ok(await page.locator("video").evaluate((v) => v.muted));
      await page.locator("#volume").fill("0.4");
      await page.keyboard.press("ArrowRight");
      await click("#full");
      await page.waitForFunction(() => !!document.fullscreenElement);
      await page.keyboard.press("f");
      await page.waitForFunction(() => !document.fullscreenElement);
      await click("#restart");
      await page.waitForFunction(
        () => document.querySelector("video").currentTime < 1,
      );
      await click("#skip");
      await page.waitForTimeout(2420);
      await shot("end");
      await click("#again");
      await page.waitForFunction(
        () => document.querySelector("video").currentTime > 0.2,
      );
      await page.locator("#seek").fill("34.35");
      await page.waitForSelector("#end");
      await page.waitForTimeout(2100);
      await click("#enter");
      await page.waitForSelector("#world");
    }
    console.log(width, "done", errors);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
