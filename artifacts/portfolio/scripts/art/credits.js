import { gradient, sheet } from "./kit.js";

/** The name over the opening shot, as in the films of the time: yellow capitals with a hard black shadow. */
export const credit = (lines, W, size, leading) => () => {
  const [canvas, c] = sheet(W, leading * lines.length + 24);
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.font = `700 ${size}px "Times New Roman"`; c.letterSpacing = `${size * .03}px`;
  lines.forEach((line, i) => {
    const y = leading * i + size * .82, x = W / 2;
    c.strokeStyle = c.fillStyle = "#000"; c.lineWidth = size * .14;
    for (let step = 0; step <= 8; step += 2) { c.strokeText(line, x + step, y + step); c.fillText(line, x + step, y + step); }
    c.fillStyle = gradient(c, 0, y - size * .68, 0, y, [[0, "#fff6a8"], [.45, "#ffd800"], [1, "#f09a00"]]); c.fillText(line, x, y);
  });
  return { canvas, quality: .9 };
};
export default { kredit: credit(["REYHAN IRZA ALVANO"], 1320, 104, 112), "kredit-hp": credit(["REYHAN IRZA", "ALVANO"], 840, 112, 116) };
