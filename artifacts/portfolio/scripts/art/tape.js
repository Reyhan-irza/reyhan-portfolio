// A mixtape on a batik cloth: the clear shell, the cover and the track list written by hand, and the recorder that plays it.
import { CylinderGeometry, ExtrudeGeometry, MeshPhysicalMaterial, MeshStandardMaterial, Path, Shape, BoxGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { songs } from "../../src/content/songs.ts";
import { dither } from "../../src/lib/pixel.ts";
import { random, sheet } from "./kit.js";
import { wordart } from "./lettering.js";
import { matte, plastic, print, printed, rounded, shoot } from "./model.js";

/** Kawung: four seeds around every crossing, in two browns, as a tile in the pixels of the page. */
function cloth() {
  const size = 48, [canvas, c] = sheet(size, size);
  c.fillStyle = "#4a2a14"; c.fillRect(0, 0, size, size);
  for (const [x, y] of [[0, 0], [size, 0], [0, size], [size, size], [size / 2, size / 2]]) for (let i = 0; i < 4; i++) {
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4 + i * Math.PI / 2);
    c.fillStyle = "#6e4320"; c.beginPath(); c.ellipse(0, -9.4, 5.6, 8, 0, 0, 7); c.fill();
    c.fillStyle = "#4a2a14"; c.beginPath(); c.ellipse(0, -9.4, 3.6, 5.8, 0, 0, 7); c.fill();
    c.fillStyle = "#8a5a2c"; c.fillRect(-.7, -13, 1.4, 2.6); c.fillRect(-.7, -8.4, 1.4, 2.6); c.restore();
  }
  c.fillStyle = "#8a5a2c"; for (const [x, y] of [[0, 24], [24, 0], [47, 24], [24, 47]]) c.fillRect(x - 1, y - 1, 2, 2);
  const image = c.getImageData(0, 0, size, size), tones = [[74, 42, 20], [110, 67, 32], [138, 90, 44]];
  for (let i = 0; i < image.data.length; i += 4) image.data.set(tones.reduce((best, tone) => (Math.abs(tone[0] - image.data[i]) < Math.abs(best[0] - image.data[i]) ? tone : best)), i);
  c.putImageData(image, 0, 0);
  return { canvas, quality: 1 };
}

/** 250 by 160 units, as wide as the real thing is long in .4 mm. The reels show through the middle; the page draws them behind this. */
const shell = () => shoot({ w: 268, h: 180, ox: 130, oy: 94, scale: 2.2, sun: [-80, 120, 190], reach: 150, wall: -9, strength: .62, light: 2.2, fill: .3, environment: .45, exposure: .92, quality: .9 }, add => {
  const clear = new MeshPhysicalMaterial({ color: "#aebcc2", roughness: .2, clearcoat: 1, clearcoatRoughness: .08 }), edge = { bevelEnabled: true, bevelSize: 1.2, bevelThickness: 1.4, bevelSegments: 3, curveSegments: 16 };
  const frame = rounded(247, 157, 8); frame.holes.push(rounded(228, 76, 5, 0, -5, new Path()));
  add(new ExtrudeGeometry(frame, { depth: 6, ...edge }), clear, 0, 0, -3);
  // The thick part at the foot, where the heads go in.
  const foot = new Shape(); foot.moveTo(-88, -78); foot.lineTo(-78, -45); foot.lineTo(78, -45); foot.lineTo(88, -78); foot.closePath();
  for (const [x, y, r] of [[-62, -66, 5], [62, -66, 5], [-30, -68, 3.4], [30, -68, 3.4]]) { const hole = new Path(); hole.absarc(x, y, r, 0, Math.PI * 2); foot.holes.push(hole); }
  add(new ExtrudeGeometry(foot, { depth: 7, ...edge }), new MeshPhysicalMaterial({ color: "#98a8b0", roughness: .22, clearcoat: 1, clearcoatRoughness: .1 }), 0, 0, 6);
  add(new BoxGeometry(150, 26, 1), matte("#22262b"), 0, -64, 5);
  for (const [x, y] of [[-115, 70], [115, 70], [-115, -70], [115, -70], [0, -53]]) {
    const head = new CylinderGeometry(4.4, 4.4, 2, 20); head.rotateX(Math.PI / 2); add(head, new MeshStandardMaterial({ color: "#c9ccd1", metalness: .9, roughness: .35 }), x, y, y < -60 || y > 0 ? 5 : 9.4);
    for (const turn of [.6, .6 + Math.PI / 2]) { const slot = add(new BoxGeometry(6, 1.2, .6), matte("#1a1c20"), x, y, y < -60 || y > 0 ? 6.1 : 10.5); slot.rotation.z = turn; }
  }
});

