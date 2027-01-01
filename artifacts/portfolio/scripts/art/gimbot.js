// The brick game as a moulded toy, seen straight on, after the E-9999 every market stall sold: a waisted shell, a
// printed plate around the glass, yellow buttons. Units: 1/94th of its height; the sheet is 60 by 106 of them.
import { CapsuleGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, PlaneGeometry, MeshPhysicalMaterial, Shape, Vector2 } from "three";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

/** Straight around the glass, drawn in under it, and full again where the hands go. */
function waisted(grow = 0) {
  const s = new Shape(), side = k => { const p = (x, y) => [k * (x + (x ? grow : 0)), y + Math.sign(y) * (Math.abs(y) > 40 ? grow : 0)]; return p; }, r = side(1), l = side(-1);
  s.moveTo(...r(0, -46)); s.lineTo(...r(9, -46)); s.bezierCurveTo(...r(18, -46), ...r(23.4, -40), ...r(23.4, -31)); s.bezierCurveTo(...r(23.4, -22), ...r(21.1, -20.5), ...r(21.1, -15.5)); s.bezierCurveTo(...r(21.1, -11), ...r(22.6, -10), ...r(22.6, -5));
  s.lineTo(...r(22.6, 40)); s.bezierCurveTo(...r(22.6, 44), ...r(20.6, 46), ...r(16.6, 46)); s.lineTo(...l(16.6, 46)); s.bezierCurveTo(...l(20.6, 46), ...l(22.6, 44), ...l(22.6, 40)); s.lineTo(...l(22.6, -5));
  s.bezierCurveTo(...l(22.6, -10), ...l(21.1, -11), ...l(21.1, -15.5)); s.bezierCurveTo(...l(21.1, -20.5), ...l(23.4, -22), ...l(23.4, -31)); s.bezierCurveTo(...l(23.4, -40), ...l(18, -46), ...l(9, -46)); s.lineTo(...l(0, -46));
  return s;
}
const PLATE = { w: 41.6, h: 58.6, y: 15.6 }, GLASS = { w: 31.5, h: 42, y: 17.4 };
const plate = () => print(832, 1172, c => {
  c.fillStyle = "#0c0e18"; c.fillRect(0, 0, 832, 1172);
  c.strokeStyle = "#f2c21a"; c.lineWidth = 7; c.beginPath(); c.roundRect(15, 15, 802, 1142, 34); c.stroke();
  const say = (text, x, y, size, colour, align) => { c.save(); c.translate(x, y); c.transform(1, 0, -.2, 1, 0, 0); c.font = `${size}px Impact`; c.textAlign = align; c.fillStyle = colour; c.fillText(text, 0, 0); c.restore(); };
  say("SUPER", 62, 78, 58, "#f2301c", "left"); say("25 IN 1", 776, 78, 58, "#fff", "right");
  // Loose pieces, outlined on both sides of the glass.
  const shapes = ["##|##", "###|.#.", "#|#|#|#", ".##|##.", "#.|#.|##", "###|#..", "#.|##|.#", "##.|.##"], colours = ["#f2c21a", "#35c86a", "#f2301c", "#38a8f0", "#f27ab8", "#f2c21a", "#35c86a", "#f2301c"];
  shapes.forEach((shape, i) => {
    const rows = shape.split("|"), q = 24, x0 = i % 2 ? 738 : 32, y0 = 190 + Math.floor(i / 2) * 196;
    c.strokeStyle = colours[i]; c.lineWidth = 6;
    rows.forEach((row, y) => [...row].forEach((cell, x) => { if (cell === "#") c.strokeRect(x0 + x * q, y0 + y * q, q, q); }));
  });
  say("BRICK GAME", 416, 1118, 108, "#f2c21a", "center");
});

const toy = () => shoot({ w: 60, h: 106, scale: 11, away: 90, wall: -9.5 }, add => {
  const shell = plastic("#1740b4", .32, .7), black = plastic("#0b0c10", .3, .6), yellow = plastic("#f0ac0e"), gap = matte("#050608"), grey = matte("#8c8d92", .35, .25);
  add(new ExtrudeGeometry(waisted(-1), { depth: 7, bevelEnabled: true, bevelSize: 2, bevelThickness: 2.8, bevelSegments: 10, curveSegments: 28 }), shell, 0, 0, -7);
  // Ribs for the thumbs.
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) add(new CapsuleGeometry(.5, 4.2, 4, 10).rotateX(Math.PI / 2), gap, side * 24.1, -26 - i * 1.9, -1.4);
  const face = rounded(PLATE.w, PLATE.h, 3, 0, PLATE.y);
  add(new ExtrudeGeometry(face, { depth: .5, bevelEnabled: true, bevelSize: .35, bevelThickness: .35, bevelSegments: 3 }), black, 0, 0, 2.4);
  add(printed(face, PLATE.w, PLATE.h, 0, PLATE.y), new MeshPhysicalMaterial({ roughness: .34, clearcoat: .35, clearcoatRoughness: .2, map: plate() }), 0, 0, 3.3);
  const rim = rounded(GLASS.w + 3, GLASS.h + 3, 1.6, 0, GLASS.y); rim.holes.push(rounded(GLASS.w, GLASS.h, .6, 0, GLASS.y));
  add(new ExtrudeGeometry(rim, { depth: 1, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelSegments: 2 }), grey, 0, 0, 2.9);
  add(new PlaneGeometry(GLASS.w, GLASS.h), matte("#8f9c6e", .5), 0, GLASS.y, 3.4);
  // Buttons are turned on a lathe, so the light rolls over their edges.
  const cap = (r, h) => new LatheGeometry([[1, 0], [1, .4], [.94, .7], [.8, .9], [.55, .98], [0, 1]].map(([x, y]) => new Vector2(r * x, h * y)), 40).rotateX(Math.PI / 2);
  for (const [x, y, r] of [[-11.4, -24.4, 3.9], [-11.4, -38.6, 3.9], [-18.5, -31.5, 3.9], [-4.3, -31.5, 3.9], [12.6, -30.4, 6.6]]) { add(new CylinderGeometry(r + .75, r + .75, .5, 40).rotateX(Math.PI / 2), gap, x, y, 2.5); add(cap(r, r > 5 ? 3 : 2.4), yellow, x, y, 2.6); }
  for (const x of [-17.4, -.6]) { add(new CapsuleGeometry(1.75, 2, 6, 16).rotateZ(Math.PI / 2), gap, x, -17.2, 1.3); add(new CapsuleGeometry(1.25, 2, 6, 16).rotateZ(Math.PI / 2), yellow, x, -17.2, 2.6); }
  for (let y = 0; y < 2; y++) for (let x = 0; x < 5; x++) add(new CylinderGeometry(.45, .45, .3, 10).rotateX(Math.PI / 2), gap, -3.6 + x * 2, -40.6 - y * 2, 2.72);
});
export default { gimbot: toy };
