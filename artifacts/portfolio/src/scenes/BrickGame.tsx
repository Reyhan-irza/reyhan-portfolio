import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import PixelArt from "../components/PixelArt";
import { gsap, ScrollTrigger } from "../lib/motion";
import { tellVisitor } from "../lib/operator";
import { drawOn, pixel } from "../lib/pixel";
import { noise, tone } from "../lib/sound";
import { COLS, drops, frameAt, ROWS, Tetris, turned, type Cell, type Drop, type Shape } from "./tetris";
import toy from "../assets/art/gimbot.webp";
import title from "../assets/art/judul-alat.webp";
import city from "../assets/art/kotak-gimbot.webp";
import "./brick-game.css";

/** 25 technologies, one per piece of the scripted game. The order is the order they fall in. */
const groups = [
  { label: "Bikin web", names: ["React", "TypeScript", "JavaScript", "HTML", "CSS", "C#", "Node.js", "Git", "GitHub", "Tailwind"] },
  { label: "Sistem dan alat kerja", names: ["Windows", "Linux", "Android", "Visual Studio", "VS Code", "Termux", "Kali Linux", "Debian"] },
  { label: "Jaringan", names: ["MikroTik", "Cisco", "Router", "Switch", "VLAN", "TCP/IP", "Infrastruktur jaringan"] },
];
const names = groups.flatMap(group => group.names);
const RECORD = "vierlyk_gimbot";
const readRecord = () => { try { return Number(localStorage.getItem(RECORD)) || 0; } catch { return 0; } };

const WORDS = ["alat", "yang", "saya", "pakai"] as const;
/** A place on the toy, in 94ths of its height from its middle, as the drawing has it (scripts/art/gimbot.js). */
const at = (x: number, y: number, r = 0) => ({ "--x": x, "--y": -y, "--r": r }) as CSSProperties;

/** Grid columns of the LCD: the well, a gap, and the box with the next piece. */
const WIDE = COLS + 5;
const INK = "#1c2414", FAINT = "#8f9868";

/** First row of the next piece: under two lines of print, whose size does not follow the bricks. */
const previewRow = (cell: number) => Math.max(5, Math.ceil(28 / cell));

