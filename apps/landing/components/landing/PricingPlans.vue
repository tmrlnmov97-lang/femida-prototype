<script setup lang="ts">
// Section 4 «Pricing» v2 (20.12.2026, user ref: ChatGPT «Смените план» — «вот так чётко покажи контент», trial strip removed).
// Card anatomy from the ref: plan name + tag → big headline → one line → the action → price → feature list with icons → footnote.
// Facts: prices (brief), plan descriptions + «Շուտով» + tax/AMD line (live site, hy/web-pricing.jpg), Davit = only plan on sale,
// payment Visa/Mastercard/ArCa, 30 days. [PLACEHOLDER] headlines and feature lists are illustrative — the user asked for sample
// content («пиши рандомный»); real per-plan features are [OPEN] for the CTO.
// Look: light page, white cards with a hairline; Davit (on sale) = the blue-tinted card with the one blue action. PrimeIcons only.
// Phone / tablet (20.12, «сделай нормальную моб версию»): plan switcher + swipe row in the desktop order, opened on Davit.
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');
const appUrl = useRuntimeConfig().public.appUrl as string;

const T: Record<string, Record<Lang, string>> = {
  h1: { hy: 'Ընտրեք', en: 'Choose' },
  h2: { hy: 'ձեր սակագինը։', en: 'your plan.' },
  sub: { hy: 'Բոլոր գները ներառում են ՀՀ օրենսդրությամբ սահմանված հարկերը և արտահայտված են ՀՀ դրամով՝ ամսական բաժանորդագրության&nbsp;համար։',
         en: 'All prices include the taxes set by Armenian law and are in AMD, for a monthly&nbsp;subscription.' },
  per: { hy: '/ ամիս', en: '/ month' },
  soon: { hy: 'Շուտով', en: 'Soon' },
  rec: { hy: 'Առաջարկվող', en: 'Recommended' },
  later: { hy: 'Հասանելի կլինի շուտով', en: 'Coming soon' },
  // Pokr Mher
  pN: { hy: 'Փոքր Մհեր', en: 'Pokr Mher' },
  pH: { hy: 'Ամենօրյա հարցեր', en: 'Everyday questions' },
  pD: { hy: 'Հիմնական հարցուպատասխան անհատ օգտատերերի&nbsp;համար։', en: 'Basic Q&A for individual&nbsp;users.' },
  p1: { hy: 'Յուրաքանչյուր պատասխան՝ աղբյուրներով', en: 'Every answer with its sources' },
  p2: { hy: 'ՀՀ օրենքներ և օրենսգրքեր', en: 'Laws and codes of the RA' },
  p3: { hy: 'Զրույցների պատմություն', en: 'Chat history' },
  p4: { hy: 'Մեկ օգտատեր', en: 'One user' },
  pF: { hy: 'Սակագինը դեռ վաճառքում չէ։', en: 'This plan isn’t on sale&nbsp;yet.' },
  // Mets Mher
  mN: { hy: 'Մեծ Մհեր', en: 'Mets Mher' },
  mH: { hy: 'Կանոնավոր պրակտիկայի համար', en: 'For regular practice' },
  mD: { hy: 'Ընդլայնված հնարավորություններ միջին ծանրաբեռնվածության&nbsp;համար։', en: 'Extended features for medium&nbsp;workloads.' },
  m1: { hy: 'Ավելի շատ հարցեր ամեն ամիս', en: 'More questions every month' },
  m2: { hy: 'Դատական պրակտիկայի որոնում', en: 'Court practice search' },
  m3: { hy: 'Փաստաթղթերի վերբեռնում՝ մինչև&nbsp;25&nbsp;ՄԲ', en: 'Document upload up to 25&nbsp;MB' },
  m4: { hy: 'Օրենքը ամսաթվին', en: 'Law on a date' },
  mF: { hy: 'Սակագինը դեռ վաճառքում չէ։', en: 'This plan isn’t on sale&nbsp;yet.' },
  // Davit
  dN: { hy: 'Դավիթ', en: 'Davit' },
  dH: { hy: 'Խորացված հետազոտություն', en: 'Full legal research' },
  dD: { hy: 'Խորացված իրավական հետազոտություն ամբողջական&nbsp;աղբյուրներով։', en: 'In-depth legal research with full&nbsp;sources.' },
  d1: { hy: 'Խորը հետազոտություն՝ օրենքներ, դատարաններ, ՄԻԵԴ', en: 'Deep research: laws, courts, ECHR' },
  d2: { hy: 'Փաստաթղթերի վերլուծություն', en: 'Document analysis' },
  d3: { hy: 'Փաստաթղթի մոգ՝ բողոքներ և հայցեր Word կամ PDF', en: 'Drafting wizard: appeals and claims in Word or&nbsp;PDF' },
  d4: { hy: 'Օրենքը ամսաթվին', en: 'Law on a date' },
  d5: { hy: 'Առաջնահերթ սպասարկում', en: 'Priority support' },
  dB: { hy: 'Ընտրել Դավիթը', en: 'Choose Davit' },
  dF: { hy: 'Visa, Mastercard կամ ArCa։ Ակտիվանում է վճարումից անմիջապես հետո և գործում է 30&nbsp;օր։',
        en: 'Visa, Mastercard or ArCa. Starts right after payment and runs for 30&nbsp;days.' },
};
const t = (k: string) => T[k][lang.value];
const PLANS = [
  { k: 'p', price: '5 000', soon: true, feats: [['p1', 'pi-check-circle'], ['p2', 'pi-book'], ['p3', 'pi-history'], ['p4', 'pi-user']] },
  { k: 'm', price: '20 000', soon: true, feats: [['m1', 'pi-comments'], ['m2', 'pi-search'], ['m3', 'pi-file'], ['m4', 'pi-calendar']] },
  { k: 'd', price: '200 000', feats: [['d1', 'pi-compass'], ['d2', 'pi-file-check'], ['d3', 'pi-pen-to-square'], ['d4', 'pi-calendar'], ['d5', 'pi-headphones']] },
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
// phone / tablet (< 1024): the cards are a swipe row in the desktop order, opened on Davit; the plan switcher above follows the swipe
const track = ref<HTMLElement>();
const cur = ref(2);
const isRow = () => !!track.value && getComputedStyle(track.value).overflowX === 'auto';
function cardLeft(i: number) { const t = track.value!, c = t.children[i] as HTMLElement; return c.offsetLeft - (t.clientWidth - c.offsetWidth) / 2; }
function show(i: number, smooth = true) { if (!isRow()) return; track.value!.scrollTo({ left: cardLeft(i), behavior: smooth ? 'smooth' : 'auto' }); cur.value = i; }
let raf2 = 0;
function onTrack() {
  if (raf2) return;
  raf2 = requestAnimationFrame(() => {
    raf2 = 0; const t = track.value; if (!t) return;
    const mid = t.scrollLeft + t.clientWidth / 2; let best = 0, d = Infinity;
    [...t.children].forEach((c, i) => { const e = c as HTMLElement, dd = Math.abs(e.offsetLeft + e.offsetWidth / 2 - mid); if (dd < d) { d = dd; best = i; } });
    cur.value = best;
  });
}
const onResize = () => { tick(); show(cur.value, false); };
onMounted(() => { sc = root.value?.closest('.orbit-page') as HTMLElement | null; (sc || window).addEventListener('scroll', tick, { passive: true }); window.addEventListener('resize', onResize); tick(); show(2, false); });
onBeforeUnmount(() => { (sc || window).removeEventListener('scroll', tick); window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); cancelAnimationFrame(raf2); });
</script>

