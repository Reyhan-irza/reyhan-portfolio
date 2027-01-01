// Paints the pictures of the site (scripts/art/*.js) and writes them to src/assets/art as WebP,
// or to public/ when their name starts with a slash.
// They stay smooth here; <PixelArt> brings them down to the pixels and colours of a 1998 screen.
// Needs the dev server on :4173 and CHROMIUM_PATH. Run: node scripts/render-art.mjs [name ...]
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const only = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on("pageerror", error => console.error("page:", error.message));
page.on("console", message => { if (["error", "warning"].includes(message.type())) console.log(message.type(), message.text().slice(0, 400)); });
await page.goto("http://localhost:4173/scripts/art.html", { waitUntil: "commit" });
await page.waitForFunction(() => window.pictures, null, { timeout: 40000 });
const names = (await page.evaluate(() => window.pictures)).filter(name => !only.length || only.some(part => name.includes(part)));
for (const name of names) {
  const { data, type, width, height } = await page.evaluate(picture => window.draw(picture), name);
  const bytes = Buffer.from(data, "base64"), file = `${name}.${type === "image/jpeg" ? "jpg" : "webp"}`;
  writeFileSync(new URL(`..${name.startsWith("/") ? "/public" : "/src/assets/art/"}${file}`, import.meta.url), bytes);
  console.log(`${file} ${width}x${height}, ${Math.round(bytes.length / 1024)} KB`);
}
await browser.close();
