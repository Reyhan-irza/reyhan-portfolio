// The first seconds of every karaoke disc: a beach at sunset, and the song's name over it in the letters of a video titler.
import { clamp, cloud, gradient, mix, noise, ramp, random, shade, sheet, smooth } from "./kit.js";
import { layers, wordart } from "./lettering.js";

const W = 1366, H = 768, SEA = 430, SUN = [930, 392, 84];
function beach() {
  const [canvas, c] = sheet(W, H);
  const sky = ramp([[0, "#2a1a5e"], [.28, "#7a2a7c"], [.55, "#d9485a"], [.8, "#ff8f3c"], [1, "#ffd76a"]]), sea = ramp([[0, "#f0925a"], [.12, "#b8567a"], [.5, "#5b3a86"], [1, "#2e2560"]]), sand = ramp([[0, "#8a4a52"], [.3, "#b06a4c"], [1, "#5c3030"]]);
  // The water's edge comes in from the left and runs out of the picture on the right.
  const shore = x => 640 + 74 * smooth(0, W, x) + 16 * Math.sin(x / 210) + 7 * Math.sin(x / 67 + 1.4);
  shade(c, (x, y) => {
    const near = Math.hypot(x - SUN[0], (y - SUN[1]) * 1.06);
    if (y < SEA) {
      const glow = Math.exp(-near / 190) * 120, bands = cloud(x / 330 + 4, y / 34, 17, 4), lit = smooth(.52, .74, bands), under = smooth(90, 400, y);
      if (near < SUN[2]) return [255, mix(250, 214, (y - SUN[1] + SUN[2]) / (SUN[2] * 2)), mix(210, 96, (y - SUN[1] + SUN[2]) / (SUN[2] * 2))];
      const base = sky(y / SEA);
      return [base[0] + glow + lit * mix(-34, 46, under), base[1] + glow * .72 + lit * mix(-26, -38, under), base[2] + glow * .2 + lit * mix(10, -18, under)];
    }
    const edge = shore(x), d = (y - SEA) / (edge - SEA);
    if (y > edge) {
      const t = (y - edge) / (H - edge + 1), wet = 1 - smooth(0, .34, t), grain = (noise(x / 2, y / 2, 5) - .5) * 26, base = sand(t), sheen = wet * (60 + 60 * Math.exp(-Math.abs(x - SUN[0]) / 260));
      return [base[0] + grain + sheen, base[1] + grain + sheen * .55, base[2] + grain * .8 + sheen * .42];
    }
    const wave = cloud(x / mix(150, 46, 1 - d) + 3, (y - SEA) / mix(2.2, 9, d), 29, 3) - .5, base = sea(d);
    const path = Math.exp(-(((x - SUN[0]) / mix(46, 190, d)) ** 2)) * smooth(.02, .2, wave + .12), foam = smooth(.9, .985, d) * smooth(.34, .56, noise(x / 17, y / 6, 8) + d * .12);
    return [base[0] + wave * 70 + path * 170 + foam * 190, base[1] + wave * 46 + path * 118 + foam * 168, base[2] + wave * 50 + path * 30 + foam * 130].map(value => clamp(0, 255, value));
  });
  const dark = "#1d0f26";
  // Hills on the far side of the bay.
  c.fillStyle = "rgba(72, 26, 76, .85)"; c.beginPath(); c.moveTo(0, SEA + 1); for (let x = 0; x <= 560; x += 8) c.lineTo(x, SEA - (34 * cloud(x / 130, 2, 3) + 22) * (1 - smooth(300, 560, x))); c.lineTo(560, SEA + 1); c.fill();
  // An outrigger with its sail up, and a smaller one behind it.
  const boat = (x, y, k) => {
    c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = dark; c.strokeStyle = dark; c.lineCap = "round";
    c.beginPath(); c.moveTo(-92, -14); c.quadraticCurveTo(-60, 6, 0, 7); c.quadraticCurveTo(66, 7, 104, -22); c.quadraticCurveTo(60, -4, 0, -5); c.quadraticCurveTo(-50, -5, -92, -14); c.fill();
    c.lineWidth = 3; c.beginPath(); c.moveTo(-40, -5); c.quadraticCurveTo(-52, 2, -58, 13); c.moveTo(36, -5); c.quadraticCurveTo(30, 4, 26, 13); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(-96, 13); c.lineTo(66, 13); c.stroke();
    c.lineWidth = 3.4; c.beginPath(); c.moveTo(-12, -4); c.lineTo(4, -150); c.stroke();
    c.fillStyle = gradient(c, -60, 0, 90, 0, [[0, "#7c1f4a"], [.45, "#c83c48"], [1, "#ff8a4a"]]); c.beginPath(); c.moveTo(-84, -26); c.quadraticCurveTo(-34, -110, 74, -188); c.quadraticCurveTo(76, -90, 40, -20); c.quadraticCurveTo(-20, -6, -84, -26); c.fill();
    c.lineWidth = 2; c.globalAlpha = .45; for (const t of [.25, .5, .75]) { c.beginPath(); c.moveTo(mix(-84, 74, t) - 8, mix(-26, -188, t) + 12); c.lineTo(mix(-70, 44, t), -20); c.stroke(); } c.globalAlpha = 1;
    for (const [px, h] of [[-58, 25], [62, 22]]) { c.beginPath(); c.arc(px, -h - 6, 4.5, 0, 7); c.fill(); c.lineWidth = 8; c.beginPath(); c.moveTo(px, -h + 3); c.lineTo(px - 2, -8); c.stroke(); }
    c.restore();
  };
  boat(520, 474, .44); boat(1130, 520, 1);
  // Two palms on the left lean out over the water; the tip of a third hangs in from the right.
  const rand = random(7), leaf = (x, y, angle, length, droop) => {
    const tip = [x + Math.cos(angle) * length, y + Math.sin(angle) * length + droop], bend = [x + Math.cos(angle) * length * .55, y + Math.sin(angle) * length * .55 - length * .2], at = t => [(1 - t) ** 2 * x + 2 * t * (1 - t) * bend[0] + t * t * tip[0], (1 - t) ** 2 * y + 2 * t * (1 - t) * bend[1] + t * t * tip[1]];
    c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(...bend, ...tip); c.stroke();
    for (let t = .08; t < 1; t += .026) { const [px, py] = at(t), [qx, qy] = at(Math.min(1, t + .02)), way = Math.atan2(qy - py, qx - px), long = length * .34 * Math.sin(Math.PI * (t * .82 + .14)) * (.8 + rand() * .4); for (const side of [-1, 1]) { const lean = way + side * (1.05 - t * .5); c.lineWidth = 3.4; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(lean) * long * .6, py + Math.sin(lean) * long * .6, px + Math.cos(lean) * long * .84, py + Math.sin(lean) * long * .7 + long * .42); c.stroke(); } }
  };
  const palm = (x, y, tx, ty, wide, size) => {
    c.fillStyle = dark; c.strokeStyle = dark;
    for (let i = 0; i < 40; i++) { const t = i / 40, px = mix(x, tx, t * t * .7 + t * .3), py = mix(y, ty, t), w = mix(wide, wide * .46, t); c.beginPath(); c.ellipse(px, py, w, (y - ty) / 44, -.14, 0, 7); c.fill(); }
    for (const [angle, scale, droop] of [[-2.9, 1, 64], [-2.45, .96, 16], [-1.95, .8, -6], [-1.3, .8, -4], [-.72, .98, 18], [-.22, 1.04, 66], [.22, .8, 104], [-3.4, .78, 104], [-1.62, .66, -10]]) leaf(tx, ty, angle, size * scale, droop * size / 240);
    for (const [dx, dy] of [[-12, 12], [10, 15], [-1, 20]]) { c.beginPath(); c.arc(tx + dx, ty + dy, 10, 0, 7); c.fill(); }
  };
  c.lineCap = "round"; palm(150, H + 20, 262, 236, 21, 232); palm(-14, H + 20, 64, 346, 18, 196);
  c.strokeStyle = dark; for (const [angle, droop] of [[2.72, 40], [2.36, 96], [3.1, 8]]) leaf(W + 40, 30, angle, 310, droop);
  // Grass at their feet.
  for (let i = 0; i < 150; i++) { const x = rand() * 380 - 20, h = (24 + rand() * 58) * (1 - x / 470); c.lineWidth = 4; c.beginPath(); c.moveTo(x, H + 4); c.quadraticCurveTo(x + 2, H - h * .6, x + (rand() - .35) * 34, H - h); c.stroke(); }
  return { canvas, quality: .86 };
}

