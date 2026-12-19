import { chromium } from "playwright";
const browser = await chromium.launch();
for (const width of [1440, 390]) {
  const page = await browser.newPage({
    viewport: { width: width === 1440 ? 1200 : 1080, height: 500 },
  });
  await page.goto("http://127.0.0.1:8137/");
  const tiles = Array.from(
    { length: 25 },
    (_, i) =>
      '<img width="' +
      (width === 1440 ? 300 : 120) +
      '" src="/shots/journey/' +
      width +
      "-" +
      i / 2 +
      '.jpg">',
  ).join("");
  await page.setContent(
    "<style>body{background:black;margin:0;font-size:0}</style>" + tiles,
  );
  await page.screenshot({
    path: "shots/journey/overview-" + width + ".jpg",
    fullPage: true,
    quality: 94,
  });
}
await browser.close();
