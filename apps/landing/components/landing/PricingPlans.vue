<script setup lang="ts">
// Section 4 «Pricing» (20.12.2026, «эстетично и красиво под наш стиль»). Facts only from the brief + the live site:
// prices (Դավիթ 200 000 ֏, Մեծ Մհեր 20 000 ֏, Փոքր Մհեր 5 000 ֏ per month), plan descriptions and the tax/AMD line are the
// live-site Armenian 1:1 (artifacts/reference/femida/hy/web-pricing.jpg); the two Mher plans are «շուտով» (soon) there, so only
// Davit can be bought. Trial = 50 credits, no card. Payment: Visa / Mastercard / ArCa; activates on payment, runs 30 days (live).
// Look: the light page, a trial strip with the one blue action, a price ladder of three cards — Davit, the plan on sale, is the
// dark card (echoes the black «Sign in»); serif figures, hairlines, no glow. Phone: stacked, Davit first.
// Scroll effect like the other sections: heading rises, strip and cards come up one by one with the scroll (reversible).
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');
const appUrl = useRuntimeConfig().public.appUrl as string;

const T: Record<string, Record<Lang, string>> = {
  h1: { hy: 'Սկսեք անվճար։', en: 'Start free.' },
  h2: { hy: 'Վճարեք, երբ համոզվեք։', en: 'Pay when you’re sure.' },
  sub: { hy: 'Բոլոր գները ներառում են ՀՀ օրենսդրությամբ սահմանված հարկերը և արտահայտված են ՀՀ դրամով՝ ամսական բաժանորդագրության&nbsp;համար։',
         en: 'All prices include the taxes set by Armenian law and are in AMD, for a monthly&nbsp;subscription.' },
  trK: { hy: 'Անվճար փորձ', en: 'Free trial' },
  trT: { hy: '50 կրեդիտ՝ Ֆեմիդան ձեր հարցերով փորձելու համար։ Քարտ պետք&nbsp;չէ։', en: '50 credits to try Femida on your own questions. No card&nbsp;needed.' },
  trB: { hy: 'Փորձել անվճար', en: 'Try for free' },
  per: { hy: '֏ / ամիս', en: '֏ / month' },
  bill: { hy: 'Ամսական վճարում · հարկերը ներառված', en: 'Billed monthly · taxes included' },
  soon: { hy: 'Շուտով', en: 'Soon' },
  soonL: { hy: 'Հասանելի կլինի շուտով', en: 'Coming soon' },
  adv: { hy: 'Խորացված', en: 'Advanced' },
  pN: { hy: 'Փոքր Մհեր', en: 'Pokr Mher' },
  pD: { hy: 'Հիմնական հարցուպատասխան անհատ օգտատերերի&nbsp;համար։', en: 'Basic Q&A for individual&nbsp;users.' },
  mN: { hy: 'Մեծ Մհեր', en: 'Mets Mher' },
  mD: { hy: 'Ընդլայնված հնարավորություններ միջին ծանրաբեռնվածության&nbsp;համար։', en: 'Extended features for medium&nbsp;workloads.' },
  dN: { hy: 'Դավիթ', en: 'Davit' },
  dD: { hy: 'Խորացված իրավական հետազոտություն ամբողջական&nbsp;աղբյուրներով։', en: 'In-depth legal research with full&nbsp;sources.' },
  d1: { hy: 'Փաստաթղթերի վերլուծություն', en: 'Document analysis' },
  d2: { hy: 'Փաստաթղթերի նախագծում', en: 'Drafting' },
  d3: { hy: 'Առաջնահերթ սպասարկում', en: 'Priority support' },
  dB: { hy: 'Ընտրել Դավիթը', en: 'Choose Davit' },
  pay: { hy: 'Վճարեք Visa, Mastercard կամ ArCa քարտով։ Բաժանորդագրությունն ակտիվանում է վճարումից անմիջապես հետո և գործում է 30&nbsp;օր։',
         en: 'Pay by Visa, Mastercard or ArCa. The subscription starts right after payment and runs for 30&nbsp;days.' },
};
const t = (k: string) => T[k][lang.value];
const PLANS = [
  { k: 'p', price: '5 000', soon: true },
  { k: 'm', price: '20 000', soon: true },
  { k: 'd', price: '200 000', feats: ['d1', 'd2', 'd3'] },
];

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
  <section id="pricing" ref="root" class="pr" :class="'lang-' + lang" aria-labelledby="pr-title">
    <header class="head">
      <h2 id="pr-title" class="h2" :class="lang"><span class="l1">{{ t('h1') }}</span> <span class="l2">{{ t('h2') }}</span></h2>
      <p class="sub" v-html="t('sub')" />
    </header>

    <div class="wrap">
      <!-- trial: the one blue action -->
      <div class="trial" style="--i: 0">
        <div class="tr-tx">
          <span class="tag blue">{{ t('trK') }}</span>
          <p v-html="t('trT')" />
        </div>
        <a class="btn pri" :href="appUrl">{{ t('trB') }}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg></a>
      </div>

      <!-- price ladder -->
      <div class="plans">
        <article v-for="(p, i) in PLANS" :key="p.k" class="plan" :class="{ dark: !p.soon, soon: p.soon }" :style="{ '--i': i + 1 }">
          <div class="top">
            <h3 class="name" :class="lang">{{ t(p.k + 'N') }}</h3>
            <span class="tag" :class="p.soon ? 'grey' : 'light'">{{ p.soon ? t('soon') : t('adv') }}</span>
          </div>
          <p class="desc" v-html="t(p.k + 'D')" />
          <ul v-if="p.feats" class="feats">
            <li v-for="f in p.feats" :key="f"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 5" /></svg>{{ t(f) }}</li>
          </ul>
          <!-- price + action pinned to the bottom, so the three prices line up across the ladder -->
          <div class="pb">
            <p class="price"><span class="num">{{ p.price }}</span><span class="per">{{ t('per') }}</span></p>
            <p class="bill">{{ t('bill') }}</p>
          </div>
          <div class="foot">
            <a v-if="!p.soon" class="btn light" :href="appUrl">{{ t('dB') }}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></a>
            <p v-else class="later">{{ t('soonL') }}</p>
          </div>
        </article>
      </div>

      <p class="pay" v-html="t('pay')" />
    </div>
  </section>
