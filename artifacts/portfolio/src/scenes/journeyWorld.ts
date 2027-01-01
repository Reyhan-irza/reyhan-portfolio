import { drawOn } from "../lib/pixel";

/** The side-scrolling world of the journey: everything is drawn in code, on a canvas of a few hundred pixels, in the colours an 8-bit console could show. */
export const INK = "#000000", BLUE = "#0058f8", YELLOW = "#f8b800", CORAL = "#f83800", GREEN = "#00a800", PAPER = "#fcfcfc", FACE = "#bcbcbc";
const RED = "#d82800", MINT = "#58d854", SKIN = "#f0a060", SHADE = "#c86c28", HAIR = "#200808", NAVY = "#003c9c", KHAKI = "#f0d0a0", GLASS = "#a4e4fc", TEAL = "#00e8d8", GOLD = "#ac7c00";

export const GROUND = 34;
/** Where every school starts. The outfit changes on the way in. */
export const ZONES = [0, 330, 680, 1030, 1400];
export const WALK = [64, 1560] as const;
/** Floppy disks in the air, in the order of the extra facts in content/story. */
export const BLOCKS = [{ x: 566, zone: 1 }, { x: 924, zone: 2 }, { x: 1252, zone: 3 }, { x: 1346, zone: 3 }];
const BLOCK_LIFT = 62;

/** Sky, mountains and village of every stage, from the morning in front of the warnet to the night at the end. */
const SKIES = [["#5c94fc", "#3c6cdc", "#2848a8"], ["#3cbcfc", "#0090d8", "#00649c"], ["#a088fc", "#7454d0", "#4c3494"], ["#fca044", "#e45c10", "#a02c00"], ["#000000", "#1c1c8c", "#4038c8"]];
const rgb = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16));
const mix = (a: string, b: string, t: number) => { const [from, to] = [rgb(a), rgb(b)]; return `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * t)).join()})`; };

/* ---- Sprites ------------------------------------------------------------- */
const HEAD = ["....HHHHHH....", "..HHHHHHHHHH..", ".HHHHHHHHHHHH.", ".HHHHHSSHHHHH.", ".HHHHSSSSSHHH.", ".HHHSSSSSSSSH.", ".HHSGGGSSGGGS.", ".HsSGLGGGGLGS.", ".HsSGGGSSGGGS.", "..SSSSSSSSSS..", "..sSSSSSmmSS..", "...sSSSSSSS..."];
const PECI = ["..kkkkkkkkkk..", "..KKKKKKKKKK..", "..KKKKKKKKKK..", ".HKKKKKKKKKKH."];
const TORSO = ["....CCTTCC....", "...CCCTTCCCC..", "..CCCCTTCCCCC.", "..CBCCTTCCCCC.", "..CCCCCCCCCCC.", "..SCCCCCCCCCS."];
const LEGS = {
  stand: ["....PPPPPP....", "....PPPPPP....", "....PP..PP....", "....PP..PP....", "....FF..FFF..."],
  stride: ["....PPPPPP....", "...PPPPPPPP...", "..PPP....PPP..", "..PP......PPF.", "..FF.......F.."],
  pass: ["....PPPPPP....", "....PPPPPP....", ".....PPPP.....", ".....PPPP.....", ".....FFFFF...."],
  jump: ["....PPPPPP....", "...PPPPPPPPP..", "..PPP....PPF..", "..FF.......F..", ".............."],
};
export type Pose = keyof typeof LEGS;
interface Outfit { shirt: string; tie: string; badge: string; pants: string; torso: number[]; legs: number[]; peci?: boolean }
const OUTFITS: Outfit[] = [
  { shirt: "#fff", tie: CORAL, badge: "#fff", pants: BLUE, torso: [0, 1, 5], legs: [0, 3, 4] },
  { shirt: "#fff", tie: RED, badge: "#fff", pants: RED, torso: [0, 1, 4, 5], legs: [0, 1, 3, 4] },
  { shirt: "#fff", tie: "#fff", badge: "#fff", pants: "#0000bc", torso: [0, 1, 2, 4, 5], legs: [0, 1, 2, 3, 4], peci: true },
  { shirt: NAVY, tie: NAVY, badge: YELLOW, pants: KHAKI, torso: [0, 1, 2, 3, 4, 5], legs: [0, 1, 2, 3, 4] },
  { shirt: YELLOW, tie: "#fff", badge: YELLOW, pants: INK, torso: [0, 1, 2, 3, 4, 5], legs: [0, 1, 2, 3, 4] },
];

