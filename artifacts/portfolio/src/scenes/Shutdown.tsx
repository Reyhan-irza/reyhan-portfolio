import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useLocation } from "wouter";
import PixelArt from "../components/PixelArt";
import { sections } from "../content/sections";
import { gsap, ScrollSmoother } from "../lib/motion";
import { useWideScreen } from "../lib/pixel";
import { focusWithoutScroll, scrollToSection, tallWindow } from "../lib/scroll";
import { clunk, noise, tone } from "../lib/sound";
import { supabase } from "../lib/supabase";
import casing from "../assets/art/casing.webp";
import casingNarrow from "../assets/art/casing-hp.webp";
import pressedNarrow from "../assets/art/casing-hp-tekan.webp";
import pressedWide from "../assets/art/casing-tekan.webp";
import "./shutdown.css";

const DAY = 864e5, WIB = 7 * 36e5;

/** All visits, and those since midnight in West Sumatra. Null while unknown. */
function useVisits() {
  const [visits, setVisits] = useState<{ total: number; today: number } | null>(null);
  useEffect(() => {
    let gone = false;
    const count = () => supabase.from("visitors").select("id", { count: "exact", head: true });
    const midnight = new Date(Math.floor((Date.now() + WIB) / DAY) * DAY - WIB).toISOString();
    void Promise.all([count(), count().gte("created_at", midnight)]).then(([all, day]) => {
      if (!gone && !all.error && !day.error && all.count) setVisits({ total: all.count, today: day.count ?? 0 });
    }, () => {});
    return () => { gone = true; };
  }, []);
  return visits;
}

/** The picture tube going dark: two shutters close on a bright line, `dark` runs, and everything opens again. */
function powerCycle(dark: () => void) {
  const tube = document.createElement("div");
  tube.className = "tube-off";
  tube.setAttribute("aria-hidden", "true");
  tube.innerHTML = "<i></i><i></i><b></b>";
  document.body.append(tube);
  const [top, bottom, line] = [...tube.children];
  gsap.timeline({ onComplete: () => tube.remove() })
    .fromTo([top, bottom], { scaleY: 0 }, { scaleY: 1, duration: .26, ease: "power3.in" })
    .fromTo(line, { scaleX: 1, opacity: 0 }, { opacity: 1, duration: .12 }, .12)
    .to(line, { scaleX: 0, duration: .24, ease: "power3.in" })
    .add(dark, "+=.12")
    .to(line, { scaleX: 1, duration: .16, ease: "power2.out" }, "+=.28")
    .to([top, bottom], { scaleY: 0, duration: .32, ease: "power3.out" })
    .to(line, { opacity: 0, duration: .12 }, "<");
}

/** Seven segments in a field of 10 by 18: which of them make a digit, and where they are. */
const DIGITS: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g" };
const BARS: Record<string, [x: number, y: number, w: number, h: number]> = { a: [2, 0, 6, 2], b: [8, 1, 2, 7], c: [8, 10, 2, 7], d: [2, 16, 6, 2], e: [0, 10, 2, 7], f: [0, 1, 2, 7], g: [2, 8, 6, 2] };
function Lights({ value }: { value: string }) {
  return <svg viewBox="0 0 90 18" shapeRendering="crispEdges" aria-hidden="true">{[...value].map((digit, i) => Object.entries(BARS).map(([name, [x, y, width, height]]) => <rect key={i + name} x={x + i * 16} y={y} width={width} height={height} className={DIGITS[digit].includes(name) ? "lit" : undefined} />))}</svg>;
}

/** The case as drawn in scripts/art/casing.js. Boxes are measured from the middle of the page and from the foot of the picture. */
type Box = [x: number, y: number, w: number, h: number];
const CASES: Record<"wide" | "narrow", { src: string; pressed: string; w: number; foot: number; bezel: number; panel: Box; led: Box; turbo: Box; lock: Box; power: Box }> = {
  wide: { src: casing, pressed: pressedWide, w: 720, foot: 147, bezel: 120, panel: [72, 32, 232, 72], led: [84, 58, 96, 34], turbo: [186, 32, 36, 72], lock: [222, 32, 38, 72], power: [260, 32, 42, 72] },
  narrow: { src: casingNarrow, pressed: pressedNarrow, w: 624, foot: 183, bezel: 156, panel: [-100, 32, 200, 102], led: [-92, 92, 96, 34], turbo: [8, 80, 44, 54], lock: [52, 80, 46, 54], power: [-90, 38, 180, 36] },
};

/** The command line under the message. It knows the sections by name, and WIN, like the real one did. */
function CommandLine({ onWin }: { onWin: () => void }) {
  const [answer, setAnswer] = useState("Ketik nama bagian terus Enter, atau WIN buat nyalain lagi."), [typed, setTyped] = useState("");
  const run = (event: FormEvent) => {
    event.preventDefault();
    const command = typed.trim().toLowerCase().replace(/^cd\s*[\\/]?\s*/, "");
    setTyped("");
    if (!command) return;
    if (command === "win") return onWin();
    if (command === "cls") return setAnswer("");
    if (command === "ver") return setAnswer("Vierlyk 98 [Versi 4.10.1998]");
    const found = sections.find(({ id, name }) => id === command || name.toLowerCase().startsWith(command));
    setAnswer(found ? "" : "Bad command or file name");
    if (found) scrollToSection(`#${found.id}`);
  };
  return (
    <form className="shutdown-dos" onSubmit={run}>
      <p role="status">{answer}</p>
      <label><span aria-hidden="true">C:\&gt;</span><input value={typed} maxLength={24} aria-label="Ketik nama bagian" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="go" onChange={event => setTyped(event.target.value)} style={{ width: `${typed.length + 1}ch` }} /></label>
    </form>
  );
}

