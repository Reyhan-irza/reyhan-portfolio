/** Small synthesised sounds. Nothing in here plays without a click, a tap or a key press. */
let context: AudioContext | undefined;
let hiss: AudioBuffer | undefined;

function output() {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return;
  context ??= new Context();
  if (context.state === "suspended") void context.resume().catch(() => {});
  return context;
}

function envelope(audio: AudioContext, volume: number, start: number, length: number) {
  const level = audio.createGain();
  level.gain.setValueAtTime(volume, start);
  level.gain.exponentialRampToValueAtTime(.0001, start + length);
  level.connect(audio.destination);
  return level;
}

interface Tone { from: number; to?: number; length: number; type?: OscillatorType; volume?: number; after?: number }
export function tone({ from, to = from, length, type = "square", volume = .04, after = 0 }: Tone) {
  const audio = output();
  if (!audio) return;
  const start = audio.currentTime + after, oscillator = audio.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  oscillator.connect(envelope(audio, volume, start, length));
  oscillator.start(start);
  oscillator.stop(start + length);
}

interface Noise { length: number; volume?: number; filter?: BiquadFilterType; at?: number; after?: number }
export function noise({ length, volume = .1, filter = "highpass", at = 1000, after = 0 }: Noise) {
  const audio = output();
  if (!audio) return;
  if (!hiss) {
    hiss = audio.createBuffer(1, audio.sampleRate * 1.5, audio.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const start = audio.currentTime + after, source = audio.createBufferSource(), shape = audio.createBiquadFilter();
  source.buffer = hiss;
  shape.type = filter;
  shape.frequency.value = at;
  source.connect(shape).connect(envelope(audio, volume, start, length));
  source.start(start);
  source.stop(start + length);
}

const ROWS = [697, 770, 852, 941], COLUMNS = [1209, 1336, 1477], KEYS = "123456789*0#";
/** The two tones a push-button phone plays for a key. */
export function dial(key: string, after = 0) {
  const index = KEYS.indexOf(key);
  if (index < 0) return;
  tone({ from: ROWS[Math.floor(index / 3)], length: .16, type: "sine", volume: .07, after });
  tone({ from: COLUMNS[index % 3], length: .16, type: "sine", volume: .07, after });
}

export type Drum = "kick" | "snare" | "tom" | "floor" | "hihat" | "ride" | "crash";
export function drum(name: Drum) {
  if (name === "kick") { tone({ from: 150, to: 42, length: .32, type: "sine", volume: .55 }); noise({ length: .02, volume: .12, filter: "lowpass", at: 2400 }); }
  if (name === "snare") { noise({ length: .2, volume: .28, at: 1400 }); tone({ from: 210, to: 130, length: .13, type: "triangle", volume: .26 }); }
  if (name === "tom") tone({ from: 128, to: 66, length: .42, type: "sine", volume: .48 });
  if (name === "floor") tone({ from: 92, to: 46, length: .55, type: "sine", volume: .55 });
  if (name === "hihat") noise({ length: .07, volume: .16, at: 7600 });
  if (name === "ride") { noise({ length: .55, volume: .07, at: 6400 }); tone({ from: 3150, length: .4, type: "triangle", volume: .025 }); }
  if (name === "crash") { noise({ length: 1.3, volume: .15, at: 4200 }); noise({ length: .4, volume: .1, filter: "bandpass", at: 6200 }); }
}

/** A plastic key or a cassette door. */
export function clunk() {
  noise({ length: .05, volume: .16, filter: "lowpass", at: 700 });
  tone({ from: 110, to: 70, length: .06, type: "triangle", volume: .12 });
}

/** Two passes of a dot-matrix head. */
export function printing() { for (let i = 0; i < 14; i++) noise({ length: .05, volume: .045, filter: "bandpass", at: i < 7 ? 2300 : 2900, after: i * .055 }); }
/** A pencil to and fro over paper. */
export function scribbling() { for (let i = 0; i < 9; i++) noise({ length: .05, volume: .05, filter: "bandpass", at: i % 2 ? 3400 : 2600, after: i * .055 }); }
/** A rubber stamp on a table. */
export function thump() { tone({ from: 130, to: 55, length: .12, type: "sine", volume: .5 }); noise({ length: .04, volume: .2, filter: "lowpass", at: 900 }); }
/** Paper along the perforation. */
export function tearing() { for (let i = 0; i < 9; i++) noise({ length: .06, volume: .07, at: 3000 + i * 260, after: i * .035 }); }
/** A dial tone, for as long as the handset is off the hook. */
export function dialTone() {
  const audio = output();
  if (!audio) return () => {};
  const oscillator = audio.createOscillator(), level = audio.createGain();
  oscillator.frequency.value = 425;
  level.gain.value = .035;
  oscillator.connect(level).connect(audio.destination);
  oscillator.start();
  return () => { level.gain.setTargetAtTime(0, audio.currentTime, .015); oscillator.stop(audio.currentTime + .1); };
}
