import { gradient, picture, sheet } from "./kit.js";
import { layers, wordart } from "./lettering.js";

/** The laser backdrop every photo studio had, with the portrait in front of it. */
async function studio() {
  const W = 640, H = 688, k = W / 198, [canvas, c] = sheet(W, H), person = await picture(new URL("./portrait.webp", import.meta.url).href);
  c.fillStyle = gradient(c, 0, 0, W * .4, H, [[0, "#1b1146"], [.5, "#4a1d72"], [1, "#0d1c52"]]); c.fillRect(0, 0, W, H);
  c.save(); c.scale(k, k); c.globalCompositeOperation = "lighter";
  for (const [x0, y0, x1, y1, colour] of [[-20, 40, 230, 150, "#ff2fa0"], [-20, 70, 230, 180, "#ff2fa0"], [-20, 8, 230, 118, "#ff2fa0"], [230, 20, -20, 160, "#21d4ff"], [230, 56, -20, 196, "#21d4ff"], [60, -10, 190, 230, "#7dff5a"], [110, -10, 240, 230, "#7dff5a"], [-20, 150, 230, 90, "#ffb52e"], [-20, 190, 230, 130, "#ffb52e"]])
    for (const [width, alpha] of [[13, .1], [7, .18], [3, .5], [1, 1]]) { c.strokeStyle = colour; c.globalAlpha = alpha; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  c.restore();
  const s = W * 1.02 / person.naturalWidth;
  c.shadowColor = "rgba(160, 220, 255, .9)"; c.shadowBlur = 16; c.drawImage(person, (W - person.naturalWidth * s) / 2, H - person.naturalHeight * s + 6, person.naturalWidth * s, person.naturalHeight * s);
  return { canvas, quality: .88 };
}

const FIRE = [[0, "#fff36b"], [.42, "#ffb400"], [.52, "#ff5a00"], [1, "#ffd83a"]];
const depth = (length, k = 1) => Array.from({ length }, (_, i) => { const step = length - i; return [step * k, step * .75 * k, step > length * .8 ? "#12083a" : `rgb(${70 - step / length * 34}, 24, ${120 - step / length * 44})`]; });

/** The name as WordArt, bent over one arch. */
function name() {
  const W = 1240, H = 256, k = W / 460;
  // The words stand where one line of text would put them.
  const words = [["REYHAN", 22, 414], ["IRZA", 480, 236], ["ALVANO", 760, 438]].map(([text, x, width]) => [[text, x, 224, width, 148]]);
  return { canvas: layers(W, H, 3, (c, i) => wordart(c, words[i], { whole: [22, 1176], bend: m => [(1 - m * m) * 40, 1 + (1 - m * m) * .14, m * .13], depth: depth(24, 1), outline: [[5 * k, "#1a0d52"]], fill: FIRE, shine: [k, "rgba(255, 255, 220, .8)"] })) };
}
/** The same for a phone: two lines, the last name as wide as the screen. */
function nameTall() {
  const W = 720, H = 400, k = 3.2;
  const words = [["REYHAN", 26, 176, 390, 118], ["IRZA", 460, 176, 224, 118], ["ALVANO", 26, 366, 658, 140]].map(word => [word]);
  return { canvas: layers(W, H, 3, (c, i) => wordart(c, words[i], { whole: [26, 658], bend: m => (i < 2 ? [(1 - m * m) * 30, 1 + (1 - m * m) * .1, m * .1] : [(1 - m * m) * 10, 1, m * .03]), depth: depth(24, 1), outline: [[5 * k, "#1a0d52"]], fill: FIRE, shine: [k, "rgba(255, 255, 220, .8)"] })) };
}

export default { "foto-studio": studio, nama: name, "nama-hp": nameTall };
