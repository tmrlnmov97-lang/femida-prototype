<script setup lang="ts">
import { ref, reactive, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';

// Landing hero v2 «Orbit» — the user's reference (21st.dev OrbitHero / «Mindly», 19.12.2026) ported to Vue for Femida.
// Mechanics kept 1:1: a fixed 1440×1000 stage scaled to the section width; a ring of curved panels (each cut into thin
// strips placed on a cylinder) turning around the central figure; panels on the far side go flat; two floating cards
// with connector lines; a rotating badge. Figma twin: file «Femida» aaQ9VeVoPHLGA5koTcTeqH, page «Hero», frame 14:15.
// Rendered on Henaket (Հենակետ) foundations: Blue800 header bar + Henaket buttons, Henaket greys, Noto Sans.
// DS modernization [ASSUMPTION, needs approval]: display serif Instrument Serif for the headline (Armenian swap → Noto Serif Armenian).
// Not invented: the reference's «Trusted by 50,000+» and avatars are gone; trial = 50 credits (brief). Ring content is SAMPLE [OPEN].
// The figure is the user-supplied marble Themis bust (blindfold, blue laurel, no scales; 19.12.2026) → public/hero/themis-bust.png (1396×1127, transparent).
// Posed like the reference: head centred on 720 under the CTA, face up-right, shoulders cropped by the stage bottom.

const props = withDefaults(defineProps<{ ringSeconds?: number }>(), { ringSeconds: 46 });

const base = useRuntimeConfig().app.baseURL || '/';
const appUrl = useRuntimeConfig().public.appUrl as string;
// bust as WebP in 3 widths (20.12, «чтобы трафика не жрал»): 42 / 82 / 113 KB instead of the 1.6 MB PNG; the browser picks by screen
const themis = `${base}hero/themis-bust-1396.webp`;
const themisSet = [700, 1100, 1396].map((w) => `${base}hero/themis-bust-${w}.webp ${w}w`).join(', ');

useHead({
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Noto+Sans:wght@400;500;600;700&family=Noto+Sans+Armenian:wght@400;500;600;700&family=Noto+Serif+Armenian:wght@400;500&display=swap' },
  ],
});

// Copy: Armenian is the product language (default); EN is the build-time placeholder. Toggle = dev-only pill (bottom-right),
// shown on the dev server or with ?dev — NOT part of the landing design (user 20.12: «кнопка для меня, не в лендос»).
// hy source: live femid.ai (hy/web-home-1.jpg: Հնարավորություններ, Մուտք, Փորձել անվճար) + content/outputs/copy-map.hy-en.json.
type Lang = 'hy' | 'en';
const T: Record<string, Record<Lang, string>> = {
  product: { hy: 'Հնարավորություններ', en: 'Product' },
  pricing: { hy: 'Սակագներ', en: 'Pricing' },
  blog: { hy: 'Բլոգ', en: 'Blog' },
  about: { hy: 'Մեր մասին', en: 'About' },
  signin: { hy: 'Մուտք', en: 'Sign in' },
  cta: { hy: 'Փորձել անվճար', en: 'Try for free' },
  h1a: { hy: 'Հարցրու օրենքին։', en: 'Ask the law.' },
  h1b: { hy: 'Ստացիր աղբյուրը։', en: 'Get the source.' },
  sub: { hy: 'Ֆեմիդան պատասխանում է Հայաստանի իրավունքի մասին հարցերին <br>և նշում է յուրաքանչյուր աղբյուր՝ օրենքներ, դատական որոշումներ,&nbsp;ՄԻԵԴ։', en: 'Femida answers questions about Armenian law <br>and cites every source — laws, court decisions,&nbsp;ECHR.' },
  cardLh: { hy: 'Հարցրու պարզ <br>լեզվով։', en: 'Ask in plain <br>language.' },
  cardLp: { hy: 'Ստացեք հոդվածը, <br>ոչ թե&nbsp;ենթադրություն։', en: 'Get the article, <br>not a&nbsp;guess.' },
  cardRh: { hy: 'Կցեք ձեր <br>փաստաթղթերը։', en: 'Attach your <br>documents.' },
  cardRp: { hy: 'Ֆեմիդան դրանք <br>էլ&nbsp;կկարդա։', en: 'Femida reads <br>them&nbsp;too.' },
  badge: { hy: 'ՉԿԱ ԱՂԲՅՈՒՐ · ՉԿԱ ՊԱՏԱՍԽԱՆ · ', en: 'NO SOURCE · NO ANSWER · NO SOURCE · NO ANSWER ·' },
  laws: { hy: 'Օրենքներ', en: 'Laws' }, lawsN: { hy: 'Հոդվածներ՝ հղումով։', en: 'Every article, cited.' },
  courts: { hy: 'Դատարաններ', en: 'Courts' }, courtsN: { hy: 'Որոշումներ՝ հղումով։', en: 'Decisions, cited.' },
  echr: { hy: 'ՄԻԵԴ', en: 'ECHR' }, echrN: { hy: 'Ստրասբուրգի վճիռներ։', en: 'Strasbourg case law.' },
  sources: { hy: 'Աղբյուրներ', en: 'Sources' }, sourcesN: { hy: 'Միշտ տեսանելի։', en: 'Always shown.' },
  answers: { hy: 'Պատասխաններ', en: 'Answers' }, answersN: { hy: 'Աղբյուրներով։', en: 'With sources.' },
  clarity: { hy: 'Պարզություն', en: 'Clarity' }, clarityN: { hy: 'Պարզ պատասխաններ։', en: 'Plain answers.' },
};
const lang = useState<Lang>('landing-lang', () => 'hy'); // shared with the sections below the hero (SourcesCarousel)
const t = (k: string) => T[k][lang.value];
const showLang = ref(false);
const isStill = ref(false);
const isMobile = ref(false); // < 640px → the 390 layout (breakpoint scale 1440 / 1024 / 390)
const isTab = ref(false); // 640–1023: compact fixed bar with the menu sheet
const menuOpen = ref(false);
// menu open (phone / tablet): the page under it doesn't scroll, Esc closes it
const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') menuOpen.value = false; };
watch(menuOpen, (o) => {
  const pg = document.querySelector<HTMLElement>('.orbit-page'); if (pg) pg.style.overflow = o ? 'hidden' : '';
  if (o) window.addEventListener('keydown', onEsc); else window.removeEventListener('keydown', onEsc);
});
function setLang(l: Lang) {
  lang.value = l;
  try { localStorage.setItem('oh-lang', l); } catch {}
  document.documentElement.lang = l;
  root.value?.querySelectorAll<HTMLElement>('[data-k]').forEach((el) => { el.textContent = t(el.dataset.k!); });
  nextTick(() => fit?.()); // the phone layout depends on the sub's height (hy runs a line longer)
}