/** The title in two lines, each twice: waiting to be sung in white, and sung in yellow. */
const LINES = [["Berawal", 40, 560], ["dari warnet", 150, 790]], TALL = 300;
function title() {
  const plain = { fill: [[0, "#ffffff"], [.55, "#f4faff"], [1, "#9cc8ff"]], outline: [[30, "#ffffff"], [20, "#0c1c9c"]], deep: "#060a3c" }, sung = { fill: [[0, "#fffbd0"], [.45, "#ffe11e"], [1, "#ff7a00"]], outline: [[30, "#ffffff"], [20, "#c4081c"]], deep: "#4a0410" };
  return { quality: .9, canvas: layers(1000, TALL, 4, (c, i) => {
    const [text, x, width] = LINES[i >> 1], { fill, outline, deep } = i % 2 ? sung : plain;
    wordart(c, [[text, x, 214, width, 142]], { font: "Brush Script MT", size: 100, depth: Array.from({ length: 7 }, (_, k) => [20 - k * 2, 20 - k * 2, deep]), fill, outline: [] });
    for (const [line, colour] of outline) wordart(c, [[text, x, 214, width, 142]], { font: "Brush Script MT", size: 100, outline: [[line, colour]], fill: [[0, colour], [1, colour]] });
    wordart(c, [[text, x, 214, width, 142]], { font: "Brush Script MT", size: 100, fill });
  }) };
}
export default { pantai: beach, "judul-karaoke": title };
