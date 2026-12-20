<script setup lang="ts">
// Section 3 «Who Femida is for» (20.12.2026) — from Figma variant B (`94:73` desktop / `94:95` phone), user's pick.
// ChatGPT-«Вдохновляйтесь» format: one-line serif heading, sub, three photo tiles with a title + one line and ↗.
// Phone: swipeable row (300 cards, next one peeking), desktop: 3 columns on the 96/24 grid.
// Photos: Unsplash License (free commercial use, no attribution required) — Vitaly Gariev Vvn0OD0IxBM, i4BPnD5nrPc;
// Karsten Winegeart _8M0hPj3W5g. Scroll effect (memory: content moves with the scroll, no sheets): heading rises,
// tiles come up one after another and their photos settle from a slight zoom — reversible, tied to the scroll.
// [ASSUMPTION] «one plan for the whole team» — firm plan not confirmed in the brief; firms link is a placeholder (#contact).
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');
const base = useRuntimeConfig().app.baseURL || '/';
const appUrl = useRuntimeConfig().public.appUrl as string;

const T: Record<string, Record<Lang, string>> = {
  h1: { hy: 'Ում համար է', en: 'Who Femida' },
  h2: { hy: 'Ֆեմիդան։', en: 'is for.' },
  sub: { hy: 'Նույն աղբյուրները և նույն ազնիվ «ոչ»-ը՝ թե՛ դատարանում աշխատող փաստաբանի, թե՛ մեկ հարց ունեցող մարդու&nbsp;համար։',
         en: 'The same sources and the same honest “no” — for a courtroom lawyer and for someone with a single&nbsp;question.' },
  lT: { hy: 'Փաստաբանների համար', en: 'For lawyers' },
  lP: { hy: 'Դատական պրակտիկա, ժամկետներ և փաստաթղթեր՝ յուրաքանչյուր պատասխան այն օրենքով, որի վրա հենվում&nbsp;է', en: 'Court practice, deadlines and drafts — every answer with the law it rests&nbsp;on' },
  fT: { hy: 'Իրավաբանական ընկերությունների համար', en: 'For law firms' },
  fP: { hy: 'Մեկ փաթեթ ամբողջ թիմի համար։ Պատմեք ձեր ընկերության մասին, և մենք&nbsp;կկարգավորենք', en: 'One plan for the whole team. Tell us about your firm and we’ll set&nbsp;it&nbsp;up' },
  eT: { hy: 'Բոլորի համար', en: 'For everyone' },
  eP: { hy: 'Հարցրեք ձեր իրավիճակի մասին պարզ բառերով։ Սկզբի համար՝ 50&nbsp;անվճար&nbsp;կրեդիտ', en: 'Ask about your own situation in plain words. 50&nbsp;free credits to&nbsp;start' },
};
const t = (k: string) => T[k][lang.value];
const TILES = [
  { k: 'l', img: 'lawyers', href: appUrl },
  { k: 'f', img: 'firms', href: '#contact' },
  { k: 'e', img: 'everyone', href: appUrl },
];
const src = (n: string, w: number) => `${base}who/${n}-${w}.webp`;

// scroll-linked arrival: --r 0 → 1 as the block comes up the screen
const root = ref<HTMLElement>();
let sc: HTMLElement | null = null; let raf = 0;
function tick() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; const el = root.value; if (!el) return;
    const vh = window.innerHeight, top = el.getBoundingClientRect().top;
    el.style.setProperty('--r', Math.min(1, Math.max(0, (vh - top) / (vh * 0.7))).toFixed(3));
  });
}
onMounted(() => { sc = root.value?.closest('.orbit-page') as HTMLElement | null; (sc || window).addEventListener('scroll', tick, { passive: true }); window.addEventListener('resize', tick); tick(); });
onBeforeUnmount(() => { (sc || window).removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); });
</script>

<template>
  <section ref="root" class="wf" :class="'lang-' + lang" aria-labelledby="wf-title">
    <header class="head">
      <h2 id="wf-title" class="h2" :class="lang">{{ t('h1') }} <span class="l2">{{ t('h2') }}</span></h2>
      <p class="sub" v-html="t('sub')" />
    </header>
    <div class="row">
      <a v-for="(c, i) in TILES" :key="c.k" class="tile" :href="c.href" :style="{ '--i': i }">
        <span class="ph"><img :src="src(c.img, 600)" :srcset="`${src(c.img, 600)} 600w, ${src(c.img, 1000)} 1000w`"
          sizes="(max-width: 639px) 300px, (max-width: 1440px) 28vw, 400px" alt="" loading="lazy" decoding="async" width="600" height="450"></span>
        <span class="tt">{{ t(c.k + 'T') }}</span>
        <span class="tp"><span v-html="t(c.k + 'P')" />&nbsp;<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg></span>
      </a>
    </div>
  </section>
