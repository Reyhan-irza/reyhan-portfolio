// A telephone shop: the enamel board over the door, the push-button phone of a booth, and its handset on a sheet of its own.
import { ExtrudeGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, CircleGeometry, CylinderGeometry } from "three";
import { cloud, gradient, random, sheet } from "./kit.js";
import { wordart } from "./lettering.js";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

const LINE = "LOKAL - INTERLOKAL - SLJJ - SLI";
/** White enamel in an aluminium frame, rained on for years. */
function board(w, h, paint, seed) {
  const [canvas, c] = sheet(w + 24, h + 30), rand = random(seed), frame = 15;
  c.translate(8, 6);
  c.save(); c.shadowColor = "rgba(8, 20, 30, .6)"; c.shadowBlur = 8; c.shadowOffsetX = 8; c.shadowOffsetY = 12; c.fillStyle = "#9aa2a6"; c.fillRect(0, 0, w, h); c.restore();
  c.fillStyle = gradient(c, 0, 0, 0, h, [[0, "#e6ebee"], [.05, "#8b9398"], [.5, "#b9c0c4"], [.95, "#7d858a"], [1, "#565d61"]]); c.fillRect(0, 0, w, h);
  c.fillStyle = gradient(c, 0, frame, 0, h - frame, [[0, "#f4f6f0"], [.6, "#fbfbf6"], [1, "#e6e8de"]]); c.fillRect(frame, frame, w - frame * 2, h - frame * 2);
  c.fillStyle = "rgba(40, 50, 60, .45)"; c.fillRect(frame, frame, w - frame * 2, 5); c.fillRect(frame, frame, 5, h - frame * 2);
  c.save(); c.beginPath(); c.rect(frame, frame, w - frame * 2, h - frame * 2); c.clip(); paint(c);
  // Streaks below the screws, and dust along the lower edge.
  for (const x of [42, w * .34, w * .66, w - 42]) for (let i = 0; i < 7; i++) { const sx = x + (rand() - .5) * 16, long = 24 + rand() * h * .42; c.fillStyle = gradient(c, 0, frame, 0, frame + long, [[0, "rgba(150, 78, 30, .34)"], [1, "rgba(150, 78, 30, 0)"]]); c.fillRect(sx, frame, 1.5 + rand() * 3, long); }
  const image = c.getImageData(0, 0, canvas.width, canvas.height); for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) { const i = (y * canvas.width + x) * 4, k = Math.max(0, cloud(x / 70, y / 26, seed, 4) - .5) * 70 * (y / canvas.height); image.data[i] -= k * .7; image.data[i + 1] -= k * .8; image.data[i + 2] -= k; } c.putImageData(image, 0, 0);
  c.restore();
  for (const x of [42, w * .34, w * .66, w - 42]) { c.fillStyle = "#6b6f72"; c.beginPath(); c.arc(x, frame + 12, 5, 0, 7); c.fill(); c.fillStyle = "#d8dcde"; c.fillRect(x - 3, frame + 10, 5, 2); }
  return { canvas, quality: .86 };
}
const blue = { font: "Arial Black", size: 100, depth: [[7, 7, "#0a1030"], [5, 5, "#0a1030"], [3, 3, "#0a1030"]], outline: [[13, "#0a1446"]], fill: [[0, "#2f6cf0"], [.5, "#1446cc"], [1, "#0c2f9c"]], shine: [2.5, "rgba(190, 215, 255, .55)"] };
const red = (c, x, y, size, width) => { c.font = `900 ${size}px Arial`; c.textAlign = "center"; c.fillStyle = "#d4101c"; const k = width / c.measureText(LINE).width; c.save(); c.translate(x, y); c.scale(k, 1); c.fillText(LINE, 0, 0); c.restore(); };
const wide = () => board(1180, 246, c => { wordart(c, [["HUBUNGI SAYA", 62, 150, 1050, 92]], blue); red(c, 590, 212, 38, 940); }, 4);
const narrow = () => board(430, 262, c => { wordart(c, [["HUBUNGI", 36, 104, 356, 66]], { ...blue, outline: [[10, "#0a1446"]] }); wordart(c, [["SAYA", 88, 190, 252, 66]], { ...blue, outline: [[10, "#0a1446"]] }); red(c, 215, 232, 23, 372); }, 9);

