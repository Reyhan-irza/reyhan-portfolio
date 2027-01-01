// A VCD rental of the late nineties: a set with a player under it to try the discs on, a phone with an aerial, discs in
// their sleeves and the racks behind the counter. Units of the objects: pixels of a screen 316 high.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, PlaneGeometry, Shape, SphereGeometry } from "three";
import { projects } from "/src/content/projects.ts";
import { cloud, gradient, random, sheet, shade } from "./kit.js";
import { wordart } from "./lettering.js";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

/** All of it stands on the same counter and is seen by the same camera. */
const SET = { lift: 330, away: 900, sun: [-260, 620, 760], reach: 340, floor: 0, light: 2.3, fill: .55 };
const bevel = (depth, size, more = {}) => ({ depth, bevelEnabled: true, bevelSize: size, bevelThickness: size, bevelSegments: 4, curveSegments: 16, ...more });
const TUBE = { w: 258, h: 190, x: 0, y: 181 };

const set = () => shoot({ w: 320, h: 316, oy: 16, scale: 2, ...SET }, add => {
  const silver = plastic("#a9aab0", .38, .35), dark = plastic("#26272c", .5, .25), black = plastic("#08090b", .2, .8), slot = matte("#050506"), grey = matte("#5d5e66", .6);
  // The player: a flat silver box on four feet.
  for (const x of [-120, 120]) add(new CylinderGeometry(9, 9, 5, 20), slot, x, 2.5, -24);
  add(new ExtrudeGeometry(rounded(292, 34, 2, 0, 22), bevel(170, 1.2)), silver, 0, 0, -171.2);
  add(new ExtrudeGeometry(rounded(100, 9, 1, -44, 27), bevel(2, .6)), plastic("#b9bac0", .34, .4), 0, 0, -.4);
  add(new PlaneGeometry(103, 12), slot, -44, 27, .12);
  add(new ExtrudeGeometry(rounded(74, 16, 1.5, 54, 24), bevel(1, .5)), black, 0, 0, -.4);
  for (const x of [108, 126]) add(new ExtrudeGeometry(rounded(14, 8, 1.5, x, 24), bevel(2, .6)), plastic("#8d8f98", .4, .3), 0, 0, 0);
  add(printed(rounded(286, 30, 1, 0, 22), 286, 30, 0, 22), Object.assign(matte("#fff", .6), { map: print(1144, 120, c => {
    c.fillStyle = "#26272c"; c.font = "italic 700 30px 'Arial'"; c.fillText("Vierlyk", 16, 42); c.font = "700 17px Arial"; c.fillText("VIDEO CD PLAYER", 16, 70); c.font = "15px Arial"; c.fillText("3 DISC  KARAOKE", 16, 94);
    c.font = "700 14px Arial"; c.fillText("SKIP", 984, 100); c.fillText("SKIP", 1056, 100); c.fillText("OPEN/CLOSE", 340, 88);
  }), transparent: true }), 0, 0, .25);
  // The set on top of it.
  for (const x of [-104, 104]) add(new BoxGeometry(44, 6, 60), slot, x, 41, -50);
  const front = rounded(304, 238, 13, 0, 163); front.holes.push(rounded(TUBE.w + 12, TUBE.h + 12, 17, TUBE.x, TUBE.y));
  add(new ExtrudeGeometry(front, bevel(26, 3.2)), dark, 0, 0, -29.2);
  const rim = rounded(TUBE.w + 13, TUBE.h + 13, 17, TUBE.x, TUBE.y); rim.holes.push(rounded(TUBE.w, TUBE.h, 13, TUBE.x, TUBE.y));
  add(new ExtrudeGeometry(rim, bevel(10, 2)), plastic("#101114", .35, .5), 0, 0, -17);
  add(new BoxGeometry(276, 206, 150), plastic("#1d1e22", .6, .2), 0, 166, -106);
  add(new PlaneGeometry(TUBE.w + 6, TUBE.h + 6), plastic("#0c1512", .2, 1), TUBE.x, TUBE.y, -12);
  // Under the glass: a badge, a lamp, a row of keys and a loudspeaker on each side.
  add(printed(rounded(290, 30, 1, 0, 62), 290, 30, 0, 62), Object.assign(matte("#fff", .5), { map: print(1160, 120, c => {
    c.fillStyle = "#c9cad0"; c.font = "700 44px Arial"; c.textAlign = "center"; c.fillText("VIERLYK", 580, 62); c.font = "20px Arial"; c.fillStyle = "#8d8f98"; c.fillText("21 INCH STEREO", 580, 92);
  }), transparent: true }), 0, 0, .35);
  for (const side of [-1, 1]) for (let i = 0; i < 17; i++) add(new BoxGeometry(2, 17, 1.4), slot, side * (92 + i * 3.4) - (side > 0 ? 0 : 0), 62, .4);
  for (let i = 0; i < 4; i++) add(new ExtrudeGeometry(rounded(7, 4, 1, 42 + i * 10.5, 62), bevel(1.4, .5)), grey, 0, 0, 0);
  add(new CylinderGeometry(1.7, 1.7, 2, 16).rotateX(Math.PI / 2), Object.assign(matte("#ff2a18", .4), { emissive: matte("#ff2a18").color, emissiveIntensity: .9 }), -46, 62, 1);
});

