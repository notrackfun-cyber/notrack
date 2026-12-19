import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: {
    width: +process.argv[2] || 1440,
    height: +process.argv[3] || 900,
  },
  deviceScaleFactor: 0.5,
});
page.on("pageerror", console.error);
page.on("console", (m) => {
  if (m.type() === "error") console.error(m.text());
});
await page.goto("http://127.0.0.1:8137/");
await page.waitForTimeout(1250);
console.log(
  await page.evaluate(() => [
    centers,
    document.body.scrollWidth,
    document.querySelector("#world").dataset.level,
  ]),
);
for (const n of process.argv.slice(4).map(Number)) {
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
  await page.waitForTimeout(260);
  await page.screenshot({
    path: "shots/" + page.viewportSize().width + "-" + n + ".jpg",
    quality: 92,
  });
}
await browser.close();
