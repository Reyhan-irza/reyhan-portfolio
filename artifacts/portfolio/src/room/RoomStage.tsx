import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { filmRunning, onFilmRest } from "../lib/film";
import { gsap, ScrollSmoother } from "../lib/motion";
import { toggleMusic, useMusic } from "../lib/music";
import { pixel } from "../lib/pixel";
import { scrollToSection, windTo } from "../lib/scroll";
import { savedWallpaper } from "../lib/wallpaper";
import RoomPicture, { Ident } from "./RoomPicture";
import type { Room, RoomItem } from "./scene";
import "./room.css";

const VERBS: Record<RoomItem, string> = {
  fan: "Setel kipas", lamp: "Pencet lampu", game: "Main game", tv: "Ganti channel", tapes: "Lihat kaset", radio: "Setel radio", photo: "Lihat foto", phone: "Angkat telepon",
};
const DESTINATIONS: Partial<Record<RoomItem, string>> = { tapes: "#projects", photo: "#about", phone: "#contact" };
const flight = gsap.parseEase("power1.inOut");
/** Where on the pinned scroll the camera touches the glass. */
const ARRIVAL = .8;
/** Pinned scroll length, in viewport heights. */
const LENGTH = 1.8;

interface RoomStageProps {
  live: boolean;
  /** The intro is over: the room may be used. */
  open: boolean;
  /** The camera goes through the glass, or back out of it. */
  onCross: (inside: boolean) => void;
  onGiveUp: () => void;
  children: ReactNode;
}

/**
 * The 90s living room in front of the hero. The stage pins while the reader scrolls the
 * camera into the TV, then the glass dissolves into the page itself, already in place behind it.
 */