/** The open tray. Its far edge is the slot; the page slides it in under the front of the player. */
const tray = () => shoot({ w: 120, h: 60, ox: 60, oy: 33, scale: 2, ...SET, lift: 330 - 27, floor: undefined }, add => {
  const ring = (out, into, z, color) => { const shape = new Shape(); shape.absarc(0, 0, out, 0, Math.PI * 2); if (into) shape.holes.push(new Shape().absarc(0, 0, into, 0, Math.PI * 2, true)); add(new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), matte(color, .6), 0, z, 46); };
  add(new ExtrudeGeometry(rounded(96, 92, 7), bevel(4, 1)).rotateX(-Math.PI / 2), plastic("#55565d", .5, .2), 0, -3, 46);
  ring(43, 12, 1.5, "#3c3d44"); ring(12, 0, 1.8, "#6a6b73"); ring(6, 0, 3, "#9a9ba3");
  add(new ExtrudeGeometry(rounded(100, 9, 1), bevel(2, .6)), plastic("#b9bac0", .34, .4), 0, -2, 91);
});

/** Discs seen square on, side by side: a printed label on each. */
const DISC = 176;
function discs() {
  const [canvas, c] = sheet(DISC * projects.length, DISC);
  projects.forEach(({ tape, color, ink }, i) => {
    const r = DISC / 2 - 3; c.save(); c.translate(DISC * (i + .5), DISC / 2);
    // The bare rim plays in all colours.
    const shine = c.createConicGradient(.6, 0, 0); ["#e8eaf0", "#9fb4d8", "#f0e0f4", "#c8f0dc", "#f4f0c8", "#b8bcc8", "#eef0f6", "#a8c4e8", "#f4d8e4", "#d0f0e0", "#b8bcc8", "#e8eaf0"].forEach((stop, k, all) => shine.addColorStop(k / (all.length - 1), stop));
    c.fillStyle = shine; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.fillStyle = color; c.beginPath(); c.arc(0, 0, r - 5, 0, 7); c.fill();
    c.save(); c.clip(); c.fillStyle = gradient(c, -r, -r, r, r, [[0, "rgba(255, 255, 255, .45)"], [.5, "rgba(255, 255, 255, 0)"], [1, "rgba(0, 0, 0, .3)"]]); c.fillRect(-r, -r, r * 2, r * 2);
    c.fillStyle = ink; c.globalAlpha = .9; c.fillRect(-r, 34, r * 2, 5); c.globalAlpha = 1;
    c.textAlign = "center"; c.font = "46px Impact"; const wide = c.measureText(tape).width; c.save(); c.translate(0, -28); c.scale(Math.min(1, 118 / wide), wide > 118 ? .8 : 1); c.fillText(tape, 0, 0); c.restore();
    c.font = "700 15px Arial"; c.fillText("VIDEO CD", 0, 56); c.restore();
    c.fillStyle = "#d7dae2"; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill(); c.strokeStyle = "rgba(0, 0, 0, .35)"; c.lineWidth = 2; c.stroke();
    c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.globalCompositeOperation = "source-over"; c.stroke();
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.strokeStyle = "rgba(20, 24, 40, .7)"; c.stroke(); c.restore();
  });
  return { canvas, quality: .88 };
}