type Panel = [number, number, number, number, string, any?];
// [angle, arc, y, height, kind, content] — geometry 1:1 with the reference ring
// Ring = the reference OrbitHero ring 1:1 (19.12.2026, user: «эти крутящиеся карточки… сделай так же, я же тебе код отправил»):
// same 14 panels (angle, arc, y, height), same glass / photo-tile / dark kinds, same card anatomy (27px icon tile, 19.5px title,
// 10.4px note). Copy is Femida's (one short word + a note, like the reference); icon tiles are Femida blue tints;
// photo tiles are the reference's own images (public/hero/ring-{m,n,h}.webp).
// Femida-themed tiles (20.12): m = scales of justice, n = courthouse columns, h = open law book (b/w, generated in Figma AI).
const IMG: Record<string, string> = { m: `${base}hero/ring-scales.webp`, n: `${base}hero/ring-columns.webp`, h: `${base}hero/ring-book.webp` }; // 600w WebP, ~7 KB each
const CHAT = '<svg viewBox="0 0 12 12"><path d="M6 1.3C3.2 1.3 1.2 3.1 1.2 5.4c0 1.2.6 2.3 1.6 3l-.4 2 2.1-1.1c.5.1 1 .2 1.5.2 2.8 0 4.8-1.8 4.8-4.1S8.8 1.3 6 1.3z" fill="#fff"/></svg>';
// Every panel = the ECHR card's size (user 19.12: «все этого размера, тонкие и длинные»): arc 38.9° × 74px.
const A = 38.9, PH = 74;
const P: Panel[] = [
  [-18.1, A, -34.3, PH, 'card', ['ic-a', 'laws', 'lawsN']],
  [-4.9, A, 102, PH, 'card', ['ic-b', 'courts', 'courtsN']],
  [47.3, A, 43.6, PH, 'card', ['ic-c', 'echr', 'echrN']],
  [-50, A, 86.4, PH, 'tile', 'm'], [44.3, A, 157.6, PH, 'tile', 'n'],
  [-100, A, -30, PH, 'card', ['ic-d', 'sources', 'sourcesN']], [100, A, -22, PH, 'blank'], [-145, A, 90, PH, 'tile', 'h'],
  [125, A, 110, PH, 'card', ['ic-e', 'answers', 'answersN']], [165, A, -30, PH, 'card', ['ic-f', 'clarity', 'clarityN']],
];

function inner(k: string, x: any, W: string, H: number) {
  if (k === 'card') {
    return `<div class="pn glass" style="width:${W}px;height:${H}px"><div class="ct"><i class="${x[0]}">${CHAT}</i><span class="tx"><b data-k="${x[1]}">${t(x[1])}</b><small data-k="${x[2]}">${t(x[2])}</small></span></div></div>`;
  }
  if (k === 'tile') return `<div class="pn tile" style="width:${W}px;height:${H}px;background-image:url(${IMG[x]});background-position:50% 50%"></div>`;
  return `<div class="pn ${k}" style="width:${W}px;height:${H}px"></div>`;
}

const root = ref<HTMLElement | null>(null);
const bar = ref<HTMLElement | null>(null); // fixed nav layer (teleported to body) — same scale as the stage
const navLinks = ['product', 'pricing', 'blog', 'about'];
// nav targets that exist on this page scroll smoothly to their section (Pricing → #pricing); the rest are placeholders
const SECTIONS: Record<string, string> = { pricing: 'pricing' };
const navHref = (l: string) => (SECTIONS[l] ? `#${SECTIONS[l]}` : '#');
function navGo(e: Event, l: string) {
  menuOpen.value = false;
  const el = SECTIONS[l] && document.getElementById(SECTIONS[l]); if (!el) return;
  e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const ind = reactive({ x: 0, w: 0, o: 0 });
// offsetLeft/offsetWidth are layout values — unaffected by the stage's scale transform
const moveInd = (e: Event) => { const a = e.currentTarget as HTMLElement; ind.x = a.offsetLeft; ind.w = a.offsetWidth; ind.o = 1; };
const showGrid = ref(false); // ?grid → 12-col overlay
const showStates = ref(false); // ?states → all button states in a row
const spinRef = ref<HTMLDivElement | null>(null);
let ro: ResizeObserver | null = null;
let fit: (() => void) | null = null;
let ensureRing: (() => void) | null = null; // builds the 3D ring once, only on desktop layouts
let raf = 0;
let io: IntersectionObserver | null = null;
let pathEl: HTMLDivElement | null = null;

onMounted(() => {
  const el = root.value!, spin = spinRef.value!;
  // Fit the whole 1440×1000 composition into the viewport (width AND height), centred — so a 13" laptop sees it uncut.
  // Phone (< 640): a 390-wide composition scaled to the width whose HEIGHT follows the screen, so the whole hero fits
  // one screen with no scroll (user 20.12): CTA pinned 24px above the bottom, the bust fills the room between the sub and the CTA.
  fit = () => {
    const w = el.clientWidth, h = window.innerHeight, m = w < 640;
    isMobile.value = m; isTab.value = !m && w < 1024; if (!m && !isTab.value) menuOpen.value = false;
    const s = m ? w / 390 : Math.min(w / 1440, h / 1000);
    for (const t of [el, bar.value]) if (t) {
      t.style.setProperty('--oh-s', String(s));
      t.style.setProperty('--oh-x', m ? '0px' : `${Math.max(0, (w - 1440 * s) / 2)}px`);
    }
    // fixed bar bottom edge — sections below clear it. Desktop/tablet bar is unscaled, on the page grid (user 20.12 «нав бар по сетке»)
    document.documentElement.style.setProperty('--bar-h', `${m ? Math.round(68 * s) : (w < 1280 ? 80 : 88)}px`);
    ensureRing?.();
    if (m) {
      const H = Math.max(560, Math.round(h / s));                        // stage height in 390-space
      const sub = el.querySelector<HTMLElement>('.sub');
      const top = sub ? sub.offsetTop + sub.offsetHeight + 16 : 300;     // bust starts under the sub
      const bh = Math.max(240, Math.min(540, H - 4 - top));               // bust height (1396×1127 art), foot ends at the bottom — fills the room under the sub
      const bw = bh * 1396 / 1127;
      el.style.setProperty('--m-h', `${H}px`);
      el.style.setProperty('--m-bt', `${H - 4 - bh}px`);
      el.style.setProperty('--m-bh', `${bh}px`);
      el.style.setProperty('--m-bw', `${bw}px`);
      el.style.setProperty('--m-bl', `${195 - bw / 2}px`);
      // ring sits on the head exactly as on desktop (bust 722 @353/442 → ring 720/688, perspective 1980 @ +196/+64),
      // scaled with the bust; ring ×0.73 of desktop so it stays inside a 360–430 screen
      const k = bw / 722, bl = 195 - bw / 2, bt = H - 4 - bh, rl = bl + 367 * k, rt = bt + 246 * k;
      el.style.setProperty('--m-rl', `${rl}px`);
      el.style.setProperty('--m-rt', `${rt}px`);
      // ring size fixed in 390-space (not tied to the bust): front cards stay legible, only the turning sides slip past the edges
      const f = Math.min(0.5, 0.8 * k); el.style.setProperty('--m-rs', String(f));
      el.style.setProperty('--m-pp', `${2480 * f}px`);
      el.style.setProperty('--m-po', `${rl + 196 * k}px ${rt + 64 * k}px`);
    }
  };
  ro = new ResizeObserver(fit); ro.observe(el); window.addEventListener('resize', fit); fit();

  { const q = location.search.match(/[?&]lang=(hy|en)/); let saved: string | null = null; try { saved = localStorage.getItem('oh-lang'); } catch {}
    lang.value = (q?.[1] || saved || 'hy') as Lang; document.documentElement.lang = lang.value; }
  showLang.value = import.meta.dev || /[?&]dev/.test(location.search);
  showGrid.value = /[?&]grid/.test(location.search);
  showStates.value = /[?&]states/.test(location.search);
  const still = navigator.webdriver || /[?&]still/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  isStill.value = still; // reactive: a manual classList.add was wiped when :class re-rendered on a language change
  // ring is built after the first paint (headline + bust show at once), with fewer strips on phones, and pauses off-screen
  const build = () => {
  const R = 339, MAXSTEP = isMobile.value ? 4.6 : 3.4, SPEED = 360 / props.ringSeconds; // phones: fewer strips (lighter), same look at ×0.55
  pathEl = document.createElement('div'); pathEl.className = 'path';
  pathEl.style.cssText = `width:${2 * (R + 3)}px;height:${2 * (R + 3)}px;left:${-(R + 3)}px;top:${-(R + 3)}px;transform:translateY(-52px) rotateX(90deg)`;
  spin.parentNode!.insertBefore(pathEl, spin);
  const panels = P.map((p) => {
    const [phi, arc, y, H, k] = p, n = Math.ceil(arc / MAXSTEP), d = arc / n, rad = Math.PI / 180,
      W = R * arc * rad, slice = W / n, chord = 2 * R * Math.sin(d * rad / 2) + 1.2, pe = document.createElement('div');
    let html = '';
    pe.className = 'pnl';
    for (let i = 0; i < n; i++) {
      const a = phi - arc / 2 + d * (i + 0.5);
      html += `<div class="st" style="width:${chord.toFixed(2)}px;height:${H}px;left:${(-chord / 2).toFixed(2)}px;top:${y - H / 2}px;transform:rotateY(${a.toFixed(3)}deg) translateZ(${(R * Math.cos(d * rad / 2)).toFixed(2)}px)"><div style="position:absolute;top:0;left:${(-(i * slice) - (chord - slice) / 2).toFixed(2)}px">${inner(k, p[5], W.toFixed(1), H)}</div></div>`;
    }
    pe.innerHTML = html; spin.appendChild(pe);
    return { el: pe, phi, back: null as boolean | null };
  });
  const place = (a: number) => {
    spin.style.transform = `rotateY(${a.toFixed(2)}deg)`;
    panels.forEach((p) => { const b = Math.cos((p.phi + a) * Math.PI / 180) < 0.02; if (b !== p.back) { p.back = b; p.el.classList.toggle('bk', b); } });
  };
  place(0);
  if (still) return;
  let onScreen = true;
  io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }); io.observe(el);
  const t0 = performance.now();
  const f = (now: number) => { if (onScreen) place((now - t0) / 1000 * SPEED); raf = requestAnimationFrame(f); };
  f(t0);
  };
  const ric = (window as any).requestIdleCallback as ((cb: () => void, o?: { timeout: number }) => number) | undefined;
  let built = false; // phones build it too again (user 20.12: «в мобилке верни карусель… максимально эстетично и аккуратно»)
  ensureRing = () => { if (built) return; built = true; if (ric) ric(build, { timeout: 400 }); else setTimeout(build, 60); };
  ensureRing();
});
onBeforeUnmount(() => { window.removeEventListener('keydown', onEsc); ro?.disconnect(); io?.disconnect(); if (fit) window.removeEventListener('resize', fit); cancelAnimationFrame(raf); pathEl?.remove(); });
</script>

