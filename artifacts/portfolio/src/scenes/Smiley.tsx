import type { ReactNode } from "react";

const FACE = ["...#####...", ".##ooooo##.", ".#ooooooo#.", "#ooooooooo#", "#ooooooooo#", "#ooooooooo#", "#ooooooooo#", "#ooooooooo#", ".#ooooooo#.", ".##ooooo##.", "...#####..."];
/** Pixels drawn over the face: "#" ink, "r" red. */
const LOOK: Record<string, Array<[number, number, string]>> = {
  ":)": [[2, 3, "..#...#.."], [2, 4, "..#...#.."], [1, 6, ".#.....#."], [1, 7, "..#...#.."], [1, 8, "...###..."]],
  ":D": [[2, 3, "..#...#.."], [2, 4, "..#...#.."], [1, 6, ".#######."], [1, 7, ".##rrr##."], [1, 8, "..#####.."]],
  ":P": [[2, 3, "..#...#.."], [2, 4, "..#...#.."], [1, 6, ".#######."], [1, 7, ".....rr.."], [1, 8, ".....rr.."]],
  ";)": [[2, 3, "..#......"], [2, 4, "..#..###."], [1, 6, ".#.....#."], [1, 7, "..#...#.."], [1, 8, "...###..."]],
  ":(": [[2, 3, "..#...#.."], [2, 4, "..#...#.."], [1, 6, "...###..."], [1, 7, "..#...#.."], [1, 8, ".#.....#."]],
};
const HAND = [".##.....##.", ".#o#...#o#.", ".#o#...#o#.", ".#o#...#o#.", ".#o#####o#.", ".#ooooooo##", ".#o#o#o#oo#", ".#oooooooo#", "..#oooooo#.", "..#ooooo#..", "..#######.."];
export const SMILEYS = [":)", ":D", ":P", ";)", ":(", "\\m/"] as const;
const NAMES: Record<string, string> = { ":)": "senyum", ":D": "ketawa", ":P": "melet", ";)": "kedip", ":(": "sedih", "\\m/": "salam metal" };

const pixels = (rows: string[], ink: string) => rows.flatMap((row, y) => [...row].flatMap((pixel, x) => (pixel === ink ? `M${x} ${y}h1v1h-1z` : []))).join("");
const sprites = Object.fromEntries(SMILEYS.map(code => {
  const rows = (code === "\\m/" ? HAND : FACE).slice();
  LOOK[code]?.forEach(([x, y, line]) => [...line].forEach((pixel, i) => { if (pixel !== ".") rows[y] = rows[y].slice(0, x + i - 1) + pixel + rows[y].slice(x + i); }));
  return [code, { ink: pixels(rows, "#"), skin: pixels(rows, "o"), red: pixels(rows, "r") }];
}));

/** A chat emoticon as a pixel drawing. */
export default function Smiley({ code }: { code: string }) {
  const { ink, skin, red } = sprites[code];
  return <svg className="smiley" viewBox="0 0 11 11" shapeRendering="crispEdges" role="img" aria-label={NAMES[code]}><path fill="#ffe100" d={skin} /><path fill="#000" d={ink} /><path fill="#f00" d={red} /></svg>;
}

const IN_TEXT = /((?<=^|\s)(?::\)|:D|:P|;\)|:\(|\\m\/)(?=$|[\s.,!?]))/;
export const withSmileys = (text: string): ReactNode[] => text.split(IN_TEXT).map((part, i) => (i % 2 ? <Smiley key={i} code={part} /> : part));