function sprite(rows: string[], colors: Record<string, string>, outline = true) {
  const canvas = document.createElement("canvas"), width = Math.max(...rows.map(row => row.length));
  canvas.width = width + 2; canvas.height = rows.length + 2;
  const context = drawOn(canvas);
  const solid = (x: number, y: number) => { const cell = rows[y]?.[x]; return cell !== undefined && cell !== "." && cell !== " "; };
  for (let y = -1; y <= rows.length; y++) for (let x = -1; x <= width; x++) {
    if (solid(x, y)) context.fillStyle = colors[rows[y][x]] ?? "#f0f";
    else if (outline && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) context.fillStyle = INK;
    else continue;
    context.fillRect(x + 1, y + 1, 1, 1);
  }
  return canvas;
}

const players = new Map<string, HTMLCanvasElement>();
function player(zone: number, pose: Pose) {
  const key = `${zone}${pose}`, known = players.get(key);
  if (known) return known;
  const outfit = OUTFITS[zone], head = outfit.peci ? [...PECI, ...HEAD.slice(4)] : HEAD;
  const made = sprite([...head, ...outfit.torso.map(row => TORSO[row]), ...outfit.legs.map(row => LEGS[pose][row])],
    { H: HAIR, S: SKIN, s: SHADE, G: INK, L: GLASS, m: "#a34a3a", K: "#181018", k: "#7c7c7c", C: outfit.shirt, T: outfit.tie, B: outfit.badge, P: outfit.pants, F: "#fff" });
  players.set(key, made);
  return made;
}

const GLYPHS: Record<string, string> = {
  A: "010101111101101", B: "110101110101110", D: "110101101101110", E: "111100110100111", G: "011100101101011", I: "11111", J: "001001001101010", K: "101101110101101", M: "1000111011101011000110001",
  N: "10011101101110011001", O: "010101101101010", P: "110101110100100", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010", W: "1000110001101011101110001", "1": "0111010101", "2": "110001010100111", "3": "110001010001110", "!": "11101", " ": "0000000000",
};

/* ---- World ---------------------------------------------------------------- */
export class World {
  private ctx!: CanvasRenderingContext2D;
  private far = document.createElement("canvas");
  private near = document.createElement("canvas");
  private tint = "";
  private sky = "";
  private soil = GROUND;
  width = 1;
  height = 1;

  constructor(private canvas: HTMLCanvasElement) {}

  /** Needs its colours only once somebody can see it. */
  private open() {
    this.ctx = this.canvas.getContext("2d", { alpha: false })!;
    this.silhouettes();
  }

  /** `chin` is extra soil under the picture, for the strip a phone's address bar covers now and then. */
  resize(width: number, height: number, chin = 0) {
    this.width = this.canvas.width = width;
    this.height = this.canvas.height = height + chin;
    this.soil = GROUND + chin;
  }

  /** The camera keeps him a little left of the middle, except at both ends of the road. */
  camera(x: number) { return Math.round(Math.max(0, Math.min(WALK[1] + 70 - this.width * .5, x - this.width * .42))); }

  private box(x: number, y: number, w: number, h: number, color: string) { this.ctx.fillStyle = color; this.ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  private framed(x: number, y: number, w: number, h: number, color: string) { this.box(x - 1, y - 1, w + 2, h + 2, INK); this.box(x, y, w, h, color); }
  private text(value: string, x: number, y: number, color: string, size = 1) {
    this.ctx.fillStyle = color;
    for (const letter of value) {
      const bits = GLYPHS[letter] ?? GLYPHS[" "], wide = bits.length / 5;
      for (let i = 0; i < bits.length; i++) if (bits[i] === "1") this.ctx.fillRect(Math.round(x) + (i % wide) * size, y + Math.floor(i / wide) * size, size, size);
      x += (wide + 1) * size;
    }
  }
  private disc(x: number, y: number, radius: number, color: string, from = -radius, to = radius) {
    this.ctx.fillStyle = color;
    for (let row = from; row <= to; row++) { const half = Math.round(Math.sqrt(radius * radius - row * row)); this.ctx.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2 + 1, 1); }
  }

