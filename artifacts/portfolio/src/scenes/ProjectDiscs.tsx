import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Draggable } from "gsap/Draggable";
import Icon from "../components/Icon";
import PixelArt from "../components/PixelArt";
import { previewOf, previewSet, projects } from "../content/projects";
import { gsap, ScrollSmoother, ScrollTrigger } from "../lib/motion";
import { drawOn, useWideScreen } from "../lib/pixel";
import { focusWithoutScroll, windTo } from "../lib/scroll";
import { clunk } from "../lib/sound";
import tray from "../assets/art/baki-vcd.webp";
import discs from "../assets/art/cakram.webp";
import handset from "../assets/art/hp-antena.webp";
import heading from "../assets/art/judul-proyek.webp";
import startScreen from "../assets/art/layar-vcd.webp";
import racks from "../assets/art/rak-vcd.webp";
import stamp from "../assets/art/stempel-demo.webp";
import set from "../assets/art/tv-vcd.webp";
import "./project-discs.css";

gsap.registerPlugin(Draggable);

/** Pinned scroll, in viewport heights: the empty set, then a change of disc and a viewing per project. */
const TITLE = .3, CHANGE = .34, WATCH = .72, EACH = CHANGE + WATCH, TOTAL = TITLE + projects.length * EACH;
/** Within a change: when the tray is out, the old disc is back, the new one lies in it, it is in again, and the picture starts. */
const OUT = .14, BACK = .36, LAID = .66, IN = .78, STARTS = .88;
const clamp = gsap.utils.clamp(0, 1), glide = gsap.parseEase("power2.inOut");
/** Without room to pin, every project is a sleeve of its own, one under the other. */
const STACKED = "(prefers-reduced-motion: reduce), (max-height: 439px), (max-width: 899px) and (max-height: 599px)";
const MOSAIC = { width: 36, height: 27 };
const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Projects as rented films. The page scroll opens the player, lays a disc in and plays it: the set runs the desktop site,
 * the phone runs the mobile one. Discs can also be clicked or dragged in.
 */
