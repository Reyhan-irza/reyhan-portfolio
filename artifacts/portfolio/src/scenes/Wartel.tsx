import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Icon, { type SmallIcon } from "../components/Icon";
import PixelArt from "../components/PixelArt";
import { contacts } from "../lib/socialLinks";
import { gsap, ScrollTrigger } from "../lib/motion";
import { drawOn, pixel, useWideScreen } from "../lib/pixel";
import { clunk, dial, dialTone } from "../lib/sound";
import grip from "../assets/art/gagang.webp";
import tariff from "../assets/art/kertas-tarif.webp";
import signNarrow from "../assets/art/papan-wartel-hp.webp";
import signWide from "../assets/art/papan-wartel.webp";
import upright from "../assets/art/telepon-hp.webp";
import desk from "../assets/art/telepon.webp";
import "./wartel.css";

const EMAIL = contacts.find(({ id }) => id === "email")!;
const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
/** The two phones as drawn in scripts/art/wartel.js: sheet, hook, how far the cord swings out, and both blocks of keys around the middle of the sheet. */
interface Block { x: number; y: number; columns: number; rows: number; dx: number; dy: number; kw: number; kh: number }
const PHONES: Record<"wide" | "narrow", { picture: string; width: number; height: number; w: number; h: number; side: number; hook: number; grip: number; bow: number; memory: Block; pad: Block }> = {
  wide: { picture: desk, width: 792, height: 448, w: 360, h: 204, side: 163, hook: 62, grip: 1, bow: 1.5, memory: { x: -59, y: -22, columns: 2, rows: 3, dx: 97, dy: 36, kw: 94, kh: 33 }, pad: { x: 103, y: -22, columns: 3, rows: 4, dx: 32, dy: 27, kw: 29, kh: 24 } },
  narrow: { picture: upright, width: 475, height: 699, w: 216, h: 318, side: 98, hook: 126, grip: .62, bow: .5, memory: { x: 0, y: 48, columns: 2, rows: 3, dx: 92, dy: 39, kw: 90, kh: 37 }, pad: { x: 0, y: -78, columns: 3, rows: 4, dx: 61, dy: 31, kw: 58, kh: 28 } },
};
const u = (units: number) => `calc(var(--u) * ${units})`;
const place = ({ w, h }: { w: number; h: number }, { x, y, columns, rows, dx, dy, kw, kh }: Block) => ({
  left: u(w / 2 + x - columns * dx / 2), top: u(h / 2 - y - rows * dy / 2), width: u(columns * dx), height: u(rows * dy), gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, "--gap-x": u((dx - kw) / 2), "--gap-y": u((dy - kh) / 2),
}) as CSSProperties;
const LOOPS = 26, RADIUS = 4.5;

