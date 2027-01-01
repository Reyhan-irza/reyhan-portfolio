import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "../lib/motion";
import { useMusic } from "../lib/music";
import { clock, everySecond, online } from "../lib/online";
import { getPageScroll, scrollToSection } from "../lib/scroll";
import { contacts } from "../lib/socialLinks";
import { sections } from "../content/sections";
import BrandLogo from "./BrandLogo";
import Icon, { type SmallIcon } from "./Icon";
import Player from "./Player";
import "./taskbar.css";

/** These keep their place on the bar; the section the reader is in joins them when it is another one. */
const PINNED = ["home", "projects", "comments", "contact"];
const LINKS = contacts.filter(({ id }) => ["github", "instagram", "tiktok", "linkedin"].includes(id));
const whatsapp = contacts.find(({ id }) => id === "whatsapp")!;
const isPlainClick = (event: React.MouseEvent) => !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** The taskbar: where the reader is, the start menu with every section, and the tray with music, WhatsApp and the time. */
export default function Taskbar({ hidden = false }: { hidden?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false), [playerOpen, setPlayerOpen] = useState(false);
  const [active, setActive] = useState("home");
  const [now, setNow] = useState("");
  const { playing, muted, failed } = useMusic();
  const bar = useRef<HTMLElement>(null), panel = useRef<HTMLElement>(null), start = useRef<HTMLButtonElement>(null), tag = useRef<HTMLParagraphElement>(null);
  const player = useRef<HTMLDivElement>(null), speaker = useRef<HTMLButtonElement>(null);
  const hashSection = useRef<string | null>(null), pendingTarget = useRef<string | null>(null);
  const openRef = useRef(menuOpen), wasOpen = useRef(false);
  openRef.current = menuOpen;

  /* The clock in the tray and the running time at the top of the screen. */
  useEffect(() => everySecond(() => {
    setNow(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":"));
    if (tag.current) tag.current.textContent = clock(online(), 3);
  }), []);

  /* Which section fills most of the screen. A link that was just followed wins until the reader scrolls on. */
  useLayoutEffect(() => {
    const entries = sections.flatMap(({ id }) => { const element = document.getElementById(id); return element ? [{ id: id as string, element, from: 0 }] : []; });
    let current = "";
    const select = (id: string) => { if (id !== current) { current = id; setActive(id); } };
    const update = () => {
      if (hashSection.current && location.hash === `#${hashSection.current}`) { select(hashSection.current); return; }
      hashSection.current = null;
      const scroll = getPageScroll();
      select(entries.findLast(({ from }) => from <= scroll)?.id ?? "home");
    };
    const measure = () => {
      const offset = getPageScroll() - innerHeight * .56;
      for (const entry of entries) entry.from = entry.element.getBoundingClientRect().top + offset;
      update();
    };
    const scrolled = () => { if (openRef.current || !hashSection.current) return; hashSection.current = null; update(); };
    const scrollKey = (event: KeyboardEvent) => {
      if (!["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches("input, textarea, select, button, [role='button']"))) return;
      scrolled();
    };
    const followHash = () => { hashSection.current = entries.find(({ id }) => location.hash === `#${id}`)?.id ?? null; update(); };
    const context = gsap.context(() => {
      ScrollTrigger.create({ id: "portfolio-active-navigation", trigger: document.documentElement, start: 0, end: "max", onUpdate: update, onRefresh: measure });
    });
    window.addEventListener("wheel", scrolled, { passive: true });
    window.addEventListener("touchmove", scrolled, { passive: true });
    window.addEventListener("keydown", scrollKey);
    window.addEventListener("hashchange", followHash);
    window.addEventListener("popstate", followHash);
    measure();
    followHash();
    return () => {
      window.removeEventListener("wheel", scrolled);
      window.removeEventListener("touchmove", scrolled);
      window.removeEventListener("keydown", scrollKey);
      window.removeEventListener("hashchange", followHash);
      window.removeEventListener("popstate", followHash);
      context.revert();
    };
  }, []);

  /* The start menu rolls out of the bar. The page behind it holds still; Tab stays inside, Escape closes. */
  useLayoutEffect(() => {
    const menu = panel.current;
    if (!menu) return;
    const arrive = () => { const target = pendingTarget.current; pendingTarget.current = null; if (target) scrollToSection(target); };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (menuOpen) {
      wasOpen.current = true;
      pendingTarget.current = null;
      gsap.killTweensOf(menu);
      gsap.set(menu, { display: "flex" });
      if (still) gsap.set(menu, { clearProps: "transform" });
      else gsap.fromTo(menu, { yPercent: 100 }, { yPercent: 0, duration: .2, ease: "steps(7)", clearProps: "transform" });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      gsap.killTweensOf(menu);
      gsap.set(menu, { display: "none", clearProps: "transform" });
      start.current?.focus({ preventScroll: true });
      arrive();
    }
  }, [menuOpen]);
  useEffect(() => {
    if (!menuOpen) return;
    const items = () => [...Array.from(panel.current?.querySelectorAll<HTMLElement>("a[href]") ?? []), ...(start.current ? [start.current] : [])];
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); return; }
      const list = items(), at = list.indexOf(document.activeElement as HTMLElement);
      const step = event.key === "Tab" ? (event.shiftKey ? -1 : 1) : event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
      if (!step || !list.length) return;
      event.preventDefault();
      list[at < 0 ? (step > 0 ? 0 : list.length - 1) : (at + step + list.length) % list.length].focus();
    };
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !panel.current?.contains(event.target) && !start.current?.contains(event.target)) setMenuOpen(false); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("portfolio:scroll-lock", { detail: true }));
    window.addEventListener("keydown", keydown);
    window.addEventListener("pointerdown", outside);
    items()[0]?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      window.dispatchEvent(new CustomEvent("portfolio:scroll-lock", { detail: false }));
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("pointerdown", outside);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!playerOpen) return;
    const close = () => { setPlayerOpen(false); speaker.current?.focus({ preventScroll: true }); };
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !player.current?.contains(event.target) && !speaker.current?.contains(event.target)) setPlayerOpen(false); };
    window.addEventListener("keydown", keydown);
    window.addEventListener("pointerdown", outside);
    return () => { window.removeEventListener("keydown", keydown); window.removeEventListener("pointerdown", outside); };
  }, [playerOpen]);

  const follow = (hash: string) => (event: React.MouseEvent) => { if (isPlainClick(event)) { event.preventDefault(); scrollToSection(hash); } };
  const pick = (hash: string) => (event: React.MouseEvent) => { if (isPlainClick(event)) { event.preventDefault(); pendingTarget.current = hash; setMenuOpen(false); } };
  const tasks = sections.filter(({ id }) => PINNED.includes(id) || id === active);

  return (
    <div className="taskbar-layer" data-hidden={hidden || undefined} inert={hidden}>
      <p ref={tag} className="online-tag" data-shown={active !== "home" || undefined} aria-hidden="true">000:00:00</p>
      <aside ref={panel} id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Menu Mulai" aria-hidden={!menuOpen} inert={!menuOpen} className="start-menu" style={{ display: "none" }}>
        <p className="start-side" aria-hidden="true"><b>Vierlykirk</b>98</p>
        <div>
          <nav aria-label="Semua bagian">
            {sections.map(({ id, name, icon }) => <a key={id} href={`#${id}`} onClick={pick(`#${id}`)} aria-current={active === id ? "location" : undefined} data-menu-item><Icon name={icon} />{name}</a>)}
          </nav>
          <p className="start-links"><Icon name="globe" /><span>Internet</span>
            {LINKS.map(({ id, label, href }) => <a key={id} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon name={id as SmallIcon} /></a>)}
          </p>
          <a href="#matikan" onClick={pick("#matikan")}><Icon name="shutdown" />Matikan komputer...</a>
        </div>
      </aside>
      {playerOpen && !failed && <div ref={player} className="tray-player"><Player onClose={() => { setPlayerOpen(false); speaker.current?.focus({ preventScroll: true }); }} /></div>}
      <nav ref={bar} className="taskbar" aria-label="Navigasi utama">
        <button ref={start} type="button" className="start" onClick={() => setMenuOpen(open => !open)} aria-label={menuOpen ? "Mulai, tutup menu" : "Mulai, buka menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-haspopup="dialog" data-testid="button-mobile-menu">
          <BrandLogo size="custom" alt="" className="portfolio-nav-logo" />Mulai
        </button>
        <div className="tasks">
          {tasks.map(({ id, name, icon }) => <a key={id} href={`#${id}`} className="task" onClick={follow(`#${id}`)} aria-current={active === id ? "location" : undefined}><Icon name={icon} /><span>{name}</span></a>)}
        </div>
        <div className="tray">
          {!failed && <button ref={speaker} type="button" data-playing={playing || undefined} aria-expanded={playerOpen} aria-label={playerOpen ? "Tutup pemutar musik" : "Buka pemutar musik"} onClick={() => setPlayerOpen(open => !open)}><Icon name={playing && !muted ? "speaker" : "mute"} /></button>}
          <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" aria-label="Hubungi Reyhan di WhatsApp"><Icon name="whatsapp" /></a>
          <time>{now}</time>
        </div>
      </nav>
    </div>
  );
}
