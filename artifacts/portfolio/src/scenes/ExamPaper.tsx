import { useEffect, useLayoutEffect, useRef, useState } from "react";
import PixelArt from "../components/PixelArt";
import { supabase } from "@/lib/supabase";
import { fillBubble, graphite, harden, hatch, lengthOf, letters, paper as sized } from "../lib/ink";
import { gsap } from "../lib/motion";
import { behindFilm } from "../lib/film";
import { drawOn, pixel, useWideScreen } from "../lib/pixel";
import { scribbling, thump } from "../lib/sound";
import graffiti from "../assets/art/coretan.webp";
import slip from "../assets/art/contekan.webp";
import eraser from "../assets/art/penghapus.webp";
import pencilArt from "../assets/art/pensil.webp";
import stampArt from "../assets/art/stempel-dinilai.webp";
import "./exam-paper.css";

const VISITOR_ID_KEY = "portfolio_rating_visitor_v1";
const MY_RATING_KEY = "portfolio_rating_value_v1";
const STARS = [1, 2, 3, 4, 5] as const;
const COUNTS = ["one_star_count", "two_star_count", "three_star_count", "four_star_count", "five_star_count"] as const;

type RatingSummary = { rating_count: number; average_rating: number } & Record<(typeof COUNTS)[number], number>;

function getStoredRating(): number | null {
  try {
    const value = Number(localStorage.getItem(MY_RATING_KEY));
    return Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
  } catch { return null; }
}
function getOrCreateVisitorId(): string {
  try {
    const stored = localStorage.getItem(VISITOR_ID_KEY);
    if (stored && /^[0-9a-f-]{36}$/i.test(stored)) return stored;
    const visitorId = crypto.randomUUID();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
    return visitorId;
  } catch { return crypto.randomUUID(); }
}

/** Digits as a teacher writes them, each in a box of 60 × 90. */
const DIGITS: Record<string, string> = {
  0: "M38 12C18 8 8 30 8 48s10 34 24 32 22-22 20-42S44 10 30 15", 1: "M14 28L33 10 30 83", 2: "M10 28C14 8 46 6 44 28 42 48 20 62 8 80 20 74 38 74 53 79",
  3: "M10 18C24 4 46 10 42 28 40 40 28 42 22 42 40 42 52 54 44 70 36 86 14 84 7 72", 4: "M34 9C28 28 16 44 5 57 22 54 38 54 55 52M40 33C38 52 36 68 36 86", 5: "M47 12C36 13 26 12 18 12 16 22 14 32 14 42 28 34 48 40 46 60 44 80 20 86 7 74",
  6: "M41 9C22 22 10 42 10 60s12 24 24 22 18-16 14-28-24-14-35 2", 7: "M7 15C22 15 38 14 51 11 40 34 28 58 24 85M17 49C28 49 36 47 45 46", 8: "M44 20C36 4 12 10 16 26 20 42 48 48 46 66 44 84 14 86 12 68 10 50 42 42 45 19",
  9: "M46 30C44 10 14 10 12 32 12 50 36 52 46 33 46 54 42 70 35 86", ".": "M7 80l5 3",
};
/** Two rounds of a red pen that never quite meet. */
const RING = Array.from({ length: 81 }, (_, i) => { const turn = -2.2 + i / 80 * 13.2, wide = 1 + Math.sin(i * .31) * .018 + i * .0007; return `${i ? "L" : "M"}${(132 + Math.cos(turn) * 112 * wide).toFixed(1)} ${(92 + Math.sin(turn) * 76 * wide).toFixed(1)}`; }).join("");

