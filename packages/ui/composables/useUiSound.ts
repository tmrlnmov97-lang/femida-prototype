// Small synthesised UI sounds — a 1:1 port of the AI Composer reference's useSound (20.12.2026): no audio files.
// The browser keeps it silent until the visitor has clicked or pressed a key somewhere on the page.
import { onMounted, onBeforeUnmount } from 'vue';

type Engine = { ctx: AudioContext; noise: AudioBuffer };
const KEY = '__uiSoundEngine';
const engine = () => (globalThis as unknown as Record<string, Engine | undefined>)[KEY] ?? null;
function unlockAudio() {
  const g = globalThis as unknown as Record<string, Engine | undefined>;
  const e = g[KEY];
  if (e) { if (e.ctx.state === 'suspended') void e.ctx.resume(); return; }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  g[KEY] = { ctx, noise };
}

type NoteOpts = { at?: number; dur?: number; gain?: number; type?: OscillatorType; glide?: number; bell?: number };
export type UiSound = {
  /** a soft glassy note: a sine with a faint bell partial above it */
  note: (freq: number, o?: NoteOpts) => void;
  /** air moving: filtered noise swept from one pitch to another */
  whoosh: (from: number, to: number, o?: { at?: number; dur?: number; gain?: number }) => void;
  /** a tiny dry click */
  tick: (o?: { at?: number; freq?: number; gain?: number }) => void;
};

export function useUiSound(enabled = true, volume = 0.8): UiSound {
  onMounted(() => {
    if (!enabled) return;
    window.addEventListener('pointerdown', unlockAudio, true);
    window.addEventListener('keydown', unlockAudio, true);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('pointerdown', unlockAudio, true);
    window.removeEventListener('keydown', unlockAudio, true);
  });
  const vol = Math.max(0, Math.min(1, volume));
  const live = () => { const e = engine(); return e && enabled && vol > 0 && e.ctx.state === 'running' ? e : null; };
  const env = (ctx: AudioContext, t: number, peak: number, attack: number, dur: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return g;
  };
  return {
    note(freq, o = {}) {
      const e = live(); if (!e) return;
      const { ctx } = e;
      const t = ctx.currentTime + 0.01 + (o.at ?? 0), dur = o.dur ?? 0.3, peak = (o.gain ?? 0.14) * vol;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; lp.connect(ctx.destination);
      const g = env(ctx, t, peak, 0.006, dur); g.connect(lp);
      const a = ctx.createOscillator(); a.type = o.type ?? 'sine'; a.frequency.setValueAtTime(freq, t);
      if (o.glide) a.frequency.exponentialRampToValueAtTime(o.glide, t + dur * 0.6);
      a.connect(g); a.start(t); a.stop(t + dur + 0.05);
      const bell = o.bell ?? 0.25;
      if (bell > 0) {
        const g2 = env(ctx, t, peak * bell, 0.003, dur * 0.4); g2.connect(lp);
        const b = ctx.createOscillator(); b.frequency.setValueAtTime(freq * 2.76, t);
        if (o.glide) b.frequency.exponentialRampToValueAtTime(o.glide * 2.76, t + dur * 0.6);
        b.connect(g2); b.start(t); b.stop(t + dur * 0.4 + 0.05);
      }
    },
    whoosh(from, to, o = {}) {
      const e = live(); if (!e) return;
      const { ctx, noise } = e;
      const t = ctx.currentTime + 0.01 + (o.at ?? 0), dur = Math.min(0.95, o.dur ?? 0.4);
      const src = ctx.createBufferSource(); src.buffer = noise;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
      const g = ctx.createGain(); const peak = (o.gain ?? 0.08) * vol;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t, Math.random() * 0.3); src.stop(t + dur + 0.05);
    },
    tick(o = {}) {
      const e = live(); if (!e) return;
      const { ctx, noise } = e;
      const t = ctx.currentTime + 0.005 + (o.at ?? 0);
      const src = ctx.createBufferSource(); src.buffer = noise;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = o.freq ?? 3200; bp.Q.value = 4;
      const g = env(ctx, t, (o.gain ?? 0.09) * vol, 0.001, 0.03);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t, Math.random() * 0.5); src.stop(t + 0.05);
    },
  };
}
