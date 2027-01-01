import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import PixelArt from "../components/PixelArt";
import { songs } from "../content/songs";
import { gsap, ScrollTrigger } from "../lib/motion";
import { stopMusic, useMusic } from "../lib/music";
import { dither, drawOn, pixel, useWideScreen } from "../lib/pixel";
import { clunk, noise } from "../lib/sound";
import shell from "../assets/art/kaset.webp";
import cover from "../assets/art/sampul-kaset.webp";
import deckNarrow from "../assets/art/tape-deck-hp.webp";
import deckNarrowDown from "../assets/art/tape-deck-hp-tekan.webp";
import deckWide from "../assets/art/tape-deck.webp";
import deckWideDown from "../assets/art/tape-deck-tekan.webp";
import writing from "../assets/art/tulisan-lagu.webp";
import "./mixtape.css";

/** The cassette as drawn in scripts/art/tape.js: the sheet, and where the reels show through. Everything in units of that drawing. */
const TAPE = { w: 268, h: 180 }, REELS = { x: 14, y: 51, w: 232, h: 80, hubs: [63, 169], middle: 38 }, HUB = { x: 183, y: 89 };
/** The pencil: how long it looks, which way it leans, and how far its free end circles around its middle. */
const SWING = 13, LEAN = { wide: { angle: 32, length: 122 }, narrow: { angle: 62, length: 112 } }, PENCIL = { x: 150, y: 62, w: 170, h: 166 };
/** The recorder (same file): the black field, the display on it, and the row of keys. */
type Box = [x: number, y: number, w: number, h: number];
const DECKS: Record<"wide" | "narrow", { up: string; down: string; w: number; h: number; field: Box; display: Box; keys: Box }> = {
  wide: { up: deckWide, down: deckWideDown, w: 372, h: 168, field: [16, 26, 336, 88], display: [164, 33, 180, 74], keys: [22, 122, 216, 30] },
  narrow: { up: deckNarrow, down: deckNarrowDown, w: 212, h: 188, field: [8, 26, 192, 104], display: [92, 32, 103, 92], keys: [12, 140, 184, 34] },
};
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const around = Array.from({ length: 6 }, (_, i) => i * Math.PI / 3);

/** What the clear shell lets through: two packs of tape, one growing while the other shrinks, on hubs with six teeth. */
function drawReels(context: CanvasRenderingContext2D, scale: number, turn: number, wound: number) {
  const circle = (x: number, y: number, r: number) => { context.beginPath(); context.arc(x, y, r, 0, 7); };
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.fillStyle = "#70838c"; context.fillRect(0, 0, REELS.w, REELS.h);
  context.fillStyle = "#8b9da5"; context.fillRect(0, 0, REELS.w, 9); context.fillRect(0, 66, REELS.w, 14);
  REELS.hubs.forEach((x, i) => {
    const y = REELS.middle, sheen = context.createConicGradient(.5, x, y);
    ([[0, "#1c110d"], [.07, "#7a543c"], [.17, "#1c110d"], [.5, "#1c110d"], [.57, "#7a543c"], [.67, "#1c110d"], [1, "#1c110d"]] as const).forEach(([at, colour]) => sheen.addColorStop(at, colour));
    const pack = i ? 31 + wound * 26 : 57 - wound * 26;
    context.fillStyle = sheen; circle(x, y, pack); context.fill();
    context.strokeStyle = "rgba(0, 0, 0, .4)"; context.lineWidth = 1; for (let r = 30; r < pack; r += 7) { circle(x, y, r); context.stroke(); }
    context.fillStyle = "#e8ece9"; circle(x, y, 24); context.fill();
    context.fillStyle = "#8c9aa1"; context.save(); context.translate(x, y); context.rotate(turn); context.fillRect(-2.5, -23, 5, 6); context.fillRect(-1, 17, 2, 6); context.restore();
    context.fillStyle = "#fff"; circle(x, y, 15.5); context.fill(); context.fillStyle = "#20262a"; circle(x, y, 12.5); context.fill();
    context.fillStyle = "#fff"; for (const at of around) { context.save(); context.translate(x, y); context.rotate(turn + at); context.fillRect(-1.9, 6.5, 3.8, 7); context.restore(); }
  });
  // Light on the plastic.
  context.fillStyle = "rgba(255, 255, 255, .2)"; for (const [left, wide] of [[84, 26], [118, 7]]) { context.beginPath(); context.moveTo(left, 0); context.lineTo(left + wide, 0); context.lineTo(left + wide - 44, REELS.h); context.lineTo(left - 44, REELS.h); context.fill(); }
  context.setTransform(1, 0, 0, 1, 0, 0); dither(context, [8, 8, 7]);
}