<template>
  <section id="pricing" ref="root" class="pr" :class="'lang-' + lang" aria-labelledby="pr-title">
    <header class="head">
      <h2 id="pr-title" class="h2" :class="lang">{{ t('h1') }} <span class="l2">{{ t('h2') }}</span></h2>
      <p class="sub" v-html="t('sub')" />
    </header>

    <div class="seg" role="tablist" :aria-label="t('h1') + ' ' + t('h2')" :style="{ '--c': cur }">
      <span class="seg-ind" aria-hidden="true" />
      <button v-for="(p, i) in PLANS" :key="p.k" type="button" role="tab" :aria-selected="cur === i" :class="{ on: cur === i }" @click="show(i)">{{ t(p.k + 'N') }}</button>
    </div>

    <div ref="track" class="plans" @scroll.passive="onTrack">
      <article v-for="(p, i) in PLANS" :key="p.k" class="plan" :class="{ pick: !p.soon }" :style="{ '--i': i }">
        <div class="top">
          <span class="name">{{ t(p.k + 'N') }}</span>
          <span class="tag" :class="p.soon ? 'grey' : 'blue'">{{ p.soon ? t('soon') : t('rec') }}</span>
        </div>
        <h3 class="hl">{{ t(p.k + 'H') }}</h3>
        <p class="desc" v-html="t(p.k + 'D')" />

        <a v-if="!p.soon" class="act pri" :href="appUrl">{{ t('dB') }}<i class="pi pi-arrow-right" /></a>
        <span v-else class="act off" aria-disabled="true">{{ t('later') }}</span>

        <p class="price"><span class="num">{{ p.price }}</span><span class="cur">֏</span><span class="per">{{ t('per') }}</span></p>

        <ul class="feats">
          <li v-for="[f, ic] in p.feats" :key="f"><i class="pi" :class="ic" aria-hidden="true" /><span v-html="t(f)" /></li>
        </ul>

        <p class="note" v-html="t(p.k + 'F')" />
      </article>
    </div>
  </section>