<template>
  <!-- Nav bar stays on every screen (user 20.12: «нав бар всегда должен оставаться»): the bar lives in a fixed layer teleported
       to body (the page scrolls/parallaxes the hero, which would carry it away). Desktop/tablet: real size on the page grid; phone: 390-space. -->
  <Teleport to="body">
    <div ref="bar" class="oh oh-bar" :class="['lang-' + lang, { still: isStill, m: isMobile, tab: isTab }]">
      <div class="oh-stage bar-stage">
        <!-- Header v2 (19.12.2026, «современный хедер»): floating glass bar on the grid (96–1344), sliding hover pill in the nav,
             ghost «Sign in», Button v4 (Default). Henaket base: 40h controls, 14/24 text, Noto Sans. -->
        <header class="abs hdr in-nav">
          <a class="brand" href="#"><span class="word">Femida</span></a>
          <nav class="nav" aria-label="Main" @mouseleave="ind.o = 0">
            <span class="nav-ind" :style="{ left: ind.x + 'px', width: ind.w + 'px', opacity: ind.o }" aria-hidden="true" />
            <a v-for="l in navLinks" :key="l" :href="navHref(l)" @click="navGo($event, l)" @mouseenter="moveInd" @focus="moveInd" @blur="ind.o = 0">{{ t(l) }}</a>
          </nav>
          <div class="right">
            <a class="ghost" :href="appUrl">{{ t('signin') }}</a>
            <a class="hk-btn lg pri" :href="appUrl">{{ t('cta') }}<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg></a>
            <button v-if="isMobile || isTab" type="button" class="mnu" :class="{ open: menuOpen }" :aria-expanded="menuOpen" aria-controls="oh-menu"
                    :aria-label="lang === 'hy' ? 'Մենյու' : 'Menu'" @click="menuOpen = !menuOpen"><span /><span /></button>
          </div>
        </header>
      </div>
      <!-- phone / tablet menu v2 (20.12, «бургер раскрой по-современнее»): a full-screen frosted panel under the bar (real px, outside
           the scaled stage) — big links on hairlines that rise in one by one, the blue CTA + mail at the foot. Sign in stays in the bar. -->
      <Transition name="mm">
        <div v-if="(isMobile || isTab) && menuOpen" id="oh-menu" class="mm" @click.self="menuOpen = false">
          <nav class="mm-nav" aria-label="Main">
            <a v-for="(l, i) in navLinks" :key="l" class="mm-a" :style="{ '--i': i }" :href="navHref(l)" @click="navGo($event, l)">
              <span>{{ t(l) }}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg>
            </a>
          </nav>
          <div class="mm-foot" :style="{ '--i': navLinks.length }">
            <a class="hk-btn lg pri mm-cta" :href="appUrl">{{ t('cta') }}</a>
            <a class="mm-mail" href="mailto:femidai@femid.ai">femidai@femid.ai</a>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
  <section ref="root" class="oh" :class="['lang-' + lang, { still: isStill, m: isMobile }]" aria-labelledby="oh-title">
    <div class="oh-stage">

      <h1 id="oh-title" class="abs h1" :class="lang"><span class="l1">{{ t('h1a') }}</span><span class="l2">{{ t('h1b') }}</span></h1>
      <p class="abs sub" v-html="t('sub')" />
      <div v-if="showStates" class="abs states" aria-hidden="true">
        <span v-for="st in ['', 'is-hover', 'is-pressed', 'is-focus', 'is-disabled', 'is-loading']" :key="st" class="hk-btn lg pri" :class="st">Try it free<svg class="ico" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" /></svg><i class="ring" /></span>
      </div>

      <!-- connectors end exactly on the ends of the visible ring arc (a=180° → 378,687 · a=0° → 1057,656, probed from the live 3D path)
           and arrive along its tangent, so card → line → ring reads as one stroke. Re-probe if the ring moves. -->
      <svg class="abs lines" viewBox="0 0 1440 1000" aria-hidden="true">
        <path class="base" style="--len:320" d="M200 446C200 560 290 600 344 651" />
        <path class="base" style="--len:320" d="M1237 536C1237 590 1110 580 1091 617" />
        <path class="pulse" d="M200 446C200 560 290 600 344 651" />
        <path class="pulse r" d="M1237 536C1237 590 1110 580 1091 617" />
      </svg>
      <div class="abs scene" aria-hidden="true"><div class="world">
        <img class="man" :src="themis" :srcset="themisSet" sizes="(max-width: 639px) 140vw, 50vw" alt="" fetchpriority="high" decoding="async">
        <div class="ringwrap"><div class="orb"><div ref="spinRef" class="spin" /></div></div>
      </div></div>

      <div class="card cardL"><div class="float">
        <span class="mark spark" aria-hidden="true"><svg class="main" viewBox="-11 -12 22 24"><path d="M0-12C.8-3.2 2.4-1.2 10 0C2.4 1.2.8 3.2 0 12C-.8 3.2-2.4 1.2-10 0C-2.4-1.2-.8-3.2 0-12Z" /></svg><svg class="mini" viewBox="-11 -12 22 24"><path d="M0-12C.8-3.2 2.4-1.2 10 0C2.4 1.2.8 3.2 0 12C-.8 3.2-2.4 1.2-10 0C-2.4-1.2-.8-3.2 0-12Z" /></svg></span>
        <h4 v-html="t('cardLh')" />
        <p v-html="t('cardLp')" />
      </div></div>
      <div class="card cardR"><div class="float">
        <span class="stack" aria-hidden="true"><i class="f-pdf">PDF</i><i class="f-doc">DOC</i><i class="f-jpg">JPG</i><i class="f-add"><svg viewBox="0 0 12 12"><path d="M6 1.5v9M1.5 6h9" /></svg></i></span>
        <h4 v-html="t('cardRh')" />
        <p v-html="t('cardRp')" />
      </div></div>
      <!-- phone CTA: full-width button over the foot of the bust (user mock 20.12); desktop keeps the CTA in the header only -->
      <a v-if="isMobile" class="abs mcta hk-btn lg pri" :href="appUrl">{{ t('cta') }}</a>

      <div class="abs badge" aria-hidden="true">
        <svg class="bspin" viewBox="0 0 90 90"><defs><path id="oh-circ" d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" /></defs>
          <text><textPath href="#oh-circ" startOffset="0" textLength="222">{{ t('badge') }}</textPath></text></svg>
        <span class="sect serif">§</span>
      </div>

      <div v-if="showGrid" class="abs grid" aria-hidden="true"><i v-for="n in 12" :key="n" /></div>


    </div>
    <!-- DEV ONLY — language switch for review, not a landing element -->
    <!-- teleported: the page pins/scales the hero on scroll (orbit.vue), which would trap a fixed child inside it -->
    <Teleport to="body"><div v-if="showLang" class="devlang" role="group" aria-label="Language (dev)">
      <button type="button" :class="{ on: lang === 'hy' }" @click="setLang('hy')">HY</button>
      <button type="button" :class="{ on: lang === 'en' }" @click="setLang('en')">EN</button>
    </div></Teleport>
  </section>