</template>

<style scoped>
.pr { --k800:#1A1A1A; --k700:#454545; --k600:#747474; --k500:#9A9A9A; --line:rgba(26,26,26,.10); --b600:#2550B5; --b500:#2E61D2; --b50:#EEF3FD;
  background:#F5F5F5; color:var(--k800); padding:64px 0 96px; scroll-margin-top:24px;
  font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; }

/* heading */
.head { max-width:760px; margin:0 auto; padding:0 20px; text-align:center; }
.h2 { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:40px; line-height:42px; letter-spacing:-.02em; }
.h2 .l1, .h2 .l2 { display:block; }
.h2 .l2 { font-style:italic; }
.h2.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:30px; line-height:38px; letter-spacing:-.01em; }
.h2.hy .l2 { font-style:normal; font-weight:500; }
.sub { margin:14px auto 0; max-width:560px; font-size:15px; line-height:22px; color:var(--k600); }

.wrap { max-width:1248px; margin:32px auto 0; padding:0 16px; }

/* shared bits */
.tag { flex:0 0 auto; display:inline-flex; align-items:center; height:24px; padding:0 10px; border-radius:999px; font-size:12px; line-height:16px; font-weight:600; letter-spacing:.01em; white-space:nowrap; }
.tag.blue { background:var(--b50); color:var(--b600); }
.tag.grey { background:#EFEFEE; color:var(--k600); }
.tag.light { background:rgba(255,255,255,.12); color:#fff; }
.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; height:48px; padding:0 22px; border-radius:12px; font-size:15px; line-height:20px;
  font-weight:600; text-decoration:none; white-space:nowrap; transition:background .2s ease, transform .2s ease; }
.btn svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s ease; }
.btn:hover svg { transform:translateX(2px); }
.btn:focus-visible { outline:2px solid var(--b500); outline-offset:3px; }
.btn.pri { background:var(--b500); color:#fff; }
.btn.pri:hover { background:var(--b600); }
.btn.pri:hover svg { transform:translate(2px,-2px); }
.btn.light { background:#fff; color:var(--k800); }
.btn.light:hover { background:#EDEDEC; }

/* trial strip */
.trial { display:flex; flex-direction:column; gap:16px; padding:20px; border-radius:20px; background:#fff; border:1px solid var(--line);
  box-shadow:0 1px 2px rgba(26,26,26,.04), 0 10px 28px -14px rgba(26,26,26,.12); }
.tr-tx { display:flex; flex-direction:column; align-items:flex-start; gap:10px; }
.tr-tx p { margin:0; font-size:16px; line-height:24px; font-weight:500; color:var(--k800); }
.trial .btn { width:100%; }

/* plans — phone: stacked, the plan on sale first */
.plans { display:flex; flex-direction:column; gap:12px; margin-top:12px; }
.plan { display:flex; flex-direction:column; padding:24px 22px 22px; border-radius:24px; background:#fff; border:1px solid var(--line);
  box-shadow:0 1px 2px rgba(26,26,26,.04), 0 10px 28px -14px rgba(26,26,26,.12); }
.plan.dark { order:-1; background:#1A1A1A; border-color:#1A1A1A; color:#fff; box-shadow:0 2px 4px rgba(26,26,26,.10), 0 24px 48px -20px rgba(26,26,26,.45); }
.top { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.name { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:34px; line-height:38px; letter-spacing:-.01em; }
.name.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:24px; line-height:32px; font-weight:500; }
.desc { margin:8px 0 0; font-size:15px; line-height:22px; color:var(--k600); }
.dark .desc { color:rgba(255,255,255,.64); }
.pb { margin-top:auto; padding-top:28px; }
.price { display:flex; align-items:baseline; flex-wrap:wrap; gap:4px 10px; margin:0; }
.num { font-family:'Instrument Serif',Georgia,serif; font-size:56px; line-height:56px; letter-spacing:-.02em; font-variant-numeric:lining-nums; }
.per { font-size:15px; line-height:20px; color:var(--k600); }
.dark .per { color:rgba(255,255,255,.64); }
.soon .num { color:var(--k700); }
.bill { margin:6px 0 0; font-size:13px; line-height:18px; color:var(--k500); }
.dark .bill { color:rgba(255,255,255,.48); }
.feats { list-style:none; margin:20px 0 0; padding:0; border-top:1px solid rgba(255,255,255,.12); }
.feats li { display:flex; align-items:center; gap:10px; padding:12px 0; border-bottom:1px solid rgba(255,255,255,.12); font-size:15px; line-height:22px; }
.feats svg { width:16px; height:16px; flex:0 0 16px; fill:none; stroke:#fff; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; opacity:.9; }
.foot { padding-top:24px; }
.foot .btn { width:100%; }
.later { margin:0; height:48px; display:flex; align-items:center; justify-content:center; border-radius:12px; border:1px dashed rgba(26,26,26,.16);
  font-size:14px; line-height:20px; font-weight:500; color:var(--k600); }
.pay { margin:20px auto 0; max-width:640px; text-align:center; font-size:13px; line-height:20px; color:var(--k500); }

/* scroll-linked arrival (reversible) */
.head > * { --k:clamp(0, calc(var(--r, 1) * 1.7 - var(--d, 0)), 1); opacity:var(--k); transform:translate3d(0, calc((1 - var(--k)) * 40px), 0); }
.sub { --d:.15; }
.trial, .plan { --k:clamp(0, calc(var(--r, 1) * 1.6 - .3 - var(--i, 0) * .1), 1); opacity:clamp(0, calc(var(--k) * 1.5), 1);
  transform:translate3d(0, calc((1 - var(--k)) * 64px), 0); }
@media (prefers-reduced-motion: reduce) { .head > *, .trial, .plan { opacity:1; transform:none; } }

/* desktop: trial strip in one row, the ladder in three columns (Davit last = top of the ladder) */
@media (min-width: 640px) {
  .pr { padding:104px 0 128px; scroll-margin-top:0; }
  .h2 { font-size:56px; line-height:58px; }
  .h2.hy { font-size:40px; line-height:52px; }
  .sub { margin-top:16px; font-size:17px; line-height:26px; }
  .wrap { margin-top:48px; padding:0 24px; }
  .trial { flex-direction:row; align-items:center; justify-content:space-between; gap:24px; padding:20px 20px 20px 28px; border-radius:24px; }
  .tr-tx { flex-direction:row; align-items:center; gap:16px; }
  .tr-tx p { font-size:17px; line-height:26px; }
  .trial .btn { width:auto; }
  .plans { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:24px; margin-top:24px; }
  .plan { padding:32px 32px 28px; }
  .plan.dark { order:0; }
  .name { font-size:40px; line-height:44px; }
  .name.hy { font-size:26px; line-height:34px; }
  .desc { min-height:44px; }
  .num { font-size:64px; line-height:64px; }
  .pay { margin-top:24px; }
}
@media (min-width: 640px) and (max-width: 1023px) {
  .plans { grid-template-columns:minmax(0, 1fr); }
  .plan.dark { order:-1; }
}
/* 3 narrow columns (≈1024): smaller figures so «֏ / month» stays on the price line */
@media (min-width: 1024px) and (max-width: 1199px) {
  .plan { padding:28px 24px 24px; }
  .num { font-size:46px; line-height:48px; }
  .name { font-size:34px; line-height:38px; }
  .name.hy { font-size:22px; line-height:30px; }
}
@media (min-width: 1296px) { .wrap { padding:0; } }
</style>