</template>

<style scoped>
.pr { --k800:#1A1A1A; --k700:#454545; --k600:#747474; --k500:#9A9A9A; --line:rgba(26,26,26,.10); --b600:#2550B5; --b500:#2E61D2; --b50:#EEF3FD;
  background:#F5F5F5; color:var(--k800); padding:40px 0 24px; scroll-margin-top:48px;
  font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; }

/* heading — one line, like section 3 */
.head { max-width:760px; margin:0 auto; padding:0 20px; text-align:center; }
.h2 { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:40px; line-height:44px; letter-spacing:-.02em; }
.h2 .l2 { font-style:italic; }
.h2.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:30px; line-height:38px; letter-spacing:-.01em; }
.h2.hy .l2 { font-style:normal; font-weight:500; }
.sub { margin:14px auto 0; max-width:560px; font-size:15px; line-height:22px; color:var(--k600); }

/* plan switcher (phone / tablet only) — a grey track with a white pill that slides to the current plan */
.seg { position:relative; display:grid; grid-template-columns:repeat(3, 1fr); width:min(100% - 40px, 420px); margin:28px auto 0; padding:4px;
  border-radius:999px; background:#EAEAE9; }
.seg-ind { position:absolute; top:4px; bottom:4px; left:4px; width:calc((100% - 8px) / 3); border-radius:999px; background:#fff;
  box-shadow:0 1px 2px rgba(26,26,26,.08), 0 2px 8px -2px rgba(26,26,26,.10); transform:translateX(calc(var(--c) * 100%)); transition:transform .35s cubic-bezier(.2,.8,.2,1); }
.seg button { position:relative; height:40px; padding:0 6px; border:0; background:none; border-radius:999px; cursor:pointer; font:inherit;
  font-size:14px; font-weight:600; color:var(--k600); white-space:nowrap; transition:color .2s ease; }
.seg button.on { color:var(--k800); }
.seg button:focus-visible { outline:2px solid var(--b500); outline-offset:2px; }

/* cards — phone / tablet: a swipe row (desktop order), snapped to the centre, the neighbours peek in */
.plans { display:flex; gap:12px; max-width:1248px; margin:16px auto 0; padding:4px 32px 24px; overflow-x:auto; scroll-snap-type:x mandatory;
  scrollbar-width:none; -webkit-overflow-scrolling:touch; overscroll-behavior-x:contain; }
.plans::-webkit-scrollbar { display:none; }
.plans > .plan { flex:0 0 min(100% - 0px, 400px); scroll-snap-align:center; scroll-snap-stop:always; }
.plan { display:flex; flex-direction:column; padding:24px 22px 22px; border-radius:24px; background:#fff; border:1px solid var(--line);
  box-shadow:0 1px 2px rgba(26,26,26,.04), 0 10px 28px -14px rgba(26,26,26,.12); }
/* the plan on sale: a light blue-tinted card (user 20.12: «чёрный цвет не нравится»), as the ref's recommended card — flat tint, no gradient */
.plan.pick { background:#F3F6FD; border-color:rgba(46,97,210,.22); box-shadow:0 1px 2px rgba(26,26,26,.04), 0 18px 40px -22px rgba(46,97,210,.35); }

.top { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:28px; }
.name { font-size:17px; line-height:24px; font-weight:600; }
.tag { display:inline-flex; align-items:center; height:28px; padding:0 12px; border-radius:999px; font-size:11.5px; line-height:16px; font-weight:700;
  letter-spacing:.06em; text-transform:uppercase; white-space:nowrap; }
.lang-hy .tag { letter-spacing:.01em; text-transform:none; font-size:12px; font-weight:600; }
.tag.grey { background:#EFEFEE; color:var(--k600); }
.tag.blue { background:rgba(46,97,210,.12); color:var(--b600); }

.hl { margin:20px 0 0; font-size:26px; line-height:32px; font-weight:700; letter-spacing:-.02em; }
.lang-hy .hl { font-size:22px; line-height:30px; letter-spacing:-.01em; }
.desc { margin:8px 0 0; font-size:16px; line-height:24px; color:var(--k600); }

.act { display:flex; align-items:center; justify-content:center; gap:8px; height:52px; margin-top:24px; border-radius:999px; font-size:16px; line-height:20px;
  font-weight:600; text-decoration:none; white-space:nowrap; }
.act.pri { background:var(--b500); color:#fff; transition:background .2s ease; }
.act.pri:hover { background:var(--b600); }
.act.pri i { font-size:14px; transition:transform .25s ease; }
.act.pri:hover i { transform:translateX(3px); }
.act.pri:focus-visible { outline:2px solid var(--b500); outline-offset:3px; }
.act.off { border:1px solid rgba(26,26,26,.16); color:var(--k600); cursor:default; }

.price { display:flex; align-items:baseline; gap:6px; margin:24px 0 0; }
.num { font-size:44px; line-height:48px; font-weight:400; letter-spacing:-.03em; font-variant-numeric:tabular-nums; }
.cur { font-size:22px; line-height:24px; }
.per { margin-left:4px; font-size:16px; line-height:20px; color:var(--k600); }

.feats { list-style:none; margin:20px 0 0; padding:0; display:flex; flex-direction:column; gap:14px; }
.feats li { display:flex; align-items:flex-start; gap:14px; font-size:15px; line-height:22px; }
.feats i { flex:0 0 20px; font-size:17px; line-height:22px; text-align:center; color:var(--k600); }
.pick .feats i { color:var(--b500); }

.note { margin:auto 0 0; padding-top:24px; font-size:13px; line-height:19px; color:var(--k500); }

/* phone: a tighter card so one plan reads in about a screen */
@media (max-width: 639px) {
  .plan { padding:22px 20px 20px; border-radius:22px; }
  .hl { margin-top:16px; font-size:24px; line-height:30px; }
  .lang-hy .hl { font-size:20px; line-height:28px; }
  .desc { font-size:15px; line-height:22px; }
  .act { height:48px; margin-top:20px; font-size:15px; }
  .price { margin-top:20px; }
  .num { font-size:40px; line-height:44px; }
  .feats { margin-top:16px; gap:12px; }
  .note { padding-top:20px; }
}

/* scroll-linked arrival (reversible) */
.head > * { --k:clamp(0, calc(var(--r, 1) * 1.7 - var(--d, 0)), 1); opacity:var(--k); transform:translate3d(0, calc((1 - var(--k)) * 40px), 0); }
.sub { --d:.15; }
.plan { --k:clamp(0, calc(var(--r, 1) * 1.6 - .3 - var(--i, 0) * .1), 1); opacity:clamp(0, calc(var(--k) * 1.5), 1);
  transform:translate3d(0, calc((1 - var(--k)) * 64px), 0); }
@media (prefers-reduced-motion: reduce) { .head > *, .plan { opacity:1; transform:none; } }

/* desktop: three columns, the ladder left → right (Davit last) */
@media (min-width: 640px) {
  .pr { padding:64px 0 40px; scroll-margin-top:40px; }
  .h2 { font-size:56px; line-height:60px; }
  .h2.hy { font-size:40px; line-height:52px; }
  .sub { margin-top:16px; font-size:17px; line-height:26px; }
  .seg { margin-top:40px; }
  .plans { margin-top:20px; padding:4px 24px 28px; }
  .plan { padding:32px 32px 28px; }
  .hl { font-size:30px; line-height:36px; }
  .lang-hy .hl { font-size:24px; line-height:32px; }
}
@media (min-width: 1024px) {
  .seg { display:none; }
  .plans { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:20px; margin-top:40px; padding:0 24px 24px; overflow:visible; scroll-snap-type:none; }
  .plans > .plan { flex:none; }
  /* subgrid: name / headline / line / action / price / features / note share rows across the three cards → prices line up */
  .plans { grid-template-rows:repeat(7, auto); row-gap:0; }
  .plan { display:grid; grid-row:span 7; grid-template-rows:subgrid; align-content:start; }
  .note { margin:0; align-self:end; }
}
@media (min-width: 1024px) and (max-width: 1199px) {
  .plan { padding:28px 24px 24px; }
  .hl { font-size:26px; line-height:32px; }
  .num { font-size:38px; line-height:44px; }
}
@media (min-width: 1296px) { .plans { padding:0; } }
</style>
