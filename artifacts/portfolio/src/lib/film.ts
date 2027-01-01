/** The intro's film is playing: it hides the page, and heavy work behind it would make it stutter. */
export const filmRunning = () => document.querySelector("#rv-intro[data-phase=play]") !== null;

const waiting: (() => void)[] = [];
let listening: (() => void) | undefined;
/** Does a piece of work now, or, when the film hides its result, as soon as that rests: a few pieces per frame. */
export function behindFilm(work: () => void) {
  if (!filmRunning()) { work(); return; }
  waiting.push(work);
  listening ??= onFilmRest(() => { listening?.(); listening = undefined; workOff(); });
}
function workOff() {
  const start = performance.now();
  while (waiting.length && performance.now() - start < 12) waiting.shift()!();
  if (waiting.length) requestAnimationFrame(workOff);
}

/** Calls back when the film comes to rest, waiting for the visitor, and when it is over. Returns how to stop listening. */
export function onFilmRest(callback: () => void) {
  const look = () => { if (!filmRunning()) callback(); };
  window.addEventListener("portfolio:intro-rest", look);
  window.addEventListener("portfolio:scroll-lock", look);
  return () => {
    window.removeEventListener("portfolio:intro-rest", look);
    window.removeEventListener("portfolio:scroll-lock", look);
  };
}
