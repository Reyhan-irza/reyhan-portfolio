import { useSyncExternalStore } from "react";
import { gsap } from "./motion";

/** The background track. One player for the whole page, shown in the hero, in the tray and as the radio in the 3D room. */
export const TRACK = { file: "music.mp3", length: 23.6, bitrate: 128, rate: 44 };
const KEY = "reyhan_music_v1";

interface Music { playing: boolean; volume: number; muted: boolean; failed: boolean }
const savedVolume = () => { try { const { vol } = JSON.parse(localStorage.getItem(KEY) || "{}"); return typeof vol === "number" ? vol : .3; } catch { return .3; } };
let state: Music = { playing: false, volume: savedVolume(), muted: false, failed: false };
const listeners = new Set<() => void>();
const set = (next: Partial<Music>) => { state = { ...state, ...next }; listeners.forEach(listener => listener()); };
const listen = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useMusic = () => useSyncExternalStore(listen, () => state, () => state);

let audio: HTMLAudioElement | undefined, context: AudioContext | undefined, analyser: AnalyserNode | undefined, fade: gsap.core.Tween | undefined;
/** What the fades move; the volume of the element follows it. */
const level = { value: 0 };

function player() {
  if (audio) return audio;
  audio = new Audio(`${import.meta.env.BASE_URL}${TRACK.file}`);
  audio.loop = true;
  audio.volume = 0;
  audio.preload = "none";
  audio.muted = state.muted;
  audio.addEventListener("error", () => set({ failed: true, playing: false }), { once: true });
  return audio;
}
function fadeTo(value: number, duration: number, onComplete?: () => void) {
  const element = player();
  fade?.kill();
  fade = gsap.to(level, { value, duration, ease: "sine.inOut", onUpdate: () => { element.volume = gsap.utils.clamp(0, 1, level.value); }, onComplete });
}

/** Has to run inside the click or tap that asked for it: browsers refuse anything later. */
export function playMusic() {
  if (state.failed) return;
  const element = player();
  level.value = 0;
  element.volume = 0;
  element.play().then(() => { set({ playing: true }); fadeTo(state.volume, .9); }).catch(() => {});
  // Music that runs through the meter's graph is silent while the graph sleeps.
  void context?.resume().catch(() => {});
}
export function stopMusic(rewind = false) {
  if (!audio) return;
  const element = audio;
  set({ playing: false });
  fadeTo(0, .35, () => { element.pause(); if (rewind) element.currentTime = 0; });
}
export const toggleMusic = () => (state.playing ? stopMusic() : playMusic());
export function muteMusic() { const muted = !state.muted; player().muted = muted; set({ muted }); }
export function setVolume(volume: number) {
  set({ volume });
  try { localStorage.setItem(KEY, JSON.stringify({ vol: volume })); } catch { /* private mode: keep it for this visit only */ }
  if (state.playing) { fade?.kill(); level.value = volume; player().volume = volume; }
  if (volume > 0 && state.muted) muteMusic();
}
export const seekMusic = (seconds: number) => { player().currentTime = seconds; };
export const musicTime = () => audio?.currentTime ?? 0;

/** The real signal, for the bars of the player. Setting it up takes a moment: only once they show. */
export function musicMeter(): AnalyserNode | undefined {
  if (analyser || !audio || !state.playing) return analyser;
  if (context) { void context.resume().catch(() => {}); return undefined; }
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return undefined;
  const element = audio;
  try {
    const graph = context = new Context();
    // The element is only handed over once the graph runs, so a sleeping graph can never silence the music.
    graph.resume().then(() => {
      if (graph.state !== "running" || analyser) return;
      const meter = graph.createAnalyser();
      meter.fftSize = 128;
      meter.smoothingTimeConstant = .8;
      graph.createMediaElementSource(element).connect(meter);
      meter.connect(graph.destination);
      analyser = meter;
    }).catch(() => {});
  } catch { /* no meter, only music */ }
  return undefined;
}
/** The page is left: nothing keeps playing behind the login. */
export function leaveMusic() {
  fade?.kill();
  audio?.pause();
  void context?.close().catch(() => {});
  audio = context = analyser = undefined;
  set({ playing: false });
}