export default function ProjectDiscs() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), mosaic = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(-1), wide = useWideScreen();
  /** Highest project whose pictures may load; the rest wait their turn. */
  const [reach, setReach] = useState(0);
  const pin = useRef<ScrollTrigger | null>(null), current = useRef(-1);

  const show = useRef((_index: number) => {});
  show.current = index => {
    if (index === current.current) return;
    current.current = index;
    setActive(index);
    setReach(last => Math.max(last, index + 1));
  };

  useLayoutEffect(() => {
    const root = stage.current, blocks = mosaic.current && drawOn(mosaic.current);
    if (!root || !blocks) return;
    const media = gsap.matchMedia();
    media.add({ stacked: STACKED, played: "(min-width: 1px)" }, ({ conditions }) => {
      const rows = gsap.utils.toArray<HTMLElement>("[data-project-row]", root);
      if (conditions?.stacked) {
        setReach(projects.length);
        rows.forEach((row, index) => ScrollTrigger.create({ trigger: row, start: "top 60%", onEnter: () => show.current(index), onEnterBack: () => show.current(index) }));
        return;
      }
      root.dataset.projectPinned = "true";
      const one = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
      const loose = gsap.utils.toArray<HTMLElement>(".disc", root), holders = loose.map(disc => disc.parentElement!);
      const bay = one(".deck-bay"), drawer = one(".deck-tray"), laid = one(".deck-disc"), glass = one(".tapes-glass"), idle = one(".tapes-idle"), phone = one(".tapes-phone"), mode = one("[data-osd-mode]"), display = one("[data-deck-display]");
      const reels = rows.map(row => ({ desktop: row.querySelector<HTMLImageElement>(".tapes-tv img")!, phone: row.querySelector<HTMLImageElement>(".tapes-hp img")! }));
      const screens = rows.map(row => row.querySelector<HTMLElement>(".tapes-hp")!);
      let paths: Array<{ x: number; y: number; sx: number; sy: number }> = [], lengths: Array<{ desktop: number; phone: number }> = [], glassHeight = 0, phoneHeight = 0, depth = 0, held = -2, shown = -2, broken = false, narrow = false;

      const measure = () => {
        narrow = document.documentElement.dataset.screen !== "wide";
        const target = bay.getBoundingClientRect();
        paths = holders.map(holder => {
          const box = holder.getBoundingClientRect();
          // Lying in the tray the disc is seen from above its edge: an ellipse.
          return { x: target.left + target.width * .5 - box.left - box.width / 2, y: target.top + target.height * .41 - box.top - box.height / 2, sx: target.width * .71 / box.width, sy: target.width * .25 / box.height };
        });
        glassHeight = glass.clientHeight; phoneHeight = screens[0].clientHeight; depth = root.clientHeight - phone.offsetTop;
        lengths = reels.map(({ desktop, phone: small }) => ({ desktop: desktop.offsetHeight, phone: small.offsetHeight }));
      };
      const carry = (index: number, amount: number, inside: boolean) => {
        const path = paths[index], disc = loose[index], t = glide(amount), flat = clamp((t - .55) / .45);
        // Up out of the sleeve in an arc; it tips over just above the tray.
        disc.style.transform = amount ? `translate(${path.x * t}px, ${path.y * t - Math.sin(Math.PI * t) * innerHeight * .09}px) scale(${1 + (path.sx - 1) * t}, ${1 + (path.sy / path.sx - 1) * flat + (path.sy - path.sy / path.sx) * t})` : "";
        disc.toggleAttribute("data-inside", inside);
      };
      /** The start of a film on a scratched disc: squares of the picture that fall into place. */
      const scramble = (image: HTMLImageElement | undefined, settled: number) => {
        const { width, height } = MOSAIC;
        if (!image || settled >= 1) { if (broken) { broken = false; blocks.clearRect(0, 0, width, height); } return; }
        broken = true;
        blocks.fillStyle = "#000"; blocks.fillRect(0, 0, width, height);
        if (image.complete && image.naturalWidth) blocks.drawImage(image, 0, 0, image.naturalWidth, image.naturalWidth * height / width, 0, 0, width, height);
        for (let i = 0; i < width * height; i++) {
          const x = i % width, y = i / width | 0, luck = Math.random();
          if (luck < settled) blocks.clearRect(x, y, 1, 1);
          else if (luck > .9 + settled * .1) { blocks.fillStyle = `hsl(${Math.random() * 360 | 0} 70% 50%)`; blocks.fillRect(x, y, 3, 1); }
        }
      };
      const play = (progress: number) => {
        if (!paths.length) return;
        const time = progress * TOTAL - TITLE, index = time < 0 ? -1 : Math.min(projects.length - 1, Math.floor(time / EACH));
        const local = time - Math.max(0, index) * EACH, change = index < 0 ? 0 : clamp(local / CHANGE), watched = index < 0 ? 0 : clamp((local - CHANGE) / WATCH);
        const before = index - 1, swap = index >= 0 && change < 1, open = swap ? Math.min(clamp(change / OUT), 1 - clamp((change - LAID) / (IN - LAID))) : 0, lying = !swap || change >= LAID ? index : change < OUT ? before : -1;
        loose.forEach((_, k) => carry(k, k === index ? clamp((change - BACK) / (LAID - BACK)) : k === before ? 1 - clamp((change - OUT) / (BACK - OUT)) : 0, k === lying));
        drawer.style.transform = `translateY(${-100 * (1 - open)}%)`;
        bay.toggleAttribute("data-open", open > 0);
        laid.style.opacity = lying < 0 ? "0" : "1"; if (lying >= 0) laid.style.setProperty("--disc", String(lying));
        // The sleeve changes with the disc, the picture once the player has read it.
        const holding = index < 0 ? -1 : change >= BACK ? index : before, visible = index < 0 ? -1 : change >= STARTS ? index : change <= .02 ? before : -2;
        if (holding !== held) {
          const leaving = rows[held], hadFocus = leaving?.contains(document.activeElement);
          held = holding;
          rows.forEach((row, k) => { row.inert = k !== holding; row.toggleAttribute("data-on", k === holding); });
          root.toggleAttribute("data-title-card", holding === -1);
          show.current(holding);
          if (hadFocus && holding >= 0) focusWithoutScroll(rows[holding].querySelector("h3"));
        }
        if (visible !== shown) { shown = visible; rows.forEach((row, k) => row.toggleAttribute("data-playing", k === visible)); idle.hidden = visible >= 0; }
        scramble(reels[visible]?.desktop, visible === index ? clamp((change - STARTS) / (1 - STARTS) * .55 + watched * 9) : 1);
        // On a narrow screen both share one place: first the set, then the phone comes up in front of it.
        const lifted = narrow ? clamp((watched - .46) / .1) : 1, reel = reels[visible];
        phone.style.transform = narrow ? `translateY(${Math.round((1 - glide(lifted)) * depth)}px)` : "";
        phone.toggleAttribute("data-lit", visible >= 0);
        if (reel) {
          const roll = clamp((watched - .06) / (narrow ? .38 : .86)), second = narrow ? clamp((watched - .58) / .38) : roll;
          reel.desktop.style.transform = `translate3d(0, ${-Math.max(0, lengths[visible].desktop - glassHeight) * roll}px, 0)`;
          reel.phone.style.transform = `translate3d(0, ${-Math.max(0, lengths[visible].phone - phoneHeight) * second}px, 0)`;
          if (narrow) screens[visible].style.transform = phone.style.transform;
        }
        const reading = index < 0 ? "NO DISC" : !swap || change >= STARTS ? `${pad(index + 1)} ${pad(Math.floor(watched * 3))}:${pad(Math.floor(watched * 180) % 60)}` : change < LAID ? "OPEN" : change < IN ? "CLOSE" : "READ";
        if (display.textContent !== reading) display.textContent = reading;
      };
      const label = (text: string) => { if (mode.textContent !== text) mode.textContent = text; };
      // Like every player it says what it does, and then gets out of the picture.
      const settle = gsap.timeline({ paused: true }).call(() => label(shown < 0 ? "" : "PAUSE"), [], .22).call(() => label(""), [], 1.6);
      const trigger = ScrollTrigger.create({
        id: "project-tapes", trigger: root, start: "top top", end: () => `+=${innerHeight * TOTAL}`,
        pin: true, pinType: ScrollTrigger.isTouch === 1 ? "fixed" : "transform", anticipatePin: 1, invalidateOnRefresh: true,
        onRefresh: self => { measure(); play(self.progress); },
        onUpdate: self => {
          play(self.progress);
          const speed = self.getVelocity();
          label(shown < 0 ? "" : speed < -60 ? "REW <<" : speed > 2600 ? "FF >>" : "PLAY >");
          settle.restart();
        },
      });
      pin.current = trigger;
      measure(); play(trigger.progress);

      const drags = matchMedia("(hover: hover) and (pointer: fine)").matches ? holders.map((holder, index) => Draggable.create(holder, {
        type: "x,y", zIndexBoost: false, minimumMovement: 6, dragClickables: true,
        onPress: () => { holder.style.zIndex = "12"; }, onRelease: () => { holder.style.zIndex = ""; },
        onDragEnd(this: Draggable) {
          if (this.hitTest(".set", "35%")) goTo.current(index);
          gsap.to(holder, { x: 0, y: 0, duration: .35, ease: "power2.out", clearProps: "transform" });
        },
      })[0]) : [];
      return () => {
        pin.current = null; settle.kill(); drags.forEach(drag => drag.kill());
        delete root.dataset.projectPinned; root.removeAttribute("data-title-card");
        rows.forEach(row => { row.inert = false; row.removeAttribute("data-on"); row.removeAttribute("data-playing"); });
        loose.forEach(disc => { disc.style.transform = ""; disc.removeAttribute("data-inside"); });
        reels.forEach(reel => { reel.desktop.style.transform = reel.phone.style.transform = ""; });
        [phone, ...screens].forEach(element => { element.style.transform = ""; });
        gsap.set(holders, { clearProps: "transform,zIndex" });
        current.current = -1;
      };
    });
    return () => media.revert();
  }, []);

  /** Winds the page to the moment a film starts playing. -1 is the empty set. */
  const goTo = useRef((_index: number) => {});
  goTo.current = index => {
    const trigger = pin.current;
    if (!trigger) return;
    clunk();
    const at = index < 0 ? 0 : TITLE + index * EACH + CHANGE + WATCH * .05;
    windTo(trigger.start + (trigger.end - trigger.start) * at / TOTAL);
  };
  useEffect(() => () => { const smoother = ScrollSmoother.get(); if (smoother) gsap.killTweensOf(smoother, "scrollTop"); }, []);

  return (
    <section ref={section} id="projects" className="tapes" aria-labelledby="projects-title">
      <div ref={stage} className="tapes-stage" data-project-stage>
        <PixelArt className="tapes-racks" src={racks} width={1366} height={768} cover={[.5, 1]} levels={[7, 7, 6]} />
        <header className="sleeve tapes-intro">
          <h2 id="projects-title"><span className="sr-only">Proyek saya</span><PixelArt className="tapes-heading" src={heading} width={560} height={72} shade={[140, 26, 20]} /></h2>
          <div className="tapes-rules">
            <p>Lima proyek, satu proyek satu VCD. Gulir buat muter berurutan, atau pilih sendiri kepingnya.</p>
            {/* On a wide screen the discs themselves lie next to it. */}
            <ol inert={wide}>{projects.map(({ id, title, kind }, index) => <li key={id}><button type="button" aria-label={`Putar VCD ${title}`} onClick={() => goTo.current(index)}><span>{pad(index + 1)}</span><b>{title}</b><i>{kind}</i></button></li>)}</ol>
            <p>PERHATIAN: telat mengembalikan, denda Rp 500 per hari.</p>
          </div>
        </header>

        <div className="set">
          <PixelArt className="set-picture" src={set} width={640} height={632} levels={[9, 9, 8]} shade={[20, 10, 4]} />
          <div className="deck-bay" aria-hidden="true"><div className="deck-tray"><PixelArt src={tray} width={240} height={120} levels={[9, 9, 8]} /><i className="deck-disc"><img src={discs} width={880} height={176} alt="" /></i></div></div>
          <p className="deck-display" aria-hidden="true" data-deck-display>NO DISC</p>
        </div>

        <div className="tapes-phone" aria-hidden="true"><PixelArt src={handset} width={220} height={488} levels={[9, 9, 8]} shade={[20, 10, 4]} /><p>Sisa pulsa<br />Rp 350</p></div>

        {projects.map((project, index) => (
          <article key={project.id} data-project-row data-testid={`project-${project.id}`} className="tapes-project" aria-labelledby={`project-${project.id}`}>
            <figure className="tapes-tv">
              <img src={index <= reach ? previewOf(project.id, "desktop") : undefined} srcSet={index <= reach ? previewSet(project.id, "desktop") : undefined} sizes="(min-width: 1100px) 37vw, 80vw" width={1200} height={2550} alt={`Tampilan desktop ${project.title}`} loading="lazy" decoding="async" />
            </figure>
            <figure className="tapes-hp">
              <img src={index <= reach ? previewOf(project.id, "hp") : undefined} srcSet={index <= reach ? previewSet(project.id, "hp") : undefined} sizes="(min-width: 1100px) 10vw, 27vw" width={440} height={3046} alt={`Tampilan HP ${project.title}`} loading="lazy" decoding="async" />
            </figure>
            <div className="tapes-info">
              <p className="tapes-kind"><b>Kode film :</b><span>{pad(index + 1)}, {project.kind}</span></p>
              <h3 id={`project-${project.id}`} tabIndex={-1}>{project.title}</h3>
              <p className="project-copy">{project.description}</p>
              {project.demo && <p className="tapes-demo"><PixelArt className="tapes-stamp" src={stamp} width={280} height={120} shade={[192, 36, 28]} /><span>{project.demo}</span></p>}
              <ul className="tapes-tech" aria-label="Dibuat dengan">{project.tech.map(name => <li key={name}>{name}</li>)}</ul>
              <div className="project-actions">
                <a className="btn btn--main" href={project.live} target="_blank" rel="noopener noreferrer" data-testid={`link-live-${project.id}`}>Buka situsnya</a>
                {project.code && <a className="btn" href={project.code} target="_blank" rel="noopener noreferrer" data-testid={`link-github-${project.id}`}><Icon name="github" /> Kode</a>}
              </div>
            </div>
          </article>
        ))}

        <div className="tapes-glass" aria-hidden="true">
          <div className="tapes-idle"><PixelArt src={startScreen} width={516} height={380} cover={[.5, .5]} levels={[7, 7, 6]} /></div>
          <canvas ref={mosaic} {...MOSAIC} />
          <p className="tapes-osd" data-osd-mode />
        </div>

        <p className="deck-keys">
          <button type="button" aria-label="VCD sebelumnya" disabled={active < 0} onClick={() => goTo.current(current.current - 1)}><i /></button>
          <button type="button" aria-label="VCD berikutnya" disabled={active >= projects.length - 1} onClick={() => goTo.current(Math.max(0, current.current + 1))}><i /></button>
        </p>

        <ul className="tapes-shelf" aria-label="VCD di meja">
          {projects.map((project, index) => (
            <li key={project.id} style={{ "--disc": index } as CSSProperties}>
              <button type="button" aria-current={active === index ? "true" : undefined} aria-label={`Putar VCD ${project.title}`} onClick={() => goTo.current(index)}>
                <span className="disc"><PixelArt src={discs} width={880} height={176} crop={[index * 176, 0, 176, 176]} shade={[20, 10, 4]} /></span>
                <b>{project.tape}</b>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
