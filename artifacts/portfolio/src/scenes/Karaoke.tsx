import { useLayoutEffect, useRef, type CSSProperties } from "react";
import PixelArt from "../components/PixelArt";
import { gsap, ScrollTrigger } from "../lib/motion";
import { tellVisitor } from "../lib/operator";
import { drawOn, pixel } from "../lib/pixel";
import { drum, type Drum } from "../lib/sound";
import beach from "../assets/art/pantai.webp";
import songTitle from "../assets/art/judul-karaoke.webp";
import "./karaoke.css";

/** Two lines at a time, as on every disc. A narrow screen breaks them where the singer takes a breath. */
const VERSES: [first: string[], second: string[]][] = [
  [["Halo semuanya,"], ["saya Reyhan."]],
  [["Pelajar TJKT di"], ["SMKN 2", "Lubuk Basung."]],
  [["Penasaran sama", "komputer"], ["dari warnet,", "semenjak 2014."]],
  [["Terus keterusan", "ngoprek"], ["Python dan", "bot WhatsApp."]],
  [["2025,", "Juara I LKS"], ["tingkat", "Kabupaten Agam."]],
  [["2026, juara II"], ["CADIAK CTF."]],
  [["Sekarang saya", "bikin web"], ["sambil", "mendalami AI."]],
];
/** The title as it was painted: where each line stands on the sheet, and how long it is sung. */
const TITLE: { crop: [number, number, number, number]; sung: [number, number, number, number]; length: number }[] = [
  { crop: [10, 30, 640, 240], sung: [10, 330, 640, 240], length: 9 },
  { crop: [120, 630, 880, 240], sung: [120, 930, 880, 240], length: 14 },
];

/** The kit as it stands in the photo (864 × 1536): centre and half-size of every skin and cymbal. */
const KIT: { name: string; sound: Drum; x: number; y: number; rx: number; ry: number; turn: number }[] = [
  { name: "Crash", sound: "crash", x: 697, y: 591, rx: 128, ry: 26, turn: -5 },
  { name: "Tom", sound: "tom", x: 790, y: 642, rx: 102, ry: 50, turn: -20 },
  { name: "Hi-hat", sound: "hihat", x: 530, y: 692, rx: 76, ry: 26, turn: 2 },
  { name: "Ride", sound: "ride", x: 728, y: 766, rx: 172, ry: 48, turn: -11 },
  { name: "Snare", sound: "snare", x: 546, y: 817, rx: 124, ry: 50, turn: -4 },
  { name: "Tom lantai", sound: "floor", x: 398, y: 1031, rx: 214, ry: 102, turn: 3 },
  { name: "Bass drum", sound: "kick", x: 776, y: 1100, rx: 92, ry: 224, turn: 0 },
];

/** Half a second of silence, the title, the picture that dissolves, and the pause in which the dots count down. */
const LEAD = 4, DISSOLVE = 30, PAUSE = 11, COUNT = 7, SECONDS = 227, BLOCK = 16;
const clamp = gsap.utils.clamp(0, 1);

