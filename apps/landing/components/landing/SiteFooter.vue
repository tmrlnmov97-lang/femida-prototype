<script setup lang="ts">
// Footer (20.12.2026, «да делай футер»). Facts = the live footer (hy/web-home-4.jpg): tagline, «ՖԵՄԻԴԱ» ՍՊԸ · reg. no. 02337069,
// femidai@femid.ai, legal links Terms · Pricing · Privacy · Personal data · Cancellation/refund · Contact, Visa / Mastercard / ArCa
// (official marks pending [OPEN — CTO Q6], text chips until then). New: the site nav as a column, a closing wordmark.
// Orbit style: white sheet with a hairline over the grey page, three link columns, hairline, legal line + payment chips,
// the «Femida» wordmark (the header logo, set big) rising with the scroll.
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');
const appUrl = useRuntimeConfig().public.appUrl as string;

const T: Record<string, Record<Lang, string>> = {
  tag: { hy: 'Հայկական իրավական AI-հարթակ', en: 'Armenian legal AI platform' },
  cta: { hy: 'Փորձել անվճար', en: 'Try for free' },
  site: { hy: 'Կայք', en: 'Site' },
  legal: { hy: 'Իրավական', en: 'Legal' },
  contact: { hy: 'Կապ', en: 'Contact' },
  co: { hy: '«ՖԵՄԻԴԱ» ՍՊԸ · գրանցման համար&nbsp;02337069', en: 'FEMIDAI LLC · registration no.&nbsp;02337069' },
};
const SITE: { k: string; href: string; l: Record<Lang, string> }[] = [
  { k: 'product', href: '#', l: { hy: 'Հնարավորություններ', en: 'Product' } },
  { k: 'pricing', href: '#pricing', l: { hy: 'Սակագներ', en: 'Pricing' } },
  { k: 'faq', href: '#faq', l: { hy: 'Հարցեր', en: 'FAQ' } },
  { k: 'blog', href: '#', l: { hy: 'Բլոգ', en: 'Blog' } },
  { k: 'about', href: '#', l: { hy: 'Մեր մասին', en: 'About' } },
];
const LEGAL: { l: Record<Lang, string> }[] = [
  { l: { hy: 'Պայմաններ', en: 'Terms' } },
  { l: { hy: 'Գաղտնիություն', en: 'Privacy' } },
  { l: { hy: 'Անձնական տվյալներ', en: 'Personal data' } },
  { l: { hy: 'Չեղարկում/վերադարձ', en: 'Cancellation/refund' } },
];
const t = (k: string) => T[k][lang.value];
const year = 2026;

// in-page links scroll smoothly (like the header nav)
function go(e: Event, href: string) {
  if (href.length < 2) return;
  const el = document.getElementById(href.slice(1)); if (!el) return;
  e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// scroll-linked arrival
const root = ref<HTMLElement>();
let sc: HTMLElement | null = null; let raf = 0;
function tick() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; const el = root.value; if (!el) return;
    const vh = window.innerHeight, top = el.getBoundingClientRect().top;
    el.style.setProperty('--r', Math.min(1, Math.max(0, (vh - top) / Math.min(vh * 0.9, el.offsetHeight))).toFixed(3));
  });
}
onMounted(() => { sc = root.value?.closest('.orbit-page') as HTMLElement | null; (sc || window).addEventListener('scroll', tick, { passive: true }); window.addEventListener('resize', tick); tick(); });
onBeforeUnmount(() => { (sc || window).removeEventListener('scroll', tick); window.removeEventListener('resize', tick); cancelAnimationFrame(raf); });
</script>

<template>
  <footer ref="root" class="ft" :class="'lang-' + lang">
    <div class="in">
      <div class="top">
        <div class="lead">
          <a class="brand" href="#" aria-label="Femida">Femida</a>
          <p class="tl">{{ t('tag') }}</p>
          <a class="btn" :href="appUrl">{{ t('cta') }}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg></a>
        </div>
        <nav class="cols" aria-label="Footer">
          <div class="col">
            <p class="ch">{{ t('site') }}</p>
            <a v-for="s in SITE" :key="s.k" :href="s.href" @click="go($event, s.href)">{{ s.l[lang] }}</a>
          </div>
          <div class="col">
            <p class="ch">{{ t('legal') }}</p>
            <a v-for="(s, i) in LEGAL" :key="i" href="#">{{ s.l[lang] }}</a>
          </div>
          <div class="col">
            <p class="ch">{{ t('contact') }}</p>
            <a class="mail" href="mailto:femidai@femid.ai">femidai@femid.ai</a>
          </div>
        </nav>
      </div>

      <div class="bottom">
        <p class="co">© {{ year }} <span v-html="t('co')" /></p>
        <!-- payment marks: official logos pending [OPEN — CTO Q6] -->
        <ul class="marks" aria-label="Visa, Mastercard, ArCa"><li>VISA</li><li>Mastercard</li><li>ArCa</li></ul>
      </div>
    </div>
    <p class="mark" aria-hidden="true"><span v-for="(c, i) in 'Femida'" :key="i" :style="{ '--i': i }">{{ c }}</span></p>
  </footer>
