// Renders the room pictures that phones, slow devices and the intro use, in whole colours: <PixelArt> lays them down
// in the pixels of the screen they are shown on. Needs the dev server on :4173 and CHROMIUM_PATH.
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const out = fileURLToPath(new URL("../public/room/", import.meta.url));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
page.on("pageerror", error => console.error("page:", error.message));
page.on("console", message => { if (message.type() !== "debug") console.log(message.type(), message.text().slice(0, 400)); });
for (const [shot, w, h] of [["wide", 1080, 540], ["tall", 540, 960]]) {
  await page.goto(`http://localhost:4173/scripts/room-still.html?shot=${shot}&w=${w}&h=${h}`, { waitUntil: "commit", timeout: 60000 });
  await page.waitForFunction(() => window.still, null, { timeout: 40000 });
  const { image, project, stats } = await page.evaluate(() => window.still);
  // The page of the calendar stays blank: src/room/calendar.ts writes the date on it, and these numbers go there.
  const calendar = project.calendar.map((value, i) => +(value * (i % 2 ? h : w)).toFixed(4));
  const bytes = Buffer.from(image.split(",")[1], "base64");
  writeFileSync(`${out}${shot}.webp`, bytes);
  console.log(shot, `${Math.round(bytes.length / 1024)} KB`, JSON.stringify({ ...project, calendar }), JSON.stringify(stats));
}
await browser.close();
