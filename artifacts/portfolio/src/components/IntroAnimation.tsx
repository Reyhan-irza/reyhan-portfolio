import { useEffect, useLayoutEffect, useRef, useState } from "react";
import credit from "../assets/art/kredit.webp";
import creditTall from "../assets/art/kredit-hp.webp";
import { gsap } from "../lib/motion";
import { playMusic } from "../lib/music";
import { staticNoise } from "../lib/pixel";
import RoomPicture, { Ident, useUpright } from "../room/RoomPicture";
import PixelArt from "./PixelArt";
import "../room/room.css";
import "./intro.css";

interface IntroAnimationProps { onFinish: () => void; onReveal: () => void; /** The 3D room stands behind the intro, framed the same way. */ live?: boolean }

/** The set in the living room is switched on: first snow, then a rolling picture, then the station's own title. */
export default function IntroAnimation({ onFinish, onReveal, live = false }: IntroAnimationProps) {
  const [awaitingTap, setAwaitingTap] = useState(false), upright = useUpright();
  const rootRef = useRef<HTMLDivElement>(null), skipRef = useRef<HTMLButtonElement>(null);
  const continueRef = useRef<() => void>(() => {}), finishRef = useRef<() => void>(() => {});
  const liveRef = useRef(live);
  liveRef.current = live;
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let finished = false, disposed = false, revealed = false, ready = false, waiting = false, leaving = false;
    let timer = 0, decodeTimer = 0, playFrame = 0;
    let timeline: gsap.core.Timeline | undefined;
    const pick = (selector: string) => root.querySelector<HTMLElement>(selector)!;
    const nav = document.querySelector<HTMLElement>(".taskbar"), previousNavInert = nav?.inert ?? false, previousOverflow = document.body.style.overflow;
    const release = () => {
      document.body.style.overflow = previousOverflow;
      if (nav) nav.inert = previousNavInert;
      window.dispatchEvent(new CustomEvent("portfolio:scroll-lock"));
    };
    const reveal = () => { if (!revealed && !disposed) { revealed = true; onReveal(); } };
    const finish = () => {
      if (finished || disposed) return;
      finished = true; window.clearTimeout(timer); window.clearTimeout(decodeTimer);
      timeline?.pause(); reveal();
      root.dataset.phase = "over";
      release(); onFinish();
      // Focus after React removes the modal and releases main's inert state.
      requestAnimationFrame(() => {
        const main = document.querySelector<HTMLElement>("#main-content");
        if (main && (!document.activeElement || document.activeElement === document.body || root.contains(document.activeElement))) {
          main.setAttribute("tabindex", "-1"); main.focus({ preventScroll: true });
        }
      });
    };
    finishRef.current = finish;
    continueRef.current = () => {
      if (!waiting || leaving || finished) return;
      leaving = true; waiting = false;
      setAwaitingTap(false); playMusic(); arm();
      timeline?.resume();
    };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) { finish(); return; }
    document.body.style.overflow = "hidden";
    if (nav) nav.inert = true;
    window.dispatchEvent(new CustomEvent("portfolio:scroll-lock"));
    skipRef.current?.focus({ preventScroll: true });
    root.style.setProperty("--snow", staticNoise());
    const context = gsap.context(() => {
      const tube = pick(".tube"), snow = pick(".snow"), picture = pick(".picture"), scene = pick(".scene");
      const [left, right, name] = Array.from(root.querySelectorAll<HTMLElement>(".piece"));
      const t = gsap.timeline({ paused: true, defaults: { ease: "none" }, onComplete: finish });
      timeline = t;
      Object.entries({ stage: 0, tune: .85, assemble: 1.35, impact: 2.1, type: 2.6, handoff: 3.95 }).forEach(([label, at]) => t.addLabel(label, at));
      t.addPause("handoff-=0.04", () => {
        waiting = true;
        window.clearTimeout(timer);
        root.dataset.phase = "rest";
        setAwaitingTap(true);
      });
      // Switched on: a bright line opens into snow, and the room lights up with it.
      t.fromTo(tube, { opacity: 0, scaleX: .02, scaleY: .02 }, { opacity: 1, scaleX: 1, duration: .14, ease: "power2.out" }, .12)
        .to(tube, { scaleY: 1, duration: .16, ease: "steps(5)" }, .26)
        .fromTo(pick(".room-glow"), { opacity: 0 }, { opacity: 1, duration: .5, ease: "steps(5)" }, .26)
        // A picture comes through, still rolling.
        .fromTo(picture, { yPercent: 100 }, { yPercent: 0, duration: .16, ease: "steps(6)", repeat: 2 }, "tune")
        .to(snow, { opacity: .35, duration: .2, ease: "steps(3)" }, "tune").to(snow, { opacity: 0, duration: .3, ease: "steps(4)" }, "tune+=.3")
        // The mark: its left arm arrives line by line, the right one drops in and holds it.
        .fromTo(left, { xPercent: -75 }, { xPercent: 0, duration: .5, ease: "steps(9)" }, "assemble")
        .fromTo(right, { xPercent: 26, yPercent: -80 }, { xPercent: 0, yPercent: 0, duration: .3, ease: "steps(6)" }, "impact-=.3")
        .fromTo(pick(".flash"), { opacity: .9 }, { opacity: 0, duration: .24, ease: "steps(4)", immediateRender: false }, "impact")
        .fromTo(name, { xPercent: 100 }, { xPercent: 0, duration: .42, ease: "steps(9)" }, "impact+=.12")
        // Opening credits.
        .fromTo(pick(".name"), { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: .6, ease: "steps(18)" }, "type")
        .fromTo(pick(".sub"), { opacity: 0 }, { opacity: 1, duration: .3, ease: "steps(4)" }, "type+=.5");

      t.call(() => { root.dataset.phase = "handoff"; window.dispatchEvent(new CustomEvent("portfolio:intro-handoff")); }, [], "handoff")
        .to(pick(".type"), { opacity: 0, duration: .24, ease: "steps(4)" }, "handoff");
      const end = t.labels.handoff;
      // With the 3D room behind it the picture just steps aside. Otherwise it jumps closer in whole sizes, as games of the time did, until the glass fills the view.
      const closer = () => { const { width, height } = tube.getBoundingClientRect(); return Math.ceil(Math.max(innerWidth / width, innerHeight / height)); };
      t.to(scene, { scale: () => liveRef.current ? 1 : closer(), duration: .5, ease: "steps(4)" }, end + .05)
        .to(snow, { opacity: () => liveRef.current ? 0 : 1, duration: .01 }, end + .5)
        .to(scene, { opacity: 0, duration: () => liveRef.current ? .5 : .3, ease: "steps(5)" }, end + .62);
    }, root);
    const arm = () => { window.clearTimeout(timer); if (!document.hidden && !waiting) timer = window.setTimeout(finish, 12000); };
    const visibility = () => { if (document.hidden) { timeline?.pause(); window.clearTimeout(timer); } else { if (ready && !waiting) timeline?.play(); arm(); } };
    const preference = () => { if (reduced.matches) finish(); };
    const resize = () => { if ((timeline?.time() ?? 0) >= 3.95) finish(); };
    document.addEventListener("visibilitychange", visibility);
    reduced.addEventListener("change", preference);
    window.addEventListener("resize", resize);
    arm();
    Promise.race([
      Promise.all(Array.from(root.querySelectorAll("img")).map(image => image.decode())),
      new Promise((_, reject) => { decodeTimer = window.setTimeout(() => reject(new Error("Intro assets unavailable")), 1500); }),
    ]).then(() => {
      window.clearTimeout(decodeTimer);
      // Let the initial layout paint before starting the authored film clock.
      playFrame = requestAnimationFrame(() => {
        playFrame = requestAnimationFrame(() => {
          ready = true;
          if (!disposed && !finished && !document.hidden) timeline?.play(0);
        });
      });
    }).catch(finish);
    return () => {
      disposed = true; cancelAnimationFrame(playFrame); window.clearTimeout(timer); window.clearTimeout(decodeTimer);
      document.removeEventListener("visibilitychange", visibility);
      reduced.removeEventListener("change", preference);
      window.removeEventListener("resize", resize);
      // Every target in this context leaves the DOM with the intro.
      context.kill(false);
      release();
    };
  }, [onFinish, onReveal]);
  // The button is on screen and nothing moves: time for the page behind to measure itself.
  useEffect(() => { if (awaitingTap) window.dispatchEvent(new CustomEvent("portfolio:intro-rest")); }, [awaitingTap]);
  return (
    <div id="rv-intro" className="rv-intro" ref={rootRef} role="dialog" aria-modal="true" aria-label="Intro Vierlykirk" data-phase="play"
      onClick={() => continueRef.current()} onKeyDown={event => {
        if (event.key === "Escape") finishRef.current();
        if (event.key === "Enter" && event.target === rootRef.current) continueRef.current();
        if (event.key === "Tab") {
          event.preventDefault();
          const next = awaitingTap && event.target === skipRef.current ? rootRef.current?.querySelector<HTMLButtonElement>(".rv-intro-continue") : skipRef.current;
          next?.focus();
        }
      }}>
      <div className="scene" aria-hidden="true">
        <RoomPicture>
          <div className="tube">
            <div className="picture"><Ident part="ident" /><Ident part="p1" className="piece" /><Ident part="p2" className="piece" /><Ident part="p3" className="piece" /></div>
            <i className="snow" /><i className="flash" />
          </div>
        </RoomPicture>
      </div>
      <div className="type">
        <p className="name" data-intro-copy><span className="sr-only">Reyhan Irza Alvano</span>
          {upright ? <PixelArt src={creditTall} width={840} height={256} eager /> : <PixelArt src={credit} width={1320} height={136} eager />}
        </p>
        <p className="sub" data-intro-copy>Creative Developer</p>
      </div>
      <button ref={skipRef} className="rv-intro-skip" type="button" onClick={event => { event.stopPropagation(); playMusic(); finishRef.current(); }}>Lewati intro</button>
      {awaitingTap && <button className="rv-intro-continue" type="button" onClick={event => { event.stopPropagation(); continueRef.current(); }}>Ketuk di mana saja untuk lanjut</button>}
    </div>
  );
}
