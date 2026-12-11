import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { Music, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { gsap } from "../lib/motion";

const STORAGE_KEY = "reyhan_music_v1";
const PANEL_BARS = 12;
const MINI_BARS = 3;
const REST = 0.08;

function readSaved(): { vol?: number; min?: boolean } {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}

export default function MusicController() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying]   = useState(false);
  const [volume, setVolume]     = useState(() => {
    const vol = readSaved().vol;
    return typeof vol === "number" ? vol : 0.3;
  });
  const [minimized, setMin]     = useState(() => readSaved().min !== false);
  const [muted, setMuted]       = useState(false);
  const [hasError, setHasError] = useState(false);
  const [ready, setReady]       = useState(false);

  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const playingRef = useRef(playing);
  playingRef.current = playing;

  // Output level the fades move; audio.volume follows it.
  const level = useRef({ v: 0 });
  const fadeRef = useRef<gsap.core.Tween | null>(null);

  // Web Audio graph, built on the first play so the visualizer reads the real signal.
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const audio = new Audio(`${import.meta.env.BASE_URL}music.mp3`);
    audio.loop    = true;
    audio.volume  = 0;
    audio.preload = "none";

    audio.addEventListener("canplaythrough", () => setReady(true), { once: true });
    audio.addEventListener("error", () => setHasError(true), { once: true });

    audioRef.current = audio;

    return () => {
      fadeRef.current?.kill();
      audio.pause();
      audio.src = "";
      void audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ vol: volume, min: minimized }));
    } catch {}
  }, [volume, minimized]);

  /** Route the element through an analyser, but only once the context actually runs,
   *  so a suspended context can never silence playback. */
  const connectAnalyser = (audio: HTMLAudioElement) => {
    if (audioCtxRef.current) {
      void audioCtxRef.current.resume().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    try {
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      ctx.resume().then(() => {
        if (ctx.state !== "running" || analyserRef.current) return;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.82;
        ctx.createMediaElementSource(audio).connect(analyser);
        analyser.connect(ctx.destination);
        analyserRef.current = analyser;
      }).catch(() => {});
    } catch {}
  };

  const fadeTo = (target: number, duration: number, onComplete?: () => void) => {
    const audio = audioRef.current;
    if (!audio) return;
    fadeRef.current?.kill();
    fadeRef.current = gsap.to(level.current, {
      v: target, duration, ease: "sine.inOut",
      onUpdate: () => { audio.volume = Math.min(1, Math.max(0, level.current.v)); },
      onComplete,
    });
  };

  const start = () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;
    if (!ready) audio.load();
    // Notify MusicSection to stop Spotify before background music plays
    window.dispatchEvent(new CustomEvent("bgmusic:play"));
    level.current.v = 0;
    audio.volume = 0;
    // play() stays synchronous inside the user gesture; the fade follows.
    audio.play().then(() => {
      setPlaying(true);
      fadeTo(volumeRef.current, 0.9);
    }).catch(() => {});
    connectAnalyser(audio);
  };

  const stop = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlaying(false);
    fadeTo(0, 0.35, () => audio.pause());
  };

  // Listen for music:play event (e.g. from intro animation)
  useEffect(() => {
    const handler = () => start();
    window.addEventListener("music:play", handler);
    return () => window.removeEventListener("music:play", handler);
  });

  // Listen for spotify:play — fade background music out so they don't clash
  useEffect(() => {
    const handler = () => { if (playingRef.current) stop(); };
    window.addEventListener("spotify:play", handler);
    return () => window.removeEventListener("spotify:play", handler);
  });

  const togglePlay = () => (playing ? stop() : start());

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !muted;
    audio.muted = next;
    setMuted(next);
  };

  const handleVolume = (v: number) => {
    const audio = audioRef.current;
    setVolume(v);
    if (!audio) return;
    if (playingRef.current) {
      fadeRef.current?.kill();
      level.current.v = v;
      audio.volume = v;
    }
    if (v > 0 && muted) { audio.muted = false; setMuted(false); }
  };

  // Panel open/close: a short lift from the dock, faster on the way out.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.killTweensOf(panel);
    if (reduced) {
      gsap.set(panel, { autoAlpha: minimized ? 0 : 1, y: 0 });
      return;
    }
    if (minimized) {
      gsap.to(panel, { autoAlpha: 0, y: 8, duration: 0.2, ease: "power2.in" });
    } else {
      gsap.fromTo(panel, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.42, ease: "power3.out" });
    }
  }, [minimized]);

  // Visualizer: bars follow the analyser's frequency bands; they settle when paused.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bars = Array.from(root.querySelectorAll<HTMLElement>("[data-music-bar]"));
    const setters = bars.map(bar => gsap.quickTo(bar, "scaleY", { duration: 0.14, ease: "power2.out" }));

    if (!playing || reduced) {
      bars.forEach((bar, i) => {
        const resting = playing ? 0.35 + ((i * 37) % 5) / 10 : REST;
        gsap.to(bar, { scaleY: resting, duration: reduced ? 0 : 0.5, ease: "power3.out", overwrite: true });
      });
      return;
    }

    let data: Uint8Array<ArrayBuffer> | null = null;
    const tick = () => {
      const analyser = analyserRef.current;
      if (!analyser) return;
      if (!data) data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const usable = Math.floor(data.length * 0.7);
      bars.forEach((bar, i) => {
        const group = bar.dataset.musicBar === "mini" ? MINI_BARS : PANEL_BARS;
        const index = Number(bar.dataset.index);
        // Log-spaced bands so bass, mids and highs each get room.
        const from = Math.floor(usable * Math.pow(index / group, 1.6));
        const to = Math.max(from + 1, Math.floor(usable * Math.pow((index + 1) / group, 1.6)));
        let sum = 0;
        for (let k = from; k < to; k++) sum += data![k];
        const value = sum / (to - from) / 255;
        setters[i](Math.max(REST, Math.min(1, value * 1.15)));
      });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [playing, minimized]);

  if (hasError) return null;

  const status = playing ? "Diputar" : "Dijeda";

  return (
    <div ref={rootRef} className="portfolio-music-controller music-dock fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-[80] flex flex-col items-start gap-2">
      <div
        ref={panelRef}
        className="music-panel"
        aria-hidden={minimized}
        inert={minimized}
        style={{ visibility: "hidden", opacity: 0 }}
      >
        <div className="music-panel-head">
          <p className="music-panel-title">Background music</p>
          <p className="music-panel-status" data-playing={playing}>{status}</p>
        </div>

        <div className="music-meter" aria-hidden="true">
          {Array.from({ length: PANEL_BARS }, (_, i) => (
            <span key={i} data-music-bar="panel" data-index={i} className="music-visualizer-bar" />
          ))}
        </div>

        <div className="music-controls">
          <button type="button" onClick={togglePlay} className="music-button music-button--primary" aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={toggleMute} className="music-button" aria-label={muted ? "Unmute" : "Mute"}>
            {muted ? <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> : <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          <input
            type="range"
            min={0} max={1} step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolume(Number(e.target.value))}
            className="music-volume"
            aria-label="Volume"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setMin((p) => !p)}
        className="music-toggle"
        data-playing={playing}
        aria-label={minimized ? "Open music player" : "Minimize music player"}
        aria-expanded={!minimized}
      >
        {minimized && !playing ? (
          <Music className="h-4 w-4" aria-hidden="true" />
        ) : minimized ? (
          <span className="music-mini-meter" aria-hidden="true">
            {Array.from({ length: MINI_BARS }, (_, i) => (
              <span key={i} data-music-bar="mini" data-index={i} className="music-visualizer-bar" />
            ))}
          </span>
        ) : (
          <X className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
