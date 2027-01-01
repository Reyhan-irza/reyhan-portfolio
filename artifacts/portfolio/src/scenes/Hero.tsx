import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Billing from "../components/Billing";
import BlueScreen from "../components/BlueScreen";
import HeroTypingLoop from "../components/HeroTypingLoop";
import Icon, { type LargeIcon, type SmallIcon } from "../components/Icon";
import OsWindow from "../components/OsWindow";
import PixelArt from "../components/PixelArt";
import Player from "../components/Player";
import { gsap, ScrollTrigger } from "../lib/motion";
import { popUp } from "../lib/operator";
import { scrollToSection } from "../lib/scroll";
import { contacts } from "../lib/socialLinks";
import { savedWallpaper, saveWallpaper, WALLPAPERS, type Wallpaper } from "../lib/wallpaper";
import studio from "../assets/art/foto-studio.webp";
import name from "../assets/art/nama.webp";
import nameTall from "../assets/art/nama-hp.webp";
import "./hero.css";

const pinned = () => ScrollTrigger.getById("room-pin");
const WORDS = ["left", "middle", "right"] as const;

type Dialog = "tampilan" | "internet" | null;

/** A window that opens from an icon on the desktop. Escape closes it and gives focus back to the icon. */
function DesktopDialog({ title, icon, className, onClose, children }: { title: string; icon: SmallIcon; className: string; onClose: () => void; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, element = root.current;
    element?.querySelector<HTMLElement>("input:checked, a, button:not(.window-key)")?.focus({ preventScroll: true });
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") close.current(); };
    window.addEventListener("keydown", keydown);
    return () => { window.removeEventListener("keydown", keydown); if (element?.contains(document.activeElement) || document.activeElement === document.body) before?.focus({ preventScroll: true }); };
  }, []);
  return <div ref={root} role="dialog" aria-label={title} data-window-slot className={`hero-dialog ${className}`}><OsWindow title={title} icon={icon} active onClose={onClose}>{children}</OsWindow></div>;
}