</template>

<style scoped>
.ft { --k800:#1A1A1A; --k600:#747474; --line:rgba(26,26,26,.10);
  position:relative; background:#fff; border-top:1px solid var(--line); color:var(--k800); overflow:hidden;
  font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; -webkit-font-smoothing:antialiased; }
.in { max-width:1248px; margin:0 auto; padding:56px 20px 0; }
p { margin:0; }
a { color:inherit; text-decoration:none; }
a:focus-visible { outline:2px solid #2E61D2; outline-offset:3px; border-radius:4px; }

/* lead: logo + tagline + CTA */
.brand { display:inline-block; font-size:26px; line-height:32px; font-weight:700; letter-spacing:-.035em; }
.tl { margin-top:8px; font-size:15px; line-height:22px; color:var(--k600); }
.btn { display:inline-flex; align-items:center; gap:8px; height:44px; margin-top:24px; padding:0 20px; border-radius:999px;
  background:var(--k800); color:#fff; font-size:15px; font-weight:600; transition:background .2s ease, transform .2s ease; }
.btn svg { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s cubic-bezier(.2,.8,.2,1); }
.btn:hover { background:#333; transform:translateY(-1px); }
.btn:hover svg { transform:translateX(2px); }

/* link columns */
.cols { display:grid; grid-template-columns:1fr 1fr; gap:32px 24px; margin-top:48px; }
.col { display:flex; flex-direction:column; align-items:flex-start; gap:10px; }
.col:last-child { grid-column:1 / -1; }
.ch { margin-bottom:4px; font-size:13px; line-height:18px; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--k600); }
.lang-hy .ch { text-transform:none; letter-spacing:0; }
.col a { font-size:15px; line-height:24px; color:var(--k800); background:linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition:background-size .3s cubic-bezier(.2,.8,.2,1); }
.col a:hover { background-size:100% 1px; }

/* legal line + payment chips */
.bottom { display:flex; flex-direction:column; gap:16px; margin-top:48px; padding:24px 0; border-top:1px solid var(--line); }
.co { font-size:13px; line-height:20px; color:var(--k600); }
.marks { display:flex; gap:8px; margin:0; padding:0; list-style:none; }
.marks li { padding:4px 10px; border-radius:6px; box-shadow:inset 0 0 0 1px var(--line); font-size:12px; line-height:16px; font-weight:600; color:var(--k800); letter-spacing:.02em; }

/* closing wordmark — the header logo, set big; letters rise with the scroll */
.mark { display:flex; justify-content:center; margin:8px 0 0; font-weight:700; letter-spacing:-.05em; line-height:.78;
  font-size:min(28vw, 372px); user-select:none; padding-bottom:.08em; color:#ECECEB; }
.mark span { --k:clamp(0, calc(var(--r, 1) * 1.5 - .35 - var(--i) * .06), 1); display:inline-block;
  opacity:clamp(0, calc(var(--k) * 1.3), 1); transform:translate3d(0, calc((1 - var(--k)) * 45%), 0); }
@media (prefers-reduced-motion: reduce) { .mark span { opacity:1; transform:none; } .btn, .col a { transition:none; } }

/* tablet / desktop: lead left, columns right */
@media (min-width: 768px) {
  .in { padding:72px 24px 0; }
  .top { display:grid; grid-template-columns:repeat(12, minmax(0, 1fr)); column-gap:24px; }
  .lead, .cols { grid-column:1 / -1; }
  .cols { grid-template-columns:repeat(3, max-content); column-gap:64px; margin-top:56px; }
  .col:last-child { grid-column:auto; }
  .bottom { flex-direction:row; align-items:center; justify-content:space-between; margin-top:72px; }
}
@media (min-width: 1024px) {
  .in { padding:88px 24px 0; }
  .lead { grid-column:1 / span 4; }
  .cols { grid-column:5 / -1; justify-content:end; margin-top:0; }
  .mark { margin-top:16px; }
}
@media (min-width: 1296px) { .in { padding-left:0; padding-right:0; } }
</style>