export default function RoomStage({ live, open, onCross, onGiveUp, children }: RoomStageProps) {
  const stage = useRef<HTMLDivElement>(null), layer = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<Room | null>(null), progress = useRef(0);
  const [hovered, setHovered] = useState<RoomItem | null>(null), [playing, setPlaying] = useState(false);
  const callbacks = useRef({ onCross, onGiveUp });
  callbacks.current = { onCross, onGiveUp };
  const openRef = useRef(open);
  openRef.current = open;
  const music = useMusic().playing, musicRef = useRef(music);
  musicRef.current = music;

  useLayoutEffect(() => {
    const root = stage.current, view = layer.current;
    if (!live || !root || !view) return;
    let inside = false;
    const verbs = view.querySelector(".room-verbs");
    const apply = (value: number) => {
      progress.current = value;
      if (value >= ARRIVAL !== inside) { inside = !inside; callbacks.current.onCross(inside); }
      room.current?.setProgress(flight(Math.min(1, value / ARRIVAL)));
      gsap.set(verbs, { autoAlpha: value > .03 ? 0 : 1 });
      gsap.set(view, { autoAlpha: gsap.utils.clamp(0, 1, 1 - (value - ARRIVAL) / .13) });
      if (value >= 1) room.current?.stop(); else if (openRef.current) room.current?.start();
    };
    const context = gsap.context(() => {
      gsap.to({ value: 0 }, {
        value: 1, ease: "none",
        scrollTrigger: {
          id: "room-pin", trigger: root, start: "top top", end: () => `+=${innerHeight * LENGTH}`, pin: true, scrub: true, refreshPriority: 10,
          invalidateOnRefresh: true, onUpdate: self => apply(self.progress), onRefresh: self => apply(self.progress),
        },
      });
    }, root);
    return () => {
      context.revert();
      gsap.set([view, verbs], { clearProps: "all" });
      window.dispatchEvent(new Event("portfolio:lines-changed"));
    };
  }, [live]);

  // three.js arrives on its own, after the page is up, and builds the room once the intro's film rests.
  // The picture stands in until then.
  useEffect(() => {
    const element = canvas.current, view = layer.current;
    if (!live || !element || !view) return;
    let disposed = false, resize: ResizeObserver | undefined, stopWaiting = () => {};
    const filmRests = new Promise<void>(resolve => { if (filmRunning()) stopWaiting = onFilmRest(resolve); else resolve(); });
    const giveUp = () => {
      if (disposed) return;
      const smoother = ScrollSmoother.get();
      if (progress.current < 1) smoother?.scrollTop(0);
      callbacks.current.onGiveUp();
    };
    const lost = (event: Event) => { event.preventDefault(); if (!disposed) console.warn("Room lost its graphics context."); giveUp(); };
    const handoff = () => { if (progress.current < 1) room.current?.start(); };
    const visibility = () => { if (document.hidden) room.current?.stop(); else if (openRef.current && progress.current < 1) room.current?.start(); };
    const timer = window.setTimeout(async () => {
      try {
        const { createRoom } = await import("./scene");
        await filmRests;
        if (disposed) return;
        const created = createRoom(element, {
          desktop: savedWallpaper().src, onHover: setHovered, onPlaying: setPlaying, onTooSlow: giveUp,
          onItem: item => {
            if (item === "radio") toggleMusic();
            const target = DESTINATIONS[item];
            if (target) window.setTimeout(() => { if (!disposed) scrollToSection(target); }, item === "phone" ? 850 : 520);
          },
        });
        await created.ready;
        if (disposed) { created.dispose(); return; }
        room.current = created;
        const fit = () => created.resize(view.clientWidth, view.clientHeight, pixel());
        fit();
        created.power(true);
        created.setMusic(musicRef.current);
        created.setProgress(flight(Math.min(1, progress.current / ARRIVAL)));
        created.render();
        resize = new ResizeObserver(() => { fit(); created.render(); });
        resize.observe(view);
        gsap.to(element, { opacity: 1, duration: .35, ease: "none" });
        if (openRef.current && progress.current < 1) created.start();
      } catch (error) {
        console.warn("Room fell back to the still picture.", error);
        giveUp();
      }
    }, 250);
    element.addEventListener("webglcontextlost", lost);
    window.addEventListener("portfolio:intro-handoff", handoff);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true; clearTimeout(timer); stopWaiting(); resize?.disconnect();
      element.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("portfolio:intro-handoff", handoff);
      document.removeEventListener("visibilitychange", visibility);
      room.current?.dispose(); room.current = null;
    };
  }, [live]);

  useEffect(() => { if (open && progress.current < 1) room.current?.start(); }, [open]);
  useEffect(() => { room.current?.setMusic(music); }, [music]);
  useEffect(() => {
    if (!playing) return;
    const stop = (event: KeyboardEvent) => { if (event.key === "Escape") room.current?.stopGame(); };
    window.addEventListener("keydown", stop);
    return () => window.removeEventListener("keydown", stop);
  }, [playing]);

  if (!live) return <div ref={stage} className="room-stage">{children}</div>;
  const at = (event: React.PointerEvent | React.MouseEvent) => {
    const bounds = layer.current!.getBoundingClientRect();
    return [(event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height] as const;
  };
  return (
    <div ref={stage} className="room-stage" data-live>
      {children}
      <div ref={layer} className="room-layer" data-hover={hovered ?? undefined}
        onPointerMove={event => room.current?.move(...at(event))} onPointerLeave={() => room.current?.leave()}>
        <div aria-hidden="true"><RoomPicture><Ident part="ident" /><Ident part="full" /></RoomPicture></div>
        <canvas ref={canvas} aria-hidden="true" onClick={event => room.current?.click(...at(event))} />
        <div className="room-verbs">
          <p>{playing ? "Gerakkan mouse buat main. Esc buat berhenti." : hovered ? VERBS[hovered] : "Klik barang-barang di ruangan ini."}</p>
          <ul aria-label="Barang di ruangan">
            {(Object.keys(VERBS) as RoomItem[]).map(item => <li key={item}><button type="button" data-now={item === hovered || undefined} onClick={() => room.current?.use(item)}>{VERBS[item]}</button></li>)}
          </ul>
          {playing
            ? <button type="button" className="room-enter" onClick={() => room.current?.stopGame()}>Berhenti main</button>
            : <button type="button" className="room-enter" onClick={() => windTo(innerHeight * LENGTH, { duration: 2.6, ease: "power1.inOut" })}>Masuk ke TV</button>}
        </div>
      </div>
    </div>
  );
}