const marker = (c, text, x, y, size, colour, font = "Segoe Print", weight = 700) => { c.font = `${weight} ${size}px '${font}'`; c.fillStyle = colour; c.textAlign = "left"; c.fillText(text, x, y); };
/** Titles in ballpoint for the card, then in marker for the label of the cassette and for the smaller one on a phone: a strip of 190 by 32 pixels each, at the size they are shown. */
function writing() {
  const w = 190, h = 32, [canvas, c] = sheet(w * 3, h * songs.length);
  songs.forEach(({ title, artist }, row) => {
    const fit = (text, size, most) => { c.font = `700 ${size}px 'Segoe Print'`; return Math.min(size, Math.floor(size * most / c.measureText(text).width)); };
    marker(c, title, 2, row * h + 14, fit(title, 15, w - 6), "#1a2c9c"); marker(c, artist, 10, row * h + 27, fit(artist, 12, w - 12), "#1a2c9c");
    marker(c, title, w + 2, row * h + 14, fit(title, 16, w - 6), "#14141c"); marker(c, artist, w + 4, row * h + 27, fit(artist, 12, w - 8), "#14141c");
    marker(c, title, w * 2 + 2, row * h + 14, fit(title, 14, 144), "#14141c"); marker(c, artist, w * 2 + 4, row * h + 26, fit(artist, 11, 140), "#14141c");
  });
  const image = c.getImageData(0, 0, canvas.width, canvas.height); for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 96 ? 255 : 0; c.putImageData(image, 0, 0);
  return { canvas, quality: 1 };
}

/** The cover: block letters coloured in with markers in a lesson nobody listened to. */
function cover() {
  const w = 460, h = 252, [canvas, c] = sheet(w, h), rand = random(12);
  c.fillStyle = "#fbfaf0"; c.fillRect(0, 0, w, h); for (let y = 30; y < h; y += 22) { c.fillStyle = "#b9d0ea"; c.fillRect(0, y, w, 2); } c.fillStyle = "#e88a8a"; c.fillRect(34, 0, 2, h);
  const star = (x, y, r, colour, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * .44 : r; c.lineTo(Math.sin(i * Math.PI / 5) * k, -Math.cos(i * Math.PI / 5) * k); } c.closePath(); c.fillStyle = colour; c.fill(); c.lineWidth = 4; c.lineJoin = "round"; c.strokeStyle = "#14141c"; c.stroke(); c.restore(); };
  const bolt = (x, y, k, colour) => { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); [[8, -30], [-14, 4], [-2, 4], [-10, 30], [16, -6], [3, -6], [18, -30]].forEach(([a, b]) => c.lineTo(a, b)); c.closePath(); c.fillStyle = colour; c.fill(); c.lineWidth = 4; c.lineJoin = "round"; c.strokeStyle = "#14141c"; c.stroke(); c.restore(); };
  const style = (top, low) => ({ font: "Snap ITC", size: 100, depth: [[6, 7, "#14141c"], [4, 5, "#14141c"], [2, 3, "#14141c"]], outline: [[11, "#14141c"]], fill: [[0, top], [1, low]] });
  wordart(c, [["Lagu", 64, 112, 238, 78]], style("#ffd400", "#ff7a00")); wordart(c, [["favorit", 56, 218, 348, 80]], style("#ff3b30", "#c4009c"));
  // Strokes of the marker show inside the colour.
  c.globalCompositeOperation = "multiply"; for (let i = 0; i < 44; i++) { c.strokeStyle = "rgba(120, 30, 30, .1)"; c.lineWidth = 5; const x = 50 + rand() * 340, y = 40 + rand() * 180; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26, y - 30); c.stroke(); } c.globalCompositeOperation = "source-over";
  star(356, 58, 30, "#4fc3ff", .2); star(424, 104, 16, "#ffd400", -.3); star(428, 196, 14, "#7ee04a", .4); bolt(428, 40, .8, "#ff3b30"); star(30, 226, 15, "#4fc3ff", .1);
  marker(c, "jgn dihapus!!", 300, 128, 17, "#1a2c9c");
  return { canvas, quality: .9 };
}

