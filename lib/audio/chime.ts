/**
 * Lydsignaler via Web Audio (ingen lydfiler). iOS krever at AudioContext
 * «låses opp» av en berøring – unlockAudio() kalles ved første trykk.
 */
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  return ctx;
}

export function unlockAudio() {
  const c = getCtx();
  if (c && c.state === "suspended") void c.resume();
}

function tone(freq: number, start: number, duration: number, gain = 0.25, type: OscillatorType = "sine") {
  const c = getCtx();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export type ChimeKind = "info" | "pace" | "weather" | "rental";

export function playChime(kind: ChimeKind) {
  unlockAudio();
  switch (kind) {
    case "weather": // tydelig alarm: tre doble støt
      for (let i = 0; i < 3; i++) {
        tone(880, i * 0.5, 0.18, 0.35, "square");
        tone(660, i * 0.5 + 0.2, 0.18, 0.35, "square");
      }
      break;
    case "pace":
    case "rental":
      tone(660, 0, 0.25);
      tone(880, 0.22, 0.35);
      break;
    default:
      tone(784, 0, 0.3);
      tone(1046, 0.18, 0.4, 0.2);
  }
}