/** Kontak: a booth in a telephone shop. Every contact has a key of its own, and the handset comes off the hook. */
export default function Wartel() {
  const root = useRef<HTMLElement>(null), phone = useRef<HTMLDivElement>(null), handset = useRef<HTMLDivElement>(null), cord = useRef<HTMLCanvasElement>(null), status = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState<{ line: string; value: string }>({ line: "Email", value: EMAIL.handle });
  const typed = useRef(""), reset = useRef(0), wide = useWideScreen(), model = PHONES[wide ? "wide" : "narrow"];

  useLayoutEffect(() => {
    const section = root.current, base = phone.current, piece = handset.current, sheet = cord.current, context = sheet && drawOn(sheet);
    if (!section || !base || !piece || !sheet || !context) return;
    let step = 2, unit = 2, origin = { x: 0, y: 0 }, middle = { x: 0, y: 0 }, end = { x: 0, y: 0 }, to = { x: 0, y: 0 }, last: number[] | undefined;
    /** The coiled cord: loops along a line that sags, drawn on the grid of the screen. */
    const draw = () => {
      const x = Number(gsap.getProperty(piece, "x")), y = Number(gsap.getProperty(piece, "y")), angle = Number(gsap.getProperty(piece, "rotation")) * Math.PI / 180;
      const x1 = (origin.x + middle.x + x + end.x * Math.cos(angle) - end.y * Math.sin(angle)) / step, y1 = (origin.y + middle.y + y + end.x * Math.sin(angle) + end.y * Math.cos(angle)) / step, x2 = (origin.x + to.x) / step, y2 = (origin.y + to.y) / step;
      const sag = Math.max(4, 34 - Math.hypot(x, y) / step * .2), cx = Math.min(x1, x2) - sag * model.bow, cy = Math.max(y1, y2) + sag * .4, points: [number, number][] = [];
      let left = 1e4, top = 1e4, right = 0, bottom = 0;
      for (let i = 0; i <= LOOPS * 12; i++) {
        const t = i / (LOOPS * 12), s = 1 - t, turn = t * LOOPS * Math.PI * 2, loose = Math.min(1, Math.min(t, s) * 9) * RADIUS;
        const px = s * s * x1 + 2 * s * t * cx + t * t * x2 + Math.cos(turn) * loose, py = s * s * y1 + 2 * s * t * cy + t * t * y2 + Math.sin(turn) * loose;
        points.push([px, py]); left = Math.min(left, px); top = Math.min(top, py); right = Math.max(right, px); bottom = Math.max(bottom, py);
      }
      if (last) context.clearRect(last[0], last[1], last[2], last[3]);
      left = Math.max(0, Math.floor(left) - 3); top = Math.max(0, Math.floor(top) - 3);
      const width = Math.min(sheet.width, Math.ceil(right) + 3) - left, height = Math.min(sheet.height, Math.ceil(bottom) + 3) - top;
      if (width < 1 || height < 1) { last = undefined; return; }
      last = [left, top, width, height];
      for (const [line, colour] of [[4, "#2b2416"], [2, "#d9cca4"]] as const) { context.lineWidth = line; context.strokeStyle = colour; context.beginPath(); points.forEach(([px, py], i) => context[i ? "lineTo" : "moveTo"](px, py)); context.stroke(); }
      const image = context.getImageData(left, top, width, height);
      for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 120 ? 255 : 0;
      context.putImageData(image, left, top);
    };
    const measure = () => {
      step = pixel(); unit = base.offsetWidth / model.w;
      const box = base.getBoundingClientRect(), frame = section.getBoundingClientRect();
      origin = { x: box.left - frame.left, y: box.top - frame.top };
      sheet.width = Math.ceil(section.offsetWidth / step); sheet.height = Math.ceil(section.offsetHeight / step); last = undefined;
      Object.assign(sheet.style, { left: `${-origin.x}px`, top: `${-origin.y}px`, width: `${sheet.width * step}px`, height: `${sheet.height * step}px` });
      middle = { x: piece.offsetLeft + piece.offsetWidth / 2, y: piece.offsetTop + piece.offsetHeight * 40 / 84 };
      end = { x: -146 * model.grip * unit, y: 37 * model.grip * unit };
      to = { x: (model.w / 2 - model.side) * unit, y: (model.h / 2 + model.side * .36) * unit };
      draw();
    };
    measure();
    let size = "";
    const observer = new ResizeObserver(() => { const now = `${section.offsetWidth}x${section.offsetHeight}x${base.offsetWidth}`; if (now === size) return; size = now; requestAnimationFrame(measure); });
    observer.observe(section);

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      // Somebody hangs up while the section comes in. On a phone held sideways the text is right above the phone, so the hand stays low.
      const low = () => !wide && document.documentElement.dataset.rows === "low";
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { id: "wartel", trigger: base, start: "top 125%", end: "top 58%", scrub: .35, invalidateOnRefresh: true }, onUpdate: draw })
        .fromTo(piece, { x: () => low() ? -24 : -Math.min(130, innerWidth * .1), y: () => low() ? -18 : -innerHeight * .34, rotation: () => low() ? -9 : -34 }, { x: 0, y: 0, rotation: 0, ease: "power1.in" });
    }, section);
    media.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)", () => {
      let hush = () => {}, clock = 0;
      const meter = (seconds: number) => { if (status.current) status.current.textContent = seconds < 0 ? "Bebas" : `Bicara 00-${String(Math.floor(seconds / 60)).padStart(2, "0")}-${String(seconds % 60).padStart(2, "0")}`; };
      const lift = (event: PointerEvent) => {
        if (event.button !== 0) return;
        event.preventDefault();
        ScrollTrigger.getById("wartel")?.animation?.progress(1);
        gsap.killTweensOf(piece);
        const x = event.clientX, y = event.clientY;
        let seconds = 0;
        piece.setPointerCapture(event.pointerId);
        clunk(); hush = dialTone(); meter(0); clock = window.setInterval(() => meter(++seconds), 1000);
        const move = (next: PointerEvent) => { gsap.set(piece, { x: next.clientX - x, y: next.clientY - y, rotation: gsap.utils.clamp(-28, 28, (next.clientX - x) * .06) }); draw(); };
        const drop = () => {
          piece.removeEventListener("pointermove", move); piece.removeEventListener("pointerup", drop); piece.removeEventListener("pointercancel", drop);
          hush(); window.clearInterval(clock); meter(-1);
          gsap.to(piece, { x: 0, y: 0, rotation: 0, duration: .5, ease: "bounce.out", onUpdate: draw, onStart: () => clunk() });
        };
        piece.addEventListener("pointermove", move); piece.addEventListener("pointerup", drop); piece.addEventListener("pointercancel", drop);
      };
      piece.addEventListener("pointerdown", lift);
      return () => { piece.removeEventListener("pointerdown", lift); hush(); window.clearInterval(clock); };
    }, section);
    return () => { observer.disconnect(); media.revert(); };
  }, [model]);
  useEffect(() => () => window.clearTimeout(reset.current), []);

  const idle = () => { typed.current = ""; setDisplay({ line: "Email", value: EMAIL.handle }); };
  const press = (key: string) => {
    dial(key);
    typed.current = (typed.current + key).slice(-14);
    setDisplay({ line: "Nomor", value: typed.current });
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(idle, 4000);
  };
  const copy = async () => {
    window.clearTimeout(reset.current);
    try { await navigator.clipboard.writeText(EMAIL.handle); setDisplay({ line: "Email tersalin", value: EMAIL.handle }); }
    catch { setDisplay({ line: "Belum bisa disalin", value: EMAIL.handle }); }
    reset.current = window.setTimeout(idle, 4000);
  };

  return (
    <section ref={root} id="contact" className="wartel">
      <h2 className="wartel-sign"><span className="sr-only">Hubungi saya</span>{wide ? <PixelArt src={signWide} width={1204} height={276} /> : <PixelArt src={signNarrow} width={454} height={292} />}</h2>
      <div className="booth">
        <div className="booth-wall">
          <p className="wartel-lead">Untuk kolaborasi atau pertanyaan seputar karya saya, pencet salah satu tombolnya.</p>
          {/* The meter over the phone: who is on the line, and how long already. */}
          <div className="meter">
            <div className="meter-led"><p aria-live="polite"><span>{display.line}</span><b>{display.value}</b></p><span ref={status} className="meter-status" aria-hidden="true">Bebas</span></div>
            <em aria-hidden="true">Vierlytronic</em>
            <button type="button" onClick={copy}>Salin</button>
          </div>
          <PixelArt className="booth-tariff" src={tariff} width={360} height={400} />
        </div>
        <div ref={phone} className="phone" style={{ width: u(model.w), height: u(model.h) }}>
          <PixelArt className="phone-body" src={model.picture} width={model.width} height={model.height} />
          <ul className="phone-keys" aria-label="Kontak saya" style={place(model, model.memory)}>
            {contacts.map(({ id, label, handle, href }, index) => (
              <li key={id}>
                <a href={href} target={id === "email" ? undefined : "_blank"} rel="noopener noreferrer" data-testid={`link-contact-${id}`} className={id === "email" ? "contact-primary-cta" : undefined}
                  onPointerDown={() => dial(String(index + 1))} onPointerEnter={() => setDisplay({ line: label, value: handle })} onFocus={() => setDisplay({ line: label, value: handle })} onPointerLeave={idle} onBlur={idle}>
                  <Icon name={(id === "email" ? "mail" : id) as SmallIcon} /><span>{label}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="phone-digits" role="group" aria-label="Tombol nada" style={place(model, model.pad)}>
            {DIGITS.map(key => <button key={key} type="button" aria-label={`Tombol ${key === "*" ? "bintang" : key === "#" ? "pagar" : key}`} onClick={() => press(key)} />)}
          </div>
          <canvas ref={cord} className="phone-cord" aria-hidden="true" />
          <div ref={handset} className="phone-handset" aria-hidden="true" style={{ left: u(model.w / 2 - 170 * model.grip), top: u(model.h / 2 - model.hook - 6 - 40 * model.grip), width: u(340 * model.grip) }}><PixelArt src={grip} width={748} height={184} /></div>
        </div>
      </div>
    </section>
  );
}
