<script setup lang="ts">
// The assistant's orb — a 1:1 Vue port of the AI Composer reference (20.12.2026, user: «как на референсе»):
// a small glass sphere with clouds of coloured light swirling inside, magnified toward the rim, a caustic pooling at the
// bottom, a Fresnel rim with a faint oil-film sheen, a window reflection up-left, a soft glint low-right and a contact
// shadow. While it works (busy) the swirl quickens and the core breathes. Drawn a pixel at a time on a canvas, only
// while on screen; static with reduced motion.
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';

const props = withDefaults(defineProps<{ busy?: boolean; size?: number }>(), { busy: false, size: 22 });
const cv = ref<HTMLCanvasElement>();
const wrap = ref<HTMLSpanElement>();

// a tileable cloud texture, made once and shared by every orb on the page
const NT = 128;
let NOISE: Float32Array | null = (globalThis as any).__fdOrbNoise ?? null;
function noiseTex() {
  if (NOISE) return NOISE;
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const out = new Float32Array(NT * NT);
  let amp = 1;
  for (const per of [4, 8, 16, 32, 64]) {
    const lat = new Float32Array(per * per).map(() => rnd());
    for (let y = 0; y < NT; y++)
      for (let x = 0; x < NT; x++) {
        const fx = (x / NT) * per, fy = (y / NT) * per, ix = Math.floor(fx), iy = Math.floor(fy);
        let tx = fx - ix, ty = fy - iy;
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const a = lat[iy * per + ix], b = lat[iy * per + ((ix + 1) % per)], c = lat[((iy + 1) % per) * per + ix], d = lat[((iy + 1) % per) * per + ((ix + 1) % per)];
        out[y * NT + x] += (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty) * amp;
      }
    amp *= 0.52;
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  NOISE = out; (globalThis as any).__fdOrbNoise = out;
  return out;
}
const samp = (T: Float32Array, u: number, v: number) => {
  const fu = Math.floor(u), fv = Math.floor(v), tu = u - fu, tv = v - fv;
  const x0 = ((fu % NT) + NT) % NT, y0 = ((fv % NT) + NT) % NT, x1 = (x0 + 1) % NT, y1 = (y0 + 1) % NT;
  const a = T[y0 * NT + x0], b = T[y0 * NT + x1], c = T[y1 * NT + x0], d = T[y1 * NT + x1];
  return a + (b - a) * tu + (c - a) * tv + (a - b - c + d) * tu * tv;
};

let raf = 0; let io: IntersectionObserver | null = null; let seen = false;
let reduce = false;
let busyNow = props.busy;
watch(() => props.busy, (b) => { busyNow = b; });

function run() {
  cancelAnimationFrame(raf);
  const el = cv.value; if (!el) return;
  const ctx = el.getContext('2d'); if (!ctx) return;
  const T = noiseTex();
  // supersampled ×2 over the screen's pixels: the thin filaments are a pixel wide, so at 1× they alias into grain;
  // drawn at 2× and scaled down by the browser they come out smooth (user 20.12: «качество шара низкое»)
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.min(240, Math.max(32, Math.round(props.size * dpr * 2)));
  el.width = W; el.height = W;
  const img = ctx.createImageData(W, W); const px = img.data;
  let t = Math.random() * 40, speed = busyNow ? 1 : 0.35, glow = busyNow ? 1 : 0, last = performance.now();
  let drawn = 0;
  const frame = (now: number) => {
    // at rest the swirl is slow — 30 fps is enough and halves the work; full 60 while it works
    if (!busyNow && glow < 0.02 && now - drawn < 31 && drawn) { raf = requestAnimationFrame(frame); return; }
    drawn = now;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const b = busyNow;
    speed += ((b ? 1 : 0.35) - speed) * Math.min(1, dt * 3);
    glow += ((b ? 1 : 0) - glow) * Math.min(1, dt * 3);
    if (!reduce) t += dt * speed;
    const breathe = 0.5 + 0.5 * Math.sin(now / 520);
    const rot = t * 0.9, cr = Math.cos(rot), sr = Math.sin(rot);
    for (let j = 0; j < W; j++) {
      const y = ((j + 0.5) / W) * 2 - 1;
      for (let i = 0; i < W; i++) {
        const x = ((i + 0.5) / W) * 2 - 1, r2 = x * x + y * y, o = (j * W + i) * 4, r = Math.sqrt(r2);
        const edge = (1 - r) * W * 0.5 + 0.5; // antialiased silhouette
        if (edge <= 0) { px[o + 3] = 0; continue; }
        const z = Math.sqrt(Math.max(0, 1 - r2));
        // what's behind the glass, bent: magnified toward the rim, swirling faster near the middle
        const k = 1 / (0.42 + 0.58 * z), sw = (1 - r) * 1.6, cs = Math.cos(sw), ss = Math.sin(sw);
        let qx = x * k, qy = y * k;
        const ax = qx * cs - qy * ss, ay = qx * ss + qy * cs;
        qx = ax * cr - ay * sr; qy = ax * sr + ay * cr;
        const u = qx * 34 + 64, v = qy * 34 + 64;
        // domain-warped clouds
        const w1 = samp(T, u * 0.55 + t * 9, v * 0.55 + 17), w2 = samp(T, u * 0.55 + 41, v * 0.55 - t * 7);
        const n = samp(T, u + (w1 - 0.5) * 52 + t * 5, v + (w2 - 0.5) * 52);
        // thin bright filaments where the clouds fold (ridged), over a dim haze deeper inside
        const ridge = 1 - Math.abs(2 * n - 1);
        const wisp = Math.pow(ridge, 5) * 1.7 + Math.pow(ridge, 14) * 1.4;
        const haze = Math.max(0, Math.min(1, (samp(T, x * 20 + 30 - t * 4, y * 20 + 90 + t * 3) - 0.3) * 1.7));
        // three inks round a slowly turning wheel — our brand blue #2E61D2 (user 20.12.2026: «прям наш синий»). The values
        // are pre-tone-mapping: after the filmic roll-off below, a bright filament lands on #2E61D2 (46,97,210); the other
        // two inks are a touch lighter / deeper of the same blue, just so the swirl has depth. Only the glass glint is white.
        const h = samp(T, u * 0.35 + 70 + t * 2, v * 0.35 + 10) * 2.2 + t * 0.08;
        const k1 = Math.max(0, Math.cos(h * 2.4)) ** 2, k2 = Math.max(0, Math.cos(h * 2.4 - 2.094)) ** 2, k3 = Math.max(0, Math.cos(h * 2.4 + 2.094)) ** 2;
        const ks = k1 + k2 + k3 + 1e-4;
        const wr = (k1 * 0.07 + k2 * 0.1 + k3 * 0.05) / ks, wg = (k1 * 0.22 + k2 * 0.28 + k3 * 0.17) / ks, wb = (k1 * 1 + k2 * 1 + k3 * 0.9) / ks;
        // tiny sparks drifting in the depth
        const st = samp(T, x * 70 + 13 + t * 6, y * 70 + 57);
        const spark = st > 0.8 ? Math.pow((st - 0.8) * 5, 3) * (0.6 + 0.4 * Math.sin(now / 300 + st * 40)) : 0;
        // thicker glass at the middle holds more light; the inside is a deep ink
        const body = 0.35 + 0.75 * z;
        let R = (0.008 + haze * 0.03 + wisp * wr * 1.15) * body + spark * 0.3;
        let G = (0.018 + haze * 0.08 + wisp * wg * 1.15) * body + spark * 0.55;
        let B = (0.07 + haze * 0.3 + wisp * wb * 1.15) * body + spark;
        // a caustic: light focused through the sphere onto its lower inside
        const cx = x - 0.1, cy = y - 0.55;
        const caus = Math.exp(-(cx * cx * 7 + cy * cy * 16)) * (0.3 + 0.22 * glow * breathe);
        R += caus * 0.12; G += caus * 0.28; B += caus * 1.0;
        // the core breathes while it works
        const core = Math.exp(-r2 * 4.2) * (0.05 + glow * (0.12 + 0.16 * breathe));
        R += core * 0.12; G += core * 0.28; B += core * 1.0;
        // a dark band just inside the rim gives the glass its thickness
        const band = Math.max(0, Math.min(1, (r - 0.8) / 0.12)) * Math.max(0, Math.min(1, (0.985 - r) / 0.04));
        R *= 1 - band * 0.35; G *= 1 - band * 0.35; B *= 1 - band * 0.3;
        // Fresnel rim, with a faint oil-film shift of hue round it
        const fr = Math.pow(1 - z, 3.2), ang = Math.atan2(y, x);
        R += fr * (0.16 + 0.04 * Math.sin(ang * 2 + 0.5)); G += fr * (0.34 + 0.06 * Math.sin(ang * 2 + 2.6)); B += fr * (1 + 0.1 * Math.sin(ang * 2 + 4.7));
        // the window reflection up and to the left, sharp, a soft sheen around it, and a softer glint low on the right
        const sx = x + 0.36, sy = y + 0.45;
        const spec = Math.exp(-(sx * sx * 30 + sy * sy * 48)), sheen = Math.exp(-(sx * sx * 4 + sy * sy * 6)) * 0.07;
        const gx = x - 0.42, gy = y - 0.5, glint = Math.exp(-(gx * gx * 60 + gy * gy * 60)) * 0.35;
        R += spec * 1.25 + sheen + glint; G += spec * 1.25 + sheen + glint; B += spec * 1.25 + sheen * 1.1 + glint;
        // filmic roll-off so the bright parts glow instead of clipping
        px[o] = 255 * (1 - Math.exp(-R * 1.35)); px[o + 1] = 255 * (1 - Math.exp(-G * 1.35)); px[o + 2] = 255 * (1 - Math.exp(-B * 1.35));
        px[o + 3] = 255 * Math.min(1, edge);
      }
    }
    ctx.putImageData(img, 0, 0);
    if (!reduce && seen) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

onMounted(() => {
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  io = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) run(); }, { rootMargin: '60px' });
  if (wrap.value) io.observe(wrap.value);
  run(); // first frame at once (also the only one with reduced motion)
});
watch(() => props.size, run);
onBeforeUnmount(() => { cancelAnimationFrame(raf); io?.disconnect(); });

