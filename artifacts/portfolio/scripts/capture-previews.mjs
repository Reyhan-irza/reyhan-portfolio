/**
 * Takes the project previews straight from the live sites: one long desktop strip and one long
 * phone strip, each in two widths, and a small thumbnail for the TV in the 3D room.
 *
 *   CHROMIUM_PATH=... node scripts/capture-previews.mjs            every project
 *   CHROMIUM_PATH=... node scripts/capture-previews.mjs nmart kopi  only these
 *   CHROMIUM_PATH=... node scripts/capture-previews.mjs porto=http://localhost:4173/
 *
 * Reduced motion is on, so scroll-driven pages show all their content in one capture.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const SITES = {
  vireon: "https://vireon-lib.vercel.app/",
  tjkt: "https://tjkt-tech.vercel.app/",
  nmart: "https://nmart-demo.vercel.app/",
  kopi: "https://kopi-4-mata-demo.vercel.app/",
  porto: "https://www.vierlykirk.my.id/",
};
const SHOTS = {
  desktop: { page: { viewport: { width: 1440, height: 900 } }, crop: 3060, width: 1200, small: 720, blur: 1, quality: .74 },
  hp: { page: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, crop: 2700, width: 440, small: 220, blur: .6, quality: .74 },
};
/** The portfolio opens with a film that reduced motion leaves out: the picture it rests on goes on top of the strip. */
const OPENINGS = { porto: { rest: ".rv-intro-continue", hide: ".rv-intro-continue, .rv-intro-skip" } };
/** Its dots would make the files three times as heavy, and shimmer as soon as they are scaled: a slight blur turns them back into tones. */
const DITHERED = new Set(["porto"]);
/** Having your picture taken is not a visit. */
const UNCOUNTED = { porto: "**/rest/v1/**" };
const out = fileURLToPath(new URL("../public/project-previews/", import.meta.url));

const wanted = process.argv.slice(2).map(argument => argument.split(/=(.*)/s));
const jobs = wanted.length ? wanted.map(([id, url]) => [id, url || SITES[id]]) : Object.entries(SITES);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const encoder = await browser.newPage();

/** Stacks, crops, scales and encodes PNGs in the browser, so the script needs no image library. */
const encode = (pngs, box) => encoder.evaluate(async ({ pngs, box }) => {
  const images = await Promise.all(pngs.map(async png => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    return image;
  }));
  const canvas = document.createElement("canvas"), scale = box.width / images[0].naturalWidth;
  canvas.width = box.width;
  canvas.height = Math.round(Math.min(box.sourceHeight, images.reduce((sum, image) => sum + image.naturalHeight, 0)) * scale);
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  let top = 0;
  for (const image of images) { context.drawImage(image, 0, top, canvas.width, image.naturalHeight * scale); top += image.naturalHeight * scale; }
  if (box.blur) { context.filter = `blur(${box.blur}px)`; context.drawImage(canvas, 0, 0); }
  return { height: canvas.height, data: canvas.toDataURL("image/webp", box.quality).split(",")[1] };
}, { pngs: pngs.map(png => png.toString("base64")), box });

const visit = async (id, shot, reducedMotion) => {
  const context = await browser.newContext({ ...shot.page, reducedMotion, locale: "id-ID", timezoneId: "Asia/Jakarta" });
  if (UNCOUNTED[id]) await context.route(UNCOUNTED[id], route => route.abort());
  return context.newPage();
};

for (const [id, url] of jobs) {
  await Promise.all(Object.entries(SHOTS).map(async ([kind, shot]) => {
    const pngs = [];
    if (OPENINGS[id]) {
      const { rest, hide } = OPENINGS[id], page = await visit(id, shot, "no-preference");
      await page.goto(url, { waitUntil: "load", timeout: 45_000 });
      await page.locator(rest).waitFor({ timeout: 45_000 });
      await page.addStyleTag({ content: `${hide} { visibility: hidden !important; }` });
      await page.waitForTimeout(500);
      pngs.push(await page.screenshot());
      await page.context().close();
    }
    const page = await visit(id, shot, "reduce");
    await page.goto(url, { waitUntil: "load", timeout: 45_000 });
    await page.waitForTimeout(2_000);
    // Walk down once so lazy images load, then go back up.
    await page.evaluate(async limit => {
      for (let y = 0; y < limit; y += 500) { scrollTo(0, y); await new Promise(done => setTimeout(done, 110)); }
      scrollTo(0, 0);
      await new Promise(done => setTimeout(done, 500));
    }, shot.crop + 900);
    const height = Math.min(shot.crop, await page.evaluate(() => document.documentElement.scrollHeight));
    pngs.push(await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: shot.page.viewport.width, height } }));
    const sourceHeight = shot.crop * (shot.page.deviceScaleFactor ?? 1), size = width => ({ width, sourceHeight, quality: shot.quality, blur: DITHERED.has(id) ? width / shot.width * shot.blur : 0 });
    const strip = await encode(pngs, size(shot.width));
    await writeFile(path.join(out, `${id}-${kind}.webp`), Buffer.from(strip.data, "base64"));
    const small = await encode(pngs, size(shot.small));
    await writeFile(path.join(out, `${id}-${kind}-${shot.small}.webp`), Buffer.from(small.data, "base64"));
    console.log(id, kind, `${shot.width}x${strip.height}`, [strip, small].map(({ data }) => `${Math.round(data.length * .75 / 1024)} KB`).join(" and "));
    if (kind === "desktop") {
      const thumb = await encode(pngs, { width: 480, sourceHeight: 900, quality: .72 });
      await writeFile(path.join(out, `${id}-tv.webp`), Buffer.from(thumb.data, "base64"));
    }
    await page.context().close();
  }));
}
await browser.close();