/** Paints the glass in its own squares: a ring and a dot, as the real one shows them. `canvas` counts in pixels of the page's screen. */
function drawLcd(canvas: HTMLCanvasElement, taken: (cell: number) => boolean, falling: Drop | null, next: Shape | null) {
  const cell = canvas.height / ROWS, size = cell - 1, ctx = drawOn(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const block = (x: number, y: number, on: boolean) => {
    const px = x * cell, py = y * cell;
    ctx.fillStyle = on ? INK : FAINT;
    ctx.fillRect(px, py, size, size);
    ctx.clearRect(px + 1, py + 1, size - 2, size - 2);
    if (size > 4) ctx.fillRect(px + 2, py + 2, size - 4, size - 4);
    else if (on) { ctx.globalAlpha = .55; ctx.fillRect(px + 1, py + 1, size - 2, size - 2); ctx.globalAlpha = 1; }
  };
  const moving = new Set(falling?.cells.map(([x, y]: Cell) => (falling.y + y) * COLS + falling.x + x));
  for (let i = 0; i < COLS * ROWS; i++) block(i % COLS, Math.floor(i / COLS), taken(i) || moving.has(i));
  // The wall of the well, printed on the glass.
  ctx.fillStyle = INK;
  ctx.fillRect(COLS * cell + 1, 0, 1, canvas.height - 1);
  const preview = next ? turned(next, 0) : [];
  preview.forEach(([x, y]) => block(COLS + 1 + x, previewRow(cell) + y, true));
}

type Key = "left" | "right" | "down" | "turn";

/** The skills section: a brick game whose pieces are the technologies. Scrolling plays it; START hands it over. */
export default function BrickGame() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), device = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null), score = useRef<HTMLElement>(null), count = useRef<HTMLElement>(null), now = useRef<HTMLParagraphElement>(null);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(true);
  const [result, setResult] = useState("");
  const live = useRef({ progress: 1, pointed: -1, hidden: false, drawn: "", landed: -1, game: null as Tetris | null, sound: true, startedAt: 0 });
  live.current.sound = sound;

  const paint = useRef(() => {});
  paint.current = () => {
    const screen = canvas.current, state = live.current;
    if (!screen || !screen.height) return;
    if (state.game) {
      const { board, piece, next, over } = state.game;
      drawLcd(screen, cell => board[cell] === 1, over ? null : piece, next);
      state.drawn = "";
      return;
    }
    const { landed, falling, full } = frameAt(state.progress);
    const signature = `${landed}|${falling?.x},${falling?.y},${falling?.turns}|${state.hidden ? state.pointed : -1}`;
    if (signature !== state.drawn) {
      state.drawn = signature;
      const taken = new Uint8Array(COLS * ROWS);
      drops.slice(0, landed).forEach((drop, index) => {
        if (state.hidden && index === state.pointed) return;
        drop.cells.forEach(([x, y]) => { taken[(drop.y + y) * COLS + drop.x + x] = 1; });
      });
      drawLcd(screen, cell => taken[cell] === 1, falling, drops[landed + 1]?.shape ?? null);
    }
    if (landed === state.landed) return;
    // A piece touching down nudges the whole toy.
    if (landed > state.landed && state.landed >= 0 && device.current) gsap.fromTo(device.current, { y: 2 * pixel() }, { y: 0, duration: .22, ease: "steps(2)", overwrite: "auto" });
    state.landed = landed;
    section.current?.querySelectorAll<HTMLElement>("[data-tech]").forEach((item, index) => {
      item.toggleAttribute("data-lit", index < landed);
      item.toggleAttribute("data-now", index === landed);
    });
    if (score.current) score.current.textContent = String(landed * 4);
    if (count.current) count.current.textContent = String(landed);
    if (now.current) now.current.textContent = full ? "Penuh semua" : `${landed + 1}. ${names[landed]}`;
  };

  // Every brick covers a whole number of the page's pixels, whatever size the toy has.
  useLayoutEffect(() => {
    const screen = canvas.current, box = screen?.parentElement;
    if (!screen || !box) return;
    const fit = () => {
      const step = pixel(), across = Math.floor(box.clientWidth / step), down = Math.floor(box.clientHeight / step), cell = Math.max(3, Math.floor(Math.min(down / ROWS, across / WIDE)));
      const width = cell * WIDE, height = cell * ROWS;
      Object.assign(screen.style, { width: `${width * step}px`, height: `${height * step}px`, left: `${Math.floor((across - width) / 2) * step}px`, top: `${Math.floor((down - height) / 2) * step}px` });
      box.style.setProperty("--cell", `${cell * step}px`); box.style.setProperty("--next", String(previewRow(cell)));
      if (screen.height === height) return;
      screen.width = width; screen.height = height;
      live.current.drawn = "";
      paint.current();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const stop = useRef(() => {});
  stop.current = () => {
    if (!live.current.game) return;
    live.current.game = null; live.current.landed = -1;
    setPlaying(false);
    paint.current();
  };

  useLayoutEffect(() => {
    const root = section.current, pin = stage.current;
    if (!root || !pin) return;
    const media = gsap.matchMedia();
    media.add({ room: "(min-height: 440px)", wide: "(min-width: 900px)", motion: "(prefers-reduced-motion: no-preference)" }, ({ conditions }) => {
      if (!conditions?.motion) { live.current.progress = 1; paint.current(); return; }
      const follow = (progress: number) => {
        const state = live.current;
        state.progress = progress;
        if (state.game) { if (Math.abs(progress - state.startedAt) > .06) stop.current(); } else paint.current();
      };
      const held = conditions.room;
      ScrollTrigger.create({
        id: "brick-game", trigger: pin,
        start: held ? "top top" : "top 70%", end: held ? () => `+=${innerHeight * (conditions.wide ? 2.2 : 1.7)}` : "bottom 60%",
        pin: held, pinType: ScrollTrigger.isTouch === 1 ? "fixed" : "transform", anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: self => follow(self.progress), onRefresh: self => follow(self.progress), onToggle: self => { if (!self.isActive) stop.current(); },
      });
      // The title comes down word by word, in the same hard steps as the pieces.
      gsap.from(root.querySelectorAll("[data-word]"), {
        y: () => -innerHeight * .8, duration: .5, ease: "steps(9)", stagger: .16,
        scrollTrigger: { trigger: pin, start: "top 62%", toggleActions: "play none none reverse" },
      });
    });
    return () => media.revert();
  }, []);

  // Pointing at a name makes its piece blink on the LCD.
  const blink = useRef<gsap.core.Tween | null>(null);
  const point = (index: number) => {
    const state = live.current;
    blink.current?.kill();
    state.pointed = index; state.hidden = index >= 0;
    if (index >= 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      blink.current = gsap.delayedCall(.16, () => { state.hidden = !state.hidden; paint.current(); blink.current?.restart(true); });
    } else state.hidden = false;
    paint.current();
  };
  useEffect(() => () => { blink.current?.kill(); }, []);

  /* ---- Playing ---------------------------------------------------------- */
  const beep = (from: number, to?: number, length = .05) => { if (live.current.sound) tone({ from, to, length, volume: .035 }); };
  const show = () => {
    const game = live.current.game;
    if (!game) return;
    if (score.current) score.current.textContent = String(game.score);
    if (count.current) count.current.textContent = String(game.lines);
    paint.current();
  };
  const tickDown = () => {
    const game = live.current.game;
    if (!game) return;
    const event = game.step();
    if (event === "landed") beep(170, 120);
    if (event === "cleared") { [523, 659, 784].forEach((from, i) => { if (live.current.sound) tone({ from, length: .08, volume: .04, after: i * .07 }); }); }
    if (event === "over") {
      if (live.current.sound) { tone({ from: 392, to: 98, length: .6, volume: .05 }); noise({ length: .25, volume: .05 }); }
      const best = Math.max(readRecord(), game.score);
      try { localStorage.setItem(RECORD, String(best)); } catch { /* private mode: no record */ }
      tellVisitor("Game over. Mau nambah sejam?");
      setResult(`Game over. Skor ${game.score}, rekor ${best}.`);
      if (now.current) now.current.textContent = `Rekor ${best}`;
    }
    show();
  };
  const start = () => {
    const state = live.current;
    state.game = new Tetris(); state.startedAt = state.progress;
    setResult(""); setPlaying(true);
    if (now.current) now.current.textContent = "Selamat main";
    beep(440, 880, .12);
    show();
  };
  const press = (key: Key) => {
    const game = live.current.game;
    if (!game || game.over) { start(); return; }
    if (key === "left" || key === "right") { if (game.move(key === "left" ? -1 : 1)) beep(260); }
    if (key === "turn" && game.rotate()) beep(330, 420);
    if (key === "down") { tickDown(); return; }
    show();
  };
  const actions = useRef({ press, tickDown });
  actions.current = { press, tickDown };

  useEffect(() => {
    if (!playing) return;
    let waited = 0;
    const tick = (_time: number, delta: number) => {
      const game = live.current.game;
      if (!game || game.over || document.hidden) return;
      waited += Math.min(delta, 100) / 1000;
      if (waited >= game.speed) { waited = 0; actions.current.tickDown(); }
    };
    const keys: Record<string, Key> = { ArrowLeft: "left", ArrowRight: "right", ArrowDown: "down", ArrowUp: "turn" };
    const down = (event: KeyboardEvent) => {
      if (event.key === "Escape") { stop.current(); return; }
      const key = keys[event.key];
      if (!key || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      actions.current.press(key);
    };
    gsap.ticker.add(tick);
    window.addEventListener("keydown", down);
    return () => { gsap.ticker.remove(tick); window.removeEventListener("keydown", down); };
  }, [playing]);

  // Holding a direction repeats it, like the real thing.
  const repeat = useRef(0);
  const hold = (key: Key) => ({
    onPointerDown: () => {
      press(key);
      window.clearInterval(repeat.current);
      if (key !== "turn") repeat.current = window.setInterval(() => { if (live.current.game && !live.current.game.over) actions.current.press(key); }, key === "down" ? 60 : 130);
    },
    onPointerUp: () => window.clearInterval(repeat.current), onPointerLeave: () => window.clearInterval(repeat.current), onPointerCancel: () => window.clearInterval(repeat.current),
    // Pointer presses already acted; this one is for Enter and Space.
    onClick: (event: React.MouseEvent) => { if (event.detail === 0) press(key); },
  });
  useEffect(() => () => window.clearInterval(repeat.current), []);

  return (
    <section ref={section} id="technology-bands" className="skills" aria-labelledby="skills-title">
      <div ref={stage} className="skills-stage">
        <PixelArt className="skills-city" src={city} width={1366} height={768} cover={[.5, 1]} levels={[7, 7, 6]} />
        <h2 id="skills-title" className="skills-title">
          <span className="sr-only">Alat yang saya pakai</span>
          {WORDS.map((word, i) => <span key={word} data-word aria-hidden="true"><PixelArt src={title} width={860} height={1184} crop={[0, i * 296, 860, 296]} shade={[36, 4, 60]} /></span>)}
        </h2>
        <div className="skills-lists">
          <p className="skills-index">Daftar isi: 25 teknologi, satu per balok</p>
          {groups.map(({ label, names: list }) => (
            <div key={label} className="skills-group">
              <h3>{label}</h3>
              <ul>{list.map(name => {
                const index = names.indexOf(name);
                return <li key={name} data-tech={index} data-lit="" onPointerEnter={() => point(index)} onPointerLeave={() => point(-1)}>{name}</li>;
              })}</ul>
            </div>
          ))}
        </div>
        <p className="skills-strip"><b ref={now} aria-hidden="true">Penuh semua</b><span>{playing ? "Panah buat geser, PUTAR buat muter." : "Mau main sendiri? Tekan START."}</span><span className="skills-battery" aria-hidden="true">Baterai AA 2 biji, tidak termasuk.</span></p>
        <div ref={device} className="gimbot" data-playing={playing || undefined} role="group" aria-label="Gimbot yang bisa dimainkan">
          <PixelArt className="gimbot-shell" src={toy} width={660} height={1166} levels={[9, 9, 8]} shade={[52, 4, 48]} />
          <div className="gimbot-glass">
            <div className="gimbot-well">
              <canvas ref={canvas} aria-hidden="true" />
              <dl className="gimbot-side" aria-hidden="true">
                <div><dt>Skor</dt><dd ref={score}>100</dd></div>
                <div className="gimbot-next"><dt>Next</dt></div>
                <div><dt>{playing ? "Baris" : "Balok"}</dt><dd ref={count}>{names.length}</dd></div>
              </dl>
            </div>
          </div>
          <button type="button" className="gimbot-small" style={at(-17.4, -17.2)} onClick={() => (playing ? stop.current() : start())}>{playing ? "Stop" : "Start"}</button>
          <button type="button" className="gimbot-small" style={at(-.6, -17.2)} aria-pressed={sound} onClick={() => setSound(on => !on)}>Suara</button>
          <button type="button" className="gimbot-key" data-key="turn" style={at(-11.4, -24.4, 3.9)} aria-label="Putar balok" {...hold("turn")} />
          <button type="button" className="gimbot-key" data-key="left" style={at(-18.5, -31.5, 3.9)} aria-label="Geser kiri" {...hold("left")} />
          <button type="button" className="gimbot-key" data-key="right" style={at(-4.3, -31.5, 3.9)} aria-label="Geser kanan" {...hold("right")} />
          <button type="button" className="gimbot-key" data-key="down" style={at(-11.4, -38.6, 3.9)} aria-label="Turunkan balok" {...hold("down")} />
          <button type="button" className="gimbot-key" data-key="big" style={at(12.6, -30.4, 6.6)} aria-label="Putar balok" {...hold("turn")}><span aria-hidden="true">Putar</span></button>
          <p className="sr-only" role="status">{result}</p>
        </div>
      </div>
    </section>
  );
}
