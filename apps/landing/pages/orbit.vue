<script setup lang="ts">
// Hero v2 «Orbit» on Henaket — standalone review page (/orbit). Figma twin: «Femida» → page «Hero», frame 22:14.
// Scroll effect (20.12.2026): one continuous page, no sheets or snapping («просто скролл эффектным»). The scroll itself drives
// the motion: the hero drifts slower than the page and fades (parallax), section 2's heading rises and its cards fan in from
// the right in step with the scroll — reversible. One rAF-throttled listener writes two CSS vars: --p (hero 0→1) and
// --q (section 2 arrival 0→1). Transforms/opacity only.
import { ref, onMounted, onBeforeUnmount } from 'vue';
useHead({ title: 'femid.ai — Ask about Armenian law' });

const page = ref<HTMLElement>();
const hero = ref<HTMLElement>();
let raf = 0;
function onScroll() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const el = page.value, h = hero.value?.offsetHeight || 1; if (!el) return;
    const st = el.scrollTop, vh = el.clientHeight;
    const p = Math.min(1, Math.max(0, st / h));
    const q = Math.min(1, Math.max(0, (vh - (h - st)) / (vh * 0.75))); // 0 when section 2 touches the bottom edge, 1 at ~¾ in
    el.style.setProperty('--p', p.toFixed(3));
    el.style.setProperty('--q', q.toFixed(3));
  });
}
onMounted(() => { page.value?.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); onScroll(); });
onBeforeUnmount(() => { page.value?.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); });
</script>

<template>
  <main ref="page" class="orbit-page">
    <div ref="hero" class="hero"><OrbitHero /></div>
    <div class="next"><SourcesCarousel /><WhoFor /><PricingPlans /><FaqSection /><SiteFooter /></div>
  </main>
</template>

<style scoped>
/* the shared ui layer locks body scroll (app shell), so the page scrolls itself — same as index.vue */
.orbit-page { --p:0; --q:0; height:100dvh; overflow-y:auto; overflow-x:hidden; background:#F5F5F5; }
/* hero drifts down at ~⅓ of the scroll speed and fades — it slips under the next block (same background, no seam) */
.hero { position:relative; z-index:0; transform:translate3d(0, calc(var(--p) * 33%), 0); opacity:calc(1 - .7 * var(--p)); will-change:transform, opacity; }
.next { position:relative; z-index:1; background:#F5F5F5; }
/* soft edge where the drifting hero slips under: fades in only while scrolling (at rest the bust stays fully visible) */
.next::before { content:''; position:absolute; left:0; right:0; bottom:100%; height:220px; pointer-events:none;
  background:linear-gradient(rgba(245,245,245,0), #F5F5F5); opacity:clamp(0, calc(var(--p) * 4), 1); }
@media (max-width: 639px) { .next::before { height:160px; } }
@media (prefers-reduced-motion: reduce) { .hero { transform:none; opacity:1; } .orbit-page { --q:1 !important; } }
</style>
