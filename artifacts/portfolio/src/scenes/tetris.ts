/** Shapes, the scripted game the page scroll plays, and the game visitors can play themselves. */
export const COLS = 10;
export const ROWS = 20;
export type Shape = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export type Cell = readonly [x: number, y: number];

const BASE: Record<Shape, Cell[]> = {
  I: [[0, 0], [1, 0], [2, 0], [3, 0]], O: [[0, 0], [1, 0], [0, 1], [1, 1]], T: [[0, 0], [1, 0], [2, 0], [1, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};

export function turned(shape: Shape, turns: number): Cell[] {
  let cells = BASE[shape];
  for (let i = 0; i < turns % 4; i++) cells = cells.map(([x, y]) => [-y, x] as const);
  const left = Math.min(...cells.map(([x]) => x)), top = Math.min(...cells.map(([, y]) => y));
  return cells.map(([x, y]) => [x - left, y - top] as const);
}
const widthOf = (cells: Cell[]) => Math.max(...cells.map(([x]) => x)) + 1;
const heightOf = (cells: Cell[]) => Math.max(...cells.map(([, y]) => y)) + 1;

export interface Drop { shape: Shape; turns: number; x: number; y: number; cells: Cell[] }

/*
 * One piece per technology: 25 pieces, 100 squares, exactly ten full rows. Every piece can
 * fall straight into its place. Written as shape, quarter turns, column.
 */
const SCRIPT = "L14 I19 T15 J01 O07 S11 Z15 I10 L32 J18 Z14 O00 S02 I17 T01 J38 T05 S17 Z10 L24 O02 L20 O08 S05 T03";

export const drops: Drop[] = (() => {
  const heights = Array<number>(COLS).fill(0);
  return SCRIPT.split(" ").map(code => {
    const shape = code[0] as Shape, turns = Number(code[1]), x = Number(code[2]);
    const cells = turned(shape, turns), tall = heightOf(cells);
    const low = (column: number) => Math.min(...cells.filter(([cx]) => cx === column).map(([, cy]) => tall - 1 - cy));
    const high = (column: number) => Math.max(...cells.filter(([cx]) => cx === column).map(([, cy]) => tall - cy));
    const floor = Math.max(...Array.from({ length: widthOf(cells) }, (_, c) => heights[x + c] - low(c)));
    for (let c = 0; c < widthOf(cells); c++) heights[x + c] = floor + high(c);
    return { shape, turns, x, y: ROWS - floor - tall, cells };
  });
})();

export interface Frame { landed: number; falling: Drop | null; full: boolean }

/** The scripted game at any point of the scroll, forwards or backwards. */
export function frameAt(progress: number): Frame {
  const played = Math.min(1, progress / .94) * drops.length, landed = Math.min(drops.length, Math.floor(played));
  if (landed === drops.length) return { landed, falling: null, full: true };
  const target = drops[landed], time = Math.min(1, (played - landed) / .86);
  // A player's hand: spawn in the middle, then turn and slide over during the first third.
  const steered = Math.min(1, time / .34), turns = steered > .5 ? target.turns : 0;
  const cells = turned(target.shape, turns), start = Math.floor((COLS - widthOf(cells)) / 2);
  const x = Math.min(COLS - widthOf(cells), Math.round(start + (target.x - start) * steered));
  return { landed, falling: { ...target, turns, cells, x, y: Math.round(target.y * time) }, full: false };
}

/* ---- The playable game --------------------------------------------------- */
const SHAPES = Object.keys(BASE) as Shape[];
const POINTS = [0, 100, 300, 700, 1500];

export class Tetris {
  board = new Uint8Array(COLS * ROWS);
  piece!: Drop;
  next = this.draw();
  score = 0;
  lines = 0;
  over = false;
  constructor() { this.spawn(); }

  get speed() { return Math.max(.09, .62 - Math.floor(this.lines / 5) * .06); }
  private draw(): Shape { return SHAPES[Math.floor(Math.random() * SHAPES.length)]; }
  private spawn() {
    const cells = turned(this.next, 0);
    this.piece = { shape: this.next, turns: 0, cells, x: Math.floor((COLS - widthOf(cells)) / 2), y: 0 };
    this.next = this.draw();
    this.over = !this.fits(this.piece.cells, this.piece.x, this.piece.y);
  }
  private fits(cells: Cell[], x: number, y: number) {
    return cells.every(([cx, cy]) => {
      const column = x + cx, row = y + cy;
      return column >= 0 && column < COLS && row < ROWS && !this.board[row * COLS + column];
    });
  }
  move(by: number) {
    if (this.over || !this.fits(this.piece.cells, this.piece.x + by, this.piece.y)) return false;
    this.piece.x += by;
    return true;
  }
  rotate() {
    if (this.over) return false;
    const turns = this.piece.turns + 1, cells = turned(this.piece.shape, turns);
    for (const kick of [0, -1, 1, -2, 2]) if (this.fits(cells, this.piece.x + kick, this.piece.y)) {
      Object.assign(this.piece, { turns, cells, x: this.piece.x + kick });
      return true;
    }
    return false;
  }
  /** One row down. Returns what happened, so the caller can pick a sound. */
  step(): "fell" | "landed" | "cleared" | "over" {
    if (this.over) return "over";
    if (this.fits(this.piece.cells, this.piece.x, this.piece.y + 1)) { this.piece.y++; return "fell"; }
    for (const [cx, cy] of this.piece.cells) this.board[(this.piece.y + cy) * COLS + this.piece.x + cx] = 1;
    let cleared = 0;
    for (let row = ROWS - 1; row >= 0; row--) {
      if (!this.board.subarray(row * COLS, (row + 1) * COLS).every(Boolean)) continue;
      this.board.copyWithin(COLS, 0, row * COLS);
      this.board.fill(0, 0, COLS);
      cleared++; row++;
    }
    this.lines += cleared;
    this.score += POINTS[cleared] + 10;
    this.spawn();
    return this.over ? "over" : cleared ? "cleared" : "landed";
  }
}