/** A line of lyrics. The letters are drawn without smoothing, and the sung ones are a second drawing uncovered by two opposite slides. */
function Lyric({ children }: { children: string }) {
  return (
    <span className="lyric" data-lyric data-length={children.length}>
      <span className="lyric-text">{children}</span>
      <canvas aria-hidden="true" /><span className="lyric-sung" aria-hidden="true"><canvas /></span>
    </span>
  );
}
const COLOURS = [[0xffffffff, 0xff8c1408], [0xff1ee1ff, 0xff1408b0]];
function write(lyric: HTMLElement) {
  const text = lyric.firstElementChild as HTMLElement, sheets = lyric.querySelectorAll("canvas"), step = pixel(), { fontSize, fontFamily } = getComputedStyle(text);
  const size = parseFloat(fontSize) / step, edge = Math.max(2, Math.round(size / 11)), width = Math.ceil(text.offsetWidth / step) + edge * 2, height = Math.ceil(text.offsetHeight / step) + edge * 2;
  const [face, rim] = [false, true].map(outline => {
    const context = drawOn(Object.assign(document.createElement("canvas"), { width, height }));
    Object.assign(context, { font: `700 ${size}px ${fontFamily}`, fontKerning: "none", lineJoin: "round", lineWidth: edge * 2 });
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText("H"), base = Math.round(edge + (height - edge * 2 - up - down) / 2 + up);
    context[outline ? "strokeText" : "fillText"](text.textContent ?? "", edge, base);
    return context.getImageData(0, 0, width, height).data;
  });
  sheets.forEach((sheet, index) => {
    sheet.width = width; sheet.height = height;
    Object.assign(sheet.style, { width: `${width * step}px`, height: `${height * step}px` });
    const context = drawOn(sheet), image = context.createImageData(width, height), pixels = new Uint32Array(image.data.buffer);
    for (let i = 0; i < pixels.length; i++) pixels[i] = face[i * 4 + 3] > 118 ? COLOURS[index][0] : rim[i * 4 + 3] > 110 ? COLOURS[index][1] : 0;
    context.putImageData(image, 0, 0);
  });
  lyric.style.setProperty("--edge", `${edge * step}px`);
}

/** The star that flashes where a stick lands, drawn on the grid of the screen. */
let star = "";
function burst() {
  if (star) return star;
  const size = 56, canvas = Object.assign(document.createElement("canvas"), { width: size, height: size }), context = drawOn(canvas);
  for (const [reach, colour] of [[27, "#b00814"], [23, "#ffe11e"], [12, "#ffffff"]] as const) {
    context.fillStyle = colour; context.beginPath();
    for (let i = 0; i < 20; i++) { const r = i % 2 ? reach * .5 : reach * (i % 4 ? .8 : 1), turn = i / 20 * Math.PI * 2; context.lineTo(size / 2 + Math.cos(turn) * r, size / 2 + Math.sin(turn) * r); }
    context.fill();
  }
  const image = context.getImageData(0, 0, size, size);
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 127 ? 255 : 0;
  context.putImageData(image, 0, 0);
  return star = `url(${canvas.toDataURL()})`;
}

interface Line { sung: HTMLElement; copy: HTMLElement; verse: number; from: number; to: number; width: number; shown: number }