/** Letters of three by five pixels for the bubbles, a row per digit. */
const SMALL = Object.fromEntries("A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 M57755 N65555 O25552 P65644 Q25573 R65655 S34216 T72222 U55557 V55552 W55775 X55255 Y55222 Z71247 126227 261247 361216 413571 574616".split(" ").map(code => [code[0], [...code.slice(1)].map(Number)]));
const PRINT = "#5b9ed6", NAME = "REYHAN IRZA ALVANO", CELL = 8, ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", TOP = 12;
const plates = new Map<string, HTMLCanvasElement>();
/** Print that comes back in every frame is made once, and copied from then on. */
function plate(key: string, width: number, height: number, print: (context: CanvasRenderingContext2D) => void) {
  let known = plates.get(key);
  if (!known) { known = Object.assign(document.createElement("canvas"), { width, height }); print(drawOn(known)); plates.set(key, known); }
  return known;
}
const printBubble = (context: CanvasRenderingContext2D, x: number, y: number, letter: string) => context.drawImage(plate(letter, 7, 7, ink => {
  ink.fillStyle = PRINT;
  ink.fillRect(2, 0, 3, 1); ink.fillRect(2, 6, 3, 1); ink.fillRect(0, 2, 1, 3); ink.fillRect(6, 2, 1, 3);
  for (const [dx, dy] of [[1, 1], [5, 1], [1, 5], [5, 5]]) ink.fillRect(dx, dy, 1, 1);
  SMALL[letter]?.forEach((row, dy) => { for (let dx = 0; dx < 3; dx++) if (row & 4 >> dx) ink.fillRect(2 + dx, 1 + dy, 1, 1); });
}), x, y);

const GRID = { width: NAME.length * CELL + 1, height: TOP + ABC.length * CELL };
const emptyGrid = () => plate("grid", GRID.width, GRID.height, ink => [...NAME].forEach((_, column) => {
  const x = column * CELL;
  ink.fillStyle = PRINT; ink.fillRect(x, 0, CELL + 1, 1); ink.fillRect(x, 10, CELL + 1, 1); ink.fillRect(x, 0, 1, 11); ink.fillRect(x + CELL, 0, 1, 11);
  [...ABC].forEach((letter, row) => printBubble(ink, x + 1, TOP + row * CELL, letter));
}));
/** The name as a scanner reads it: a column per letter. `written` counts the columns that are done, `before` those that were there already. */
function writeName(canvas: HTMLCanvasElement, written: number, before?: number) {
  const context = drawOn(canvas), last = NAME.length - 1;
  const from = before === undefined ? 0 : Math.floor(Math.min(written, before)), to = before === undefined ? last : Math.min(last, Math.floor(Math.max(written, before)));
  context.font = `8px "Vierlyk Pixel"`; context.textBaseline = "alphabetic";
  for (let column = from; column <= to; column++) {
    const x = column * CELL, done = Math.min(1, written - column), letter = NAME[column];
    context.clearRect(x, 0, CELL + 1, GRID.height);
    context.drawImage(emptyGrid(), x, 0, CELL + 1, GRID.height, x, 0, CELL + 1, GRID.height);
    if (done <= 0 || letter === " ") continue;
    context.fillStyle = graphite(column, 3); context.fillText(letter, x + 2, 9);
    fillBubble(context, x + 1, TOP + ABC.indexOf(letter) * CELL, done);
  }
}
/** One line of votes: a bubble for every one (or for every few), the filled ones first. */
function writeVotes(canvas: HTMLCanvasElement, value: number, columns: number, marks: number) {
  const width = columns * CELL - 1, context = canvas.width === width ? drawOn(canvas) : sized(canvas, width, 7);
  context.clearRect(0, 0, width, 7);
  context.drawImage(plate(`${value} x ${columns}`, width, 7, ink => { for (let column = 0; column < columns; column++) printBubble(ink, column * CELL, 0, String(value)); }), 0, 0);
  for (let column = 0; column < marks; column++) fillBubble(context, column * CELL, 0, marks - column);
}

/** The mark at the top of the sheet, in red ballpoint. */
function Score({ value }: { value: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const sheet = canvas.current!, scale = 1 / 3, context = sized(sheet, 88, 64);
    let x = value.length > 3 ? 40 : 58;
    const strokes = [...value].map((digit, index) => { const at = x; x += digit === "." ? 22 : 66; return { path: DIGITS[digit], x: at, y: 47, at: index * .12, span: .12 }; }).concat({ path: RING, x: 0, y: 0, at: .4, span: .6 });
    const pen = { done: 1 };
    const draw = () => {
      context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, 88, 64);
      for (const { path, x: left, y, at, span } of strokes) {
        const part = (pen.done - at) / span;
        if (part <= 0) continue;
        const length = lengthOf(path);
        context.setTransform(scale, 0, 0, scale, left * scale, y * scale);
        Object.assign(context, { strokeStyle: "#db2424", lineWidth: 2.2 / scale, lineCap: "round", lineJoin: "round" });
        context.setLineDash([length * Math.min(1, part), length * 2]); context.stroke(new Path2D(path));
      }
      context.setTransform(1, 0, 0, 1, 0, 0); harden(context);
    };
    behindFilm(draw);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => { gsap.fromTo(pen, { done: 0 }, { done: 1, ease: "none", onUpdate: draw, scrollTrigger: { trigger: sheet, start: "top 82%", end: "top 38%", scrub: .4 } }); });
    return () => media.revert();
  }, [value]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

