import { gsap, ScrollSmoother, ScrollTrigger } from "./motion";

let anchorFocus: HTMLElement | null = null;

export function focusWithoutScroll(target: HTMLElement | null) {
  anchorFocus = target;
  try { target?.focus({ preventScroll: true }); }
  finally { anchorFocus = null; }
}

export function shouldAutoScrollFocus(content: HTMLElement, event: Event) {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !content.contains(target) || target === anchorFocus) return false;
  const bounds = target.getBoundingClientRect();
  // The taskbar covers the foot of the screen.
  return bounds.top < 0 || bounds.bottom > innerHeight - (document.querySelector<HTMLElement>(".taskbar")?.offsetHeight ?? 0);
}

export function getPageScroll() {
  return ScrollSmoother.get()?.scrollTop() ?? window.scrollY;
}

/**
 * The height of the window once a phone's address bar has slid away. ScrollTrigger measures it, but ScrollSmoother makes it
 * count with the window of this moment: whatever has to end up at the foot of the screen would stop above it.
 */
export const tallWindow = () => document.documentElement.scrollHeight - ScrollTrigger.maxScroll(window);

const SCROLL_KEYS = new Set([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);

/** Winds the page to a scroll position, taking longer the further away it is. A visitor who scrolls meanwhile takes over. */
export function windTo(top: number, vars?: gsap.TweenVars) {
  const smoother = ScrollSmoother.get(), away = Math.abs(top - getPageScroll()) / innerHeight;
  if (!smoother) { window.scrollTo(0, top); return; }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { smoother.scrollTop(top); return; }
  const listening = new AbortController(), stop = () => listening.abort();
  const wind = gsap.to(smoother, {
    scrollTop: top, duration: Math.min(2.2, .9 + away * .25), ease: "power2.inOut", overwrite: true, onComplete: stop, onInterrupt: stop, ...vars,
  });
  const takeOver = (event: Event) => { if (!(event instanceof KeyboardEvent) || SCROLL_KEYS.has(event.key)) wind.kill(); };
  for (const type of ["wheel", "touchstart", "keydown"]) window.addEventListener(type, takeOver, { passive: true, signal: listening.signal });
}

export function syncScrollLock() {
  const smoother = ScrollSmoother.get();
  if (!smoother) return;
  const lock = document.body.style.overflow === "hidden";
  if (lock && !smoother.paused() && Math.abs(smoother.scrollTop() - window.scrollY) < 2) {
    smoother.scrollTop(window.scrollY);
  }
  smoother.paused(lock);
}

/** Every section fills the screen, so jumps land exactly on its top edge. */
export function scrollToSection(hash: string) {
  const target = document.getElementById(hash.replace(/^#/, ""));
  if (!target) return;
  if (location.hash !== hash) {
    history.pushState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  const previous = target.getAttribute("tabindex");
  target.setAttribute("tabindex", "-1");
  focusWithoutScroll(target);
  if (previous === null) target.removeAttribute("tabindex");
  else target.setAttribute("tabindex", previous);

  syncScrollLock();
  const smoother = ScrollSmoother.get();
  if (smoother) smoother.scrollTo(target, smoother.smooth() > 0, "top top");
  else window.scrollTo({ top: target.getBoundingClientRect().top + scrollY, behavior: "instant" });
}
