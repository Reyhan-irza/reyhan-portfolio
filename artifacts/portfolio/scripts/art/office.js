// What stood next to the operator's computer: a nine-pin printer with its smoked lid, and the papers taped to the wall.
import { BoxGeometry, CylinderGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Shape, ExtrudeGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { cloud, gradient, mix, noise, picture, ramp, random, shade, sheet, smooth } from "./kit.js";
import { wordart } from "./lettering.js";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

/** 420 by 100 units; the paper comes up behind the lid, so nothing may stand behind that edge. */
function printer() {
  return shoot({ w: 420, h: 100, ox: 210, oy: 9, scale: 2.4, lift: 250, away: 900, sun: [-120, 260, 230], reach: 240, floor: 0, strength: .5, light: 2.3, fill: .22, environment: .2, exposure: .86 }, add => {
    const shell = plastic("#cfc9b4", .6, .1), dark = plastic("#77746a", .6, .1), black = matte("#1b1c20", .8);
    // The case: a tray with a front that leans back a little, closed by two cheeks.
    const side = new Shape(); side.moveTo(0, 0); side.lineTo(3, 32); side.quadraticCurveTo(4, 40, 14, 41); side.lineTo(150, 41); side.lineTo(150, 0); side.closePath();
    const block = (from, to, material, lift = 0) => { const geometry = new ExtrudeGeometry(side, { depth: to - from, bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.2, bevelSegments: 3 }); geometry.rotateY(Math.PI / 2); return add(geometry, material, from, lift, 0); };
    block(-199, 199, shell);
    add(new RoundedBoxGeometry(392, 5, 140, 3, 1.5), dark, 0, 1, -76);
    for (const x of [-181, 181]) { add(new RoundedBoxGeometry(36, 20, 118, 4, 5), shell, x, 47, -74); add(new BoxGeometry(22, .8, 60), dark, x, 57.2, -74); }
    // Inside: the platen, the rail of the head, and ribbon wheels, all seen through brown plastic.
    add(new BoxGeometry(326, 1, 96), black, 0, 42, -66);
    const roller = new CylinderGeometry(8, 8, 326, 32); roller.rotateZ(Math.PI / 2); add(roller, matte("#33363c", .5), 0, 50, -104);
    const rail = new CylinderGeometry(1.6, 1.6, 326, 12); rail.rotateZ(Math.PI / 2); add(rail, new MeshStandardMaterial({ color: "#c9ccd2", metalness: .9, roughness: .25 }), 0, 50, -76);
    const lid = new Shape(); lid.moveTo(0, 0); lid.lineTo(2, 9); lid.quadraticCurveTo(3, 13, 8, 14.5); lid.lineTo(82, 25); lid.lineTo(82, 22); lid.lineTo(9, 11); lid.lineTo(5, 0); lid.closePath();
    const cover = new ExtrudeGeometry(lid, { depth: 324, bevelEnabled: true, bevelSize: .6, bevelThickness: .6, bevelSegments: 2 }); cover.rotateY(Math.PI / 2);
    add(cover, new MeshPhysicalMaterial({ color: "#1c1410", roughness: .3, clearcoat: 1, clearcoatRoughness: .25, envMapIntensity: .8, transparent: true, opacity: .8 }), -162, 41, -18).castShadow = false;
    add(new BoxGeometry(60, 1.6, 3), dark, 0, 54.5, -23);
    // The knob that turns the platen.
    const knob = new CylinderGeometry(10, 10, 11, 40); knob.rotateZ(Math.PI / 2); add(knob, matte("#2a2b30", .7), 205, 46, -64);
    // Brand on the front, and the seam under it.
    add(new BoxGeometry(398, .9, 1), dark, 0, 8, 1.1);
    const name = rounded(74, 15, 1, 0, 0), map = print(740, 150, c => { c.fillStyle = "#34363c"; c.fillRect(0, 0, 740, 150); c.fillStyle = "#e9e6da"; c.font = "italic 900 84px Arial"; c.fillText("VIERLYK", 26, 90); c.fillStyle = "#f2c53a"; c.fillText("LX-90", 458, 90); c.fillStyle = "#b9b6aa"; c.font = "700 30px Arial"; c.fillText("9-PIN DOT MATRIX PRINTER", 32, 134); });
    const label = add(printed(name, 74, 15), new MeshStandardMaterial({ map, roughness: .5 }), -152, 24, 2.4); label.rotation.x = -.09; label.castShadow = false;
  });
}

/** A sheet with a little age, tape over its upper corners and a soft shadow on the wall. */
function taped(w, h, paint, { paper = "#f6f2e2", seed = 3, turn = 0 } = {}) {
  const [canvas, c] = sheet(w + 60, h + 70), rand = random(seed);
  c.translate((w + 60) / 2, (h + 70) / 2); c.rotate(turn); c.translate(-w / 2, -h / 2);
  c.save(); c.shadowColor = "rgba(20, 14, 6, .55)"; c.shadowBlur = 10; c.shadowOffsetX = 7; c.shadowOffsetY = 9; c.fillStyle = paper; c.fillRect(0, 0, w, h); c.restore();
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(c);
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(120, 84, 30, ${rand() * .05})`; c.beginPath(); c.arc(rand() * w, rand() * h, 10 + rand() * 60, 0, 7); c.fill(); }
  c.strokeStyle = "rgba(90, 70, 40, .22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h * .5); c.lineTo(w, h * .5 + 2); c.stroke(); c.restore();
  for (const [x, y, lean] of [[8, 4, -.7], [w - 8, 4, .72]]) { c.save(); c.translate(x, y); c.rotate(lean); c.fillStyle = "rgba(226, 196, 118, .86)"; c.fillRect(-34, -12, 68, 24); c.fillStyle = "rgba(255, 246, 210, .4)"; c.fillRect(-34, -12, 68, 6); c.restore(); }
  return { canvas, quality: .86 };
}
const line = (c, text, x, y, font, colour = "#1a1a1a", align = "center") => { c.font = font; c.fillStyle = colour; c.textAlign = align; c.fillText(text, x, y); };

/** The price, in the letters every copy of Word came with. */
const price = () => taped(300, 400, c => {
  wordart(c, [["BILLING", 28, 92, 244, 52]], { font: "Impact", bend: m => [16 * (1 - m * m), 1, 0], depth: [[6, 6, "#8a8a8a"], [4, 4, "#8a8a8a"]], outline: [[5, "#0a1a8c"]], fill: [[0, "#ffe23a"], [.5, "#ff8a1e"], [1, "#e0201c"]] });
  line(c, "1 JAM", 150, 186, "900 70px Arial", "#0a1a8c"); line(c, "Rp 2.500", 150, 264, "900 56px Arial", "#c4101c");
  c.fillStyle = "#1a1a1a"; c.fillRect(34, 296, 232, 3); line(c, "Ngeprint hitam putih", 150, 332, "700 22px Arial"); line(c, "Rp 500 / lembar", 150, 362, "700 22px Arial");
}, { seed: 5, turn: -.035 });
/** House rules, typed on a typewriter and copied too often. */
const rules = () => taped(310, 410, c => {
  line(c, "PERATURAN WARNET", 155, 52, "700 27px 'Courier New'"); c.fillRect(20, 62, 270, 2); c.fillRect(20, 67, 270, 2);
  ["1. Dilarang merokok.", "2. Dilarang ganti", "   wallpaper.", "3. Dilarang tidur di", "   depan komputer.", "4. Sandal dilepas di", "   depan pintu.", "5. Rusak berarti", "   membeli."].forEach((text, i) => line(c, text, 22, 104 + i * 29, "700 21px 'Courier New'", "#2a2a2a", "left"));
  line(c, "ttd. Operator", 284, 388, "italic 700 21px 'Courier New'", "#1a2f9c", "right");
}, { paper: "#efe2bd", seed: 8, turn: .03 });
/** What a call costs, as it hung in every booth. */
const tariff = () => taped(300, 330, c => {
  c.fillStyle = "#1446cc"; c.fillRect(0, 0, 300, 62); line(c, "DAFTAR TARIF", 150, 43, "900 32px Arial", "#ffffff");
  [["Lokal", "Rp 150"], ["Interlokal", "Rp 750"], ["SLJJ", "Rp 1.200"]].forEach(([name, cost], i) => { line(c, name, 20, 108 + i * 42, "700 27px Arial", "#1a1a1a", "left"); line(c, cost, 282, 108 + i * 42, "700 27px Arial", "#1a1a1a", "right"); c.fillRect(18, 118 + i * 42, 264, 2); });
  line(c, "Nanya ke Reyhan", 150, 248, "700 27px Arial", "#c4101c"); line(c, "GRATIS", 150, 306, "900 56px Arial", "#c4101c");
}, { paper: "#fbf8ea", seed: 21, turn: -.025 });
/** The poster that came in the box with the system. */
const poster = async () => {
  const sky = await picture("/src/assets/art/wallpaper-awan.webp");
  return taped(330, 450, c => {
    c.drawImage(sky, 380, 0, 560, 768, 0, 0, 330, 450); c.fillStyle = gradient(c, 0, 0, 0, 450, [[0, "rgba(0, 30, 120, .35)"], [.5, "rgba(0, 30, 120, 0)"], [1, "rgba(0, 20, 90, .5)"]]); c.fillRect(0, 0, 330, 450);
    wordart(c, [["Vierlyk", 26, 176, 214, 62]], { font: "Arial Black", fill: [[0, "#ffffff"], [1, "#ffffff"]], depth: [[5, 5, "rgba(0, 10, 60, .55)"]] });
    wordart(c, [["98", 236, 208, 74, 74]], { font: "Arial Black", fill: [[0, "#ffe23a"], [1, "#ff9a1e"]], depth: [[5, 5, "rgba(0, 10, 60, .55)"]] });
    line(c, "Lebih cepat. Lebih", 165, 268, "700 25px Arial", "#ffffff"); line(c, "gampang hang.", 165, 298, "700 25px Arial", "#ffffff");
    c.fillStyle = "#ffffff"; c.fillRect(0, 400, 330, 50); line(c, "Perlu Pentium II dan RAM 32 MB", 165, 432, "700 18px Arial", "#0a1a5c");
  }, { paper: "#ffffff", seed: 12, turn: .012 });
};
export default { printer, "kertas-billing": price, "kertas-aturan": rules, "kertas-tarif": tariff, "poster-98": poster };
