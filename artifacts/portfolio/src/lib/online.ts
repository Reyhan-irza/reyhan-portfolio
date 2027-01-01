/** How long this visitor has been online, for every clock on the page. */
export const online = () => Math.floor(performance.now() / 1000);
/** 231 becomes 00:03:51, or 000:03:51 when the hours get three digits. */
export const clock = (seconds: number, digits = 2) => [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((part, i) => String(part).padStart(i ? 2 : digits, "0")).join(":");

const ticks = new Set<() => void>();
let timer = 0;
/** Calls back now and every second after that. Returns how to stop. */
export function everySecond(tick: () => void) {
  ticks.add(tick);
  tick();
  timer ||= window.setInterval(() => ticks.forEach(run => run()), 1000);
  return () => { ticks.delete(tick); if (!ticks.size) { clearInterval(timer); timer = 0; } };
}
