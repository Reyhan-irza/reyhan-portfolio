// The front of the toy's box: a city at night in the wrong colours, as printed for every brick game.
import { gradient, random, sheet } from "./kit.js";
import { layers, wordart } from "./lettering.js";

const W = 1366, H = 768;
function box() {
  const [canvas, c] = sheet(W, H), rand = random(12);
  c.fillStyle = gradient(c, 0, 0, 0, H, [[0, "#7a1078"], [.3, "#c81e7a"], [.62, "#f26aa4"], [1, "#ffd0c4"]]); c.fillRect(0, 0, W, H);
  // Towers in three rows, the far ones pale with haze. Each has one lit face, one in shade, and windows left on.
  const tower = (x, top, w, face, side, haze) => {
    const depth = w * .28, h = H - top;
    c.fillStyle = face; c.fillRect(x, top, w, h);
    c.fillStyle = side; c.beginPath(); c.moveTo(x + w, top); c.lineTo(x + w + depth, top - depth * .5); c.lineTo(x + w + depth, H); c.lineTo(x + w, H); c.fill();
    c.fillStyle = "rgba(255, 255, 255, .5)"; c.beginPath(); c.moveTo(x, top); c.lineTo(x + depth, top - depth * .5); c.lineTo(x + w + depth, top - depth * .5); c.lineTo(x + w, top); c.fill();
    c.fillStyle = gradient(c, x, 0, x + w, 0, [[0, "rgba(255, 255, 255, .28)"], [.5, "rgba(255, 255, 255, 0)"], [1, "rgba(60, 20, 90, .2)"]]); c.fillRect(x, top, w, h);
    const step = 15, across = Math.floor((w - 12) / step);
    for (let y = top + 14; y < H; y += 19) for (let i = 0; i < across; i++) { c.fillStyle = rand() < .62 ? "#ffe23a" : "rgba(70, 30, 110, .5)"; c.fillRect(x + 9 + i * step, y, 8, 10); }
    for (let y = top + 12; y < H; y += 19) { c.fillStyle = rand() < .4 ? "#ffd23a" : "rgba(40, 10, 80, .4)"; c.fillRect(x + w + depth * .3, y - depth * .15, depth * .36, 9); }
    if (haze) { c.fillStyle = `rgba(246, 130, 176, ${haze})`; c.fillRect(x - 2, top - depth * .5 - 2, w + depth + 4, h + depth); }
  };
  const paints = [["#9ad8f0", "#4a8ec4"], ["#b8ecc0", "#58b078"], ["#fff0b0", "#d8a850"], ["#d8b8f4", "#8a62c0"], ["#ffc8a8", "#d47858"], ["#a8b8ff", "#5668c8"]];
  for (const [row, count, low, high, width, haze] of [[0, 17, 300, 470, 74, .5], [1, 13, 360, 560, 92, .22], [2, 10, 440, 640, 118, 0]]) for (let i = 0; i < count; i++) {
    const x = (i + rand() * .5 - .5) * W / (count - 1), edge = Math.abs(x / W - .5) * 2, [face, side] = paints[(i * 5 + row) % paints.length];
    tower(x, high - (high - low) * (.35 * rand() + .65 * edge), width * (.8 + rand() * .5), face, side, haze);
  }
  // Scuffs from years on a shelf.
  for (let i = 0; i < 900; i++) { c.fillStyle = rand() > .5 ? "rgba(255, 250, 240, .14)" : "rgba(60, 10, 50, .1)"; c.fillRect(rand() * W, rand() * H, 1 + rand() * 12, 1 + rand() * 3); }
  c.strokeStyle = "rgba(255, 245, 250, .5)"; c.lineWidth = 2.5; for (const line of [[[0, 560], [90, 500], [170, 420]], [[W, 70], [W - 80, 120], [W - 130, 112]], [[700, H], [736, 690], [840, 672]]]) { c.beginPath(); line.forEach((point, i) => c[i ? "lineTo" : "moveTo"](...point)); c.stroke(); }
  return { canvas, quality: .84 };
}
/** The title, in two lines that grow to the right. Every word is on a sheet of its own: they come down like pieces. */
const LINES = [["ALAT YANG", 126], ["SAYA PAKAI", 262]], LEFT = 34, WIDTH = 760;
function title() {
  const [, c] = sheet(8, 8); c.font = "100px Impact";
  const words = LINES.flatMap(([line, base]) => { const scale = WIDTH / c.measureText(line).width, [first, second] = line.split(" "); return [[first, LEFT, base], [second, LEFT + c.measureText(`${first} `).width * scale, base]].map(([text, x, y]) => [text, x, y, c.measureText(text).width * scale, 112]); });
  return { quality: .9, canvas: layers(860, 296, 4, (context, i) => wordart(context, [words[i]], {
    bend: m => [Math.sin((m + 1) / 2 * Math.PI) * 12, .88 + .16 * (m + 1) / 2, 0], whole: [LEFT, WIDTH], slant: .12,
    depth: Array.from({ length: 8 }, (_, k) => [18 - k * 2, 14.4 - k * 1.6, k < 2 ? "#1c0430" : "#5a0c5c"]), outline: [[15, "#fff6d8"]], fill: [[0, "#3f92f2"], [.49, "#164aac"], [.5, "#0b2a72"], [1, "#3a8cf0"]],
  })) };
}
export default { "kotak-gimbot": box, "judul-alat": title };
