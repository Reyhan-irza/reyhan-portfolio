import { CanvasTexture, LinearFilter } from "three";
import { previewOf, projects } from "../content/projects";

export const TV_WIDTH = 480;
export const TV_HEIGHT = 360;
export type Channel = "ident" | "works" | "bars" | "game" | "site";

const PIXEL = (size: number) => `${size}px "Vierlyk Pixel", monospace`, PLAIN = (size: number) => `700 ${size}px Arial, Helvetica, sans-serif`;
const COLUMNS = 10, ROWS = 5, BRICK_W = 44, BRICK_H = 16, WALL_TOP = 54;
/** Where gold letters catch the light, one after another. */
const GLINTS = [[176, 32], [338, 26], [96, 224], [396, 226], [250, 168], [216, 246]];

/** Everything the TV shows, drawn on one small 2D canvas. */
export class Television {
  readonly texture: CanvasTexture;
  readonly ready: Promise<unknown>;
  channel: Channel = "ident";
  /** Pointer position on the glass, 0 to 1; steers the paddle. */
  pointer = .5;
  private ctx: CanvasRenderingContext2D;
  private time = 0;
  private shots: HTMLImageElement[];
  private backdrop: HTMLImageElement;
  private title: HTMLImageElement;
  private wallpaper?: HTMLImageElement;
  private game = { x: 240, y: 250, vx: 130, vy: -170, score: 0, lives: 3, bricks: [] as boolean[], over: false };

  constructor(desktop: string | null = null) {
    const canvas = document.createElement("canvas"), file = (src: string) => Object.assign(new Image(), { src });
    canvas.width = TV_WIDTH; canvas.height = TV_HEIGHT;
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.texture = new CanvasTexture(canvas);
    this.texture.generateMipmaps = false;
    this.texture.minFilter = this.texture.magFilter = LinearFilter;
    this.backdrop = file(`${import.meta.env.BASE_URL}brand/cinematic/ident.webp`);
    this.title = file(`${import.meta.env.BASE_URL}brand/cinematic/full.webp`);
    if (desktop) this.wallpaper = file(desktop);
    this.shots = projects.map(({ id }) => file(previewOf(id, "tv")));
    this.ready = Promise.allSettled([this.backdrop, this.title].map(image => image.decode()));
    this.restart();
  }

  tune(channel: Channel) {
    if (channel === "game" && (this.channel !== "game" || this.game.over)) this.restart();
    this.channel = channel;
    this.time = 0;
  }

  restart() {
    this.game = { x: 240, y: 250, vx: 130, vy: -170, score: 0, lives: 3, bricks: Array(COLUMNS * ROWS).fill(true), over: false };
  }

  /** Draws one frame. */
  draw(delta: number) {
    this.time += delta;
    if (this.channel === "game") this.play(delta);
    else this[this.channel]();
    this.texture.needsUpdate = true;
  }

  private text(value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "center", outline = 0) {
    const { ctx } = this;
    ctx.font = font; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
    if (outline) { ctx.lineJoin = "round"; ctx.lineWidth = outline; ctx.strokeStyle = "#000"; ctx.strokeText(value, x, y); }
    ctx.fillStyle = color; ctx.fillText(value, x, y);
  }
  private fill(color: string, x = 0, y = 0, w = TV_WIDTH, h = TV_HEIGHT) { this.ctx.fillStyle = color; this.ctx.fillRect(x, y, w, h); }
  /** The channel number an old set draws over any picture. */
  private osd(label: string) { this.text(label, 456, 48, PIXEL(32), "#3dff6e", "right", 6); }