</template>

<style scoped>
.wf { --k800:#1A1A1A; --k600:#747474; --b500:#2E61D2; background:#F5F5F5; color:var(--k800);
  padding:64px 0 96px; font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; }

/* heading — one line, second half italic (HY: upright 500, as in the hero) */
.head { max-width:760px; margin:0 auto; padding:0 20px; text-align:center; }
.h2 { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:40px; line-height:44px; letter-spacing:-.02em; }
.h2 .l2 { font-style:italic; }
.h2.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:30px; line-height:38px; letter-spacing:-.01em; }
.h2.hy .l2 { font-style:normal; font-weight:500; }
.sub { margin:14px auto 0; max-width:560px; font-size:15px; line-height:22px; color:var(--k600); }

/* tiles — phone: swipe row, 300 wide, next one peeking */
.row { display:flex; gap:12px; margin-top:32px; padding:0 16px 8px; overflow-x:auto; scroll-snap-type:x mandatory; scroll-padding-inline:16px;
  scrollbar-width:none; overscroll-behavior-x:contain; }
.row::-webkit-scrollbar { display:none; }
.tile { flex:0 0 300px; display:flex; flex-direction:column; color:inherit; text-decoration:none; scroll-snap-align:start; border-radius:20px; outline:none; }
.ph { display:block; aspect-ratio:4/3; border-radius:20px; overflow:hidden; background:#E6E6E4; }
.ph img { display:block; width:100%; height:100%; object-fit:cover; transition:transform .6s cubic-bezier(.2,.8,.2,1); }
.tt { margin-top:14px; font-size:19px; line-height:24px; font-weight:600; letter-spacing:-.01em; }
.tp { margin-top:4px; font-size:15px; line-height:22px; color:var(--k600); }
.ar { display:inline-block; width:14px; height:14px; vertical-align:-1px; fill:none; stroke:var(--k800); stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round;
  transition:transform .25s ease; }
.lang-hy .tt { font-size:17px; line-height:23px; }
.lang-hy .tp { font-size:14px; line-height:21px; }
.tile:hover .ph img { transform:scale(1.03); }
.tile:hover .ar, .tile:focus-visible .ar { transform:translate(2px,-2px); }
.tile:focus-visible .ph { outline:2px solid var(--b500); outline-offset:3px; }

/* scroll-linked arrival (reversible): heading rises, tiles come up one by one, photos settle from a slight zoom */
.head > * { --k:clamp(0, calc(var(--r, 1) * 1.7 - var(--d, 0)), 1); opacity:var(--k); transform:translate3d(0, calc((1 - var(--k)) * 40px), 0); }
.sub { --d:.15; }
.tile { --k:clamp(0, calc(var(--r, 1) * 1.6 - .3 - var(--i, 0) * .12), 1); opacity:clamp(0, calc(var(--k) * 1.5), 1);
  transform:translate3d(0, calc((1 - var(--k)) * 72px), 0); }
.tile .ph img { scale:calc(1 + (1 - var(--k, 1)) * .12); }

@media (prefers-reduced-motion: reduce) {
  .head > *, .tile { opacity:1; transform:none; } .tile .ph img { scale:1; transition:none; }
}

/* desktop: 3 columns on the grid (96 / 24) */
@media (min-width: 640px) {
  .wf { padding:104px 0 128px; }
  .h2 { font-size:56px; line-height:60px; }
  .h2.hy { font-size:40px; line-height:52px; }
  .sub { margin-top:16px; font-size:17px; line-height:26px; }
  .row { display:grid; grid-template-columns:repeat(3, 1fr); gap:24px; max-width:1248px; margin:48px auto 0; padding:0 24px; overflow:visible; }
  .tile { border-radius:24px; }
  .ph { border-radius:24px; }
  .tt { margin-top:20px; font-size:22px; line-height:28px; }
  .tp { font-size:16px; line-height:24px; }
  .lang-hy .tt { font-size:19px; line-height:26px; }
  .lang-hy .tp { font-size:15px; line-height:23px; }
}
@media (min-width: 1296px) { .row { padding:0; } }
</style>
