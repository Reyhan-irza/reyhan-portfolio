/**
 * Cuts the portrait out of its black backdrop, for the photo studio in art/hero.js.
 * Reads public/profile.jpg, writes art/portrait.webp. Needs CHROMIUM_PATH.
 * Only the backdrop goes: nothing inside the outline is changed.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const at = path => fileURLToPath(new URL(path, import.meta.url));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage();
const result = await page.evaluate(async source => {
  const image = new Image();
  image.src = source;
  await image.decode();
  // The arms run off the picture: repeat its edge pixels outwards, so the outline does not close there.
  const pad = 32, width = image.naturalWidth + pad * 2, height = image.naturalHeight + pad, size = width * height;
  const sheet = (w, h) => { const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h }); return [canvas, canvas.getContext("2d", { willReadFrequently: true })]; };
  const [canvas, context] = sheet(width, height);
  const { naturalWidth: w, naturalHeight: h } = image;
  context.drawImage(image, pad, 0);
  context.drawImage(image, 0, 0, 1, h, 0, 0, pad, h);
  context.drawImage(image, w - 1, 0, 1, h, pad + w, 0, pad, h);
  context.drawImage(canvas, 0, h - 1, width, 1, 0, h, width, pad);
  const pixels = context.getImageData(0, 0, width, height), { data } = pixels;

  // The backdrop is pure black: flood it from the top edge and stop at anything lighter.
  const outside = new Uint8Array(size), queue = [];
  const visit = i => { if (!outside[i] && Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < 8) { outside[i] = 1; queue.push(i); } };
  for (let x = 0; x < width; x++) visit(x);
  while (queue.length) {
    const i = queue.pop(), x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < size - width) visit(i + width);
  }

  // Grow or shrink with a running maximum or minimum, one axis at a time.
  const spread = (from, radius, pick) => {
    const pass = (input, lines, length, step, stride) => {
      const output = new Float32Array(size);
      for (let line = 0; line < lines; line++) for (let k = 0; k < length; k++) {
        let best = input[line * stride + k * step];
        for (let j = Math.max(0, k - radius); j <= Math.min(length - 1, k + radius); j++) best = pick(best, input[line * stride + j * step]);
        output[line * stride + k * step] = best;
      }
      return output;
    };
    return pass(pass(from, height, width, 1, width), width, height, width, 1);
  };
  const blurred = (from, radius) => {
    const [layer, ink] = sheet(width, height), [, out] = sheet(width, height), art = ink.createImageData(width, height);
    from.forEach((value, i) => { art.data[i * 4 + 3] = value * 255; });
    ink.putImageData(art, 0, 0);
    out.filter = `blur(${radius}px)`;
    out.drawImage(layer, 0, 0);
    const read = out.getImageData(0, 0, width, height).data;
    return Float32Array.from({ length: size }, (_, i) => read[i * 4 + 3] / 255);
  };
  const smooth = (low, high, value) => { const t = Math.min(1, Math.max(0, (value - low) / (high - low))); return t * t * (3 - 2 * t); };
  let mask = Float32Array.from(outside, value => 1 - value);
  // Close the gaps between strands of hair, then drop the specks the JPEG left around the edge.
  mask = spread(spread(mask, 5, Math.max), 5, Math.min);
  mask = spread(spread(mask, 3, Math.min), 3, Math.max);
  // Two pixels in, past the black fringe of the old backdrop.
  const person = blurred(spread(mask, 2, Math.min), 3);
  let top = height;
  for (let i = 0; i < size; i++) {
    const alpha = smooth(.42, .86, person[i]);
    if (alpha > .1) top = Math.min(top, Math.floor(i / width));
    data[i * 4 + 3] = alpha * 255;
  }
  context.putImageData(pixels, 0, 0);
  const [cut, final] = sheet(w, h - top);
  final.drawImage(canvas, -pad, -top);
  return { top, width: w, height: cut.height, data: cut.toDataURL("image/webp", .86).split(",")[1] };
}, `data:image/jpeg;base64,${readFileSync(at("../public/profile.jpg")).toString("base64")}`);
writeFileSync(at("art/portrait.webp"), Buffer.from(result.data, "base64"));
console.log(`portrait.webp ${result.width}x${result.height}, ${Math.round(result.data.length * .75 / 1024)} KB, cut ${result.top}px above the head`);
await browser.close();