/** A six-sided pencil that stands in the right hub and leans towards the visitor; `turn` rolls its faces through the light. */
function drawPencil(context: CanvasRenderingContext2D, scale: number, reach: { x: number; y: number }, turn: number) {
  const length = Math.hypot(reach.x, reach.y), lean = Math.atan2(reach.y, reach.x), wide = (at: number) => 6.2 + 3.4 * at;
  const band = (from: number, to: number, top = -1, bottom = 1) => { context.beginPath(); context.moveTo(from * length, top * wide(from)); context.lineTo(to * length, top * wide(to)); context.lineTo(to * length, bottom * wide(to)); context.lineTo(from * length, bottom * wide(from)); context.closePath(); };
  context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  context.setTransform(scale, 0, 0, scale, (HUB.x - PENCIL.x) * scale, (HUB.y - PENCIL.y) * scale);
  context.save(); context.rotate(lean + .12); context.fillStyle = "rgba(0, 0, 0, .5)"; context.beginPath(); context.moveTo(12, 2); context.lineTo(length * 1.02, 6); context.lineTo(length * 1.02, 24); context.lineTo(14, 12); context.fill(); context.restore();
  context.rotate(lean);
  for (const at of around) {
    const normal = turn + at + Math.PI / 6;
    if (Math.cos(normal) <= 0) continue;
    const light = .56 + .46 * Math.max(0, Math.cos(normal + .9)), [top, bottom] = [Math.sin(turn + at), Math.sin(turn + at + Math.PI / 3)];
    context.fillStyle = `rgb(${[248, 184, 34].map(value => Math.round(value * light)).join()})`; band(0, .85, top, bottom); context.fill();
    context.fillStyle = `rgb(${[44, 42, 48].map(value => Math.round(value * light)).join()})`; band(.76, .83, top, bottom); context.fill();
  }
  const metal = context.createLinearGradient(0, -9, 0, 9), rubber = context.createLinearGradient(0, -9, 0, 9);
  ([[0, "#70767e"], [.3, "#fbfcfd"], [.55, "#b9bec5"], [1, "#565b62"]] as const).forEach(([at, colour]) => metal.addColorStop(at, colour)); ([[0, "#d27a7e"], [.35, "#ffc2c0"], [1, "#a9565c"]] as const).forEach(([at, colour]) => rubber.addColorStop(at, colour));
  context.fillStyle = metal; band(.85, .945); context.fill(); context.fillStyle = "#5b6067"; for (const at of [.872, .915]) { band(at, at + .01); context.fill(); }
  context.fillStyle = rubber; band(.945, 1); context.fill(); context.fillStyle = "#f4aeae"; context.beginPath(); context.ellipse(length, 0, 4.6, wide(1), 0, 0, 7); context.fill(); context.strokeStyle = "#9c5056"; context.lineWidth = .9; context.stroke();
  context.setTransform(1, 0, 0, 1, 0, 0); dither(context, [9, 9, 7], [16, 8, 4]);
}

/** One strip of handwriting: on the card, on the label, or on the label of the small cassette. */
const Written = ({ row, on }: { row: number; on: "card" | "label" | "small" }) => <PixelArt className="written" src={writing} width={570} height={32 * songs.length} crop={[{ card: 0, label: 190, small: 380 }[on], row * 32, on === "small" ? 150 : 190, 32]} />;

