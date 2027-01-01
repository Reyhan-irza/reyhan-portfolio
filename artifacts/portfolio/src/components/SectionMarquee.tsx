import { useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/motion";
import { pixel } from "../lib/pixel";

/** Copies in each half of the loop: one half has to be wider than its box, or the end of the strip shows. */
const COPIES = 3;

/** Running text the way the <marquee> tag did it: in little jumps, never a smooth glide. */
export default function SectionMarquee({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const track = root.firstElementChild as HTMLElement;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const place = { at: 0 }, half = track.offsetWidth / 2;
      const setX = gsap.quickSetter(track, "x", "px");
      const tween = gsap.to(place, { at: half, duration: half / pixel() / 26, repeat: -1, ease: "none", paused: true, onUpdate: () => { const step = pixel() * 2; setX(-Math.round(place.at / step) * step); } });
      const observer = new IntersectionObserver(([entry]) => tween.paused(!entry.isIntersecting));
      observer.observe(root);
      return () => { observer.disconnect(); tween.kill(); gsap.set(track, { clearProps: "transform" }); };
    });
    return () => media.revert();
  }, [text]);
  return <div ref={ref} className="section-marquee" aria-hidden="true"><div>{[0, 1].map(i =>
    <span key={i}>{Array.from({ length: COPIES }, (_, j) => <b key={j}>{text}<i>***</i></b>)}</span>
  )}</div></div>;
}
