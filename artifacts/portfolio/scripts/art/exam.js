// Exam day: the desk with what is scratched into it, a 2B pencil, an eraser, the slip with the leaked answer, and the stamp.
import { ConeGeometry, CylinderGeometry, Group, LatheGeometry, MeshStandardMaterial, Vector2 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { dither } from "../../src/lib/pixel.ts";
import { cloud, mix, random, sheet, smooth } from "./kit.js";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

/** Two boards of a school desk, already in the pixels of the page, as a tile. */
function desk() {
  const w = 320, h = 144, [canvas, c] = sheet(w, h), image = c.createImageData(w, h);
  const grain = (x, y, seed) => cloud(x / 64, y / 2.6 + cloud(x / 90, y / 30, seed + 3, 2) * 7, seed, 4) * .7 + cloud(x / 150, y / 14, seed + 9, 3) * .5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // Blended with itself over the last third, so the tile closes.
    const seed = y < 72 ? 5 : 31, fade = smooth(w * .66, w, x), t = mix(grain(x, y, seed), grain(x - w, y, seed), fade), edge = y % 72, seam = edge < 1 ? .42 : edge < 2 ? 1.14 : edge > 70 ? .8 : 1, i = (y * w + x) * 4;
    const k = (.68 + t * .52) * seam; image.data.set([190 * k, 134 * k, 76 * k, 255], i);
  }
  c.putImageData(image, 0, 0); dither(c, [12, 12, 10]);
  return { canvas, quality: 1 };
}

/** Correction fluid and a compass point: every desk has a history. */
function scribbles() {
  const [canvas, c] = sheet(680, 150), rand = random(8);
  const scratch = (text, x, y, font, turn) => { c.save(); c.translate(x, y); c.rotate(turn); c.font = font; c.textAlign = "center"; c.lineJoin = "round"; c.strokeStyle = "#f0c890"; c.lineWidth = 2; c.strokeText(text, 2, 2); c.fillStyle = "#55300f"; c.fillText(text, 0, 0); c.restore(); };
  c.fillStyle = "#f4f4ee"; c.save(); c.translate(196, 78); c.rotate(-.05); c.font = "46px 'Segoe Print'"; c.textAlign = "center"; c.fillText("Reyhan was here", 0, 14); c.restore();
  for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(20 + rand() * 260, 112 + rand() * 14, 1 + rand() * 3, 0, 7); c.fill(); }
  scratch("BOSEN", 480, 60, "900 40px Arial", .06); scratch("A7X", 606, 100, "italic 900 52px Georgia", -.12); scratch("99+1", 486, 122, "700 30px 'Courier New'", -.04);
  return { canvas, quality: .9 };
}

/** 160 by 186 units; the point stands at 10, 176. */
const pencil = () => shoot({ w: 160, h: 186, scale: 2, sun: [-90, 120, 190], reach: 130, wall: -9, strength: .6, light: 2.5, fill: .3, environment: .3, exposure: .95, quality: .9 }, (add, scene) => {
  const group = new Group(); group.position.set(-70, -83, 0); group.rotation.z = 50 * Math.PI / 180; scene.add(group);
  const part = (geometry, material, x, turn = 0) => { geometry.rotateY(turn); geometry.rotateZ(-Math.PI / 2); const mesh = add(geometry, material, 0, 0, 0); group.add(mesh); mesh.position.set(x, 0, 0); return mesh; };
  const yellow = plastic("#f2b21c", .34, .7), black = plastic("#15161a", .4, .6);
  // The wood where it was sharpened, and the lead.
  part(new CylinderGeometry(6.8, 1.6, 24, 24), matte("#e2b98a", .8), 17);
  const lead = new ConeGeometry(1.9, 8, 16); lead.rotateX(Math.PI); part(lead, matte("#26272c", .5), 4);
  const body = new CylinderGeometry(7.2, 7.2, 146, 6); part(body, yellow, 100, Math.PI / 6).material.flatShading = true;
  part(new CylinderGeometry(7.3, 7.3, 9, 6), black, 158, Math.PI / 6).material.flatShading = true;
  const metal = new MeshStandardMaterial({ color: "#d9dce2", metalness: .95, roughness: .28 });
  part(new LatheGeometry([[7.2, -9], [7.6, -8], [7.1, -6], [7.6, -4], [7.1, -2], [7.1, 2], [7.6, 4], [7.1, 6], [7.6, 8], [7.2, 9]].map(([x, y]) => new Vector2(x, y)), 28), metal, 182);
  part(new CylinderGeometry(6.4, 6.8, 13, 24), matte("#e58a8c", .85), 196);
  const map = print(560, 52, c => { c.fillStyle = "#f2b21c"; c.fillRect(0, 0, 560, 52); c.fillStyle = "#1b1206"; c.font = "900 40px Arial"; c.textBaseline = "middle"; c.fillText("VIERLYK", 10, 28); c.textAlign = "right"; c.fillText("2B", 540, 28); });
  const label = add(printed(rounded(70, 6.4, .4), 70, 6.4), new MeshStandardMaterial({ map, roughness: .5 }), 0, 0, 0); group.add(label); label.position.set(112, 0, 6.5); label.castShadow = false;
});