</template>

<style scoped>
/* Henaket v1.2.3 values (file XLSKYy4MAAJNTxDJM9Jvhi): Blue800 #355C8C, Blue900 #2A4A70, Blue700 #5A7AA2, Blue600 #8099B8,
   Blue300 #CBD6E3, Blue200 #DDE5EE, Link #004D99, TextBlack800 #1A1A1A / 700 #454545 / 600 #747474 / 300 #DCDCDC,
   BackgroundAlternative #F5F5F5, Success #358000, Successlight #EEFFE2, Infolight #E2F2FB, Focus #BD13B8. */
/* Modernised blue (19.12.2026, user: «синий по-современнее, с градиентом») — replaces Henaket Blue800/600/700/200 on the hero:
   navy #132A5C → blue #2E61D2 gradients, accent #2550B5, tints #EEF3FD / #DCE6FA / #B9CBF0. No glow. */
.oh { --fb-navy:#132A5C; --fb-700:#1F4597; --fb-600:#2550B5; --fb-500:#2E61D2; --fb-400:#3A6EE0; --fb-50:#EEF3FD; --fb-100:#DCE6FA; --fb-200:#B9CBF0;
  --g-hdr:linear-gradient(100deg,#132A5C 0%,#1F4597 55%,#2E61D2 100%);
  --g-pri:linear-gradient(180deg,#3A6EE0 0%,#2550B5 100%);
  --g-pri-h:linear-gradient(180deg,#4579E8 0%,#2A59C2 100%);
  --b800:#355C8C; --b900:#2A4A70; --b700:#5A7AA2; --b600:#8099B8; --b300:#CBD6E3; --b200:#DDE5EE; --link:#2550B5;
  --k800:#1A1A1A; --k700:#454545; --k600:#747474; --k300:#DCDCDC; --bg:#F5F5F5;
  position:relative; width:100%; height:calc(1000px * var(--oh-s,1)); overflow:hidden; background:var(--bg); }
.oh :deep(*) { box-sizing:border-box; }
.oh-stage { position:absolute; left:0; top:0; width:1440px; height:1000px; transform:translateX(var(--oh-x,0px)) scale(var(--oh-s,1)); transform-origin:0 0;
  font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; color:var(--k800); -webkit-font-smoothing:antialiased; text-align:left; }
.oh a { color:inherit; text-decoration:none; }
.abs { position:absolute; }
.serif { font-family:'Instrument Serif','Noto Serif Armenian',Georgia,serif; font-weight:400; }

/* header — Henaket Simple + Button */
/* Header v2.1 (19.12.2026, «слишком мелкий»): floating glass bar 1248×72 at 96/16 (grid edges), r16; standard desktop sizes —
   wordmark 26/32, nav 15/24 Medium in 44h items, ghost + CTA 48h (Button Large) so the CTA sits 12/12/12 inside the bar */
.hdr { left:96px; top:16px; width:1248px; height:72px; padding:0 12px 0 28px; border-radius:16px; display:grid; grid-template-columns:1fr auto 1fr; align-items:center; color:var(--k800);
  background:rgba(255,255,255,.66); -webkit-backdrop-filter:blur(16px) saturate(1.4); backdrop-filter:blur(16px) saturate(1.4);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.9), 0 0 0 1px rgba(26,26,26,.06), 0 1px 2px rgba(26,26,26,.04), 0 12px 32px -16px rgba(26,26,26,.18); z-index:40; }
.brand { display:flex; align-items:center; justify-self:start; }
.word { font-size:26px; line-height:32px; font-weight:700; letter-spacing:-.035em; }
.nav { position:relative; display:flex; gap:4px; }
.nav a { position:relative; z-index:1; height:44px; padding:10px 16px; border-radius:8px; font-size:15px; line-height:24px; font-weight:500; color:var(--k700); transition:color .2s ease; }
.nav a:hover, .nav a:focus-visible { color:var(--k800); }
.nav-ind { position:absolute; top:0; height:44px; border-radius:8px; background:rgba(26,26,26,.05); pointer-events:none;
  transition:left .32s cubic-bezier(.2,.8,.2,1), width .32s cubic-bezier(.2,.8,.2,1), opacity .2s ease; }
.right { display:flex; align-items:center; justify-self:end; gap:4px; }
.ghost { height:48px; padding:12px 20px; border-radius:8px; font-size:15px; line-height:24px; font-weight:600; color:var(--k800); transition:background .2s ease; }
.ghost:hover { background:rgba(26,26,26,.05); }
.ghost:active { background:rgba(26,26,26,.08); }

/* Button v4 (19.12.2026, user: «чутка скруглим, по-современнее, состояния мягкие»).
   Henaket base (Default 40h pad 8/16 · Large 48h pad 12/24, Button Text 14/24 · 16/24) → modernised: r8, SemiBold,
   gradient fill on ::before + hover tint on ::after (opacity cross-fade — gradients can't transition), 1px light rim,
   soft two-layer shadow, 1px lift on hover, gentle press, 2px focus ring with a 2px gap, calm disabled, inline loading.
   .is-* classes force a state for review (?states strip, Figma variants 1:1). */
.hk-btn { position:relative; isolation:isolate; display:inline-flex; align-items:center; justify-content:center; gap:8px;
  height:40px; padding:8px 16px; border-radius:8px; font-size:14px; line-height:24px; font-weight:600; white-space:nowrap; cursor:pointer;
  transition:transform .2s cubic-bezier(.2,.8,.2,1), box-shadow .25s ease, color .2s ease; }
.hk-btn.lg { height:48px; padding:12px 24px; font-size:16px; }
.hk-btn .ico { width:16px; height:16px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s cubic-bezier(.2,.8,.2,1); }
.hk-btn::before, .hk-btn::after { content:''; position:absolute; inset:0; border-radius:inherit; z-index:-1; transition:opacity .25s ease, filter .2s ease, background .25s ease; }
.hk-btn.pri { color:#fff;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.14), inset 0 1px 0 rgba(255,255,255,.22), 0 1px 2px rgba(19,42,92,.16), 0 4px 12px -6px rgba(37,80,181,.45); }
.hk-btn.pri::before { background:linear-gradient(180deg,#3A6EE0 0%,#2550B5 100%); }
.hk-btn.pri::after { background:linear-gradient(180deg,#4A7DEA 0%,#2C5CC6 100%); opacity:0; }
/* hover — lighter, lifts 1px, shadow grows a little, arrow nudges */
.hk-btn.pri:hover, .hk-btn.pri.is-hover { transform:translateY(-1px);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.18), inset 0 1px 0 rgba(255,255,255,.26), 0 2px 4px rgba(19,42,92,.14), 0 10px 20px -8px rgba(37,80,181,.5); }
.hk-btn.pri:hover::after, .hk-btn.pri.is-hover::after { opacity:1; }
.hk-btn:hover .ico, .hk-btn.is-hover .ico { transform:translateX(2px); }
/* pressed — settles back, a touch darker, shadow tucks in */
.hk-btn.pri:active, .hk-btn.pri.is-pressed { transform:translateY(0) scale(.985); transition-duration:.08s;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.1), inset 0 1px 2px rgba(10,25,60,.25), 0 1px 1px rgba(19,42,92,.12); }
.hk-btn.pri:active::after, .hk-btn.pri.is-pressed::after { opacity:0; }
.hk-btn.pri:active::before, .hk-btn.pri.is-pressed::before { filter:brightness(.9); }
/* focus (keyboard) — soft blue ring with a gap, AA 3:1+ against the page */
.oh a:focus { outline:none; }
.oh a:focus-visible { outline:2px solid #2E61D2; outline-offset:2px; border-radius:6px; }
.hk-btn:focus-visible, .hk-btn.is-focus { outline:none;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.14), inset 0 1px 0 rgba(255,255,255,.22), 0 0 0 2px #F5F5F5, 0 0 0 4px #2E61D2; }
/* disabled — flat, quiet, no shadow, no motion */
.hk-btn.pri[aria-disabled="true"], .hk-btn.pri.is-disabled { color:#98A2B3; cursor:not-allowed; transform:none; box-shadow:inset 0 0 0 1px #DCE1EA; }
.hk-btn.pri[aria-disabled="true"]::before, .hk-btn.pri.is-disabled::before { background:#E8ECF3; }
.hk-btn.pri[aria-disabled="true"]::after, .hk-btn.pri.is-disabled::after { opacity:0; }
/* loading — label stays (no layout jump), a thin ring replaces the arrow */
.hk-btn.is-loading { cursor:progress; pointer-events:none; }
.hk-btn.is-loading .ico { display:none; }
.hk-btn.is-loading::marker { content:none; }
.hk-btn .ring { display:none; width:16px; height:16px; border-radius:50%; border:2px solid rgba(255,255,255,.35); border-top-color:#fff; animation:oh-spin .8s linear infinite; }
.hk-btn.is-loading .ring { display:block; }
/* ?states review strip */
.states { left:0; right:0; top:900px; display:flex; justify-content:center; gap:16px; z-index:60; }


/* headline */
.h1 { left:0; right:0; top:136px; text-align:center; margin:0; font-family:'Instrument Serif','Noto Serif Armenian',Georgia,serif; font-weight:400; color:var(--k800); }
.h1 .l1, .h1 .l2 { display:block; font-size:108px; line-height:96px; letter-spacing:-.03em; }
.h1 .l2 { font-style:italic; }
/* Armenian: Noto Serif Armenian is wider than Instrument Serif and has no italic → smaller size, upright line 2, no synthetic slant */
.h1.hy .l1, .h1.hy .l2 { font-size:80px; line-height:92px; letter-spacing:-.02em; }
.h1.hy .l2 { font-style:normal; font-weight:500; }
/* Armenian runs ~25% longer: smaller type in the floating cards, 3-line note allowed; badge = one phrase, wider tracking off */
.oh.lang-hy :deep(.pn b) { font-size:17px; letter-spacing:-.01em; }
.oh.lang-hy .card h4 { top:76px; font-size:16px; line-height:20px; }
.oh.lang-hy .card p { top:122px; font-size:12px; line-height:16px; }
.oh.lang-hy .badge text { font-size:10.4px; letter-spacing:.02em; }
.devlang { position:fixed; right:16px; bottom:16px; z-index:50; display:flex; gap:2px; padding:3px; border-radius:10px; background:rgba(26,26,26,.86); box-shadow:0 4px 16px rgba(0,0,0,.18); font:600 12px/1 'Noto Sans',system-ui,sans-serif; }
.devlang button { height:28px; padding:0 10px; border:0; border-radius:7px; background:transparent; color:rgba(255,255,255,.6); cursor:pointer; font:inherit; letter-spacing:.04em; }
.devlang button.on { background:#fff; color:#1A1A1A; }
@media (max-width:639px) { .devlang { bottom:auto; top:84px; right:12px; } } /* phones: under the bar, clear of the CTA (dev-only toggle) */
.sub { left:0; right:0; top:344px; margin:0; text-align:center; font-size:18px; line-height:28px; color:var(--k700); }

/* centre: the figure inside its ring of sources */
.scene { left:0; top:0; width:1440px; height:1000px; perspective:1980px; perspective-origin:916px 752px; pointer-events:none; }
.world { position:absolute; inset:0; transform-style:preserve-3d; }
.man { position:absolute; left:353px; top:442px; width:722px; height:583px; max-width:none; transform:translateZ(0); 
  -webkit-mask-image:linear-gradient(#000 70%, transparent 95.5%); mask-image:linear-gradient(#000 70%, transparent 95.5%); } /* drapery dissolves into the next section instead of a hard cut at the stage edge (1000) */
.ringwrap { position:absolute; left:720px; top:688px; width:0; height:0; transform-style:preserve-3d; }
.orb { position:absolute; left:0; top:0; transform-style:preserve-3d; transform:scale3d(1.1,1.1,1.1) rotateX(15.7deg) rotateZ(-2.8deg); }
.spin { position:absolute; left:0; top:0; transform-style:preserve-3d; will-change:transform; }
.oh :deep(.pnl) { position:absolute; left:0; top:0; transform-style:preserve-3d; }
.oh :deep(.path) { position:absolute; border-radius:50%; box-shadow:inset 0 0 0 1px rgba(30,30,30,.15); clip-path:inset(0 0 50% 0); }
.oh :deep(.st) { position:absolute; overflow:hidden; transition:opacity .5s; }
/* ring panels — reference values 1:1 */
.oh :deep(.pn) { position:absolute; left:0; top:0; border-radius:14px; overflow:hidden; }
.oh :deep(.pn.glass) { background:linear-gradient(100deg,#efefed,#f8f8f7 42%,#e3e3e1); box-shadow:inset 0 0 0 1px #fff, inset 0 -14px 24px rgba(0,0,0,.04); }
.oh :deep(.pn.tile) { background:#ccc center/cover no-repeat; box-shadow:inset 0 0 0 2px rgba(255,255,255,.6); }
.oh :deep(.pn.blank) { /* blank pale panel (20.12, user screenshot): opaque, light grey edges → white centre, white rim, soft depth. No image, no text. */
  background:linear-gradient(100deg,#e6e6e4 0%,#f3f3f2 38%,#fbfbfa 52%,#f0f0ef 72%,#e2e2e0 100%);
  box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.95), inset 0 -14px 22px rgba(0,0,0,.035), inset 0 10px 18px rgba(255,255,255,.6); }
.oh :deep(.pn .ct) { position:absolute; inset:0; display:flex; align-items:center; gap:12px; padding:0 19px; transition:opacity .35s; } /* icon 36 in a 74 panel → 19 top/bottom = 19 left: one outer inset */
.oh :deep(.bk .pn .ct) { opacity:0; }
.oh :deep(.bk .pn), .oh :deep(.bk .pn.tile), .oh :deep(.bk .pn.blank) { background:#ebebe9 !important; box-shadow:none; }
.oh :deep(.pn i) { flex:none; width:36px; height:36px; border-radius:10px; display:grid; place-items:center; box-shadow:inset 0 1px 0 rgba(255,255,255,.55); }
.oh :deep(.pn i svg) { width:16px; height:16px; }
.oh :deep(.pn .tx) { display:flex; flex-direction:column; gap:2px; min-width:0; } /* 22 + 2 + 14 = 38 ≈ icon height → one optical centre */
.oh :deep(.pn b) { display:block; font-size:19.5px; font-weight:500; letter-spacing:-.025em; color:#191919; line-height:22px; white-space:nowrap; }
.oh :deep(.pn small) { display:block; font-size:11px; line-height:14px; color:#7d7c79; letter-spacing:-.005em; white-space:nowrap; }
/* icon tiles: the reference's pastel-gradient tiles, re-tinted to Femida blue */
.oh :deep(.ic-a) { background:linear-gradient(150deg,#cfe0ff,#6f9cf2); }
.oh :deep(.ic-b) { background:linear-gradient(150deg,#b9d4ff,#5e8ff0); }
.oh :deep(.ic-c) { background:linear-gradient(150deg,#a9c4fb,#2e61d2); }
.oh :deep(.ic-d) { background:linear-gradient(150deg,#d6e2ff,#8aa9ee); }
.oh :deep(.ic-e) { background:linear-gradient(150deg,#c4d6fb,#4a7dea); }
.oh :deep(.ic-f) { background:linear-gradient(150deg,#e0e8f8,#9fb3db); }

.lines { left:0; top:0; width:1440px; height:1000px; pointer-events:none; overflow:visible; }
.lines path { fill:none; stroke:var(--k300); stroke-width:1.1; }
.lines .pulse { stroke:var(--k600); stroke-width:1.4; stroke-linecap:round; stroke-dasharray:26 600; animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both; }
.lines .pulse.r { animation-delay:4.4s; }

/* floating cards */
.card { position:absolute; border-radius:26px; background:#fff; box-shadow:0 1px 2px rgba(26,26,26,.05), 0 28px 56px -24px rgba(26,26,26,.26); }
.cardL { left:96px; top:256px; width:188px; height:188px; transform:rotate(-6deg); }
.cardR { left:1156px; top:352px; width:188px; height:188px; transform:rotate(8deg); }
.float { position:absolute; inset:0; border-radius:inherit; }
/* AI icon v3.1 (20.12, user: «увеличь чутка и анимашку сочнее»): the page's ✦, 22px, springy breath — tucks in while turning,
   overshoots past full size, settles (90° turn = seamless loop); at the overshoot a tiny ✦ twinkles at the top-right. Ink only. */
.card .spark svg { fill:var(--k800); }
.card .spark .main { width:21px; height:23px; animation:oh-breath 3.2s cubic-bezier(.45,0,.4,1) infinite; }
.card .spark .mini { position:absolute; left:24px; top:5px; width:7px; height:8px; transform:scale(0); animation:oh-mini 3.2s ease-in-out infinite; }
.oh.still .card .spark svg { animation:none; }
@keyframes oh-breath { 0% { transform:scale(1) rotate(0deg); } 38% { transform:scale(.7) rotate(45deg); } 58% { transform:scale(1.14) rotate(78deg); } 74%, 100% { transform:scale(1) rotate(90deg); } }
@keyframes oh-mini { 0%, 44% { transform:scale(0) rotate(0deg); } 60% { transform:scale(1) rotate(45deg); } 80%, 100% { transform:scale(0) rotate(90deg); } }
.card .mark { position:absolute; left:24px; top:24px; width:36px; height:36px; border-radius:50%; background:var(--bg); display:grid; place-items:center; font-size:24px; line-height:1; }
/* right card v2 (20.12, user pick «2» from the Mindly avatar-stack ref, «людей не вариант»): an overlapping stack of file formats
   + a white «+» → attach documents (file-attached chat state, brief). The format colours are the one bright spot; 2px white rings split the circles. */
.cardR .stack { position:absolute; left:24px; top:24px; display:flex; }
/* v2.1 «soft tints» was tried and reverted (user: «было круто, откати») — bright format gradients are the intended accent. */
.cardR .stack i { width:40px; height:40px; margin-left:-10px; border-radius:50%; display:grid; place-items:center; box-shadow:0 0 0 2.5px #fff;
  font:700 9.5px/1 'Noto Sans',system-ui,sans-serif; font-style:normal; letter-spacing:.04em; color:#fff; }
.cardR .stack i:first-child { margin-left:0; }
.cardR .stack i:not(.f-add) { padding-right:10px; } /* centre the label in the visible 30px, not under the next circle */
.cardR .stack .f-pdf { background:linear-gradient(160deg,#F0625A,#D9342B); }
.cardR .stack .f-doc { background:linear-gradient(160deg,#4A7DEA,#2550B5); }
.cardR .stack .f-jpg { background:linear-gradient(160deg,#F7B84B,#E8931A); }
.cardR .stack .f-add { background:#fff; box-shadow:0 0 0 2.5px #fff, 0 2px 10px rgba(26,26,26,.14); }
.cardR .stack .f-add svg { width:12px; height:12px; stroke:var(--k800); stroke-width:1.6; stroke-linecap:round; fill:none; }
.card h4 { position:absolute; margin:0; font-size:18px; line-height:22px; font-weight:600; color:var(--k800); }
.card p { position:absolute; margin:0; font-size:14px; line-height:19px; color:var(--k600); }
.cardL h4 { left:24px; top:80px; } .cardL p { left:24px; top:128px; }
.cardR h4 { left:24px; top:80px; } .cardR p { left:24px; top:128px; }

/* badge */
.badge { left:1254px; top:136px; width:90px; height:90px; }
.badge .bspin { position:absolute; left:0; top:0; width:90px; height:90px; animation:oh-spin 22s linear infinite; }
.badge text { font-family:'Noto Sans','Noto Sans Armenian',sans-serif; font-size:7.6px; font-weight:700; letter-spacing:.14em; fill:var(--k800); }
.badge .sect { position:absolute; left:0; top:0; width:90px; height:90px; display:grid; place-items:center; font-size:34px; line-height:1; }

/* Grid (19.12.2026): 1440 · 12 columns × 82 · gutter 24 · margins 96 (content 96–1344, centre 720) · vertical steps of 8.
   Columns start at 96 + n·106. Side cards = 2 cols (1–2 / 11–12); corner notes start at col 1 / col 11; badge ends at 1344. */
.grid { left:96px; top:0; width:1248px; height:1000px; display:grid; grid-template-columns:repeat(12,1fr); column-gap:24px; pointer-events:none; z-index:50; }
.grid i { background:rgba(46,97,210,.07); box-shadow:inset 1px 0 0 rgba(46,97,210,.25), inset -1px 0 0 rgba(46,97,210,.25); }


/* motion — 1:1 with the reference */
@keyframes oh-rise { from { opacity:0; translate:0 18px; filter:blur(12px); } to { opacity:1; translate:0 0; filter:blur(0); } }
@keyframes oh-drop { from { opacity:0; transform:translateY(-12px); } to { opacity:1; transform:none; } }
@keyframes oh-head { from { opacity:0; transform:translateY(70px) scale(.96); filter:blur(14px); } to { opacity:1; transform:none; filter:none; } }
@keyframes oh-popL { from { opacity:0; transform:rotate(-16deg) translate(-30px,20px) scale(.86); filter:blur(8px); } to { opacity:1; transform:rotate(-6deg); filter:none; } }
@keyframes oh-popR { from { opacity:0; transform:rotate(18deg) translate(30px,20px) scale(.86); filter:blur(8px); } to { opacity:1; transform:rotate(8deg); filter:none; } }
@keyframes oh-draw { from { stroke-dashoffset:var(--len); } to { stroke-dashoffset:0; } }
@keyframes oh-pulse { 0% { stroke-dashoffset:26; opacity:0; } 8% { opacity:1; } 55% { opacity:1; } 70%,100% { stroke-dashoffset:-330; opacity:0; } }
@keyframes oh-spin { to { transform:rotate(360deg); } }
@keyframes oh-pop { from { opacity:0; transform:scale(.6); } to { opacity:1; transform:none; } }
@keyframes oh-ringin { from { transform:translateY(60px) scale(.72); } to { transform:none; } }
@keyframes oh-facein { from { opacity:0; } to { opacity:1; } }

.in-nav { animation:oh-drop .8s cubic-bezier(.2,.8,.2,1) .1s both; }
.h1 .l1 { animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .25s both; }
.h1 .l2 { animation:oh-rise 1s cubic-bezier(.2,.8,.2,1) .42s both; }
.sub { animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .62s both; }
.watch { animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .86s both; }
.man { animation:oh-head 1.5s cubic-bezier(.2,.8,.2,1) .45s both; }
.ringwrap { animation:oh-ringin 1.8s cubic-bezier(.2,.8,.2,1) .7s both; }
.oh :deep(.st), .oh :deep(.path) { animation:oh-facein 1.2s ease .9s both; }
/* side cards stand still after the entrance pop — no float (user 20.12: «они всё ещё прыгают, убери») */
.cardL { animation:oh-popL 1.1s cubic-bezier(.2,1.25,.35,1) 1.05s both; }
.cardR { animation:oh-popR 1.1s cubic-bezier(.2,1.25,.35,1) 1.2s both; }
.lines .base { stroke-dasharray:var(--len); animation:oh-draw 1.3s cubic-bezier(.5,0,.2,1) 1.5s both; }
.badge { animation:oh-pop .9s cubic-bezier(.2,1.3,.4,1) 1s both; }

/* screenshots, ?still and reduced motion: the settled design */
.oh.still :deep(*), .oh.still { animation:none !important; }
.oh.still .lines .pulse { display:none; }

/* ─── Phone 390 (20.12, «хорошую моб версию»). Same parts, re-composed for 390×722:
   bar 358×56 (wordmark · compact CTA · menu), headline 56/52 (hy 34/42), sub 15/22 centred, statue + ring at ×0.62 centred
   (ring bleeds off the edges), the two cards as a pair over the shoulders (×0.86, ±3°). Hidden: badge, connectors, grid, desktop nav. */
.oh.m { height:calc(var(--m-h,744px) * var(--oh-s,1)); }
.oh.m .oh-stage { width:390px; height:var(--m-h,744px); }
.oh.m .hdr { left:16px; top:12px; width:358px; height:56px; padding:0 8px 0 18px; border-radius:16px; grid-template-columns:1fr auto; }
.oh.m .nav, .oh.m .badge, .oh.m .lines, .oh.m .grid, .oh.m .states, .oh.m .hdr .hk-btn { display:none; }
.oh.m .word { font-size:22px; line-height:28px; }
/* phone bar: Sign in always visible next to the menu (user 20.12: «сразу показать кнопку входа, это важно»).
   v2 (outline «не хорошо считывается»): solid near-black — reads as a button at a glance; the blue stays for «Try for free» below */
.oh.m .ghost { height:40px; padding:0 18px; display:inline-flex; align-items:center; border-radius:10px; font-size:15px; line-height:20px;
  background:var(--k800); color:#fff; }
.oh.m .ghost:hover { background:#333; }
.oh.m .ghost:active { background:#000; }
.oh.m .ghost:focus-visible { outline:2px solid #2E61D2; outline-offset:2px; }
.mnu { position:relative; width:40px; height:40px; margin-left:4px; border:0; border-radius:10px; background:transparent; color:var(--k800); cursor:pointer; }
.mnu:hover { background:rgba(26,26,26,.05); }
.mnu:focus-visible { outline:2px solid #2E61D2; outline-offset:2px; }
/* burger → × : two lines meet in the middle and turn */
.mnu span { position:absolute; left:10px; width:20px; height:1.6px; border-radius:1px; background:currentColor; transition:transform .4s cubic-bezier(.2,.8,.2,1); }
.mnu span:first-child { top:15.5px; } .mnu span:last-child { top:22.9px; }
.mnu.open span:first-child { transform:translateY(3.7px) rotate(45deg); }
.mnu.open span:last-child { transform:translateY(-3.7px) rotate(-45deg); }
.oh.m .h1 { top:98px; padding:0 16px; }
.oh.m .h1 .l1, .oh.m .h1 .l2 { font-size:56px; line-height:52px; }
.oh.m .h1.hy .l1, .oh.m .h1.hy .l2 { font-size:34px; line-height:42px; }
.oh.m .sub { top:210px; padding:0 30px; font-size:15px; line-height:22px; }
.oh.m.lang-hy .sub { top:192px; padding:0 20px; }
.oh.m .sub :deep(br) { display:none; }
/* bust + ring only (user 20.12: «убери карточки, оставь только кольцо… эффектно, как на вебе») —
   desktop proportions: bust 500 wide (×0.69 of 722), ring at the same spot on the head, ×0.57 */
.oh.m .card { display:none; }
.oh.m .scene { width:390px; height:var(--m-h,744px); perspective:var(--m-pp,1370px); perspective-origin:var(--m-po,335px 528px); }
.oh.m .man { left:var(--m-bl,-55px); top:var(--m-bt,314px); width:var(--m-bw,500px); height:var(--m-bh,404px);
  -webkit-mask-image:linear-gradient(#000 86%, transparent 100%); mask-image:linear-gradient(#000 86%, transparent 100%); } /* only the very foot fades under the CTA */
/* ring back on phones (user 20.12: «верни эту карусель с анимацией… максимально эстетично и аккуратно»): on the head exactly as on
   desktop, scaled with the bust (×0.8·k ≈ 0.55), same tilt; perspective scaled the same way so the depth reads identically */
.oh.m .ringwrap { left:var(--m-rl,325px); top:var(--m-rt,500px); }
/* tilt v2 (user 20.12 «чуть с наклоном, но эстетично»): rotateX 18°, rotateZ −8° — the ring rises to the right along the turn of the head */
.oh.m .orb { transform:scale3d(calc(1.1 * var(--m-rs,.55)), calc(1.1 * var(--m-rs,.55)), calc(1.1 * var(--m-rs,.55))) rotateX(18deg) rotateZ(-8deg); }
/* phone CTA */
.mcta { left:16px; top:calc(var(--m-h,744px) - 72px); width:358px; /* on the 16px grid, no arrow (user 20.12) */ z-index:5; animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) 1.3s both; }
/* fixed nav layer: no box of its own (clicks pass through), only the bar and the phone menu sheet take pointer events */
.oh.oh-bar, .oh.oh-bar.m { position:fixed; left:0; top:0; width:100%; height:0; overflow:visible; background:none; z-index:60; pointer-events:none; }
.oh.oh-bar .oh-stage.bar-stage { height:0; }
.oh-bar .hdr { pointer-events:auto; }
.oh.oh-bar .oh-stage.bar-stage { z-index:2; } /* the bar stays above the menu panel */
/* menu panel (phone / tablet) — real px, full screen under the bar */
.mm { position:fixed; inset:0; z-index:1; display:flex; flex-direction:column; pointer-events:auto; overflow-y:auto; color:var(--k800, #1A1A1A);
  font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; -webkit-font-smoothing:antialiased;
  padding:calc(var(--bar-h, 68px) + 20px) 20px calc(24px + env(safe-area-inset-bottom));
  background:rgba(245,245,245,.94); -webkit-backdrop-filter:blur(24px) saturate(1.5); backdrop-filter:blur(24px) saturate(1.5); }
.oh-bar.tab .mm { padding-left:24px; padding-right:24px; }
.mm-nav { display:flex; flex-direction:column; }
.oh .mm-a { display:flex; align-items:center; justify-content:space-between; gap:16px; min-height:68px; padding:12px 4px; border-bottom:1px solid rgba(26,26,26,.10);
  font-size:30px; line-height:36px; font-weight:600; letter-spacing:-.025em; color:var(--k800); }
.oh.lang-hy .mm-a { font-size:23px; line-height:32px; letter-spacing:-.01em; }
.mm-a svg { flex:0 0 20px; width:20px; height:20px; fill:none; stroke:var(--k600); stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round; transition:transform .25s cubic-bezier(.2,.8,.2,1), stroke .2s ease; }
.mm-a:active svg, .mm-a:hover svg { transform:translate(2px, -2px); stroke:var(--k800); }
.mm-a:focus-visible { outline:2px solid #2E61D2; outline-offset:2px; border-radius:6px; }
.mm-foot { margin-top:auto; padding-top:32px; display:flex; flex-direction:column; align-items:center; gap:16px; }
.mm-cta { width:100%; height:52px; }
.oh .mm-mail { font-size:15px; line-height:22px; color:var(--k600); }
/* open: the panel fades in, the rows rise one by one; close: a quick fade */
.mm-a, .mm-foot { animation:mm-rise .5s cubic-bezier(.2,.8,.2,1) both; animation-delay:calc(60ms + var(--i) * 45ms); }
@keyframes mm-rise { from { opacity:0; transform:translate3d(0, 14px, 0); } to { opacity:1; transform:none; } }
.mm-enter-active { transition:opacity .25s ease; }
.mm-leave-active { transition:opacity .18s ease; }
.mm-enter-from, .mm-leave-to { opacity:0; }
@media (prefers-reduced-motion: reduce) { .mm-a, .mm-foot { animation:none; } .mnu span { transition:none; } }
/* desktop / tablet (user 20.12 «нав бар сделай по сетке»): the fixed bar no longer scales with the hero stage — it sits on the page grid
   every section uses (max 1248, 24px gutters → 96px edges at 1440), at real size; phones keep the 390-space bar (16px edges = grid) */
.oh.oh-bar:not(.m) .oh-stage.bar-stage { transform:none; width:100%; }
.oh.oh-bar:not(.m) .hdr { left:max(24px, calc((100% - 1248px) / 2 + 24px)); width:min(1200px, calc(100% - 48px)); }
@media (min-width: 1296px) { .oh.oh-bar:not(.m) .hdr { left:calc((100% - 1248px) / 2); width:1248px; } }
/* tablet 640–1023: compact bar — logo · Sign in · CTA · menu; the nav moves into the sheet (as on phones), right under the bar */
.oh.oh-bar.tab .nav { display:none; }
.oh.oh-bar.tab .hdr { grid-template-columns:1fr auto; }
@media (max-width: 1279px) {
  .oh.oh-bar:not(.m) .hdr { height:64px; padding:0 8px 0 20px; }
  .oh.oh-bar:not(.m) .word { font-size:22px; line-height:28px; }
  .oh.oh-bar:not(.m) .nav { gap:0; }
  .oh.oh-bar:not(.m) .nav a { height:40px; padding:8px 10px; font-size:14px; line-height:24px; }
  .oh.oh-bar:not(.m) .nav-ind { height:40px; }
  .oh.oh-bar:not(.m) .ghost { height:40px; padding:8px 14px; font-size:14px; }
  .oh.oh-bar:not(.m) .hdr .hk-btn.lg { height:40px; padding:8px 16px; font-size:14px; }
}
</style>
