// The computer after it was shut down: the tube of the monitor, and the desktop case below it with its lock, its turbo button and its lit number.
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, MeshBasicMaterial, MeshStandardMaterial, Path, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

const DARK = "#1d1b17", label = (w, h, paint) => new MeshStandardMaterial({ map: print(w * 8, h * 8, c => { c.scale(8, 8); paint(c); }), transparent: true, roughness: .6 });
/** Everything is measured from the middle of the page and from the foot of the picture. */
function computer(add, { page, top, bezel, glass, panel, led, round, wide, cd, floppy, sticker, knobs = 4 }, down) {
  const beige = plastic("#cfc4a4", .46, .25), pale = plastic("#d8cfb4", .42, .3), dark = matte(DARK, .9), bevel = { bevelEnabled: true, bevelSegments: 3, curveSegments: 14 };
  const plate = ([x, y, w, h], material, z = 0, r = 3, depth = 1.6) => add(new ExtrudeGeometry(rounded(w, h, r), { depth, ...bevel, bevelSize: 1, bevelThickness: 1 }), material, x + w / 2, y + h / 2, z);
  const flat = ([x, y, w, h], material, z, r = .5) => { const mesh = add(printed(rounded(w, h, r), w, h), material, x + w / 2, y + h / 2, z); mesh.castShadow = false; return mesh; };
  const disc = (x, y, r, depth, material, z) => { const shape = new CylinderGeometry(r, r, depth, 40); shape.rotateX(Math.PI / 2); return add(shape, material, x, y, z); };
  // The case, with one seam below its lid.
  add(new ExtrudeGeometry(rounded(page, top + 30, 6), { depth: 30, ...bevel, bevelSize: 3, bevelThickness: 4, bevelSegments: 5 }), beige, 0, top / 2 - 18, -34);
  flat([-page / 2, top - 7, page, 1], dark, .2);
  if (cd) {
    const [x, y] = cd; flat([x - 1, y - 1, 234, 68], dark, .2, 3); plate([x, y, 232, 66], pale, .2);
    flat([x + 9, y + 34, 214, 24], dark, 3.1, 2); plate([x + 10, y + 35, 212, 22], beige, 2.4, 2);
    flat([x + 128, y + 40, 86, 12], label(86, 12, c => { c.fillStyle = "#4a4538"; c.font = "italic 700 10px Georgia"; c.textAlign = "right"; c.fillText("52x max", 84, 9); }), 5.4);
    disc(x + 20, y + 17, 5.5, 2, matte("#8d8570", .7), 3); disc(x + 20, y + 17, 3, 2.2, dark, 3.1); plate([x + 40, y + 13, 30, 7], matte("#6f6855", .7), 2, 2, 1); for (let i = 0; i < 9; i++) flat([x + 42 + i * 3, y + 13.5, 1, 6], dark, 4.2);
    plate([x + 92, y + 14, 9, 5], matte("#2c5a34", .4), 2, 1, 1); for (const [at, paint] of [[166, c => { c.moveTo(8, 2.5); c.lineTo(12, 5); c.lineTo(8, 7.5); }], [196, c => { c.moveTo(6, 6); c.lineTo(10, 2); c.lineTo(14, 6); c.rect(6, 7, 8, 1.3); }]]) { plate([x + at, y + 12, 20, 10], beige, 2.4, 2, 2); flat([x + at, y + 12, 20, 10], label(20, 10, c => { c.fillStyle = DARK; c.beginPath(); paint(c); c.fill(); }), 6.5); }
  }
  if (floppy) {
    const [x, y] = floppy; flat([x - 1, y - 1, 156, 42], dark, .2, 3); plate([x, y, 154, 40], pale, .2);
    plate([x + 8, y + 19, 138, 10], beige, 2, 2, 1); flat([x + 12, y + 21.5, 130, 4], dark, 4.3, 1); plate([x + 56, y + 14, 42, 17], beige, 2.2, 3, 1); flat([x + 60, y + 21.5, 34, 4], dark, 4.5, 1);
    plate([x + 120, y + 5, 22, 9], plastic("#a89c7c", .5, .2), 2.4, 2, 3); plate([x + 14, y + 7, 9, 5], matte("#3c7a46", .4), 2, 1, 1);
  }
  if (sticker) {
    const [x, y] = sticker, paper = flat([x, y, 52, 20], label(52, 20, c => { c.fillStyle = "#ffe14a"; c.fillRect(0, 0, 52, 20); c.strokeStyle = "#15141a"; c.lineWidth = 1.4; c.strokeRect(1.6, 1.6, 48.8, 16.8); c.fillStyle = "#15141a"; c.font = "900 13.5px Arial"; c.textAlign = "center"; c.fillText("PC 07", 26, 14.8); }), .6); paper.rotation.z = -.03;
    for (let i = 0; i < 5; i++) plate([x + 64, y - 2 + i * 5, 90, 1.6], dark, -.6, .6, .4);
  }
  // The control panel: a grey plate let into the front, a window for the number, and what sits beside it.
  const [px, py, pw, ph] = panel; flat([px - 1.5, py - 1.5, pw + 3, ph + 3], dark, .2, 5); plate(panel, plastic("#93a098", .5, .3), .2, 4);
  const [lx, ly, lw, lh] = led; plate([lx - 2, ly - 2, lw + 4, lh + 4], plastic("#3a423d", .4, .5), 2, 3, 1); flat([lx, ly, lw, lh], matte("#06120a", .25), 4.2, 1.5);
  const { turbo, lock, power } = round, push = down ? -2.6 : 0, cap = down ? plastic("#b3a98b", .5, .2) : pale, ring = (x, y, r) => { disc(x, y, r + 2, 1.5, matte("#59635d", .6), 3); };
  ring(...turbo, 9); disc(...turbo, 9, 7, cap, 5 + push);
  ring(...lock, 9); disc(...lock, 9, 4, new MeshStandardMaterial({ color: "#d9dde0", metalness: .9, roughness: .28 }), 5); const rim = add(new TorusGeometry(6.4, .8, 8, 32), new MeshStandardMaterial({ color: "#aab0b5", metalness: .9, roughness: .3 }), lock[0], lock[1], 7.2); rim.castShadow = false;
  const slot = add(new BoxGeometry(2.2, 9, 1), dark, lock[0], lock[1], 7.4); slot.rotation.z = down ? -.9 : 0; slot.castShadow = false; disc(...lock, 1.9, 1, dark, 7.4);
  const mark = (x, y, r, z) => flat([x - r, y - r, r * 2, r * 2], label(r * 2, r * 2, c => { c.translate(r, r); c.strokeStyle = "#a01818"; c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.arc(0, .6, r * .46, -Math.PI * .3, Math.PI * 1.3); c.moveTo(0, -r * .6); c.lineTo(0, 0); c.stroke(); }), z);
  if (wide) { const [x, y, w, h] = wide; flat([x - 1.5, y - 1.5, w + 3, h + 3], matte("#59635d", .6), 3, 5); const key = add(new RoundedBoxGeometry(w, h, 8, 4, 2.6), cap, x + w / 2, y + h / 2, 5 + push); key.castShadow = !down; mark(x + 18, y + h / 2, 9, 9.3 + push); }
  else { ring(...power, 12); disc(...power, 12, 8, cap, 5.5 + push); mark(...power, 9, 9.8 + push); }
  // The foot of the monitor in the dark between both, then the monitor itself.
  add(new BoxGeometry(page * .5, 14, 60), matte("#6d6650", .9), 0, top + 4, -50);
  const [bw, bh, lower, side] = bezel, [gw, gh] = glass, foot = top + 8, mid = foot + lower + gh / 2;
  const front = rounded(bw, bh, 13, 0, foot + bh / 2), hole = new Path(); rounded(gw + 8, gh + 8, 17, 0, mid, hole); front.holes.push(hole);
  add(new ExtrudeGeometry(front, { depth: 12, ...bevel, bevelSize: 2.5, bevelThickness: 4, bevelSegments: 5 }), beige, 0, 0, -6);
  const inner = rounded(gw + 14, gh + 14, 18, 0, mid), opening = new Path(); rounded(gw, gh, 15, 0, mid, opening); inner.holes.push(opening); add(new ExtrudeGeometry(inner, { depth: 2, ...bevel, bevelSize: 2, bevelThickness: 3 }), matte("#77705a", .7), 0, 0, -6);
  flat([-gw / 2 - 2, mid - gh / 2 - 2, gw + 4, gh + 4], new MeshBasicMaterial({ color: "#000" }), -4, 16);
  // Its own knobs at the right, below the glass.
  const row = foot + lower / 2 - 1, right = Math.min(side, gw / 2), knob = plastic("#a89c7c", .5, .2); for (let i = 4 - knobs; i < 4; i++) plate([right - 106 + i * 15, row - 3, 10, 5], knob, 8.6, 1.5, 1.4); disc(right - 24, row - .5, 6, 4, knob, 11); plate([right - 42, row - 2.5, 7, 4], matte("#2f8a3e", .4), 8.6, 1, .6);
}
export const WIDE = { w: 720, h: 612, page: 714, top: 112, bezel: [616, 480, 27, 308], glass: [580, 434], panel: [72, 32, 232, 72], led: [84, 58, 96, 34], round: { turbo: [204, 78], lock: [241, 78], power: [280, 78] }, cd: [-346, 36], floppy: [-98, 64], sticker: [-96, 36] };
export const NARROW = { w: 624, h: 612, page: 700, top: 148, knobs: 2, bezel: [680, 480, 27, 118], glass: [644, 434], panel: [-100, 32, 200, 102], led: [-92, 92, 96, 34], round: { turbo: [30, 112], lock: [74, 112] }, wide: [-88, 40, 176, 32], cd: [-342, 52], floppy: [112, 62] };
const view = size => ({ w: size.w, h: size.h, ox: size.w / 2, oy: 0, scale: 1.5, sun: [-260, 420, 620], reach: size.w * .62, light: 1.9, fill: .3, environment: .26, exposure: .84, quality: .86 });
/** The same panel with everything pressed and the lock turned, on a sheet of its own. */
const pressed = size => { const [x, y, w, h] = size.panel; return () => shoot({ ...view(size), w, h, ox: -x, oy: -y, scale: 2 }, add => computer(add, size, true)); };

export default { casing: () => shoot(view(WIDE), add => computer(add, WIDE, false)), "casing-tekan": pressed(WIDE), "casing-hp": () => shoot(view(NARROW), add => computer(add, NARROW, false)), "casing-hp-tekan": pressed(NARROW) };