/** A phone with an aerial, grown a tall screen. */
const LCD = { w: 62, h: 108, y: 126 };
const phone = () => shoot({ w: 110, h: 244, ox: 47, oy: 10, scale: 2, ...SET, reach: 200 }, add => {
  const navy = plastic("#1c2c66", .4, .5), face = plastic("#aab2c4", .36, .5), key = plastic("#dfe3ec", .4, .3), black = plastic("#07080a", .2, .9), slot = matte("#08090c");
  add(new CylinderGeometry(4.6, 5.4, 26, 20), navy, 27, 206, -12); add(new SphereGeometry(4.7, 20, 12), navy, 27, 219, -12);
  const body = new Shape(); body.moveTo(0, 2); body.bezierCurveTo(26, 2, 37, 8, 38, 24); body.bezierCurveTo(39, 44, 42, 62, 42, 84); body.lineTo(42, 176); body.bezierCurveTo(42, 192, 32, 198, 0, 199); body.bezierCurveTo(-32, 198, -42, 192, -42, 176); body.lineTo(-42, 84); body.bezierCurveTo(-42, 62, -39, 44, -38, 24); body.bezierCurveTo(-37, 8, -26, 2, 0, 2);
  add(new ExtrudeGeometry(body, bevel(16, 3, { bevelSegments: 8 })), navy, 0, 0, -22);
  add(new ExtrudeGeometry(rounded(72, 184, 20, 0, 100), bevel(2, 1)), face, 0, 0, -3.4);
  const rim = rounded(LCD.w + 9, LCD.h + 9, 6, 0, LCD.y); rim.holes.push(rounded(LCD.w, LCD.h, 2, 0, LCD.y)); add(new ExtrudeGeometry(rim, bevel(2, .7)), black, 0, 0, -1.6);
  add(new PlaneGeometry(LCD.w, LCD.h), matte("#9fb37a", .6), 0, LCD.y, .1);
  for (let i = 0; i < 5; i++) add(new ExtrudeGeometry(rounded(2, 5, .9, -10 + i * 5, 189), { depth: .4, bevelEnabled: false }), slot, 0, 0, -.2);
  add(new ExtrudeGeometry(rounded(22, 8, 4, 0, 59), bevel(1.4, .8)), plastic("#2f9e5b", .4, .4), 0, 0, -.6);
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) add(new ExtrudeGeometry(rounded(16, 8, 3.6, (column - 1) * 20, 45 - row * 12.5 - (column === 1 ? 1.6 : 0)), bevel(1.4, .8)), key, 0, 0, -.6);
  add(printed(rounded(72, 184, 20, 0, 100), 72, 184, 0, 100), Object.assign(matte("#fff", .6), { transparent: true, map: print(576, 1472, c => {
    const say = (text, x, y, size, colour, weight = 700) => { c.font = `${weight} ${size}px Arial`; c.fillStyle = colour; c.textAlign = "center"; c.fillText(text, (x + 36) * 8, (192 - y) * 8); };
    say("VIERLYK", 0, 182, 34, "#1c2c66"); "123456789".split("").forEach((digit, i) => say(digit, (i % 3 - 1) * 20, 43 - Math.floor(i / 3) * 12.5 - (i % 3 === 1 ? 1.6 : 0), 46, "#1c2c66"));
  }) }), 0, 0, 1.9);
});

/** Racks full of rented films behind the counter, out of the light, and the counter itself. */
function racks() {
  const W = 1366, H = 768, [canvas, c] = sheet(W, H), rand = random(41), desk = 690;
  c.fillStyle = "#1c0f08"; c.fillRect(0, 0, W, H);
  const hues = [[8, 70], [28, 80], [46, 85], [120, 40], [190, 60], [215, 65], [280, 45], [335, 65], [0, 0]];
  const cover = (x, y, w, h) => {
    const [hue, full] = hues[Math.floor(rand() * hues.length)], light = 24 + rand() * 26, second = (hue + 40 + rand() * 160) % 360;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = gradient(c, x, y, x + w * .4, y + h, [[0, `hsl(${hue} ${full}% ${light + 16}%)`], [1, `hsl(${second} ${full * .8}% ${light * .6}%)`]]); c.fillRect(x, y, w, h);
    // A face or two, a sun, a title: enough of a film poster at this size.
    c.fillStyle = `hsl(24 50% ${44 + rand() * 20}%)`; for (let i = 0, n = 1 + Math.floor(rand() * 2); i < n; i++) { const fx = x + w * (.3 + i * .36 + rand() * .08), fy = y + h * (.4 + rand() * .1); c.beginPath(); c.ellipse(fx, fy, w * .13, h * .15, 0, 0, 7); c.fill(); c.fillRect(fx - w * .19, fy + h * .15, w * .38, h * .5); }
    c.fillStyle = `hsl(${second} 80% 70%)`; const bar = h * (.07 + rand() * .06); c.fillRect(x + w * .1, y + h * .74, w * (.5 + rand() * .3), bar); c.fillRect(x + w * .1, y + h * .74 + bar * 1.5, w * (.3 + rand() * .3), bar * .5);
    c.restore(); c.fillStyle = "rgba(255, 255, 255, .2)"; c.fillRect(x, y, w, 2); c.fillRect(x, y, 2, h);
  };
  for (let row = 0; row < 4; row++) {
    const y = -44 + row * 188, h = 150;
    for (let x = -30 + rand() * 20; x < W; x += 112) cover(x, y + rand() * 5, 104, h);
    c.fillStyle = "#7a4a26"; c.fillRect(0, y + h + 4, W, 26); c.fillStyle = "#a86a38"; c.fillRect(0, y + h + 4, W, 5); c.fillStyle = "#3a2010"; c.fillRect(0, y + h + 30, W, 8);
    for (let x = 60; x < W; x += 224) { c.fillStyle = "#efe2bd"; c.fillRect(x, y + h + 8, 84, 17); c.fillStyle = "#7a1c14"; c.fillRect(x + 8, y + h + 14, 50 + rand() * 20, 5); }
  }
  // Only the lamp over the counter is on.
  c.fillStyle = "rgba(24, 10, 6, .56)"; c.fillRect(0, 0, W, desk); const lamp = c.createRadialGradient(W / 2, 250, 60, W / 2, 250, 900); lamp.addColorStop(0, "rgba(255, 190, 100, .17)"); lamp.addColorStop(1, "rgba(10, 2, 0, .45)"); c.fillStyle = lamp; c.fillRect(0, 0, W, desk);
  // The counter: veneer with a worn front edge.
  shade(c, (x, y) => { const grain = cloud(x / 260, y / 7, 3), edge = y > desk + 34, k = (edge ? .62 : .9 + (y - desk) / 400) + grain * .5 - .25; return [158 * k, 98 * k, 52 * k]; }, desk);
  c.fillStyle = "#e0a466"; c.fillRect(0, desk + 32, W, 3); c.fillStyle = "rgba(0, 0, 0, .5)"; c.fillRect(0, desk, W, 3);
  return { canvas, quality: .8 };
}