  /** Two loops of scenery: the mountains, and a village with gonjong roofs in front of them. */
  private silhouettes() {
    const far = this.far, near = this.near;
    far.width = 640; far.height = 120; near.width = 720; near.height = 90;
    const a = far.getContext("2d")!, b = near.getContext("2d")!, turn = Math.PI * 2 / 640;
    for (let x = 0; x < 640; x++) {
      const peak = Math.max(0, 64 - Math.abs(x - 210) * .62), second = Math.max(0, 50 - Math.abs(x - 455) * .55);
      const top = Math.round(26 + 9 * Math.sin(x * turn * 3) + 5 * Math.sin(x * turn * 7 + 1) + Math.max(peak, second));
      a.fillRect(x, 120 - top, 1, top);
    }
    const roof = (cx: number, base: number, half: number, lift: number) => { for (let x = -half; x <= half; x++) { const t = Math.abs(x) / half, top = Math.round(6 + lift * t ** 3.2); b.fillRect(cx + x, base - top, 1, top + 1); } };
    const gadang = (cx: number, size: number) => {
      b.fillRect(cx - Math.round(size * .42), 90 - Math.round(size * .42), Math.round(size * .84), Math.round(size * .42));
      roof(cx, 90 - Math.round(size * .4), Math.round(size * .56), Math.round(size * .42));
      roof(cx, 90 - Math.round(size * .56), Math.round(size * .34), Math.round(size * .38));
    };
    const palm = (x: number, tall: number) => {
      for (let y = 0; y < tall; y++) b.fillRect(x + Math.round(Math.sin(y / tall * 1.6) * 4), 90 - y, 2, 1);
      const cx = x + 4, cy = 90 - tall;
      for (const [dx, drop] of [[-1, .055], [-1, .02], [1, .055], [1, .02]]) for (let i = 0; i < 13; i++) b.fillRect(cx + dx * i, cy - 3 + Math.round(i * i * drop - i * .3), 1, 3);
    };
    for (let x = 0; x < 720; x++) { const top = Math.round(9 + 4 * Math.sin(x * Math.PI / 180) + 2 * Math.sin(x * Math.PI / 60)); b.fillRect(x, 90 - top, 1, top); }
    gadang(120, 84); palm(190, 52); palm(212, 38); gadang(390, 58); palm(330, 46); palm(560, 58); palm(584, 42); gadang(660, 70);
  }

  private paint(strip: HTMLCanvasElement, color: string) {
    const context = strip.getContext("2d")!;
    context.globalCompositeOperation = "source-in";
    context.fillStyle = color;
    context.fillRect(0, 0, strip.width, strip.height);
    context.globalCompositeOperation = "source-over";
  }
  private loop(strip: HTMLCanvasElement, offset: number, bottom: number) {
    for (let x = -(Math.round(offset) % strip.width); x < this.width; x += strip.width) this.ctx.drawImage(strip, x, bottom - strip.height);
  }