/** Lagu: a cassette wound by the scroll or by hand with a pencil, the card that folds out of its case, and the recorder that plays it. */
export default function MixTape() {
  const root = useRef<HTMLElement>(null), cassette = useRef<HTMLDivElement>(null), reels = useRef<HTMLCanvasElement>(null), pencil = useRef<HTMLCanvasElement>(null), grip = useRef<HTMLSpanElement>(null);
  const spin = useRef({ scroll: 0, hand: 0, draw: () => {} });
  const [index, setIndex] = useState(0), [playing, setPlaying] = useState(false);
  const song = songs[index], wide = useWideScreen(), deck = DECKS[wide ? "wide" : "narrow"], [roomy, setRoomy] = useState(true);

  // The background music and Spotify never play together: whichever starts sends the other one off.
  const background = useMusic().playing;
  useEffect(() => { if (background) setPlaying(false); }, [background]);

  useLayoutEffect(() => {
    const section = root.current!, box = cassette.current!, works = drawOn(reels.current!), stick = drawOn(pencil.current!);
    const { angle: lean, length } = LEAN[wide ? "wide" : "narrow"], free = { x: Math.cos(lean * Math.PI / 180) * length, y: Math.sin(lean * Math.PI / 180) * length };
    let scale = 1, unit = 1, last = NaN;
    const draw = spin.current.draw = () => {
      // In steps of a few degrees: that is all these pixels can show.
      const { scroll, hand } = spin.current, angle = Math.round((scroll * 1500 + hand) / 3) * 3, turn = angle * Math.PI / 180;
      if (angle === last) return;
      last = angle;
      const end = { x: free.x + Math.cos(turn) * SWING, y: free.y + Math.sin(turn) * SWING };
      drawReels(works, scale, turn, gsap.utils.clamp(0, 1, .1 + scroll * .8 + hand / 5400)); drawPencil(stick, scale, end, turn);
      grip.current!.style.transform = `translate(${(HUB.x + end.x) * unit}px, ${(HUB.y + end.y) * unit}px)`;
    };
    const measure = () => {
      const step = pixel(); unit = box.offsetWidth / TAPE.w; scale = unit / step; last = NaN; setRoomy(scale > .95);
      for (const [context, { x, y, w, h }] of [[works, REELS], [stick, PENCIL]] as const) {
        const { canvas } = context; canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
        Object.assign(canvas.style, { left: `${Math.round(x * scale) * step}px`, top: `${Math.round(y * scale) * step}px`, width: `${canvas.width * step}px`, height: `${canvas.height * step}px` });
      }
      draw();
    };
    let across = 0;
    const observer = new ResizeObserver(() => { if (box.offsetWidth !== across) { across = box.offsetWidth; requestAnimationFrame(measure); } });
    observer.observe(box);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      ScrollTrigger.create({ id: "tape", trigger: box, start: "top bottom", end: "bottom top", scrub: true, onUpdate: self => { spin.current.scroll = self.progress; draw(); } });
      gsap.from(box, { rotation: -16, yPercent: 46, ease: "power2.out", scrollTrigger: { trigger: box, start: "top 118%", end: "top 48%", scrub: .4 } });
      section.querySelectorAll(".inlay-leaf").forEach(leaf => gsap.fromTo(leaf, { rotationX: -94 }, { rotationX: 0, ease: "none", scrollTrigger: { trigger: leaf, start: "top 88%", end: "top 52%", scrub: .3 } }));
    }, section);
    return () => { observer.disconnect(); media.revert(); };
  }, [wide]);

  const choose = (next: number, direction = Math.sign(next - index) || 1) => {
    if (next === index) return;
    clunk();
    const tape = cassette.current!.firstElementChild!;
    if (still()) return setIndex(next);
    gsap.killTweensOf(tape);
    gsap.timeline().to(tape, { yPercent: -9 * direction, rotation: -4 * direction, duration: .13, ease: "steps(4)" }).call(() => setIndex(next)).to(tape, { yPercent: 0, rotation: 0, duration: .4, ease: "back.out(2.2)" });
  };
  const step = (by: number) => choose((index + by + songs.length) % songs.length, by);
  const play = () => { clunk(); stopMusic(); setPlaying(true); };

  /** Twirl the end of the pencil in circles: one full turn is one song forwards or back. */
  const wind = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const grip = event.currentTarget, hold = grip.getBoundingClientRect(), angle = (spin.current.scroll * 1500 + spin.current.hand) * Math.PI / 180;
    // The middle of the circle the end of the pencil travels on.
    const swing = SWING * cassette.current!.offsetWidth / TAPE.w, middle = { x: hold.left + hold.width / 2 - Math.cos(angle) * swing, y: hold.top + hold.height / 2 - Math.sin(angle) * swing };
    let last = Math.atan2(event.clientY - middle.y, event.clientX - middle.x), turned = 0, clicks = 0, at = index;
    grip.setPointerCapture(event.pointerId);
    const move = ({ clientX, clientY }: globalThis.PointerEvent) => {
      const now = Math.atan2(clientY - middle.y, clientX - middle.x), step = Math.atan2(Math.sin(now - last), Math.cos(now - last)) * 180 / Math.PI;
      last = now; turned += step; spin.current.hand += step; spin.current.draw();
      if (Math.floor(turned / 40) !== clicks) { clicks = Math.floor(turned / 40); noise({ length: .018, volume: .07, at: 2600 }); }
      if (Math.abs(turned) < 360) return;
      const direction = Math.sign(turned);
      turned -= 360 * direction; clicks = 0; at = (at + direction + songs.length) % songs.length;
      choose(at, direction);
    };
    const drop = () => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", drop); grip.removeEventListener("pointercancel", drop); };
    grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", drop); grip.addEventListener("pointercancel", drop);
  };

  const at = ([x, y, w, h]: Box) => ({ left: `calc(var(--u) * ${x})`, top: `calc(var(--u) * ${y})`, width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})` });
  const keys = [
    { label: "Lagu sebelumnya", press: () => step(-1) }, { label: `Putar ${song.title}`, press: play, down: playing },
    { label: "Stop", press: () => { clunk(); setPlaying(false); } }, { label: "Lagu berikutnya", press: () => step(1) },
  ];
  return (
    <section ref={root} id="music" className="mixtape">
      <div className="mixtape-table">
        <h2 className="inlay-cover"><span className="sr-only">Lagu favorit</span><PixelArt src={cover} width={460} height={252} /></h2>
        <div className="inlay">
          <div className="inlay-leaf">
            <p className="inlay-head" aria-hidden="true"><b>Sisi A</b><span>C-60 · Position normal</span></p>
            <ol className="inlay-songs">
              {songs.map(({ title, artist, track }, i) => (
                <li key={track}><button type="button" aria-pressed={i === index} onClick={() => choose(i)}><i aria-hidden="true">{i + 1}</i><span className="sr-only">{title}, {artist}</span><Written row={i} on="card" /></button></li>
              ))}
            </ol>
          </div>
        </div>
        <div className="mixtape-case">
          <div ref={cassette} className="cassette" style={{ "--tape": song.color } as CSSProperties}>
            <div className="cassette-body">
              <canvas ref={reels} className="cassette-reels" aria-hidden="true" />
              <PixelArt src={shell} width={589} height={396} />
              <div className="cassette-label"><b aria-hidden="true">A{index + 1}</b><Written row={index} on={roomy ? "label" : "small"} /><p className="sr-only" aria-live="polite">{song.title}, {song.artist}</p></div>
            </div>
            <canvas ref={pencil} className="cassette-pencil" aria-hidden="true" />
            <span ref={grip} className="cassette-grip" aria-hidden="true" onPointerDown={wind} />
          </div>
          <p className="mixtape-hint" aria-hidden="true">Putar ujung pensilnya satu lingkaran untuk ganti lagu</p>
        </div>
        <div className="deck-set" style={{ width: `calc(var(--u) * ${deck.w})` }}>
          <PixelArt src={deck.up} width={deck.w * 2} height={deck.h * 2} />
          {playing
            ? <div className="deck-player" style={at([deck.field[0] + 3, deck.field[1] + 3, deck.field[2] - 6, deck.field[3] - 6])}><iframe key={song.track} src={`https://open.spotify.com/embed/track/${song.track}?utm_source=generator&theme=0`} title={`Pemutar Spotify: ${song.title}, ${song.artist}`} height={152} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" /></div>
            : <div className="deck-screen" style={at(deck.display)}><b aria-hidden="true">{song.title}</b><span aria-hidden="true">{song.artist}</span><p>Diputar lewat Spotify. Musik latar berhenti dulu.</p></div>}
          <div role="group" aria-label="Tombol pemutar kaset">
            {keys.map(({ label, press, down = false }, i) => {
              const [x, y, w, h] = deck.keys, each = w / keys.length;
              return <button key={i} type="button" className="deck-key" aria-label={label} data-down={down || undefined} style={at([x + each * i, y - 3, each, h + 6])} onClick={press}><PixelArt src={deck.down} width={deck.w * 2} height={deck.h * 2} crop={[(x + each * i) * 2, (y - 3) * 2, each * 2, (h + 6) * 2]} /></button>;
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
