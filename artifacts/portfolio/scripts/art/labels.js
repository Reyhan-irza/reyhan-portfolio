import { random, sheet } from "./kit.js";

/** Six video tape labels written by hand, one under the other: the five projects and the one tape every house had. */
const NAMES = ["VIREON", "TJKT", "N'MART", "KOPI 4 MATA", "VIERLYKIRK", "DANGDUT"], STRIPES = ["#c98f1e", "#2d5a8a", "#a8402c", "#8a7a4c", "#3a6b4a", "#6b3a62"];
const W = 384, H = 96;
function labels() {
  const [canvas, c] = sheet(W, H * NAMES.length);
  NAMES.forEach((name, i) => {
    const rand = random(name.length * 7 + i);
    c.save(); c.translate(0, i * H);
    c.fillStyle = "#171412"; c.fillRect(0, 0, W, H); c.fillStyle = "#d9cda6"; c.fillRect(12, 10, 360, 76);
    c.fillStyle = STRIPES[i]; c.fillRect(12, 10, 360, 15); c.fillRect(12, 76, 360, 10);
    for (let k = 0; k < 60; k++) { c.fillStyle = "rgba(90, 60, 20, .08)"; c.fillRect(12 + rand() * 340, 10 + rand() * 70, 4 + rand() * 30, 1 + rand() * 6); }
    c.translate(W / 2, 70); c.rotate((rand() - .5) * .05); c.fillStyle = i % 2 ? "#1c1a2a" : "#1f3f8f"; c.font = "bold 58px 'Segoe Print'"; c.textAlign = "center"; c.fillText(name, 0, 0, 330);
    c.restore();
  });
  return { canvas, quality: .9 };
}
export default { "label-kaset": labels };