/** Filled, crossed, dotted or half full: what the scanner takes and what it does not. */
function Sample({ kind }: { kind: "full" | "cross" | "dot" | "half" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const context = sized(canvas.current!, 7, 7);
    printBubble(context, 0, 0, "");
    if (kind === "full" || kind === "half") fillBubble(context, 0, 0, kind === "full" ? 1 : .55);
    context.fillStyle = "#33363d";
    if (kind === "cross") for (let i = 0; i < 7; i++) { context.fillRect(i, i, 1, 1); context.fillRect(6 - i, i, 1, 1); }
    if (kind === "dot") context.fillRect(3, 2, 2, 2);
  }, [kind]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

const BUBBLE = { width: 34, height: 18, rx: 15, ry: 7.5 }, WAY = hatch(BUBBLE.rx, BUBBLE.ry);
/** A bubble of the answer: its printed rim, and the pencil in it as far as `done`. */
function writeAnswer(canvas: HTMLCanvasElement, done: number) {
  const { width, height, rx, ry } = BUBBLE, context = sized(canvas, width, height);
  context.translate(width / 2, height / 2); context.strokeStyle = PRINT; context.lineWidth = 1.6; context.beginPath(); context.ellipse(0, 0, rx, ry, 0, 0, 7); context.stroke();
  context.setTransform(1, 0, 0, 1, 0, 0); harden(context);
  if (done <= 0) return;
  const lead = drawOn(Object.assign(document.createElement("canvas"), { width, height }));
  Object.assign(lead, { lineWidth: 2.4, lineCap: "round", lineJoin: "round" });
  lead.translate(width / 2, height / 2); lead.beginPath(); WAY.slice(0, Math.max(2, Math.round(WAY.length * done))).forEach(([x, y], i) => lead[i ? "lineTo" : "moveTo"](x, y)); lead.stroke(); lead.setTransform(1, 0, 0, 1, 0, 0);
  const { data } = lead.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 110) { context.fillStyle = graphite(x, y); context.fillRect(x, y, 1, 1); }
}

/** The pencil as drawn in scripts/art/exam.js, and where its point is. */
const PENCIL = { width: 320, height: 372, tip: [20, 352] };

