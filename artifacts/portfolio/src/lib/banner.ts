import { drawOn, pixel } from "./pixel";

/** The pixels of a word in the bold face of the page: one row of booleans per line of the font. */
function shape(word: string) {
  const context = drawOn(Object.assign(document.createElement("canvas"), { width: word.length * 12 + 4, height: 14 }));
  context.font = `700 10px "Vierlyk 95"`; context.textBaseline = "alphabetic"; context.fillText(word, 1, 11);
  const { width, height } = context.canvas, { data } = context.getImageData(0, 0, width, height), cells: { x: number; y: number; letter: string }[] = [];
  let at = 1; const ends = [...word].map(letter => (at += context.measureText(letter).width));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 127) cells.push({ x, y, letter: word[ends.findIndex(end => x < end)] ?? word[word.length - 1] });
  const left = Math.min(...cells.map(cell => cell.x)), right = Math.max(...cells.map(cell => cell.x)), top = Math.min(...cells.map(cell => cell.y)), bottom = Math.max(...cells.map(cell => cell.y));
  return { cells: cells.map(cell => ({ ...cell, x: cell.x - left, y: cell.y - top })), across: right - left + 1, down: bottom - top + 1 };
}

/**
 * Large letters built from small ones, as a nine-pin printer makes them for every birthday and every school event.
 * Fills the width of the canvas' parent; without room for letters the strokes are made of pins.
 */
export function banner(canvas: HTMLCanvasElement, text: string, largest = 7, ink = "#24242e") {
  const step = pixel(), room = Math.floor(canvas.parentElement!.clientWidth / step), lines = text.toUpperCase().split("\n").map(shape);
  if (room < 20 || !lines.length) return;
  const across = Math.max(...lines.map(line => line.across)), cell = Math.max(2, Math.min(largest, Math.floor(room / across))), tall = cell + (cell > 4 ? 2 : 1), gap = Math.round(tall * 1.5);
  canvas.width = across * cell; canvas.height = lines.reduce((sum, line) => sum + line.down * tall, gap * (lines.length - 1));
  Object.assign(canvas.style, { width: `${canvas.width * step}px`, height: `${canvas.height * step}px` });
  const context = drawOn(canvas);
  context.fillStyle = ink; context.font = `8px "Vierlyk Pixel"`; context.textBaseline = "alphabetic";
  let top = 0;
  for (const line of lines) {
    const left = Math.floor((across - line.across) / 2) * cell;
    for (const { x, y, letter } of line.cells) {
      // Struck twice, a pin's width apart, for darker letters.
      if (cell > 4) for (const strike of [0, 1]) context.fillText(letter, left + x * cell + strike, top + y * tall + 7);
      else context.fillRect(left + x * cell, top + y * tall, cell - (cell > 2 ? 1 : 0), tall - 1);
    }
    top += line.down * tall + gap;
  }
}
