// Draws the Vierlyk mark and every icon made from it. Needs CHROMIUM_PATH.
// The mark: a V on a picture tube, its left arm still arriving line by line.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const INK = "#000080", YELLOW = "#ffcc33";
const at = path => fileURLToPath(new URL(`../public/${path}`, import.meta.url));
const n = value => Number(value.toFixed(1));

const TOP = 158, BOTTOM = 486, ARM = 132, OUT = 124, SLOPE = (320 - ARM / 2 - OUT) / (BOTTOM - TOP);
const rightEdge = y => 640 - OUT - ARM - (y - TOP) * SLOPE;       // inner edge of the right arm
const solid = `M${640 - OUT - ARM} ${TOP}h${ARM}L${320 + ARM / 2} ${BOTTOM}h${-ARM}z`;
function scanlines(count) {
  const pitch = (BOTTOM - TOP) / count, gap = 15;
  return Array.from({ length: count }, (_, i) => {
    const bottom = BOTTOM - i * pitch, height = pitch * (.86 - .5 * i / (count - 1)), top = bottom - height;
    const left = y => OUT + (y - TOP) * SLOPE, right = y => Math.min(left(y) + ARM, rightEdge(y) - gap);
    if (right(bottom) - left(bottom) < 6 && right(top) - left(top) < 6) return "";
    const cut = (TOP + (640 - 2 * OUT - 2 * ARM - gap) / (2 * SLOPE)); // where the arms meet
    const bend = cut > top && cut < bottom ? `L${n(right(cut))} ${n(cut)}` : "";
    const low = Math.min(bottom, TOP + (640 - 2 * OUT - ARM - gap) / (2 * SLOPE));
    return `M${n(left(top))} ${n(top)}L${n(right(top))} ${n(top)}${bend}L${n(Math.max(left(low), right(low)))} ${n(low)}L${n(left(low))} ${n(low)}z`;
  }).join("");
}
const tube = `<path fill="${INK}" d="M104 66Q320 34 536 66Q574 72 580 110Q606 320 580 530Q574 568 536 574Q320 606 104 574Q66 568 60 530Q34 320 60 110Q66 72 104 66z"/>`;
const svg = (body, title = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="640" height="640">${title}${body}</svg>\n`;
const lines = count => `<path fill="${YELLOW}" d="${scanlines(count)}"/>`, arm = `<path fill="${YELLOW}" d="${solid}"/>`;
const mark = svg(tube + lines(8) + arm, "<title>Vierlyk</title>");
const small = svg(tube + lines(5) + arm);
writeFileSync(at("brand/vierlyk-mark.svg"), mark);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
const draw = async (source, size, type = "image/png", { background = "", pad = 0 } = {}) => Buffer.from((await page.evaluate(async ([source, size, type, background, pad]) => {
  const image = new Image(); image.src = "data:image/svg+xml," + encodeURIComponent(source); await image.decode();
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = size; const ctx = canvas.getContext("2d");
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, size, size); }
  ctx.drawImage(image, pad, pad, size - pad * 2, size - pad * 2);
  return canvas.toDataURL(type, .92);
}, [source, size, type, background, pad])).split(",")[1], "base64");

writeFileSync(at("favicon-32.png"), await draw(small, 32));
writeFileSync(at("favicon-192.png"), await draw(mark, 192));
for (const name of ["favicon-512.png", "favicon.png"]) writeFileSync(at(name), await draw(mark, 512));
writeFileSync(at("apple-touch-icon.png"), await draw(mark, 180, "image/png", { background: "#008080", pad: 14 }));
// favicon.ico: a small header in front of plain PNGs.
const sizes = [16, 32, 48], icons = await Promise.all(sizes.map(size => draw(small, size)));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
icons.forEach((icon, i) => {
  const entry = 6 + i * 16; head[entry] = head[entry + 1] = sizes[i];
  head.writeUInt16LE(1, entry + 4); head.writeUInt16LE(32, entry + 6); head.writeUInt32LE(icon.length, entry + 8); head.writeUInt32LE(offset, entry + 12); offset += icon.length;
});
writeFileSync(at("favicon.ico"), Buffer.concat([head, ...icons]));

// A contact sheet to check the mark by eye at every size it is used.
if (process.argv[2]) {
  await page.setViewportSize({ width: 900, height: 420 });
  const image = (size, source = mark) => `<img width=${size} src="data:image/svg+xml,${encodeURIComponent(source)}">`;
  await page.setContent(`<body style="margin:0;display:flex;align-items:center;gap:26px;padding:20px;background:linear-gradient(90deg,#c0c0c0 50%,#202020 50%)">${image(340)}${image(48)}${image(32, small)}${image(16, small)}<span style="width:26px"></span>${image(200)}${image(40)}</body>`);
  await page.screenshot({ path: process.argv[2] });
}
await browser.close();