/** The head of the sleeve, set wide in the capitals of every rental, between two discs. */
function head() {
  const [canvas, c] = sheet(560, 72); c.textAlign = "center"; c.fillStyle = "#8c1a14"; c.save(); c.translate(280, 54); c.scale(1.28, 1); c.font = "700 54px 'Times New Roman'"; c.fillText("PROYEK SAYA", 0, 0, 340); c.restore();
  for (const x of [32, 528]) { c.beginPath(); c.arc(x, 36, 29, 0, 7); c.arc(x, 36, 8, 0, 7, true); c.fill(); c.strokeStyle = "#f4e7c4"; c.lineWidth = 2.5; for (const r of [14, 25]) { c.beginPath(); c.arc(x, 36, r, 0, 7); c.stroke(); } c.fillStyle = "#f4e7c4"; for (const a of [-.9, 2.24]) { c.beginPath(); c.moveTo(x, 36); c.arc(x, 36, 29, a, a + .5); c.fill(); } c.fillStyle = "#8c1a14"; }
  return { canvas, quality: .9 };
}
/** What the set shows with no disc in the player. */
function start() {
  const [canvas, c] = sheet(516, 380); c.fillStyle = gradient(c, 0, 0, 0, 380, [[0, "#0a1a9a"], [.55, "#1038d8"], [1, "#0a1a80"]]); c.fillRect(0, 0, 516, 380);
  const glow = c.createRadialGradient(258, 190, 10, 258, 190, 260); glow.addColorStop(0, "rgba(120, 190, 255, .65)"); glow.addColorStop(1, "rgba(120, 190, 255, 0)"); c.fillStyle = glow; c.fillRect(0, 0, 516, 380);
  wordart(c, [["Vierlyk", 92, 208, 330, 74]], { font: "Arial", size: 100, slant: .22, depth: [[6, 5, "#040a4a"], [4, 3.4, "#040a4a"], [2, 1.7, "#040a4a"]], fill: [[0, "#fff"], [.48, "#a8c8f8"], [.5, "#5a80c8"], [1, "#e8f4ff"]], outline: [[5, "#06106a"]] });
  c.textAlign = "center"; c.fillStyle = "#ffe23a"; c.font = "700 27px Arial"; c.fillText("VIDEO CD PLAYER", 258, 258);
  return { canvas, quality: .86 };
}
/** A rubber stamp, pressed on in a hurry. */
function stamp() {
  const [canvas, c] = sheet(280, 120), rand = random(7); c.translate(140, 60); c.rotate(-.13); c.strokeStyle = c.fillStyle = "#c0241c"; c.lineWidth = 7; c.strokeRect(-116, -33, 232, 66); c.lineWidth = 2; c.strokeRect(-108, -25, 216, 50);
  c.textAlign = "center"; c.font = "700 31px Arial"; c.fillText("PROJECT DEMO", 0, 11, 196); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i++) { c.globalAlpha = rand() * .8; c.fillRect(rand() * 280 - 140, rand() * 120 - 60, 2 + rand() * 6, 1 + rand() * 3); }
  return { canvas, quality: .9 };
}
export default { "tv-vcd": set, "baki-vcd": tray, cakram: discs, "hp-antena": phone, "rak-vcd": racks, "judul-proyek": head, "stempel-demo": stamp, "layar-vcd": start };