  /** The station's own title, in gold, with a glint wandering over the letters. */
  ident() {
    const { ctx, time } = this, turn = time / .9, [x, y] = GLINTS[Math.floor(turn) % GLINTS.length], size = 26 * Math.max(0, Math.sin((turn % 1) * Math.PI));
    this.fill("#1c2a92");
    if (this.backdrop.naturalWidth) ctx.drawImage(this.backdrop, 0, 0, TV_WIDTH, TV_HEIGHT);
    if (this.title.naturalWidth) ctx.drawImage(this.title, 0, 0, TV_WIDTH, TV_HEIGHT);
    ctx.fillStyle = "#fff"; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const angle = i * Math.PI / 4, reach = i % 2 ? size * .13 : size; ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach); }
    ctx.fill();
    this.text("Siaran segera dimulai", 240, 326, PLAIN(31), "#fff", "center", 6);
    this.osd("CH 01");
  }

  /** What is on tonight: the projects, with a caption bar under each. */
  works() {
    const { ctx, time } = this, index = Math.floor(time / 3.2) % projects.length, local = time % 3.2, shot = this.shots[index], project = projects[index];
    this.fill("#000");
    if (shot.complete && shot.naturalWidth) {
      const scale = Math.max(TV_WIDTH / shot.naturalWidth, TV_HEIGHT / shot.naturalHeight), width = shot.naturalWidth * scale, travel = shot.naturalHeight * scale - TV_HEIGHT;
      ctx.drawImage(shot, (TV_WIDTH - width) / 2, -travel * Math.min(1, local / 3), width, shot.naturalHeight * scale);
    }
    // Venetian blinds between two programmes.
    if (local < .4) for (let i = 0; i < 12; i++) this.fill("#000", 0, i * 30 + local * 75, TV_WIDTH, 30 - local * 75);
    const slide = Math.min(1, local / .35), bar = ctx.createLinearGradient(0, 0, 420, 0);
    bar.addColorStop(0, "#0a1f9c"); bar.addColorStop(1, "#3a6be0");
    ctx.save(); ctx.translate((slide - 1) * 440, 0);
    ctx.fillStyle = bar; ctx.fillRect(0, 252, 420, 76); this.fill("#ffd400", 0, 248, 420, 4); this.fill("#c8141e", 0, 328, 420, 8);
    this.text(project.title, 24, 285, PLAIN(33), "#fff", "left"); this.text(project.kind, 24, 317, PLAIN(25), "#ffe66b", "left");
    ctx.restore();
    this.osd("CH 02");
  }

  /** The test card that stood there before the first programme of the day. */
  bars() {
    const { ctx } = this, now = new Date(), two = (value: number) => String(value).padStart(2, "0");
    this.fill("#8a8a8a");
    ctx.strokeStyle = "#f2f2f2"; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= 12; x++) { ctx.moveTo(x * 40, 0); ctx.lineTo(x * 40, TV_HEIGHT); }
    for (let y = 0; y <= 9; y++) { ctx.moveTo(0, y * 40); ctx.lineTo(TV_WIDTH, y * 40); }
    ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(240, 180, 164, 0, 7); ctx.clip();
    this.fill("#f2f2f2", 0, 0, TV_WIDTH, 60); this.fill("#000", 0, 60, TV_WIDTH, 40);
    ["#c3c3c3", "#c3c300", "#00c3c3", "#00c300", "#c300c3", "#c30000", "#0000c3"].forEach((color, i) => this.fill(color, 76 + i * 47, 100, 47, 90));
    for (let i = 0; i < 84; i++) this.fill(i % 2 ? "#000" : "#f2f2f2", 76 + i * (i < 40 ? 4 : 4), 190, 4, 34);
    ["#000", "#333", "#666", "#999", "#ccc", "#fff"].forEach((color, i) => this.fill(color, 76 + i * 55, 224, 55, 32));
    this.fill("#000", 0, 256, TV_WIDTH, 44); this.fill("#c3c300", 0, 300, 240, 60); this.fill("#c30000", 240, 300, 240, 60);
    ctx.restore();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(240, 180, 164, 0, 7); ctx.stroke();
    this.text("VIERLYK TV", 240, 90, PLAIN(28), "#fff");
    this.text(`${two(now.getDate())}-${two(now.getMonth() + 1)}-${String(now.getFullYear()).slice(2)}  ${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`, 240, 288, PIXEL(32), "#fff");
    this.osd("CH 03");
  }

  private play(delta: number) {
    const { game } = this, step = Math.min(delta, .04), paddle = 40 + this.pointer * 400;
    if (!game.over) {
      game.x += game.vx * step; game.y += game.vy * step;
      if (game.x < 22 || game.x > 458) { game.vx *= -1; game.x = Math.min(458, Math.max(22, game.x)); }
      if (game.y < 22) { game.vy = Math.abs(game.vy); }
      if (game.vy > 0 && game.y > 312 && game.y < 328 && Math.abs(game.x - paddle) < 46) {
        game.vy = -Math.abs(game.vy) * 1.02; game.vx = (game.x - paddle) * 5.4;
      }
      const column = Math.floor((game.x - 20) / BRICK_W), row = Math.floor((game.y - WALL_TOP) / BRICK_H), at = row * COLUMNS + column;
      if (row >= 0 && row < ROWS && column >= 0 && column < COLUMNS && game.bricks[at]) {
        game.bricks[at] = false; game.vy *= -1; game.score += 10;
        if (!game.bricks.some(Boolean)) game.bricks.fill(true);
      }
      if (game.y > 372) {
        game.lives -= 1; game.x = paddle; game.y = 250; game.vy = -170; game.vx = 110;
        game.over = game.lives <= 0;
      }
    }
    this.fill("#000");
    this.fill("#747474", 0, 46, 14, 314); this.fill("#747474", 466, 46, 14, 314); this.fill("#747474", 0, 46, TV_WIDTH, 6);
    const colors = ["#d82800", "#fc9838", "#00a800", "#0070ec", "#bcbcbc"];
    game.bricks.forEach((alive, i) => {
      if (!alive) return;
      const x = 21 + (i % COLUMNS) * BRICK_W, y = WALL_TOP + 1 + Math.floor(i / COLUMNS) * BRICK_H;
      this.fill(colors[Math.floor(i / COLUMNS)], x, y, BRICK_W - 3, BRICK_H - 3); this.fill("rgba(255, 255, 255, .55)", x, y, BRICK_W - 3, 3);
    });
    this.fill("#bcbcbc", paddle - 38, 320, 76, 10); this.fill("#d82800", paddle - 38, 320, 14, 10); this.fill("#d82800", paddle + 24, 320, 14, 10);
    this.fill("#fff", game.x - 5, game.y - 5, 10, 10);
    this.text(`SKOR ${String(game.score).padStart(5, "0")}`, 26, 36, PIXEL(32), "#fff", "left");
    this.text(`NYAWA ${Math.max(0, game.lives)}`, 454, 36, PIXEL(32), "#fff", "right");
    if (game.over) {
      this.text("GAME OVER", 240, 210, PIXEL(64), "#fff", "center", 10);
      this.text("Klik TV buat main lagi", 240, 250, PIXEL(32), "#fc9838", "center", 8);
    }
  }

  /** What waits behind the glass: the desktop, before a single window is open. The camera flies into it. */
  site() {
    const { ctx, wallpaper } = this;
    this.fill("#008080");
    if (wallpaper?.naturalWidth) {
      const scale = Math.max(TV_WIDTH / wallpaper.naturalWidth, TV_HEIGHT / wallpaper.naturalHeight), w = wallpaper.naturalWidth * scale;
      ctx.drawImage(wallpaper, (TV_WIDTH - w) / 2, TV_HEIGHT - wallpaper.naturalHeight * scale, w, wallpaper.naturalHeight * scale);
    }
    this.fill("#c0c0c0", 0, 340, TV_WIDTH, 20); this.fill("#fff", 0, 341, TV_WIDTH, 1);
  }

  dispose() { this.texture.dispose(); }
}