const glowStyle = () => ({ inset: `${-props.size * 0.45}px`, filter: `blur(${Math.max(3, props.size * 0.12)}px)` });
const shadowStyle = () => ({ width: `${props.size * 0.8}px`, height: `${props.size * 0.16}px`, bottom: `${-props.size * 0.1}px`, marginLeft: `${-props.size * 0.4}px` });
</script>

<template>
  <span ref="wrap" class="orb" :class="{ busy: props.busy }" :style="{ width: props.size + 'px', height: props.size + 'px' }" aria-hidden="true">
    <!-- the light it throws around itself -->
    <span class="glow" :style="glowStyle()" />
    <!-- where it sits -->
    <span class="contact" :style="shadowStyle()" />
    <canvas ref="cv" class="cv" />
  </span>
</template>

<style scoped>
.orb { position: relative; display: block; flex-shrink: 0; }
.glow { position: absolute; border-radius: 50%; opacity: .55;
  background: radial-gradient(circle, rgba(46,97,210,.32), rgba(46,97,210,.10) 45%, rgba(46,97,210,0) 70%); transition: opacity .6s ease, transform .6s ease; }
.busy .glow { animation: orb-pulse 1.8s ease-in-out infinite; }
@keyframes orb-pulse { 0%, 100% { opacity: .55; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.08); } }
.contact { position: absolute; left: 50%; border-radius: 50%; background: radial-gradient(ellipse, rgba(18,40,100,.38), rgba(18,40,100,0) 70%); filter: blur(1.5px); }
.cv { position: relative; display: block; width: 100%; height: 100%; }
@media (prefers-reduced-motion: reduce) { .busy .glow { animation: none; } }
</style>
