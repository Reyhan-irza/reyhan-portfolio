import { useLayoutEffect, useRef } from "react";
import { stages } from "../content/story";
import { behindFilm } from "../lib/film";
import { gsap, ScrollTrigger } from "../lib/motion";
import { windTo } from "../lib/scroll";
import { tone } from "../lib/sound";
import { BLOCKS, GROUND, WALK, World, ZONES, type Pose } from "./journeyWorld";
import "./journey.css";

const extras = stages.flatMap(stage => stage.extras);
const YEARS = [2014, 2015, 2021, 2024, new Date().getFullYear()];
/** How high the notes hang, in pixels of the game above the foot of the screen. */
const NOTE_LIFT = GROUND + 70;
const zoneAt = (x: number) => ZONES.reduce((found, start, index) => (x >= start ? index : found), 0);
const STEPS: Pose[] = ["stride", "stand", "pass", "stand"];

/** Perjalanan: a game on a console of eight bits. Scrolling walks, a click jumps, and he grows up on the way. */
export default function Journey() {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const jump = useRef(() => {}), walkTo = useRef((_zone: number) => {});

  useLayoutEffect(() => {
    const section = root.current, screen = stage.current, surface = canvas.current;
    if (!section || !screen || !surface) return;
    const world = new World(surface), pick = gsap.utils.selector(section);
    const logs = pick("[data-education-row]"), keys = pick(".journey-levels button"), notes = pick(".journey-note"), year = pick("[data-year]")[0], catches = pick("[data-catches]")[0];
    const state = { x: WALK[0] as number, air: 0 };
    let drawn = false, gone = false, unit = 3, left = false, moving = false, zone = -1, caught = -1, previous = state.x, width = 0, halves: number[] = [], covers: boolean[] = [];

    const fit = () => {
      const chin = parseFloat(getComputedStyle(screen).paddingBottom), height = screen.offsetHeight - chin;
      width = screen.offsetWidth; halves = notes.map(note => (note as HTMLElement).offsetWidth / 2);
      unit = Math.max(2, Math.round(Math.min(height / 226, width / 150)));
      world.resize(Math.ceil(width / unit), Math.ceil(height / unit), Math.round(chin / unit));
      surface.style.width = `${world.width * unit}px`; surface.style.height = `${world.height * unit}px`;
      section.style.setProperty("--unit", `${unit}px`);
      // On a low screen an open note lies over the school card, so the card steps aside for it.
      covers = notes.map((note, index) => {
        const card = logs[BLOCKS[index].zone] as HTMLElement;
        return height - unit * NOTE_LIFT - (note as HTMLElement).offsetHeight < card.offsetTop + card.offsetHeight + 8;
      });
    };
    const draw = () => {
      if (!drawn) return;
      const { x } = state, lift = Math.max(World.hop(x), state.air * 34);
      world.draw(x, lift, lift > 1 ? "jump" : moving ? STEPS[Math.floor(x / 7) % 4] : "stand", left, performance.now() / 1000);
    };

    behindFilm(() => { if (gone) return; drawn = true; draw(); });

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference) and (min-height: 440px)", () => {
      const touch = ScrollTrigger.isTouch === 1;
      const rest = gsap.delayedCall(.14, () => { moving = false; draw(); }).pause();
      const render = () => {
        const { x } = state;
        if (Math.abs(x - previous) > .05) { left = x < previous; moving = true; previous = x; rest.restart(true); }
        draw();
        const now = zoneAt(x), camera = world.camera(x);
        if (now !== zone) {
          zone = now;
          logs.forEach((log, index) => log.toggleAttribute("data-on", index === zone));
          keys.forEach((key, index) => key.setAttribute("aria-pressed", String(index === zone)));
        }
        section.toggleAttribute("data-started", x > WALK[0] + 26);
        const end = ZONES[zone + 1] ?? WALK[1], count = Math.round(YEARS[zone] + ((YEARS[zone + 1] ?? YEARS[zone]) - YEARS[zone]) * Math.min(1, (x - ZONES[zone]) / (end - ZONES[zone])));
        const label = zone === stages.length - 1 ? "????" : String(count);
        if (year.textContent !== label) year.textContent = label;
        const have = BLOCKS.filter(block => x >= block.x).length;
        if (have !== caught) { caught = have; catches.textContent = `${have}/${BLOCKS.length}`; }
        let covered = false;
        notes.forEach((note, index) => {
          const block = BLOCKS[index], next = BLOCKS[index + 1], open = x >= block.x && x < Math.min(ZONES[block.zone + 1] + 24, next?.x ?? Infinity);
          note.toggleAttribute("data-on", open);
          if (!open) return;
          covered = covers[index];
          const half = halves[index], at = Math.max(half + 10, Math.min(width - half - 10, (block.x - camera) * unit));
          note.style.transform = `translate3d(${at - half}px, 0, 0)`;
        });
        section.toggleAttribute("data-covered", covered);
      };
      gsap.fromTo(state, { x: WALK[0] }, {
        x: WALK[1], ease: "none", onUpdate: render,
        scrollTrigger: {
          id: "journey", trigger: screen, start: "top top", end: () => `+=${screen.offsetHeight * (touch ? 3.4 : 4.4)}`,
          pin: true, pinType: touch ? "fixed" : "transform", anticipatePin: 1, scrub: touch ? .2 : true, invalidateOnRefresh: true,
          onRefresh: () => { fit(); render(); },
        },
      });
      fit(); render();

      let flight: gsap.core.Timeline | undefined;
      jump.current = () => {
        if (state.air > .02) return;
        flight = gsap.timeline({ onUpdate: draw, onComplete: draw }).to(state, { air: 1, duration: .24, ease: "power2.out" }).to(state, { air: 0, duration: .26, ease: "power2.in" });
        tone({ from: 260, to: 620, length: .17, volume: .035 });
        if (BLOCKS.some(block => Math.abs(block.x - state.x) < 16)) { tone({ from: 988, length: .08, volume: .035, after: .2 }); tone({ from: 1318, length: .3, volume: .035, after: .28 }); }
      };
      walkTo.current = target => {
        const trigger = ScrollTrigger.getById("journey"), x = target ? ZONES[target] + 60 : WALK[0] + 30;
        if (trigger) windTo(trigger.start + (trigger.end - trigger.start) * (x - WALK[0]) / (WALK[1] - WALK[0]));
      };
      return () => {
        rest.kill(); flight?.kill();
        jump.current = () => {}; walkTo.current = () => {};
        section.removeAttribute("data-started"); section.removeAttribute("data-covered"); logs.forEach(log => log.removeAttribute("data-on")); notes.forEach(note => { note.removeAttribute("data-on"); note.removeAttribute("style"); });
        zone = caught = -1;
      };
    }, section);
    // Without the walk the road is a still picture, taken in front of the last school.
    media.add("(prefers-reduced-motion: reduce), (max-height: 439px)", () => {
      const still = () => { const strip = surface.parentElement!.offsetWidth; unit = strip > 700 ? 3 : 2; world.resize(Math.ceil(strip / unit), 150); surface.style.width = `${world.width * unit}px`; surface.style.height = `${150 * unit}px`; world.draw(ZONES[3] + 150, 0, "stand", false, 0); };
      still();
      const observer = new ResizeObserver(still);
      observer.observe(surface.parentElement!);
      return () => observer.disconnect();
    });
    return () => { gone = true; media.revert(); };
  }, []);

  return (
    <section ref={root} id="journey" className="journey">
      <div ref={stage} className="journey-stage">
        <div className="journey-title"><h2>Perjalanan saya</h2><p aria-hidden="true">Gulir buat jalan</p></div>
        <div className="journey-road"><canvas ref={canvas} aria-hidden="true" onPointerDown={event => { if (event.button === 0) jump.current(); }} /></div>
        <div className="journey-hud">
          <p>Tahun <b data-year>2014</b></p>
          <div className="journey-levels" role="group" aria-label="Lompat ke jenjang">
            {stages.map((entry, index) => <button key={entry.id} type="button" aria-label={entry.level} onClick={() => walkTo.current(index)}>{index + 1}.{index === stages.length - 1 ? "?" : entry.level}</button>)}
          </div>
          <p>Disket <b data-catches>0/{BLOCKS.length}</b></p>
        </div>
        <ol className="journey-log">
          {stages.map(entry => (
            <li key={entry.id} data-education-row>
              <p className="journey-when">{entry.period}</p>
              <h3>{entry.name}</h3>
              <p>{entry.text}</p>
              {entry.extras.length > 0 && <ul>{entry.extras.map(extra => <li key={extra}>{extra}</li>)}</ul>}
            </li>
          ))}
        </ol>
        {extras.map(extra => <p key={extra} className="journey-note" aria-hidden="true">{extra}</p>)}
        <button type="button" className="journey-jump" onClick={() => jump.current()}>Lompat</button>
      </div>
    </section>
  );
}