const KEYS = ["prev", "play", "stop", "next"];
/** The recorder from the front: a metal plate, a black field for the window and the display, and a row of keys. `down` shows them pressed. */
const deck = ({ w, h, field, well, keys }, down) => () => shoot({ w, h, scale: 2, sun: [-70, 130, 190], reach: w * .62, wall: -16, strength: .6, light: 2.3, fill: .28, environment: .34, exposure: .88, quality: .88 }, add => {
  const X = x => x - w / 2, Y = y => h / 2 - y, [bw, bh] = [w - 16, h - 14], metal = new MeshStandardMaterial({ color: "#93a7b8", metalness: .35, roughness: .42 }), black = matte("#15161a", .7);
  add(new ExtrudeGeometry(rounded(bw, bh, 7), { depth: 12, bevelEnabled: true, bevelSize: 2, bevelThickness: 3, bevelSegments: 4 }), metal, -3, 3, -12);
  const plate = ([x, y, pw, ph], material, z, r = 3) => add(new ExtrudeGeometry(rounded(pw, ph, r), { depth: 1, bevelEnabled: true, bevelSize: .8, bevelThickness: .8 }), material, X(x + pw / 2), Y(y + ph / 2), z);
  plate(field, new MeshStandardMaterial({ color: "#c9d2d9", metalness: .8, roughness: .3 }), 2.6, 4); plate([field[0] + 2.5, field[1] + 2.5, field[2] - 5, field[3] - 5], black, 3.6, 3);
  // The window over the cassette: smoked plastic with a bevel, and the tape behind it.
  const [wx, wy, ww, wh] = well, rim = rounded(ww, wh, 4); rim.holes.push(rounded(ww - 9, wh - 9, 2, 0, 0, new Path()));
  add(new ExtrudeGeometry(rim, { depth: 2, bevelEnabled: true, bevelSize: 1, bevelThickness: 1 }), plastic("#33363d", .4, .6), X(wx + ww / 2), Y(wy + wh / 2), 4.4);
  const inside = print(ww * 6, wh * 6, c => {
    const [cw, ch] = [ww * 6, wh * 6]; c.fillStyle = "#08090b"; c.fillRect(0, 0, cw, ch); c.save(); c.translate(cw / 2, ch / 2); const k = Math.min(cw / 300, ch / 190) * .92; c.scale(k, k);
    c.fillStyle = "#8b999f"; c.beginPath(); c.roundRect(-125, -80, 250, 160, 9); c.fill(); c.fillStyle = "#f4efdf"; c.fillRect(-112, -72, 224, 42); c.fillStyle = "#d8342c"; c.fillRect(-112, -72, 224, 9); c.fillStyle = "#39434a"; c.fillRect(-112, -26, 224, 68);
    for (const [x, r] of [[-53, 52], [53, 34]]) { c.save(); c.beginPath(); c.rect(-112, -26, 224, 68); c.clip(); c.fillStyle = "#241610"; c.beginPath(); c.arc(x, 6, r, 0, 7); c.fill(); c.restore(); c.fillStyle = "#f2f2ee"; c.beginPath(); c.arc(x, 6, 20, 0, 7); c.fill(); c.fillStyle = "#14161a"; c.beginPath(); c.arc(x, 6, 12, 0, 7); c.fill(); }
    c.restore(); const glare = c.createLinearGradient(0, 0, cw * .7, ch); glare.addColorStop(.2, "rgba(255,255,255,0)"); glare.addColorStop(.34, "rgba(255,255,255,.34)"); glare.addColorStop(.42, "rgba(255,255,255,.06)"); glare.addColorStop(.5, "rgba(255,255,255,.2)"); glare.addColorStop(.6, "rgba(255,255,255,0)"); c.fillStyle = glare; c.fillRect(0, 0, cw, ch);
  });
  add(printed(rounded(ww - 8, wh - 8, 2), ww - 8, wh - 8), new MeshPhysicalMaterial({ map: inside, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }), X(wx + ww / 2), Y(wy + wh / 2), 6.2).castShadow = false;
  // Piano keys in their slot.
  const [kx, ky, kw, kh] = keys, each = kw / KEYS.length; plate([kx - 3, ky - 3, kw + 6, kh + 6], black, 2.6, 2);
  KEYS.forEach((name, i) => {
    const key = add(new RoundedBoxGeometry(each - 2, kh - 1, 16, 4, 2), plastic(name === "play" ? "#e8e6dc" : "#c6c9cb", .38, .6), X(kx + each * (i + .5)), Y(ky + kh / 2) - (down ? 2 : 0), down ? 1 : 5); key.rotation.x = down ? .12 : 0;
    const map = print(240, 160, c => {
      c.clearRect(0, 0, 240, 160); c.fillStyle = name === "play" ? "#0c6b2c" : "#15161a"; c.translate(120, 80);
      const wedge = (x, flip = 1) => { c.beginPath(); c.moveTo(x - 30 * flip, -44); c.lineTo(x + 34 * flip, 0); c.lineTo(x - 30 * flip, 44); c.closePath(); c.fill(); };
      if (name === "play") wedge(0); if (name === "stop") c.fillRect(-36, -36, 72, 72); if (name === "next") { wedge(-34); wedge(30); } if (name === "prev") { wedge(34, -1); wedge(-30, -1); }
    });
    const face = printed(rounded(kh * .9, kh * .6, .5), kh * .9, kh * .6), sign = add(face, new MeshStandardMaterial({ map, transparent: true, roughness: .5 }), X(kx + each * (i + .5)), Y(ky + kh / 2) - (down ? 3 : 0), down ? 9.6 : 13.3); sign.rotation.x = down ? .12 : 0; sign.castShadow = false;
  });
  const logo = print(560, 80, c => { c.clearRect(0, 0, 560, 80); c.fillStyle = "#15161a"; c.font = "italic 900 62px Arial"; c.textBaseline = "middle"; c.fillText("Vierlyk", 4, 42); c.font = "700 30px Arial"; c.fillText("STEREO CASSETTE", 262, 44); });
  const name = add(printed(rounded(98, 14, .5), 98, 14), new MeshStandardMaterial({ map: logo, transparent: true }), X(field[0] + 50), Y(field[1] - 9), 4); name.castShadow = false;
  // Volume and tone.
  if (w > 300) for (const [i, x] of [w - 84, w - 40].entries()) {
    const knob = new CylinderGeometry(12, 13.5, 14, 48); knob.rotateX(Math.PI / 2); add(knob, new MeshStandardMaterial({ color: "#d5d9dd", metalness: .85, roughness: .32 }), X(x), Y(ky + kh / 2), 9);
    const mark = add(new BoxGeometry(1.8, 9, 1), black, X(x) + (i ? 4 : -3), Y(ky + kh / 2) + 5.5, 16); mark.rotation.z = i ? -.6 : .5; mark.castShadow = false;
  }
});
export const WIDE = { w: 372, h: 168, field: [16, 26, 336, 88], well: [24, 33, 132, 74], keys: [22, 122, 216, 30] };
export const NARROW = { w: 212, h: 188, field: [8, 26, 192, 104], well: [13, 32, 74, 92], keys: [12, 140, 184, 34] };

export default { batik: cloth, kaset: shell, "tulisan-lagu": writing, "sampul-kaset": cover, "tape-deck": deck(WIDE, false), "tape-deck-tekan": deck(WIDE, true), "tape-deck-hp": deck(NARROW, false), "tape-deck-hp-tekan": deck(NARROW, true) };