const eraser = () => shoot({ w: 120, h: 80, scale: 2.2, sun: [-90, 120, 190], reach: 90, wall: -9, strength: .6, light: 2.4, fill: .3, environment: .3, exposure: .92, quality: .9 }, (add, scene) => {
  const group = new Group(); group.rotation.z = .28; scene.add(group);
  const put = (geometry, material, x, z = 0) => { const mesh = add(geometry, material, 0, 0, 0); group.add(mesh); mesh.position.set(x, 0, z); return mesh; };
  put(new RoundedBoxGeometry(92, 40, 18, 5, 6), matte("#f3f1ea", .8), 0);
  put(new RoundedBoxGeometry(62, 41.5, 19.5, 2, 1), plastic("#1f4fc4", .5, .3), 15);
  const map = print(620, 400, c => { c.fillStyle = "#1f4fc4"; c.fillRect(0, 0, 620, 400); c.fillStyle = "#fff"; c.fillRect(0, 110, 620, 180); c.fillStyle = "#15161a"; c.fillRect(0, 300, 620, 100); c.fillStyle = "#1f3f9c"; c.font = "italic 900 118px Arial"; c.textAlign = "center"; c.fillText("VIERLYK", 310, 240); });
  put(printed(rounded(61, 40, .4), 61, 40), new MeshStandardMaterial({ map, roughness: .5 }), 15, 10).castShadow = false;
});

/** A note that was folded four times and went round the class. */
function slip() {
  const w = 236, h = 190, [canvas, c] = sheet(w + 40, h + 46), rand = random(15);
  c.translate(20, 18); c.translate(w / 2, h / 2); c.rotate(.09); c.translate(-w / 2, -h / 2);
  const outline = () => { c.beginPath(); c.moveTo(0, 6); for (let x = 0; x <= w; x += 12) c.lineTo(x, rand() * 7); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); };
  c.save(); c.shadowColor = "rgba(30, 14, 2, .6)"; c.shadowBlur = 8; c.shadowOffsetX = 6; c.shadowOffsetY = 8; c.fillStyle = "#fdfdf4"; outline(); c.fill(); c.restore();
  c.save(); outline(); c.clip();
  for (let y = 34; y < h; y += 24) { c.fillStyle = "#a9c8e6"; c.fillRect(0, y, w, 2); }
  for (const [x0, y0, x1, y1] of [[w / 2, 0, w / 2 + 6, h], [0, h / 2, w, h / 2 - 5]]) { const along = c.createLinearGradient(x0 - (x1 === w ? 0 : 14), y0 - (x1 === w ? 14 : 0), x0 + (x1 === w ? 0 : 14), y0 + (x1 === w ? 14 : 0)); along.addColorStop(0, "rgba(60, 50, 30, 0)"); along.addColorStop(.49, "rgba(60, 50, 30, .3)"); along.addColorStop(.51, "rgba(255, 255, 255, .6)"); along.addColorStop(1, "rgba(255, 255, 255, 0)"); c.fillStyle = along; c.fillRect(0, 0, w, h); }
  c.fillStyle = "#1a2fa8"; c.textAlign = "left"; c.font = "700 27px 'Segoe Print'"; c.fillText("Bocoran kunci:", 12, 46); c.font = "700 42px 'Segoe Print'"; c.fillText("No. 1 = 5", 14, 104); c.font = "700 25px 'Segoe Print'"; c.fillText("jgn bilang2 ya!", 20, 152);
  c.restore();
  return { canvas, quality: .88 };
}

/** Violet ink on a worn rubber. */
function stamp() {
  const w = 250, h = 96, [canvas, c] = sheet(w + 20, h + 50);
  c.translate((w + 20) / 2, (h + 50) / 2); c.rotate(-.13); c.translate(-w / 2, -h / 2);
  c.strokeStyle = c.fillStyle = "#4a2fc0"; c.lineWidth = 7; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 12); c.stroke(); c.lineWidth = 3; c.beginPath(); c.roundRect(13, 13, w - 26, h - 26, 7); c.stroke();
  c.textAlign = "center"; c.font = "900 37px Arial"; c.fillText("SUDAH", w / 2, 46); c.fillText("DINILAI", w / 2, 79);
  c.setTransform(1, 0, 0, 1, 0, 0); const image = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if (cloud(x / 5, y / 5, 6, 3) + cloud(x / 40, y / 30, 2, 2) * .5 < .44) image.data[(y * canvas.width + x) * 4 + 3] = 0;
  c.putImageData(image, 0, 0);
  return { canvas, quality: .95 };
}

export default { meja: desk, coretan: scribbles, pensil: pencil, penghapus: eraser, contekan: slip, "stempel-dinilai": stamp };
