<script setup lang="ts">
// Hero v2 «Orbit» on Henaket — standalone review page (/orbit). Figma twin: «Femida» → page «Hero», frame 22:14.
// Scroll transition (20.12.2026, «эффектно открывал следующую страницу»): the hero stays pinned and sinks back (scale + fade),
// the next screen slides up over it as a sheet (rounded top, hairline, soft shadow), then its heading and cards come in.
// One rAF-throttled scroll listener writes a single CSS var (--p, 0→1); transforms only, nothing re-lays out.
import { ref, onMounted, onBeforeUnmount } from 'vue';
useHead({ title: 'femid.ai — Ask about Armenian law' });

const page = ref<HTMLElement>();
const pin = ref<HTMLElement>();
let raf = 0;
function onScroll() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const el = page.value, h = pin.value?.offsetHeight || 1; if (!el) return;
    const p = Math.min(1, Math.max(0, el.scrollTop / h));
    el.style.setProperty('--p', p.toFixed(3));
  });
}
onMounted(() => { page.value?.addEventListener('scroll', onScroll, { passive: true }); onScroll(); });
onBeforeUnmount(() => { page.value?.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); });
</script>

<template>
  <main ref="page" class="orbit-page">
    <div ref="pin" class="pin"><OrbitHero /></div>
    <div class="sheet"><SourcesCarousel /></div>
  </main>
</template>

<style scoped>
/* the shared ui layer locks body scroll (app shell), so the page scrolls itself — same as index.vue */
.orbit-page { --p:0; height:100dvh; overflow-y:auto; overflow-x:hidden; background:#E9E9E8; scroll-snap-type:y proximity; }
/* hero: pinned, sinks back while the next screen covers it */
.pin { position:sticky; top:0; z-index:0; scroll-snap-align:start; transform-origin:50% 0;
  transform:scale(calc(1 - .07 * var(--p))) translateY(calc(var(--p) * -24px)); opacity:calc(1 - .55 * var(--p)); will-change:transform, opacity; }
/* next screen: a sheet sliding over the hero */
.sheet { position:relative; z-index:1; scroll-snap-align:start; background:#F5F5F5; border-radius:32px 32px 0 0;
  box-shadow:0 -1px 0 rgba(26,26,26,.06), 0 -24px 48px -20px rgba(26,26,26,.14); overflow:hidden; }
@media (max-width: 639px) { .sheet { border-radius:24px 24px 0 0; } }
@media (prefers-reduced-motion: reduce) { .pin { transform:none; opacity:1; } .orbit-page { scroll-snap-type:none; } }
</style>
