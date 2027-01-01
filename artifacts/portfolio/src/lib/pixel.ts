import { useSyncExternalStore } from "react";

/** The page is drawn on an old, coarse screen: `--px` is the size of one of its pixels, and 1rem is eight of them. */
const small = "(max-width: 767px), (max-height: 479px)", huge = "(min-width: 2400px)";

let size = 0;
/** One old pixel in CSS pixels. It always covers a whole number of real ones, or dithering would turn into stripes. */
export const pixel = () => size || 2;

function fit() {
  const ratio = window.devicePixelRatio || 1, wish = matchMedia(small).matches ? 1.6 : matchMedia(huge).matches ? 3 : 2, root = document.documentElement;
  // Halves go down: a laptop at 125 % shows the same desktop as one at 100 %, not a smaller part of it.
  let dots = Math.max(1, Math.ceil(wish * ratio - .5));
  // Nothing is drawn for a screen of less than 210 pixels across: a narrower window gets smaller ones.
  while (dots > 1 && root.clientWidth * ratio / dots < 210) dots--;
  const next = dots / ratio;
  if (next !== size) { size = next; root.style.setProperty("--px", `${next}px`); }
  // The layout follows the size of the old screen: 640 by 480 of its pixels are the same desktop on any laptop.
  const across = root.clientWidth / size, down = window.innerHeight / size;
  const screen = across >= 620 && down >= 240 ? "wide" : across >= 360 ? "medium" : "narrow";
  if (screen !== root.dataset.screen) { root.dataset.screen = screen; listeners.forEach(listener => listener()); }
  root.dataset.rows = down < 316 ? "low" : down < 420 ? "mid" : "tall";
}
const listeners = new Set<() => void>();
const listen = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
/** Whether the page has room for a whole desktop: the same question as `html[data-screen="wide"]`. */
export const useWideScreen = () => useSyncExternalStore(listen, () => document.documentElement.dataset.screen === "wide");

/** Runs before the first render, and again when the window moves to another screen or the visitor zooms. */
export function fitPixels() { fit(); window.addEventListener("resize", fit); }

/** A canvas as small as an old screen is drawn by the processor: the page opens and reads it back without waiting for the graphics card. */
export const drawOn = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { willReadFrequently: true })!;

let snow = "";
/** The noise of a set without a station, as a tile for `background-image`. */
export function staticNoise() {
  if (snow) return snow;
  const canvas = document.createElement("canvas"), context = drawOn(canvas), size = 128;
  canvas.width = canvas.height = size;
  const image = context.createImageData(size, size), greys = [10, 40, 90, 150, 215, 245];
  for (let i = 0; i < image.data.length; i += 4) { image.data.fill(greys[Math.floor(Math.random() * greys.length)], i, i + 3); image.data[i + 3] = 255; }
  context.putImageData(image, 0, 0);
  return snow = `url(${canvas.toDataURL()})`;
}

/** 4 by 4 ordered dither, the pattern Windows and CD-ROM games used on 256-colour screens. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(step => (step + .5) / 16);
export type Levels = [red: number, green: number, blue: number];

/** What a colour value becomes at each of the sixteen places of the pattern, worked out once: a picture asks it for every pixel. */
const tables = new Map<number, Uint8ClampedArray>();
function table(count: number) {
  let known = tables.get(count);
  if (known) return known;
  const steps = count - 1;
  known = new Uint8ClampedArray(16 * 256);
  for (let place = 0; place < 16; place++) for (let value = 0; value < 256; value++) known[place << 8 | value] = Math.min(steps, Math.floor(value / 255 * steps + BAYER[place])) / steps * 255;
  tables.set(count, known);
  return known;
}

/** Brings a picture down to a few steps per colour. Soft shadows become a stipple in `shade`; edges turn hard. */
export function dither(context: CanvasRenderingContext2D, levels: Levels = [7, 7, 6], shade: Levels = [24, 12, 8]) {
  const { width, height } = context.canvas;
  if (!width || !height) return;
  // One number per pixel: alpha, blue, green, red.
  const image = context.getImageData(0, 0, width, height), pixels = new Uint32Array(image.data.buffer), [red, green, blue] = levels.map(table), dark = 255 << 24 | shade[2] << 16 | shade[1] << 8 | shade[0];
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const value = pixels[i], alpha = value >>> 24, place = (y & 3) << 2 | x & 3;
    if (!alpha) continue;
    pixels[i] = alpha < 150 ? alpha / 255 > BAYER[place] ? dark : 0
      : 255 << 24 | blue[place << 8 | value >>> 16 & 255] << 16 | green[place << 8 | value >>> 8 & 255] << 8 | red[place << 8 | value & 255];
  }
  context.putImageData(image, 0, 0);
}

/** Draws the pictures further down one by one while the page is quiet, so that none of them has to be drawn while somebody scrolls. */
export function drawAhead() {
  const idle = (next: () => void) => window.requestIdleCallback ? window.requestIdleCallback(next, { timeout: 1500 }) : window.setTimeout(next, 120);
  const line = [...document.querySelectorAll<HTMLImageElement>(".pixel-art img[loading=lazy]")], { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  let stopped = Boolean(connection?.saveData);
  const next = () => {
    const image = stopped ? undefined : line.shift();
    if (!image) return;
    if (image.complete) { next(); return; }
    for (const end of ["load", "error"]) image.addEventListener(end, () => idle(next), { once: true });
    image.loading = "eager";
  };
  idle(next);
  return () => { stopped = true; };
}