/** Tentang: the story as a karaoke disc, with a photo whose drums can be played. */
export default function Karaoke() {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), clip = useRef<HTMLDivElement>(null);
  const curtain = useRef<{ picture: HTMLCanvasElement; copy: HTMLCanvasElement; gone: Uint8Array; across: number } | null>(null), redraw = useRef(() => {});

  useLayoutEffect(() => {
    const section = root.current, screen = stage.current, photo = clip.current;
    if (!section || !screen || !photo) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference) and (min-height: 440px)", () => {
      const pick = gsap.utils.selector(section), verses = pick(".verse"), title = pick(".karaoke-title [data-lyric]"), credit = pick(".karaoke-credit")[0], keys = pick(".kit"), clock = pick("[data-osd]")[0], lyrics = pick(".verse [data-lyric]");
      // Longer lines are sung longer, and a row goes on without a pause.
      let total = LEAD;
      const line = (element: HTMLElement, verse: number, pause: number): Line => {
        const from = total + pause, sung = element.querySelector<HTMLElement>(".lyric-sung")!;
        total = from + Number(element.dataset.length);
        return { sung, copy: sung.firstElementChild as HTMLElement, verse, from, to: total, width: 0, shown: -1 };
      };
      const lines = title.map((element, index) => line(element, -1, index ? 2 : 0)), opening = total + 3, starts: number[] = [];
      total = opening + DISSOLVE - PAUSE;
      verses.forEach((verse, index) => verse.querySelectorAll<HTMLElement>(".verse-row").forEach((row, second) => row.querySelectorAll<HTMLElement>("[data-lyric]").forEach((element, part) => {
        lines.push(line(element, index, part ? 1 : second ? 3 : PAUSE));
        if (!part && !second) starts.push(lines[lines.length - 1].from);
      })));
      total += 12;

      let from = 0, to = 0, verse = -2, dots = -1, step = 2, written = 0, near = false, time = "", across = 0, down = 0, tall = 0;
      const measure = () => {
        across = screen.offsetWidth; down = screen.offsetHeight; tall = photo.offsetHeight;
        const room = Math.max(0, tall - down);
        step = pixel(); from = room * .2; to = Math.min(room, tall * .5);
        if (near && lyrics.length) {
          const size = parseFloat(getComputedStyle(lyrics[0]).fontSize) + step / 100;
          if (size !== written) { written = size; lyrics.forEach(write); }
        }
        lines.forEach(line => { line.width = line.copy.offsetWidth; line.shown = -1; });
      };
      /** The title's picture goes block by block, in an order that runs roughly from left to right. */
      const dissolve = (open: number) => {
        const sheet = curtain.current;
        if (!sheet) return;
        const context = drawOn(sheet.picture), { gone, across, copy } = sheet;
        for (let i = 0; i < gone.length; i++) {
          const x = i % across, y = (i - x) / across, grain = ((x * 73 + y * 151 + (x * y) % 17 * 29) % 97) / 97, off = open >= .999 || open > .02 + (x / across * .62 + grain * .34) ? 1 : 0;
          if (off === gone[i]) continue;
          gone[i] = off;
          if (off) context.clearRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
          else context.drawImage(copy, x * BLOCK, y * BLOCK, BLOCK, BLOCK, x * BLOCK, y * BLOCK, BLOCK, BLOCK);
        }
      };
      const state = { progress: 0 };
      const render = () => {
        const now = state.progress * total, open = clamp((now - opening) / (DISSOLVE * .8));
        for (const line of lines) {
          const sung = clamp((now - line.from) / (line.to - line.from)), x = Math.round(line.width * sung / step) * step - line.width;
          if (x === line.shown) continue;
          line.shown = x;
          line.sung.style.transform = `translateX(${x}px)`; line.copy.style.transform = `translateX(${-x}px)`;
        }
        dissolve(open);
        // The title leaves as a video titler would have it: one line to each side.
        const gone = Math.round(clamp(open * 1.5) ** 2 * across / step) * step;
        title.forEach((element, index) => { element.style.transform = `translateX(${index ? gone : -gone}px)`; });
        credit.style.visibility = open > .1 ? "hidden" : "";

        const top = Math.round(from + (to - from) * clamp((now - opening) / (total - opening)));
        photo.style.transform = `translate3d(0, ${-top}px, 0)`;
        let showing = -1;
        while (showing + 1 < starts.length && now >= starts[showing + 1] - COUNT) showing++;
        if (showing !== verse) { verse = showing; dots = -1; verses.forEach((element, index) => element.toggleAttribute("data-on", index === verse)); section.toggleAttribute("data-playing", verse >= 0); }
        const count = verse < 0 ? 0 : Math.ceil(clamp((starts[verse] - now) / COUNT) * 3);
        if (count !== dots && verse >= 0) { dots = count; verses[verse].dataset.count = String(count); }
        const at = Math.round(state.progress * SECONDS), next = `TRACK 01 ${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
        if (next !== time) clock.textContent = time = next;
        // Only drums that are on screen can be reached with the Tab key.
        keys.forEach((key, index) => { const y = KIT[index].y / 1536 * tall - top; key.toggleAttribute("data-off", y < 0 || y > down * .86); });
      };
      redraw.current = render;

      // The lyrics are drawn when the visitor comes near, not while the page is loading.
      const approach = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting || near) return; near = true; void (document.fonts?.ready ?? Promise.resolve()).then(() => { measure(); render(); }); approach.disconnect(); }, { rootMargin: "120% 0px" });
      approach.observe(section);
      const touch = ScrollTrigger.isTouch === 1;
      gsap.fromTo(state, { progress: 0 }, {
        progress: 1, ease: "none", onUpdate: render,
        scrollTrigger: {
          id: "karaoke", trigger: screen, start: "top top", end: () => `+=${screen.offsetHeight * (touch ? 2.6 : 3.1)}`,
          pin: true, pinType: touch ? "fixed" : "transform", anticipatePin: 1, scrub: touch ? .2 : true, invalidateOnRefresh: true,
          onRefresh: () => { measure(); render(); },
        },
      });
      return () => { approach.disconnect(); redraw.current = () => {}; dissolve(0); [...title, credit, photo, ...lines.flatMap(line => [line.sung, line.copy])].forEach(element => element.removeAttribute("style")); section.removeAttribute("data-playing"); };
    }, section);
    section.style.setProperty("--burst", burst());
    return () => media.revert();
  }, []);

  const lowerCurtain = () => {
    const picture = stage.current?.querySelector<HTMLCanvasElement>(".karaoke-beach canvas");
    if (!picture) return;
    const copy = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height }), across = Math.ceil(picture.width / BLOCK);
    drawOn(copy).drawImage(picture, 0, 0);
    curtain.current = { picture, copy, across, gone: new Uint8Array(across * Math.ceil(picture.height / BLOCK)) };
    redraw.current();
  };

  const played = useRef(new Set<Drum>());
  const hit = (sound: Drum, key: HTMLElement) => {
    drum(sound);
    if (played.current.add(sound).size === KIT.length) tellVisitor("Semua drum sudah kena. PC sebelah minta suaranya dikecilkan.");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    key.lastElementChild?.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 170 });
    const step = pixel();
    clip.current?.firstElementChild?.animate([{ transform: `translateY(${step * 3}px)` }, { transform: `translateY(${-step}px)` }, { transform: "none" }], { duration: 130, easing: "steps(2)" });
  };

  return (
    <section ref={root} id="about" className="karaoke">
      <div ref={stage} className="karaoke-stage">
        <h2 className="karaoke-title">
          <span className="sr-only">Berawal dari warnet.</span>
          {TITLE.map(({ crop, sung, length }, index) => (
            <span key={index} className="karaoke-line" data-lyric data-length={length} aria-hidden="true">
              <PixelArt src={songTitle} width={1000} height={1200} crop={crop} levels={[10, 10, 8]} shade={[8, 6, 40]} />
              <span className="lyric-sung"><PixelArt src={songTitle} width={1000} height={1200} crop={sung} levels={[10, 10, 8]} shade={[40, 4, 8]} /></span>
            </span>
          ))}
        </h2>
        <p className="karaoke-credit">Vokal dan drum: Reyhan</p>
        <div ref={clip} className="karaoke-clip">
          <PixelArt src={`${import.meta.env.BASE_URL}drum-portrait.jpg`} width={864} height={1536} levels={[9, 9, 8]} alt="Reyhan memakai seragam SMK sedang bermain drum di studio" />
          {KIT.map(({ name, sound, x, y, rx, ry, turn }) => (
            <button key={name} type="button" className="kit" aria-label={`Pukul ${name.toLowerCase()}`} onPointerDown={event => { if (event.button === 0) hit(sound, event.currentTarget); }}
              onClick={event => { if (!event.detail) hit(sound, event.currentTarget); }}
              style={{ left: `${x / 8.64}%`, top: `${y / 15.36}%`, width: `${rx / 4.32}%`, height: `${ry / 7.68}%`, "--turn": `${turn}deg` } as CSSProperties}>
              <span>{name}</span><i aria-hidden="true" />
            </button>
          ))}
        </div>
        <PixelArt className="karaoke-beach" src={beach} width={1366} height={768} cover={[.84, .5]} onDrawn={lowerCurtain} />
        <p className="karaoke-osd" aria-hidden="true"><span data-osd>TRACK 01 00:00</span><span>VOKAL: KIRI</span></p>
        <p className="karaoke-hint">Drumnya bisa dipukul</p>
        <p className="karaoke-lyrics">
          {VERSES.map(rows => (
            <span key={rows[0][0]} className="verse">
              <span className="verse-count" aria-hidden="true"><i /><i /><i /></span>
              {rows.map(row => <span key={row[0]} className="verse-row">{row.map(part => <span key={part}><Lyric>{part}</Lyric>{" "}</span>)}</span>)}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