  draw(x: number, lift: number, pose: Pose, left: boolean, clock: number) {
    if (!this.ctx) this.open();
    const { ctx, width, height } = this, camera = this.camera(x), ground = height - this.soil;
    let zone = 0;
    while (zone < ZONES.length - 1 && x >= ZONES[zone + 1]) zone++;
    // The day passes with the school years, in the few steps a console needs to fade its palette.
    const into = Math.max(0, Math.min(1, (x - ZONES[zone]) / 90)), step = Math.round(into * 4) / 4;
    const [sky, peaks, village] = SKIES[zone].map((colour, i) => mix(SKIES[Math.max(0, zone - 1)][i], colour, step)), night = zone === 4 ? step : 0;
    this.sky = sky;
    this.box(0, 0, width, height, sky);
    if (night > .3) for (let i = 0; i < 46; i++) { const sx = (i * 97 + 13) % (width + 40), sy = (i * 53) % Math.round(ground * .8); this.box(sx, sy, i % 7 ? 1 : 2, i % 7 ? 1 : 2, i % 3 ? "#fff" : YELLOW); }
    const sunX = width * .78 - camera * .05, sunY = 34 + zone * 9;
    if (night < .5) this.disc(sunX, sunY + (zone === 3 ? 26 : 0), 13, zone === 3 ? CORAL : "#fce0a8"); else { this.disc(width * .74, 46, 12, "#fce0a8"); this.disc(width * .74 + 5, 42, 11, sky); }
    if (night < 1) for (let i = 0; i < 6; i++) this.cloud(((i * 173 - camera * .22) % (width + 160) + width + 160) % (width + 160) - 80, 30 + (i * 37) % 60);

    if (this.tint !== sky) {
      this.tint = sky;
      this.paint(this.far, peaks);
      this.paint(this.near, village);
    }
    this.loop(this.far, camera * .3, ground - 8);
    this.loop(this.near, camera * .55, ground + 1);

    ctx.save();
    ctx.translate(-camera, 0);
    this.warnet(118, ground, clock); this.playground(262, ground);
    this.primary(372, ground, x); this.tree(604, ground);
    this.madrasah(718, ground); this.phone(866, ground, x);
    this.vocational(1068, ground, clock); this.podium(1290, ground);
    this.finish(1500, ground, x);
    for (const at of [20, 340, 660, 1010, 1372, 1420]) this.bush(at, ground);
    ctx.restore();
    this.floor(camera, ground);
    ctx.save();
    ctx.translate(-camera, 0);
    BLOCKS.forEach(block => this.disk(block.x, ground - BLOCK_LIFT - 16, x - block.x));

    // Growing up blinks between the two sizes, like a power-up.
    const edge = zone ? x - ZONES[zone] : 99, shown = zone && edge < 18 && Math.floor(edge / 3) % 2 === 0 ? zone - 1 : zone, body = player(shown, pose);
    this.disc(x, ground + 2, 7, GREEN, -1, 1);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(ground - lift - body.height + 2));
    if (left) ctx.scale(-1, 1);
    ctx.drawImage(body, -8, 0);
    ctx.restore();
    ctx.restore();
  }

  /** How high he is while passing under a disk, and which of them he has caught. */
  static hop(x: number) {
    for (const block of BLOCKS) { const reach = Math.abs(x - block.x) / 34; if (reach < 1) return (BLOCK_LIFT - 25) * (1 - reach * reach); }
    return 0;
  }

  private floor(camera: number, ground: number) {
    this.box(0, ground, this.width, this.soil, "#c84c0c");
    this.box(0, ground, this.width, 1, INK);
    this.box(0, ground + 1, this.width, 5, MINT);
    this.box(0, ground + 6, this.width, 2, GREEN);
    for (let i = 0; i < this.width / 12 + 2; i++) {
      const at = i + Math.floor(camera / 12), x = at * 12 - camera;
      this.box(x + (at * 5) % 7, ground + 1, 1, 2, "#b8f818");
      if (at % 2) this.box(x, ground + 8, 6, 2, GREEN);
      this.box(x + (at * 7) % 9, ground + 14 + (at * 11) % (this.soil - 18), 4, 2, "#7c2800");
      if (at % 3 === 0) this.box(x + 5, ground + 22, 2, 2, "#fca044");
    }
  }
  private cloud(x: number, y: number) {
    for (const [dx, dy, r] of [[6, 0, 6], [17, -3, 9], [28, 0, 7]]) this.disc(x + dx, y + dy, r, GLASS);
    for (const [dx, dy, r] of [[6, -1, 5], [17, -4, 8], [28, -1, 6]]) this.disc(x + dx, y + dy, r, PAPER);
    this.box(x + 3, y + 3, 29, 3, GLASS); this.box(x + 5, y, 25, 3, PAPER);
  }
  private bush(x: number, ground: number) { this.disc(x, ground, 9, INK, -9, 0); this.disc(x + 13, ground, 7, INK, -7, 0); this.disc(x, ground, 8, GREEN, -8, 0); this.disc(x + 13, ground, 6, GREEN, -6, 0); this.box(x - 3, ground - 6, 3, 1, MINT); this.box(x + 11, ground - 4, 3, 1, MINT); }
  private tree(x: number, ground: number) { this.framed(x - 2, ground - 26, 5, 26, "#a04800"); this.disc(x, ground - 36, 17, INK); this.disc(x, ground - 36, 16, GREEN); this.disc(x - 4, ground - 41, 8, MINT); }
  /** A floppy disk that bobs until he jumps into it, and leaves a few sparks. */
  private disk(x: number, y: number, passed: number) {
    if (passed >= 0) {
      if (passed < 16) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4], [0, 1.4], [-1.4, 0], [1.4, 0]]) { const reach = 5 + passed * .8; this.box(x + dx * reach, y + 8 + dy * reach, 2, 2, passed < 9 ? PAPER : YELLOW); }
      return;
    }
    const at = y + (Math.floor(passed / 9) % 2 ? 1 : -1);
    this.framed(x - 8, at, 16, 16, BLUE); this.box(x + 7, at, 1, 1, INK);
    this.box(x - 4, at, 8, 5, FACE); this.box(x + 1, at + 1, 2, 3, INK); this.box(x - 6, at + 8, 12, 8, PAPER); this.box(x - 4, at + 10, 8, 1, CORAL); this.box(x - 4, at + 12, 8, 1, FACE); this.box(x - 4, at + 14, 5, 1, FACE);
  }

  private warnet(x: number, ground: number, clock: number) {
    this.framed(x, ground - 60, 112, 60, BLUE);
    this.box(x, ground - 9, 112, 9, "#0000bc");
    this.framed(x + 6, ground - 76, 100, 21, INK);
    this.box(x + 8, ground - 74, 96, 17, "#000000");
    this.text("WARNET", x + 30, ground - 70, YELLOW, 2);
    for (let i = 0; i < 14; i++) this.box(x + i * 8, ground - 50, 8, 7, i % 2 ? "#fff" : CORAL);
    this.box(x, ground - 43, 112, 1, INK);
    this.framed(x + 7, ground - 37, 66, 25, "#181848");
    for (let i = 0; i < 3; i++) {
      const at = x + 11 + i * 21;
      this.framed(at, ground - 33, 16, 12, FACE);
      this.box(at + 2, ground - 31, 12, 8, [TEAL, "#b8f8b8", YELLOW][(i + Math.floor(clock * 2)) % 3]);
      this.box(at + 4, ground - 29, 6, 1, INK); this.box(at + 4, ground - 27, 4, 1, INK);
      this.box(at + 4, ground - 20, 8, 2, FACE); this.box(at + 1, ground - 17, 14, 3, "#7c7c7c");
    }
    this.framed(x + 82, ground - 39, 21, 39, "#181848");
    this.box(x + 82, ground - 39, 21, 6, CORAL); this.text("BUKA", x + 85, ground - 38, "#fff");
    this.box(x + 82, ground - 32, 8, 32, "#f8d878"); this.box(x + 87, ground - 17, 1, 3, INK);
    // Everybody leaves their sandals at the door.
    for (const [dx, color] of [[78, RED], [104, TEAL], [111, YELLOW]] as const) { this.box(x + dx, ground - 2, 2, 2, color); this.box(x + dx + 3, ground - 2, 2, 2, color); }
  }
  private playground(x: number, ground: number) {
    this.box(x, ground - 32, 2, 32, INK); this.box(x + 9, ground - 32, 2, 32, INK);
    for (let i = 0; i < 5; i++) this.box(x + 2, ground - 6 - i * 6, 7, 1, INK);
    this.framed(x - 1, ground - 34, 13, 3, YELLOW);
    for (let i = 0; i < 27; i++) this.box(x + 12 + i, ground - 33 + Math.round(i * 1.16), 1, 4, i % 9 === 0 ? "#fff" : CORAL);
  }
  private primary(x: number, ground: number, player: number) {
    this.framed(x, ground - 42, 150, 42, PAPER);
    this.box(x, ground - 12, 150, 12, RED);
    for (let i = 0; i < 16; i++) this.box(x - 8 + Math.max(0, i - 2), ground - 43 - i, 166 - Math.max(0, i - 2) * 2, 1, i % 4 === 0 ? "#a81000" : CORAL);
    this.box(x - 8, ground - 42, 166, 1, INK);
    for (const at of [8, 32, 104, 128]) { this.framed(x + at, ground - 34, 14, 14, "#3cbcfc"); this.box(x + at + 6, ground - 34, 1, 14, INK); this.box(x + at, ground - 28, 14, 1, INK); }
    this.framed(x + 62, ground - 30, 24, 30, "#a04800"); this.box(x + 73, ground - 30, 1, 30, INK);
    this.framed(x + 60, ground - 41, 28, 9, "#fff"); this.text("SD", x + 71, ground - 39, RED);
    this.box(x + 166, ground - 84, 2, 84, INK);
    const wave = Math.floor(player / 6) % 2;
    this.framed(x + 169, ground - 83 + wave, 20, 6, RED); this.box(x + 169, ground - 77 + wave, 20, 6, "#fff"); this.box(x + 169, ground - 71 + wave, 20, 1, INK); this.box(x + 189, ground - 83 + wave, 1, 12, INK);
  }
  private madrasah(x: number, ground: number) {
    this.disc(x + 60, ground - 58, 17, INK, -17, 6); this.disc(x + 60, ground - 58, 16, MINT, -16, 6); this.box(x + 50, ground - 68, 3, 6, "#b8f8b8");
    this.box(x + 60, ground - 81, 1, 6, INK); this.disc(x + 60, ground - 85, 4, YELLOW); this.disc(x + 62, ground - 86, 3, this.sky);
    this.framed(x, ground - 50, 122, 50, PAPER);
    this.box(x, ground - 50, 122, 7, GREEN); this.box(x, ground - 8, 122, 8, GREEN); this.box(x, ground - 43, 122, 1, INK);
    for (const at of [8, 28, 82, 102]) { this.disc(x + at + 6, ground - 29, 7, INK, -7, 0); this.framed(x + at, ground - 29, 13, 14, "#3cbcfc"); this.disc(x + at + 6, ground - 29, 6, "#3cbcfc", -6, 0); this.box(x + at + 6, ground - 35, 1, 20, INK); }
    this.disc(x + 60, ground - 26, 11, INK, -11, 0); this.box(x + 49, ground - 26, 23, 26, INK); this.disc(x + 60, ground - 26, 10, "#a04800", -10, 0); this.box(x + 50, ground - 26, 21, 26, "#a04800"); this.box(x + 60, ground - 36, 1, 36, INK);
    this.text("MTS", x + 55, ground - 49, "#fff");
  }
  /** The WhatsApp bot: one more message for every few steps. */
  private phone(x: number, ground: number, player: number) {
    this.framed(x, ground - 50, 28, 50, INK); this.box(x + 2, ground - 46, 24, 40, "#d8f8d8"); this.box(x + 2, ground - 46, 24, 6, GREEN); this.text("BOT", x + 5, ground - 45, "#fff");
    const lines = Math.max(0, Math.min(4, Math.floor((player - 790) / 22)));
    for (let i = 0; i < lines; i++) { const mine = i % 2 === 1; this.box(x + (mine ? 10 : 4), ground - 37 + i * 8, 14, 6, mine ? "#b8f8b8" : "#fff"); this.box(x + (mine ? 12 : 6), ground - 35 + i * 8, mine ? 9 : 7, 1, INK); this.box(x + (mine ? 12 : 6), ground - 33 + i * 8, 5, 1, INK); }
    this.box(x + 11, ground - 4, 6, 2, FACE);
  }
  private vocational(x: number, ground: number, clock: number) {
    this.framed(x, ground - 78, 140, 78, FACE);
    for (const y of [78, 42]) this.box(x, ground - y, 140, 6, NAVY);
    this.box(x, ground - 8, 140, 8, "#7c7c7c");
    for (let floor = 0; floor < 2; floor++) for (let i = 0; i < 6; i++) if (floor || i < 2 || i > 3) { const at = x + 7 + i * 22; this.framed(at, ground - 30 - floor * 37, 14, 16, floor && i % 2 ? YELLOW : "#3cbcfc"); this.box(at + 6, ground - 30 - floor * 37, 1, 16, INK); }
    this.framed(x + 56, ground - 30, 28, 30, "#181848"); this.box(x + 69, ground - 30, 1, 30, FACE);
    this.framed(x + 38, ground - 92, 64, 17, NAVY); this.text("SMKN 2", x + 45, ground - 88, YELLOW, 2);
    const mast = x + 158;
    for (let i = 0; i < 104; i++) { const half = Math.round(3 + (104 - i) * .075); this.box(mast - half, ground - i, 1, 1, INK); this.box(mast + half, ground - i, 1, 1, INK); if (i % 12 < 1) this.box(mast - half, ground - i, half * 2, 1, INK); const t = (i % 12) / 12, cross = Math.round((t * 2 - 1) * half); this.box(mast + cross, ground - i, 1, 1, INK); this.box(mast - cross, ground - i, 1, 1, INK); }
    this.box(mast, ground - 114, 1, 12, INK); this.disc(mast, ground - 115, 2, Math.floor(clock * 2) % 2 ? RED : "#500000");
    this.framed(mast + 5, ground - 88, 5, 9, "#fff"); this.framed(mast - 10, ground - 72, 5, 9, "#fff");
  }
  private podium(x: number, ground: number) {
    this.framed(x, ground - 24, 24, 24, YELLOW); this.framed(x - 25, ground - 16, 24, 16, FACE); this.framed(x + 25, ground - 10, 24, 10, "#e45c10");
    this.text("1", x + 9, ground - 18, INK, 2); this.text("2", x - 16, ground - 12, INK, 2); this.text("3", x + 35, ground - 8, INK, 1);
    this.cup(x + 12, ground - 25, YELLOW, GOLD); this.cup(x - 13, ground - 17, "#fff", "#bcbcbc");
  }
  private cup(x: number, base: number, light: string, dark: string) {
    this.framed(x - 4, base - 3, 9, 3, dark); this.framed(x - 1, base - 7, 3, 4, light); this.framed(x - 7, base - 16, 15, 4, dark); this.framed(x - 5, base - 17, 11, 9, light); this.box(x + 3, base - 17, 3, 9, dark);
  }
  private finish(x: number, ground: number, player: number) {
    const raised = Math.max(0, Math.min(1, (player - x + 40) / 76)), y = Math.round(ground - 34 - raised * 42);
    this.framed(x + 76, ground - 8, 14, 8, FACE); this.box(x + 82, ground - 92, 3, 84, FACE); this.disc(x + 83, ground - 94, 3, YELLOW);
    this.framed(x + 47, y, 34, 24, YELLOW); this.box(x + 47, y + 20, 34, 4, GOLD);
    for (let i = 0; i < 11; i++) { this.box(x + 56 + Math.round(i * .7), y + 5 + i, 4, 1, INK); this.box(x + 71 - Math.round(i * .7), y + 5 + i, 4, 1, INK); }
    // The robot he is learning to build waits at the end of the road.
    const wave = raised > .4 && Math.floor(player / 5) % 2 ? 4 : 0;
    this.framed(x + 104, ground - 18, 18, 14, BLUE); this.box(x + 108, ground - 14, 10, 6, "#3cbcfc"); this.framed(x + 102, ground - 35, 22, 16, FACE); this.box(x + 105, ground - 32, 16, 9, INK);
    this.box(x + 108, ground - 30, 3, 4, TEAL); this.box(x + 115, ground - 30, 3, 4, TEAL); this.box(x + 112, ground - 41, 2, 6, INK); this.disc(x + 112, ground - 42, 2, CORAL);
    this.framed(x + 106, ground - 4, 5, 4, "#7c7c7c"); this.framed(x + 115, ground - 4, 5, 4, "#7c7c7c"); this.framed(x + 124, ground - 16, 4, 9, "#7c7c7c"); this.framed(x + 98, ground - 16 - wave * 2, 4, 9, "#7c7c7c");
  }
}