/** The end of the page: the screen a computer of the nineties showed when it was done, with the case it stands on. */
export default function Shutdown() {
  const root = useRef<HTMLElement>(null), busy = useRef(false);
  const [, navigate] = useLocation();
  const visits = useVisits(), [turbo, setTurbo] = useState(false);
  const wide = useWideScreen(), machine = CASES[wide ? "wide" : "narrow"];

  useLayoutEffect(() => {
    const footer = root.current;
    if (!footer) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const pick = gsap.utils.selector(footer);
      // The page is lifted off a screen that hangs still behind it, and the beam writes the message from the top down.
      // On a low screen the footer is taller than the window: then it is finished as soon as its top is reached.
      const end = () => { const tall = tallWindow(); return footer.offsetHeight > tall ? "top top" : `bottom bottom+=${tall - innerHeight}`; };
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { id: "shutdown", trigger: footer, start: "top bottom", end, scrub: true, invalidateOnRefresh: true } })
        .fromTo(pick(".shutdown-set"), { y: () => footer.offsetHeight * -.72 }, { y: 0, duration: 1 }, 0)
        .fromTo(pick(".shutdown-beam"), { yPercent: 0 }, { yPercent: 101, duration: .5 }, .42);
    }, footer);
    return () => media.revert();
  }, []);

  const restart = () => {
    const home = () => {
      const smoother = ScrollSmoother.get();
      if (smoother) smoother.scrollTop(0); else window.scrollTo(0, 0);
      // The keyboard starts over at the top too.
      focusWithoutScroll(document.querySelector(".skip-to-content"));
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return home();
    if (busy.current) return;
    busy.current = true;
    noise({ length: .05, volume: .16, filter: "lowpass", at: 700 });
    tone({ from: 5200, to: 90, length: .34, type: "sine", volume: .035 });
    powerCycle(() => { home(); busy.current = false; });
  };

  const count = visits && (turbo ? visits.today : visits.total), [left, foot] = machine.panel;
  const at = ([x, y, w, h]: Box): CSSProperties => ({ left: `calc(50% + var(--u) * ${x})`, bottom: `calc(var(--u) * ${y})`, width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})` });
  /** The picture with the buttons down, cut to one of them. */
  const pressed = ([x, y, w, h]: Box) => <PixelArt src={machine.pressed} width={machine.panel[2]} height={machine.panel[3]} crop={[x - left, machine.panel[3] - (y - foot) - h, w, h]} />;
  return (
    <footer ref={root} id="matikan" className="portfolio-closing-footer shutdown">
      <div className="shutdown-set" style={{ "--foot": machine.foot } as CSSProperties}>
        <div className="shutdown-case" style={{ width: `calc(var(--u) * ${machine.w})`, marginLeft: `calc(var(--u) * ${machine.w / -2})` }}><PixelArt key={machine.src} src={machine.src} width={machine.w} height={612} /></div>
        <div className="shutdown-screen">
          <p className="shutdown-message">Sekarang aman untuk mematikan <span>komputer.</span></p>
          {wide && <CommandLine onWin={restart} />}
          <nav aria-label="Semua bagian">
            {sections.map(({ id, name }, i) => <a key={id} href={`#${id}`} onClick={event => { event.preventDefault(); scrollToSection(`#${id}`); }}><i aria-hidden="true">{i + 1}</i><span>{name}</span></a>)}
          </nav>
          <i className="shutdown-beam" aria-hidden="true" />
        </div>
        <p className="shutdown-credit" style={{ bottom: `calc(var(--u) * ${machine.bezel})` }}>© {new Date().getFullYear()} Reyhan Irza Alvano</p>
        <p className="shutdown-led" style={at(machine.led)}>
          <Lights value={count === null ? "------" : String(Math.min(count, 999999)).padStart(6, "0")} />
          <span className="sr-only" aria-live="polite">{count !== null && `${count.toLocaleString("id-ID")} kunjungan${turbo ? " hari ini" : ""}`}</span>
          <span aria-hidden="true">{turbo ? "Hari ini" : "Kunjungan"}</span>
        </p>
        <button type="button" className="case-key" aria-pressed={turbo} style={at(machine.turbo)} onClick={() => { clunk(); setTurbo(!turbo); }}>{pressed(machine.turbo)}<span>Turbo</span></button>
        <button type="button" className="case-key" title="Login operator" style={at(machine.lock)} onClick={() => navigate("/admin")}>{pressed(machine.lock)}<span>Login operator</span></button>
        <button type="button" className="case-key case-power" style={at(machine.power)} onClick={restart}>{pressed(machine.power)}<span>Nyalakan lagi</span></button>
      </div>
    </footer>
  );
}
