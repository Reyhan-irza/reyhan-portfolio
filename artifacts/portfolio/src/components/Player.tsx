import { useEffect, useRef } from "react";
import { muteMusic, musicMeter, musicTime, seekMusic, setVolume, stopMusic, toggleMusic, TRACK, useMusic } from "../lib/music";
import { drawOn } from "../lib/pixel";
import "./player.css";

const BARS = 19, ROWS = 16;
const stamp = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(Math.floor(seconds) % 60).padStart(2, "0")}`;

/** The music player everyone had, with the site's own track in it. */
export default function Player({ onClose }: { onClose?: () => void }) {
  const { playing, volume, muted, failed } = useMusic();
  const screen = useRef<HTMLCanvasElement>(null), time = useRef<HTMLElement>(null), seek = useRef<HTMLInputElement>(null);

  // The bars show the real signal, twenty times a second like the original, and only while someone can see them.
  useEffect(() => {
    const canvas = screen.current, context = canvas && drawOn(canvas);
    if (!canvas || !context) return;
    const peaks = new Float32Array(BARS);
    let frame = 0, count = 0, visible = false, bins = new Uint8Array(0);
    const draw = (levels?: Uint8Array) => {
      context.fillStyle = "#000"; context.fillRect(0, 0, canvas.width, ROWS);
      for (let bar = 0; bar < BARS; bar++) {
        const bin = levels ? levels[Math.min(levels.length - 1, Math.round(1.5 * 1.21 ** bar))] : 0, height = Math.round((bin / 255) ** 1.35 * ROWS);
        for (let row = 0; row < height; row++) { context.fillStyle = `hsl(${110 - row * 7.4} 90% ${42 + row}%)`; context.fillRect(bar * 4, ROWS - 1 - row, 3, 1); }
        peaks[bar] = Math.max(height, peaks[bar] - .45);
        if (peaks[bar] >= 1) { context.fillStyle = "#a8a8b8"; context.fillRect(bar * 4, ROWS - Math.round(peaks[bar]), 3, 1); }
      }
    };
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (count++ % 3) return;
      const now = musicTime(), meter = musicMeter();
      if (time.current) time.current.textContent = stamp(now);
      if (seek.current && document.activeElement !== seek.current) seek.current.value = String(now);
      if (meter) { if (bins.length !== meter.frequencyBinCount) bins = new Uint8Array(meter.frequencyBinCount); meter.getByteFrequencyData(bins); }
      draw(meter ? bins : undefined);
    };
    const run = () => { cancelAnimationFrame(frame); if (playing && visible) tick(); else draw(); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    observer.observe(canvas);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [playing]);

  if (failed) return null;
  return (
    <div className="player" role="group" aria-label="Pemutar musik" data-playing={playing || undefined}>
      <div className="player-bar"><i /><b>VIERLAMP</b><i />{onClose && <button type="button" aria-label="Tutup pemutar musik" onClick={onClose}>×</button>}</div>
      <div className="player-screen">
        <p className="player-time"><i data-state={playing ? "play" : "stop"} aria-hidden="true" /><b ref={time}>00:00</b></p>
        <canvas ref={screen} width={BARS * 4} height={ROWS} aria-hidden="true" />
        <p className="player-title">{TRACK.file}</p>
        <p className="player-facts"><b>{TRACK.bitrate}</b> kbps <b>{TRACK.rate}</b> kHz</p>
      </div>
      <input ref={seek} className="player-seek" type="range" min={0} max={TRACK.length} step={.1} defaultValue={0} aria-label="Posisi lagu" onChange={event => seekMusic(Number(event.target.value))} />
      <div className="player-keys">
        <button type="button" data-key={playing ? "pause" : "play"} aria-label={playing ? "Jeda musik" : "Putar musik"} onClick={toggleMusic} />
        <button type="button" data-key="stop" aria-label="Stop musik" onClick={() => stopMusic(true)} />
        <button type="button" data-key="mute" aria-pressed={muted} aria-label={muted ? "Bunyikan lagi" : "Bisukan"} onClick={muteMusic} />
        <input className="player-volume" type="range" min={0} max={1} step={.05} value={muted ? 0 : volume} aria-label="Volume" onChange={event => setVolume(Number(event.target.value))} />
      </div>
    </div>
  );
}