/** The desktop behind the glass: a warnet computer that has just been unlocked, with the portrait and the name in the middle. */
export default function Hero({ ready = true }: { ready?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const entrance = useRef<gsap.core.Timeline | null>(null);
  const [wallpaper, setWallpaper] = useState(savedWallpaper);
  const [dialog, setDialog] = useState<Dialog>(null), [crashed, setCrashed] = useState(false);

  useLayoutEffect(() => {
    const section = root.current;
    if (!section) return;
    const media = gsap.matchMedia();
    media.add({ motion: "(prefers-reduced-motion: no-preference)", mouse: "(min-width: 1024px) and (hover: hover) and (pointer: fine)" }, ({ conditions }) => {
      if (!conditions?.motion) return;
      const pick = gsap.utils.selector(section), wide = document.documentElement.dataset.screen === "wide";
      const windows = pick(".hero-photo, .hero-note, .hero-player, .hero-ask"), login = pick<HTMLElement>("[data-billing-key=personal]")[0];
      /** From the taskbar to its place, in the few hard steps an old desktop needed. */
      const open = (target: string, at: number) => entrance.current!.fromTo(pick(target), { scale: .15, y: () => innerHeight * .4, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: .28, ease: "steps(6)", clearProps: "transform,opacity" }, at);
      const start = wide ? .75 : .1;
      entrance.current = gsap.timeline({ paused: true });
      // On a computer someone has to log in first: the lock screen presses its own first key.
      if (wide) entrance.current
        .call(() => { login?.setAttribute("data-held", ""); }, [], .38).call(() => { login?.removeAttribute("data-held"); }, [], .6)
        .fromTo(pick("[data-hero-icon]"), { opacity: 0 }, { opacity: 1, duration: .01, stagger: .045, clearProps: "opacity" }, start - .05);
      open(".hero-photo", start);
      entrance.current
        .fromTo(pick("[data-hero-rise]"), { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: .55, ease: "steps(11)", clearProps: "clipPath" }, start + .26)
        .fromTo(pick("[data-hero-title-line]"), { x: i => [-1, 0, 1][i] * innerWidth, y: i => (i === 1 ? -innerHeight : 0) }, { x: 0, y: 0, duration: .62, stagger: .08, ease: "power3.out", clearProps: "transform" }, start + .5);
      open(".hero-ask", start + 1.05); open(".hero-note", start + .9);
      if (wide) open(".hero-player", start + 1);

      // Leaving: the name opens like a pair of doors, then the windows go down into the taskbar one by one and leave the sea.
      const leave = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
        id: "hero-depth", trigger: section,
        // With the 3D room in front, the hero starts to move only once its pin lets go.
        start: () => pinned()?.end ?? "top top", end: () => { const pin = pinned(); return pin ? pin.end + section.offsetHeight : "bottom top"; },
        scrub: .3, invalidateOnRefresh: true,
      } });
      leave.fromTo(pick("[data-hero-word=left]"), { xPercent: 0 }, { xPercent: wide ? -96 : -34, duration: .5 }, 0)
        .fromTo(pick("[data-hero-word=right]"), { xPercent: 0 }, { xPercent: wide ? 96 : 34, duration: .5 }, 0)
        .fromTo(pick("[data-hero-word=middle]"), { yPercent: 0 }, { yPercent: wide ? 330 : 40, duration: .5 }, 0);
      if (!wide) return;
      windows.forEach((element, i) => {
        const from = .03 + i * .075, to = from + .24;
        // The bar stays where it is while the page moves up under it.
        leave.fromTo(element, { x: 0, y: 0, scale: 1 }, {
          x: () => innerHeight * .2 - element.offsetLeft - element.offsetWidth / 2, y: () => innerHeight * (1 + to) - element.offsetTop - element.offsetHeight / 2, scale: .06, duration: to - from, ease: "power1.in", immediateRender: false,
        }, from).fromTo(element, { autoAlpha: 1 }, { autoAlpha: 0, duration: .01, immediateRender: false }, to);
      });
      leave.to({}, { duration: .01 }, .99);
    }, section);
    return () => { media.revert(); entrance.current = null; };
  }, []);
  useLayoutEffect(() => { if (ready) entrance.current?.play(); }, [ready]);

  const choose = (next: Wallpaper) => {
    setWallpaper(next);
    saveWallpaper(next);
  };
  const icons: { name: string; icon: LargeIcon; open: () => void }[] = [
    { name: "Komputer Saya", icon: "computer", open: () => setDialog("tampilan") },
    { name: "Karya Saya", icon: "folder", open: () => scrollToSection("#projects") },
    { name: "Internet", icon: "globe", open: () => setDialog("internet") },
    { name: "Gimbot", icon: "game", open: () => scrollToSection("#technology-bands") },
    { name: "Jangan Dibuka", icon: "secret", open: () => setCrashed(true) },
  ];
  return (
    <section ref={root} id="home" data-hero data-hero-ready={ready} inert={!ready} aria-hidden={!ready} className="hero" data-wallpaper={wallpaper.id}>
      <div className="hero-wallpaper" data-hero-bg aria-hidden="true">
        {wallpaper.src && <PixelArt key={wallpaper.id} src={wallpaper.src} width={1366} height={768} cover={wallpaper.focus} eager />}
      </div>
      <div className="desktop">
        <div className="hero-photo" data-window-slot>
          <OsWindow title="reyhan.bmp - Paint" icon="picture" menu={["File", "Edit", "Lihat", "Gambar"]} active>
            <div className="sunken" data-hero-screen><div data-hero-rise data-hero-person>
              <PixelArt src={studio} width={640} height={688} eager levels={[9, 9, 8]} alt="Foto Reyhan Irza Alvano, berkacamata dan memakai kemeja hitam" />
            </div></div>
          </OsWindow>
        </div>

        <h1 data-hero-name className="hero-name">
          <span className="sr-only">Reyhan Irza Alvano</span>
          {WORDS.map((word, i) => (
            <span key={word} data-hero-word={word} aria-hidden="true"><span data-hero-title-line>
              <PixelArt className="hero-name-wide" src={name} width={1240} height={768} crop={[0, i * 256, 1240, 256]} eager shade={[18, 8, 58]} />
              <PixelArt className="hero-name-tall" src={nameTall} width={720} height={1200} crop={[0, i * 400, 720, 400]} eager shade={[18, 8, 58]} />
            </span></span>
          ))}
        </h1>

        <div className="hero-ask" data-window-slot>
          <OsWindow title="Reyhan" active>
            <div className="hero-ask-body">
              <Icon size={32} name="info" />
              <p>Mau lihat karyanya?</p>
              <button type="button" data-hero-action onClick={() => scrollToSection("#projects")} className="btn btn--main">Lihat karya</button>
              <button type="button" data-hero-action onClick={() => scrollToSection("#contact")} className="btn">Kontak</button>
            </div>
          </OsWindow>
        </div>

        <div className="hero-note" data-window-slot>
          <OsWindow title="Kenalan - Notepad" icon="notepad" menu={["File", "Edit", "Cari", "Bantuan"]}>
            <div className="sunken">
              <p>Student developer dari Lubuk Basung</p>
              <p data-hero-bio>Saya Reyhan. Mengolah rasa penasaran menjadi website yang bisa dipakai, dari ide pertama sampai detail interaksinya.</p>
              <p>
                <span aria-hidden="true">Lagi mendalami: <HeroTypingLoop ready={ready} /></span>
                <span className="sr-only">Lagi mendalami web, TypeScript, Tailwind, dan AI lewat proyek di waktu luang.</span>
              </p>
            </div>
          </OsWindow>
        </div>

        <div className="hero-billing"><Billing /></div>
        <div className="hero-player" data-window-slot><Player /></div>

        <ul className="desktop-icons" aria-label="Ikon di desktop">
          {icons.map(({ name: label, icon, open }) => <li key={label} data-hero-icon><button type="button" onClick={open}><Icon size={32} name={icon} /><span>{label}</span></button></li>)}
          <li className="desktop-bin" data-hero-icon><button type="button" onClick={() => popUp("Kosong. Yang gagal gw simpen buat bahan belajar.", "Tempat Sampah", "bin")}><Icon size={32} name="bin" /><span>Tempat Sampah</span></button></li>
        </ul>

        {dialog === "tampilan" && (
          <DesktopDialog title="Properti Tampilan" icon="brush" className="hero-display" onClose={() => setDialog(null)}>
            <div className="hero-monitor" aria-hidden="true"><i key={wallpaper.id}>{wallpaper.src && <PixelArt src={wallpaper.src} width={1366} height={768} cover={wallpaper.focus} eager />}</i></div>
            <fieldset><legend>Wallpaper</legend>
              {WALLPAPERS.map(paper => <label key={paper.id}><input type="radio" name="wallpaper" checked={paper.id === wallpaper.id} onChange={() => choose(paper)} /><Icon name="picture" /><span>{paper.name}</span></label>)}
            </fieldset>
            <button type="button" className="btn btn--main" onClick={() => setDialog(null)}>OK</button>
          </DesktopDialog>
        )}
        {dialog === "internet" && (
          <DesktopDialog title="Internet" icon="globe" className="hero-internet" onClose={() => setDialog(null)}>
            <ul className="sunken">
              {contacts.filter(({ id }) => id !== "email" && id !== "whatsapp").map(({ id, label, handle, href }) => (
                <li key={id}><a href={href} target="_blank" rel="noopener noreferrer"><Icon name={id as SmallIcon} /><b>{label}</b><span>{handle}</span></a></li>
              ))}
            </ul>
          </DesktopDialog>
        )}
      </div>
      {crashed && <BlueScreen onClose={() => setCrashed(false)} />}
    </section>
  );
}
