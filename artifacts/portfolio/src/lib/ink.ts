import { drawOn, pixel } from "./pixel";

/** Nothing on the screens of the time had a soft edge: every pixel is ink or it is not. */
export function harden(context: CanvasRenderingContext2D, x = 0, y = 0, width = context.canvas.width, height = context.canvas.height, limit = 120) {
  if (width < 1 || height < 1) return;
  const image = context.getImageData(x, y, width, height), { data } = image;
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] > limit ? 255 : 0;
  context.putImageData(image, x, y);
}

/** Gives a canvas a size in pixels of the page and returns its context, cleared. */
export function paper(canvas: HTMLCanvasElement, width: number, height: number) {
  const step = pixel();
  canvas.width = width; canvas.height = height;
  canvas.style.width = `${width * step}px`; canvas.style.height = `${height * step}px`;
  return drawOn(canvas);
}

/** Lines of large letters without smoothing, as big as fits the parent of the canvas. */
export function letters(canvas: HTMLCanvasElement, lines: string[], { face, colour, most, lead = 1.1 }: { face: string; colour: string; most: number; lead?: number }) {
  const room = Math.floor(canvas.parentElement!.clientWidth / pixel()), probe = drawOn(canvas);
  if (room < 20) return;
  probe.font = `100px ${face}`;
  const size = Math.min(most, Math.floor(room / Math.max(...lines.map(line => probe.measureText(line).width)) * 100)), { actualBoundingBoxAscent: up } = (probe.font = `${size}px ${face}`, probe.measureText("N"));
  const context = paper(canvas, room, Math.ceil(up + size * lead * (lines.length - 1) + size * .26));
  Object.assign(context, { font: `${size}px ${face}`, fillStyle: colour, fontKerning: "none" });
  lines.forEach((line, row) => context.fillText(line, 0, Math.round(up + row * size * lead)));
  harden(context);
}

const probes = new Map<string, number>();
/** Length of an SVG path in its own units. */
export function lengthOf(path: string) {
  let length = probes.get(path);
  if (length === undefined) { const probe = document.createElementNS("http://www.w3.org/2000/svg", "path"); probe.setAttribute("d", path); probes.set(path, length = probe.getTotalLength()); }
  return length;
}

/** Always the same number between 0 and 1 for the same place. */
const chance = (x: number, y: number) => { const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return value - Math.floor(value); };
const LEAD = ["#33363d", "#4a4e58", "#767c8a"];
/** One pixel of pencil: mostly dark, here and there a glint. */
export const graphite = (x: number, y: number) => { const value = chance(x, y); return LEAD[value < .72 ? 0 : value < .94 ? 1 : 2]; };

/** A small bubble of seven pixels, filled from the left as far as `part`. */
export function fillBubble(context: CanvasRenderingContext2D, x: number, y: number, part: number) {
  for (let column = 0; column < Math.round(Math.min(1, part) * 7); column++) for (let row = 0; row < 7; row++) {
    if ((column === 0 || column === 6) && (row === 0 || row === 6) && chance(x + column, y + row) < .8) continue;
    context.fillStyle = graphite(x + column, y + row); context.fillRect(x + column, y + row, 1, 1);
  }
}

/** To and fro across a large bubble: the way the point of a pencil goes, in pixels around its middle. */
export function hatch(rx: number, ry: number) {
  const turns = Math.round(rx * 1.25);
  return Array.from({ length: turns + 1 }, (_, i) => { const x = -rx + 2 * rx * i / turns, y = Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * ry; return [x + (i % 2 ? 1 : -1), i % 2 ? y : -y] as [number, number]; });
}
