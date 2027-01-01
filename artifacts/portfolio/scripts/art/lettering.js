import { sheet } from "./kit.js";

/**
 * WordArt: letters along a bent line, with depth behind them.
 * `words` are [text, x, baseline, width, height]; `bend(m)` gives [rise, stretch, lean] for m from -1 to 1 across the word,
 * or across `whole` ([left, width]) when the words share one line. `slant` tips every letter over.
 */
export function wordart(c, words, { font = "Impact", size = 100, bend = () => [0, 1, 0], depth = [], outline, fill, shine, whole, slant = 0 }) {
  c.save(); c.font = `${size}px ${font}`; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  const cap = c.measureText("H").actualBoundingBoxAscent;
  const letters = paint => { for (const [text, x0, base, width, height] of words) { const k = width / c.measureText(text).width; let x = x0; for (const letter of text) { const wide = c.measureText(letter).width * k, m = whole ? (x + wide / 2 - whole[0]) / whole[1] * 2 - 1 : (x + wide / 2 - x0) / width * 2 - 1, [rise, stretch, lean] = bend(m); c.save(); c.translate(x, base - rise); c.transform(1, lean, -slant, 1, 0, 0); c.scale(k, height / cap * stretch); paint(letter, k); c.restore(); x += wide; } } };
  for (const [dx, dy, colour] of depth) letters((letter, k) => { c.fillStyle = colour; c.fillText(letter, dx / k, dy / (words[0][4] / cap)); });
  if (outline) for (const [width, colour] of outline) letters((letter, k) => { c.lineWidth = width / k; c.strokeStyle = colour; c.strokeText(letter, 0, 0); });
  letters(letter => { const g = c.createLinearGradient(0, -cap, 0, 0); fill.forEach(([at, colour]) => g.addColorStop(at, colour)); c.fillStyle = g; c.fillText(letter, 0, 0); });
  if (shine) letters((letter, k) => { c.lineWidth = shine[0] / k; c.strokeStyle = shine[1]; c.strokeText(letter, -shine[0] / 2 / k, -shine[0] / 2); });
  c.restore();
}
/** One layer per word on top of each other, so the page can move them apart. */
export function layers(width, height, count, paint) {
  const [canvas, c] = sheet(width, height * count);
  for (let i = 0; i < count; i++) { c.save(); c.beginPath(); c.rect(0, i * height, width, height); c.clip(); c.translate(0, i * height); paint(c, i); c.restore(); }
  return canvas;
}