const ivory = (rough = .42) => plastic("#d6c9a2", rough, .35);
const DIGITS = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", ""], ["#", ""]];
/** The phone from the front. `memory` and `pad` say where the blocks of keys stand; the page puts the names on the memory keys. */
function phone({ w, h, body: [bw, bh], wells: [wx, wy], memory, pad }) {
  return shoot({ w, h, scale: 2.2, sun: [-60, 110, 190], reach: w * .62, wall: -14, strength: .62, light: 2.3, fill: .25, environment: .3, exposure: .88, quality: .88 }, add => {
    const shape = rounded(bw, bh, 15), bevel = { bevelEnabled: true, bevelSize: 5, bevelThickness: 6, bevelSegments: 5 };
    add(new ExtrudeGeometry(shape, { depth: 10, ...bevel, curveSegments: 20 }), ivory(), 0, 0, -10);
    // The cradle: a hollow for the ear piece and one for the mouth piece, with the hook between them.
    for (const side of [-1, 1]) {
      const well = new CircleGeometry(1, 40); well.scale(wx * .29, bh > bw ? 15 : 18, 1); add(well, matte("#6e6549", .9), side * wx, wy, 6.2).castShadow = false;
      const inner = new CircleGeometry(1, 40); inner.scale(wx * .25, bh > bw ? 11 : 14, 1); add(inner, matte("#3c3628", 1), side * wx, wy - 1.5, 6.4).castShadow = false;
    }
    add(new ExtrudeGeometry(rounded(16, 9, 3), { depth: 7, bevelEnabled: true, bevelSize: 1, bevelThickness: 1 }), plastic("#f2eee2", .3, .6), wx, wy + 1, 6);
    // A lowered panel under each block of keys.
    const panel = (x, y, pw, ph) => { const hole = rounded(pw + 5, ph + 5, 7, x, y), rim = rounded(pw, ph, 5, x, y, new Path()); hole.holes.push(rim); add(new ExtrudeGeometry(hole, { depth: 1, bevelEnabled: true, bevelSize: .8, bevelThickness: .8 }), plastic("#b3a780", .5, .2), 0, 0, 5.4); add(printed(rounded(pw, ph, 5), pw, ph), matte("#4b4637", .9), x, y, 6.1).castShadow = false; };
    const grid = ({ x, y, columns, rows, dx, dy }, draw) => { for (let i = 0; i < columns * rows; i++) draw(x + (i % columns - (columns - 1) / 2) * dx, y - (Math.floor(i / columns) - (rows - 1) / 2) * dy, i); };
    panel(memory.x, memory.y, memory.dx * memory.columns + 2, memory.dy * memory.rows + 2); panel(pad.x, pad.y, pad.dx * pad.columns + 2, pad.dy * pad.rows + 2);
    // Every memory key is a clear cap over a strip of paper; the second one is for mail and has a yellow strip.
    grid(memory, (x, y, i) => { const cap = new ExtrudeGeometry(rounded(memory.kw - 3, memory.kh - 3, 3), { depth: 5, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 2, bevelSegments: 3 }); add(cap, new MeshPhysicalMaterial({ color: i === 1 ? "#ffd83a" : "#f4efdc", roughness: .22, clearcoat: 1, clearcoatRoughness: .1 }), x, y, 6); });
    grid(pad, (x, y, i) => {
      const cap = new ExtrudeGeometry(rounded(pad.kw - 3, pad.kh - 3, 4), { depth: 6, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 2, bevelSegments: 3 }); add(cap, plastic("#e9e4d4", .4, .4), x, y, 6);
      const [digit, letters] = DIGITS[i], map = print(pad.kw * 8, pad.kh * 8, c => { c.fillStyle = "#e9e4d4"; c.fillRect(0, 0, 999, 999); c.fillStyle = "#14141c"; c.textAlign = "center"; c.textBaseline = "middle"; const mid = pad.kw * 4, both = letters && pad.kw > 40; c.font = `900 ${pad.kh * 6}px Arial`; c.fillText(digit, both ? mid * .62 : mid, pad.kh * (digit === "*" ? 5.2 : 4.3)); if (both) { c.font = `700 ${pad.kh * 2.7}px Arial`; c.fillText(letters, mid * 1.36, pad.kh * 4.5); } });
      add(printed(rounded(pad.kw - 3, pad.kh - 3, 4), pad.kw - 3, pad.kh - 3), new MeshStandardMaterial({ map, roughness: .5 }), x, y, 14.1).castShadow = false;
    });
  });
}
export const WIDE = { w: 360, h: 204, body: [326, 168], wells: [122, 62], memory: { x: -59, y: -22, columns: 2, rows: 3, dx: 97, dy: 36, kw: 94, kh: 33 }, pad: { x: 103, y: -22, columns: 3, rows: 4, dx: 32, dy: 27, kw: 29, kh: 24 } };
export const NARROW = { w: 216, h: 318, body: [196, 292], wells: [72, 126], memory: { x: 0, y: 48, columns: 2, rows: 3, dx: 92, dy: 39, kw: 90, kh: 37 }, pad: { x: 0, y: -78, columns: 3, rows: 4, dx: 61, dy: 31, kw: 58, kh: 28 } };

