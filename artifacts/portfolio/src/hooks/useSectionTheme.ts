import { useLayoutEffect } from "react";
import { sections } from "../content/sections";
import { gsap, ScrollTrigger } from "../lib/motion";
import { getPageScroll } from "../lib/scroll";

/** Marks the colour blocks and tints the page behind them, so an overscroll never shows a wrong colour. */
export function useSectionTheme() {
  useLayoutEffect(() => {
    const blocks = [...sections.map(({ id }) => document.getElementById(id)), document.querySelector<HTMLElement>(".portfolio-closing-footer")]
      .filter((block): block is HTMLElement => block !== null);
    blocks.forEach(block => { block.dataset.sectionTheme = ""; });
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      let tops: number[] = [], current: HTMLElement | undefined;
      const colours = new Map<HTMLElement, [ink: string, canvas: string]>();
      const update = () => {
        const middle = getPageScroll() + innerHeight / 2, active = blocks[tops.findLastIndex(top => top <= middle)];
        if (!active || active === current) return;
        current = active;
        // Every section paints its own colour, so this only shows past the ends of the page: one write, no fade.
        [document.body.style.color, document.body.style.backgroundColor] = colours.get(active)!;
      };
      const measure = () => {
        const offset = getPageScroll();
        tops = blocks.map(block => block.getBoundingClientRect().top + offset);
        blocks.forEach(block => { const css = getComputedStyle(block); colours.set(block, [css.getPropertyValue("--ink-primary").trim(), css.getPropertyValue("--canvas").trim()]); });
        update();
      };
      // The first measurement of the page calls this one too.
      const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: update });
      ScrollTrigger.addEventListener("refresh", measure);
      return () => { trigger.kill(); ScrollTrigger.removeEventListener("refresh", measure); };
    });
    return () => { media.revert(); blocks.forEach(block => { delete block.dataset.sectionTheme; }); };
  }, []);
}