/** Rating: an answer sheet for the scanner. The pencil fills in the name and the votes along with the scroll; the answer is up to the visitor. */
export default function ExamPaper() {
  const paper = useRef<HTMLDivElement>(null), pencil = useRef<HTMLDivElement>(null), title = useRef<HTMLCanvasElement>(null), name = useRef<HTMLCanvasElement>(null);
  const answers = useRef<HTMLDivElement>(null), votes = useRef<HTMLUListElement>(null), burst = useRef<HTMLSpanElement>(null), stamp = useRef<HTMLSpanElement>(null);
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [mine, setMine] = useState(getStoredRating);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [columns, setColumns] = useState(16);
  const wide = useWideScreen();

  const fetchSummary = () => supabase.from("portfolio_rating_summary").select("*").single();
  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data, error } = await fetchSummary();
      if (!alive) return;
      if (error) setLoadError("Daftar nilainya belum bisa dimuat. Cek koneksi internet, lalu muat ulang halaman ini.");
      else setSummary(data as RatingSummary);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  /** Where the point of the pencil stands, seen from the corner of the sheet. */
  const point = useRef({ x: 0, y: 0 }), large = useRef(0), answered = useRef(false);
  const hold = () => {
    const piece = pencil.current;
    if (!piece) return;
    const step = pixel(), scale = large.current ||= piece.offsetWidth / PENCIL.width, [x, y] = [point.current.x - PENCIL.tip[0] * scale, point.current.y - PENCIL.tip[1] * scale].map(value => Math.round(value / step) * step);
    piece.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  /** A spot on something that lies on the sheet, in pixels of the page from its corner. */
  const spot = (element: Element, x: number, y: number) => { const box = element.getBoundingClientRect(), sheet = paper.current!.getBoundingClientRect(), step = pixel(); return { x: box.left - sheet.left + x * step, y: box.top - sheet.top + y * step }; };
  /** Settles when the pencil has arrived, and also when something else takes it away: an answer never waits for it. */
  const move = (to: { x: number; y: number }, duration = .2) => new Promise<void>(done => { gsap.killTweensOf(point.current); gsap.to(point.current, { ...to, duration, ease: "power2.out", onUpdate: hold, onComplete: done, onInterrupt: done }); });
  const rest = () => { const group = answers.current!, step = pixel(); return spot(group, group.offsetWidth / step + (wide ? 118 : 2), 30); };

  const counts = COUNTS.map(key => Number(summary?.[key] ?? 0)), unit = Math.max(1, Math.ceil(Math.max(...counts) / columns));
  const marks = [...STARS].reverse().map(value => { const count = counts[value - 1]; return count ? Math.max(1, Math.round(count / unit)) : 0; });
  const marksKey = marks.join();

  /** As many bubbles to a line as the sheet has room for. */
  const count = () => { const line = votes.current?.querySelector("i"); if (line) setColumns(Math.max(8, Math.floor((line.clientWidth / pixel() + 1) / CELL))); };
  // The print of the sheet, and the pencil that follows the scroll across it.
  useLayoutEffect(() => {
    const sheet = paper.current!, grid = name.current!;
    let alive = true;
    const print = () => {
      if (!alive) return;
      letters(title.current!, wide ? ["Nilai portofolio ini"] : ["Nilai", "portofolio ini"], { face: '"Arial Black", Arial, sans-serif', colour: "#246daa", most: wide ? 46 : 26, lead: 1 });
      sized(grid, GRID.width, GRID.height);
      behindFilm(() => { if (alive) writeName(grid, drawn = state.written); });
      corner = spot(grid, 0, 0);
      count();
      large.current = 0;
      if (!moved) { point.current = rest(); hold(); }
    };
    const state = { written: NAME.length };
    let moved = false, width = 0, frame = 0, drawn = NAME.length, corner = { x: 0, y: 0 };
    const observer = new ResizeObserver(([{ contentRect }]) => { if (contentRect.width === width) return; width = contentRect.width; frame = requestAnimationFrame(print); });
    observer.observe(sheet);
    void document.fonts.load(`8px "Vierlyk Pixel"`).then(print, () => {});
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const step = pixel(), snap = (value: number) => Math.round(value / step) * step;
      gsap.fromTo(sheet, { x: () => innerWidth * .7, y: 60 }, { x: 0, y: 0, ease: "power2.out", modifiers: { x: value => `${snap(parseFloat(value))}px`, y: value => `${snap(parseFloat(value))}px` }, scrollTrigger: { trigger: sheet, start: "top bottom", end: "top 62%", scrub: .4 } });
      state.written = drawn = 0;
      gsap.fromTo(state, { written: 0 }, {
        written: NAME.length, ease: "none", scrollTrigger: { id: "exam", trigger: grid, start: "center 92%", end: "bottom 74%", scrub: .3 },
        onUpdate: () => {
          if (state.written === drawn) return;
          const column = Math.min(NAME.length - 1, Math.floor(state.written)), part = state.written - column, letter = NAME[column];
          writeName(grid, state.written, drawn); drawn = state.written; moved = drawn > 0;
          // After an answer the pencil has been put down.
          if (answered.current) return;
          if (!moved) { void move(rest(), .3); return; }
          const row = letter === " " ? 12 : ABC.indexOf(letter);
          gsap.killTweensOf(point.current);
          // The point jumps to the next bubble and then works its way across it.
          point.current = { x: corner.x + (column * CELL + 1 + Math.min(1, part) * 7) * step, y: corner.y + (TOP + row * CELL + 3 + (Math.floor(part * 9) % 2 ? 2 : -1)) * step }; hold();
        },
      });
    }, sheet);
    return () => { alive = false; observer.disconnect(); cancelAnimationFrame(frame); media.revert(); };
  }, [wide]);

  useLayoutEffect(() => {
    const list = votes.current;
    if (!list) return;
    count();
    const rows = [...list.querySelectorAll("canvas")], many = marksKey.split(",").map(Number), state = { done: 1 }, drawn: number[] = [];
    const draw = () => rows.forEach((row, index) => {
      const marks = many[index] * Math.min(1, Math.max(0, state.done * rows.length - index));
      if (marks !== drawn[index]) writeVotes(row, 5 - index, columns, drawn[index] = marks);
    });
    draw();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(state, { done: 0 }, {
        done: 1, ease: "none", scrollTrigger: { trigger: list, start: "bottom 73%", end: "bottom 46%", scrub: .3 },
        onUpdate: () => {
          draw();
          if (!state.done || answered.current) return;
          const index = Math.min(rows.length - 1, Math.floor(state.done * rows.length)), part = state.done * rows.length - index;
          if (state.done === 1) { void move(rest(), .3); return; }
          gsap.killTweensOf(point.current);
          point.current = spot(rows[index], Math.max(.5, many[index] * part) * CELL, 3 + (Math.floor(part * many[index] * 3) % 2 ? 2 : -1)); hold();
        },
      });
    }, list);
    return () => media.revert();
  }, [marksKey, columns, Boolean(summary?.rating_count)]);

  // The chosen bubble is full, all others are empty.
  const bubble = (value: number) => answers.current!.querySelector<HTMLCanvasElement>(`[data-rating-value="${value}"] canvas`)!;
  useLayoutEffect(() => { STARS.forEach(value => writeAnswer(bubble(value), value === mine ? 1 : 0)); }, [mine, wide]);
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const aim = (value: number) => { if (!submitting && !still() && matchMedia("(hover: hover)").matches) void move(spot(bubble(value), BUBBLE.width / 2 + 3, BUBBLE.height / 2 - 4)); };
  /** The pencil goes to the bubble and fills it, to and fro. */
  const fill = async (value: number) => {
    STARS.forEach(other => { if (other !== value) writeAnswer(bubble(other), 0); });
    const canvas = bubble(value);
    if (still()) { writeAnswer(canvas, 1); return; }
    const way = { done: 0 };
    await move(spot(canvas, BUBBLE.width / 2 - BUBBLE.rx, BUBBLE.height / 2), .12);
    scribbling();
    await gsap.to(way, { done: 1, duration: .5, ease: "none", onUpdate: () => {
      const [x, y] = WAY[Math.min(WAY.length - 1, Math.round(way.done * (WAY.length - 1)))];
      writeAnswer(canvas, way.done); point.current = spot(canvas, BUBBLE.width / 2 + x, BUBBLE.height / 2 + y); hold();
    } });
    void move(rest(), .4);
  };
  const submit = async (value: number) => {
    if (submitting) return;
    setSubmitting(true); setSubmitError(""); setFeedback("");
    answered.current = true;
    const filled = fill(value);
    try {
      const { error } = await supabase.rpc("submit_portfolio_rating", { p_visitor_id: getOrCreateVisitorId(), p_rating: value });
      if (error) throw error;
      try { localStorage.setItem(MY_RATING_KEY, String(value)); } catch { /* The vote is saved; this browser just will not remember it. */ }
      await filled;
      setMine(value);
      setFeedback("Makasih, nilai dari kamu sudah tersimpan.");
      thump();
      if (!still()) {
        stamp.current?.animate([{ opacity: 0, transform: "scale(2)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "steps(4)" });
        if (value === 5 && burst.current) gsap.fromTo(burst.current.children, { x: 0, y: 0, opacity: 1 }, { x: i => Math.cos(i * Math.PI / 6) * (64 + i % 3 * 20), y: i => Math.sin(i * Math.PI / 6) * (64 + i % 3 * 20), opacity: 0, duration: .8, ease: "power3.out" });
      }
      const { data, error: refreshError } = await fetchSummary();
      if (!refreshError && data) { setSummary(data as RatingSummary); setLoadError(""); }
    } catch (error) {
      console.error("Portfolio rating failed:", error);
      await filled;
      STARS.forEach(other => writeAnswer(bubble(other), other === mine ? 1 : 0));
      setSubmitError("Nilai dari kamu belum tersimpan. Cek koneksi internet, lalu coba lagi.");
    } finally { setSubmitting(false); }
  };

  const average = summary?.rating_count ? Number(summary.average_rating).toFixed(1) : "";
  return (
    <section id="portfolio-rating" className="exam">
      <PixelArt className="exam-graffiti" src={graffiti} width={680} height={150} />
      <PixelArt className="exam-eraser" src={eraser} width={264} height={176} />
      <PixelArt className="exam-slip" src={slip} width={276} height={236} />
      <div ref={paper} className="exam-paper">
        <h2 className="exam-title"><span className="sr-only">Nilai portofolio ini</span><canvas ref={title} aria-hidden="true" /></h2>
        <p className="exam-bar">Lembar jawaban komputer</p>
        <div className="exam-block exam-mark"><h3>Nilai</h3>{average ? <Score value={average} /> : <p>-</p>}<dl><dt>Ujian</dt><dd>Portofolio</dd><dt>Penguji</dt><dd>Kamu</dd></dl></div>
        <div className="exam-block exam-name"><h3>Nama peserta</h3><p className="sr-only">Reyhan Irza Alvano</p><canvas ref={name} aria-hidden="true" /></div>

        <div className="exam-block exam-rules">
          <h3>Petunjuk pengisian</h3>
          <ol>
            <li>Pakai pensil 2B, lembarnya jangan lecek.</li>
            <li id="portfolio-rating-hint">Kasih bintang 1 sampai 5. Nilainya masih bisa kamu ganti dari browser ini.</li>
          </ol>
          <p className="exam-samples" aria-hidden="true">Benar <Sample kind="full" /> <span>Salah <Sample kind="cross" /><Sample kind="dot" /><Sample kind="half" /></span></p>
        </div>

        <div className="exam-block exam-answer">
          <h3>Jawaban</h3>
          <p className="exam-question">1. Berapa bintang buat portofolio ini?</p>
          <div ref={answers} className="exam-stars" role="group" aria-label="Beri nilai 1 sampai 5 bintang" aria-busy={submitting} onPointerLeave={() => { if (!submitting && !still() && matchMedia("(hover: hover)").matches) void move(rest(), .3); }}>
            {STARS.map(value => (
              <button key={value} type="button" data-rating-star data-rating-value={value} aria-label={`${value} dari 5 bintang`} aria-pressed={mine === value} aria-describedby="portfolio-rating-hint" disabled={submitting}
                onPointerEnter={() => aim(value)} onFocus={() => aim(value)} onClick={() => void submit(value)}>
                {value === 5 && <span ref={burst} aria-hidden="true" className="rating-burst">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</span>}
                <i className="exam-count" style={{ width: `${value * .875}rem` }} /><span className="exam-bubble"><b>{value}</b><canvas aria-hidden="true" /></span>
              </button>
            ))}
          </div>
          <div className="exam-notes">
            {submitting && <p role="status">Menyimpan nilai…</p>}
            {feedback && <p role="status">{feedback}</p>}
            {submitError && <p role="alert" className="exam-wrong">{submitError}</p>}
          </div>
          <span ref={stamp} className="exam-stamp" data-on={mine !== null || undefined} aria-hidden="true"><PixelArt src={stampArt} width={270} height={146} shade={[74, 47, 192]} /></span>
        </div>

        <div className="exam-block exam-spread">
          <h3>Sebaran nilai</h3>
          {loading ? <p role="status" className="exam-total">Mengambil daftar nilai…</p>
            : loadError ? <p role="status" className="exam-total">{loadError}</p>
            : !summary?.rating_count ? <p role="status" className="exam-total">Belum ada yang menilai. Kamu bisa jadi yang pertama.</p>
            : <>
                <ul ref={votes} className="exam-votes" aria-label="Sebaran nilai">
                  {[...STARS].reverse().map(value => (
                    <li key={value} title={`${Math.round(counts[value - 1] / summary.rating_count * 100)}% dari semua nilai`}>
                      <span className="sr-only">{value} bintang: </span><i><canvas aria-hidden="true" /></i><b>{counts[value - 1].toLocaleString("id-ID")}</b>
                    </li>
                  ))}
                </ul>
                <p className="exam-total"><b>{average} / 5</b> dari {summary.rating_count.toLocaleString("id-ID")} pengunjung.{unit > 1 && ` Satu bulatan mewakili sekitar ${unit} nilai.`}</p>
              </>}
        </div>
        <div ref={pencil} className="exam-pencil" aria-hidden="true"><PixelArt src={pencilArt} width={PENCIL.width} height={PENCIL.height} /></div>
      </div>
    </section>
  );
}
