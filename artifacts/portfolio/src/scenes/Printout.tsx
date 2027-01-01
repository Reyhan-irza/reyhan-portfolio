import { useLayoutEffect, useRef, type PointerEvent } from "react";
import PixelArt from "../components/PixelArt";
import { awards } from "../content/awards";
import { banner } from "../lib/banner";
import { gsap, ScrollSmoother, ScrollTrigger } from "../lib/motion";
import { getPageScroll, tallWindow, windTo } from "../lib/scroll";
import { pixel } from "../lib/pixel";
import { printing, tearing } from "../lib/sound";
import machinePicture from "../assets/art/printer.webp";
import price from "../assets/art/kertas-billing.webp";
import rules from "../assets/art/kertas-aturan.webp";
import poster from "../assets/art/poster-98.webp";
import "./printout.css";

/** A word in letters made of letters. The words themselves stay in the page for whoever reads it out. */
function Banner({ text, largest }: { text: string; largest?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const sheet = canvas.current!;
    let width = 0, frame = 0;
    // Drawing changes the height of the line, so only a new width counts, and never within the same frame.
    const observer = new ResizeObserver(([{ contentRect }]) => { if (contentRect.width === width) return; width = contentRect.width; frame = requestAnimationFrame(() => banner(sheet, text, largest)); });
    void Promise.all([document.fonts.load('700 10px "Vierlyk 95"'), document.fonts.load('8px "Vierlyk Pixel"')]).then(() => observer.observe(sheet.parentElement!));
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [text, largest]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

/** Penghargaan: a dot-matrix printer that stays at the foot of the screen and feeds paper as the page scrolls. */
export default function Printout() {
  const root = useRef<HTMLElement>(null), printer = useRef<HTMLDivElement>(null), head = useRef<HTMLElement>(null), ridges = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const section = root.current, machine = printer.current;
    if (!section || !machine) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference) and (min-height: 440px)", () => {
      let rail = 0;
      // One pass of the head for every line the paper moves; the knob turns with the roller.
      const feed = (y: number) => {
        const step = pixel();
        if (head.current) head.current.style.transform = `translate3d(${Math.round(Math.abs(y / 105 % 2 - 1) * rail / step) * step}px, 0, 0)`;
        if (ridges.current) ridges.current.style.transform = `translate3d(0, ${-Math.round(y * .2 / step) % 4 * step}px, 0)`;
      };
      const foot = () => `bottom bottom+=${tallWindow() - innerHeight}`;
      const measure = () => { const block = head.current; rail = block ? block.parentElement!.clientWidth - block.offsetWidth : 0; feed(getPageScroll()); };
      ScrollTrigger.create({
        id: "printer", trigger: machine, start: foot, endTrigger: section, end: foot,
        pin: machine, pinSpacing: false, pinType: ScrollTrigger.isTouch === 1 ? "fixed" : "transform", anticipatePin: 1, invalidateOnRefresh: true,
        onRefresh: measure, onUpdate: self => feed(self.scroll()),
      });
      measure();
    }, section);
    return () => media.revert();
  }, []);

  const step = (direction: 1 | -1) => {
    const tops = [...root.current!.querySelectorAll<HTMLElement>("[data-award-record]")].map(sheet => sheet.getBoundingClientRect().top);
    const target = direction > 0 ? tops.find(top => top > 12) : tops.filter(top => top < -12).pop();
    if (target === undefined) return;
    printing();
    windTo(getPageScroll() + target);
  };
  /** Turning the knob feeds the paper by hand. */
  const turn = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const knob = event.currentTarget, from = event.clientY, page = getPageScroll(), smoother = ScrollSmoother.get();
    knob.setPointerCapture(event.pointerId);
    const move = (next: globalThis.PointerEvent) => { const top = page + (from - next.clientY) * 2.4; if (smoother) smoother.scrollTop(top); else window.scrollTo(0, top); };
    const drop = () => { knob.removeEventListener("pointermove", move); knob.removeEventListener("pointerup", drop); knob.removeEventListener("pointercancel", drop); };
    knob.addEventListener("pointermove", move); knob.addEventListener("pointerup", drop); knob.addEventListener("pointercancel", drop);
  };
  const tear = (sheet: Element | null) => {
    tearing();
    if (sheet && !matchMedia("(prefers-reduced-motion: reduce)").matches) sheet.animate([{ transform: "none" }, { transform: "translate(-.75rem, .5rem)", offset: .2 }, { transform: "translate(.5rem, .25rem)", offset: .4 }, { transform: "translate(-.5rem, .5rem)", offset: .6 }, { transform: "none" }], { duration: 420, easing: "steps(1)" });
  };

  return (
    <section ref={root} id="achievement" className="printout">
      <header className="printout-head"><h2><span className="sr-only">Penghargaan</span><Banner text="Penghargaan" /></h2></header>
      <PixelArt className="printout-poster" src={poster} width={390} height={520} />
      <PixelArt className="printout-poster" src={price} width={360} height={470} />
      <PixelArt className="printout-poster" src={rules} width={370} height={480} />
      <div ref={printer} className="printer">
        <div className="printer-set">
          <PixelArt src={machinePicture} width={1008} height={240} levels={[9, 9, 8]} />
          <span className="printer-rail" aria-hidden="true"><i ref={head} /></span>
          <span className="printer-knob" aria-hidden="true" onPointerDown={turn}><i ref={ridges} /></span>
          <div className="printer-panel">
            <span className="printer-lights" aria-hidden="true"><i />Siap<i />Kertas</span>
            <button type="button" aria-label="Lembar sebelumnya" onClick={() => step(-1)}>Mundur</button>
            <button type="button" aria-label="Lembar berikutnya" onClick={() => step(1)}>Lembar berikutnya</button>
          </div>
        </div>
      </div>
      <div className="paper">
        {awards.map((award, index) => (
          <article key={award.title} data-award-record className="sheet">
            <p className="sheet-line" aria-hidden="true"><span>VIERLYKIRK</span><span>Hal. {index + 1}/{awards.length}</span></p>
            <p className="sheet-result"><span className="sr-only">{award.result}</span><Banner text={award.result.length > 9 ? award.result.replace(" ", "\n") : award.result} largest={6} /></p>
            <h3>{award.title}</h3>
            <p className="sheet-meta">{award.place}, {award.date}</p>
            <a href={award.href} target="_blank" rel="noopener noreferrer" className="sheet-certificate" data-testid={`link-${award.slug}certificate-preview`}>
              <img src={award.image} srcSet={award.srcSet} sizes="auto, min(86vw, 58rem)" alt={award.alt} width={1680} height={1200} loading="lazy" decoding="async" />
            </a>
            <p className="sheet-text">{award.text}</p>
            <div className="sheet-actions">
              <a href={award.href} target="_blank" rel="noopener noreferrer" data-testid={`link-view-${award.slug}certificate`}>Buka sertifikat</a>
              <a href={award.href} download={award.download} data-testid={`link-download-${award.slug}certificate`} onClick={event => tear(event.currentTarget.closest("article"))}>Sobek &amp; simpan {award.format}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