/** The handset as it lies across the hooks, 340 by 84 units. */
const handset = () => shoot({ w: 340, h: 84, oy: 44, scale: 2.2, sun: [-60, 110, 190], reach: 190, wall: -22, strength: .55, light: 2.3, fill: .25, environment: .3, exposure: .9, quality: .88 }, add => {
  const bar = new Shape(); bar.moveTo(-154, -12); bar.bezierCurveTo(-158, 2, -154, 15, -138, 19); bar.quadraticCurveTo(0, 30, 138, 19); bar.bezierCurveTo(154, 15, 158, 2, 154, -12); bar.bezierCurveTo(151, -25, 140, -28, 124, -28); bar.bezierCurveTo(108, -28, 102, -22, 96, -12); bar.quadraticCurveTo(88, 0, 64, 1); bar.lineTo(-64, 1); bar.quadraticCurveTo(-88, 0, -96, -12); bar.bezierCurveTo(-102, -22, -108, -28, -124, -28); bar.bezierCurveTo(-140, -28, -151, -25, -154, -12); bar.closePath();
  add(new ExtrudeGeometry(bar, { depth: 10, bevelEnabled: true, bevelSize: 6, bevelThickness: 9, bevelSegments: 8, curveSegments: 24 }), ivory(.36), 0, 0, 0);
  const inset = rounded(74, 10, 4, 0, 13), map = print(740, 100, c => { c.fillStyle = "#b9ac84"; c.fillRect(0, 0, 740, 100); c.fillStyle = "#3a3320"; c.font = "italic 900 74px Arial"; c.textAlign = "center"; c.fillText("VIERLYTEL", 370, 76); });
  add(printed(inset, 74, 10, 0, 13), new MeshStandardMaterial({ map, roughness: .6 }), 0, 0, 19.2).castShadow = false;
  const plug = new CylinderGeometry(5, 5, 12, 20); add(plug, matte("#3c3628"), -146, -33, 6);
});

export default { "papan-wartel": wide, "papan-wartel-hp": narrow, telepon: () => phone(WIDE), "telepon-hp": () => phone(NARROW), gagang: handset };
