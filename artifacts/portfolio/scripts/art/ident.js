import { gradient, random, sheet } from "./kit.js";

const W = 960, H = 720;
/** Painted at half of that: no screen shows more of it once it has been brought down to old pixels. */
const half = () => { const [canvas, c] = sheet(W / 2, H / 2); c.scale(.5, .5); return [canvas, c]; };
/** Gold letters with a dark side, the way every station announced itself. `place` sets up where the shape goes. */
function gold(c, height, deep, paint) {
  for (let i = deep; i > 0; i--) { c.save(); c.translate(i, i * .8); c.fillStyle = c.strokeStyle = i > deep - 4 ? "#120a02" : `rgb(${118 - i * 2.2}, ${70 - i * 1.5}, 12)`; paint(c, false); c.restore(); }
  c.save(); c.lineJoin = "round"; c.lineWidth = 7; c.strokeStyle = "#fff3c0"; paint(c, true); c.restore();
  c.save(); c.fillStyle = gradient(c, 0, -height, 0, height * .06, [[0, "#fff7d0"], [.38, "#f0bd3c"], [.5, "#8a5208"], [.62, "#ffd968"], [1, "#a86a10"]]); paint(c, false); c.restore();
}
/** Blue rays over a wire floor. */
function backdrop() {
  const [canvas, c] = half(), g = c.createRadialGradient(W / 2, 460, 20, W / 2, 420, 660);
  g.addColorStop(0, "#4a62d8"); g.addColorStop(.4, "#1c2a92"); g.addColorStop(1, "#050a35"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, 472); for (let i = 0; i < 30; i++) { c.rotate(Math.PI / 15); c.fillStyle = i % 2 ? "rgba(170, 190, 255, .14)" : "rgba(255, 220, 140, .05)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -46); c.lineTo(900, 46); c.fill(); } c.restore();
  c.strokeStyle = "rgba(150, 175, 255, .38)"; c.lineWidth = 3; for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(W / 2 + i * 32, 524); c.lineTo(W / 2 + i * 124, H); c.stroke(); } for (const y of [524, 540, 564, 598, 644, 704]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  const rand = random(4); c.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { c.globalAlpha = .2 + rand() * .6; c.fillRect(rand() * W, rand() * 420, 3, 3); }
  return { canvas };
}
/** The mark's own V: the right arm solid, the left one still arriving line by line. */
const TOP = -330, ARM = 132, HALF = 196, SLOPE = (HALF - ARM / 2) / -TOP;
const arm = new Path2D(`M${HALF - ARM} ${TOP}h${ARM}L${ARM / 2} 0h${-ARM}z`);
function lines() {
  const path = new Path2D(), pitch = -TOP / 8;
  for (let i = 0; i < 8; i++) {
    const bottom = -i * pitch, top = bottom - pitch * (.88 - .42 * i / 7), left = y => -HALF + (y - TOP) * SLOPE, stop = y => HALF - ARM - (y - TOP) * SLOPE - 16, right = y => Math.max(left(y), Math.min(left(y) + ARM, stop(y)));
    if (right(top) - left(top) < 8) continue;
    path.moveTo(left(top), top); path.lineTo(right(top), top); path.lineTo(right(bottom), bottom); path.lineTo(left(bottom), bottom); path.closePath();
  }
  return path;
}
const shape = path => (c, line) => (line ? c.stroke(path) : c.fill(path));
const word = (text, width, size) => (c, line) => { c.font = `italic bold ${size}px "Times New Roman"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; const k = width / c.measureText(text).width; c.scale(k, 1); if (line) c.strokeText(text, 0, 0); else c.fillText(text, 0, 0); };
const at = (c, x, y, paint) => { c.save(); c.translate(x, y); paint(); c.restore(); };
const leftArm = c => at(c, W / 2, 356, () => gold(c, 330, 20, shape(lines())));
const rightArm = c => at(c, W / 2, 356, () => gold(c, 330, 20, shape(arm)));
const name = c => at(c, W / 2, 516, () => gold(c, 104, 13, word("Vierlykirk", 744, 148)));
const piece = (...parts) => () => { const [canvas, c] = half(); parts.forEach(part => part(c)); return { canvas, quality: .9 }; };

export default {
  "/brand/cinematic/ident": backdrop, "/brand/cinematic/p1": piece(leftArm), "/brand/cinematic/p2": piece(rightArm), "/brand/cinematic/p3": piece(name), "/brand/cinematic/full": piece(leftArm, rightArm, name),
};
