import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const samples = [];
for (const [width, height, scene] of [
  [1440, 900, 6],
  [2560, 1440, 5],
  [1440, 900, 0],
  [390, 844, 6],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:8137/");
  await page.waitForSelector("#world[data-level]");
  await page.evaluate(
    (scene) => scrollTo({ top: centers[scene], behavior: "instant" }),
    scene,
  );
  await page.waitForTimeout(2100);
  const stats = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const times = [];
        let last, first;
        function frame(now) {
          if (!first) {
            first = last = now;
            requestAnimationFrame(frame);
            return;
          }
          times.push(now - last);
          last = now;
          if (now - first < 5000) {
            requestAnimationFrame(frame);
            return;
          }
          times.sort((a, b) => a - b);
          resolve({
            fps: +((times.length * 1000) / (now - first)).toFixed(1),
            p95ms: +times[Math.floor(times.length * 0.95)].toFixed(1),
            profile: document.querySelector("#world").dataset.level,
          });
        }
        requestAnimationFrame(frame);
      }),
  );
  samples.push({ width, height, scene, ...stats });
  console.log(samples.at(-1));
  await page.close();
}
fs.writeFileSync(
  "shots/journey/performance.json",
  JSON.stringify(samples, null, 2),
);
await browser.close();
