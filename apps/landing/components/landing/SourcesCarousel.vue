<script setup lang="ts">
// Section 2 «If we can't cite it, we don't say it» (20.12.2026). Replaces the old dark product-window tour (ProductTour) with a
// ChatGPT-style row (user ref: «Используйте ChatGPT для работы…»): centred serif heading, ← → arrows, a swipeable row of tall
// cards — title + one line on top, a small piece of the product in the bottom-right corner. Re-styled for the light Orbit page:
// #F5F5F5 page, white cards with a hairline, Femida blue only on citations and the active step. Mobile-first: one card ≈ 80% of a
// phone screen with the next one peeking; desktop row starts on the 96px grid and runs off the right edge.
// Sample content comes from the prototype's SAMPLE data (packages/ui/data/mock) — no invented numbers or cases.
// Armenian for new strings is drafted here and logged in content/outputs/copy-map.hy-en.json → pending_hy_review.
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');
const T: Record<string, Record<Lang, string>> = {
  h2a: { hy: 'Եթե չենք կարող հղում\u00A0տալ՝', en: 'If we can’t cite it,' },
  h2b: { hy: 'չենք ասում։', en: 'we don’t say it.' },
  sub: { hy: 'Ֆեմիդան պատասխանում է միայն այն ժամանակ, երբ կարող է հղում տալ օրենքի, դատական որոշման կամ ՄԻԵԴ նախադեպի։ Հակառակ դեպքում ուղղակի ասում&nbsp;է&nbsp;այդ&nbsp;մասին։',
         en: 'Femida answers only when it can point to a law, a court decision or ECHR practice. Otherwise it tells you&nbsp;so.' },
  prev: { hy: 'Նախորդը', en: 'Previous' },
  next: { hy: 'Հաջորդը', en: 'Next' },
  // cards
  aT: { hy: 'Պատասխաններ՝ աղբյուրներով', en: 'Answers with sources' },
  aP: { hy: 'Յուրաքանչյուր պնդում հղվում է այն օրենքին կամ որոշմանը, որի վրա հենվում&nbsp;է։', en: 'Every statement links to the law or decision it rests on. Tap a number to&nbsp;open&nbsp;it.' },
  rT: { hy: 'Չկա աղբյուր՝ չկա պատասխան', en: 'No source — no answer' },
  rP: { hy: 'Երբ հիմնավոր աղբյուր չկա, ստանում եք ազնիվ «ոչ» և վերաձևակերպման գաղափարներ, ոչ&nbsp;թե&nbsp;ենթադրություն։', en: 'When nothing solid is found, you get an honest no and ideas for rephrasing — never&nbsp;a&nbsp;guess.' },
  dT: { hy: 'Փաստաթղթի վերլուծություն', en: 'Document analysis' },
  dP: { hy: 'Վերբեռնեք պայմանագիր կամ որոշում։ Ժամկետները, պարտավորությունները և ռիսկերը կնշվեն&nbsp;առանձին։', en: 'Upload a contract or a court decision. Deadlines, obligations and risks come back&nbsp;flagged.' },
  cT: { hy: 'Դատական պրակտիկայի որոնում', en: 'Court practice search' },
  cP: { hy: 'Տեսեք, թե ինչպես են դատարանները լուծել ձերին նման գործերը՝ վճռաբեկ, վերաքննիչ, առաջին&nbsp;ատյան։', en: 'See how courts decided cases like yours — cassation, appeals, first&nbsp;instance.' },
  sT: { hy: 'Խորը հետազոտություն', en: 'Deep research' },
  sP: { hy: 'Բարդ հարցերի դեպքում պլանավորում է աշխատանքը և ուսումնասիրում օրենսդրությունը, վճռաբեկ պրակտիկան&nbsp;ու&nbsp;ՄԻԵԴ-ը։', en: 'For hard questions it plans the work and goes through legislation, cassation practice and&nbsp;ECHR.' },
  wT: { hy: 'Փաստաթղթի մոգ', en: 'Drafting wizard' },
  wP: { hy: 'Հինգ քայլ՝ կարճ նկարագրությունից մինչև բողոք կամ հայց, Word կամ PDF&nbsp;ձևաչափով։', en: 'Five steps from a short description to an appeal or a claim, in Word or&nbsp;PDF.' },
  tT: { hy: 'Օրենքը ամսաթվին', en: 'Law on a date' },
  tP: { hy: 'Ընտրեք ամսաթիվ և տեսեք, թե օրենքի որ խմբագրությունն էր գործում այդ&nbsp;պահին։', en: 'Pick a date and see which version of the law was in force&nbsp;then.' },
  // mock: answer
  q1: { hy: 'Կարո՞ղ եմ վիճարկել ազատումը ժամկետից հետո, եթե հիվանդանոցում էի։', en: 'Can I contest a dismissal after the deadline if I was in hospital?' },
  a1: { hy: 'Այո։ Բաց թողնված մեկամսյա ժամկետը կարող է վերականգնվել, եթե պատճառը հարգելի է, իսկ հիվանդանոցում գտնվելը&nbsp;այդպիսին&nbsp;է', en: 'Yes. A missed one-month deadline can be restored if the reason was valid, and a hospital stay&nbsp;is&nbsp;one' },
  s2k: { hy: 'ԱՂԲՅՈՒՐ 2 · ԴԱՏԱԿԱՆ ՈՐՈՇՈՒՄ', en: 'SOURCE 2 · COURT DECISION' },
  s2t: { hy: 'ՀՀ վճռաբեկ դատարանի որոշում', en: 'Court of Cassation decision' },
  s2r: { hy: 'Քաղաքացիական պալատ · 2021', en: 'Civil chamber · 2021' },
  // mock: refusal
  q2: { hy: 'Ինչպե՞ս թխել տորթ։', en: 'How do I bake a cake?' },
  r1: { hy: 'Աղբյուր չգտնվեց, ուստի պատասխան չկա', en: 'No source found — so no answer' },
  r2: { hy: 'Ձեր հարցը չի հաշվարկվել։', en: 'Your question wasn’t counted.' },
  r3: { hy: 'Նշեք օրենքը կամ հոդվածը', en: 'Name the law or article' },
  r4: { hy: 'Որոնել դատական պրակտիկայում', en: 'Search court practice' },
  // mock: document
  d1: { hy: 'Վերլուծված է', en: 'Analysed' },
  d2: { hy: 'Ժամկետ', en: 'Deadline' },
  d3: { hy: 'Պարտավորություն', en: 'Obligation' },
  d4: { hy: 'Ռիսկ', en: 'Risk' },
  // mock: court practice
  c1: { hy: 'բաց թողնված ժամկետի վերականգնում', en: 'restoring a missed deadline' },
  c2: { hy: 'ԴԱՏԱԿԱՆ ՈՐՈՇՈՒՄ · ԱՇԽԱՏԱՆՔԱՅԻՆ ՎԵՃԵՐ', en: 'COURT DECISION · LABOUR DISPUTES' },
  c3: { hy: '…բժշկական փաստաթղթերով հաստատված հիվանդանոցային բուժումը ժամկետը վերականգնելու հարգելի պատճառ&nbsp;է…', en: '…a hospital stay confirmed by medical records is a valid reason to restore the missed&nbsp;period…' },
  // mock: deep research
  e0: { hy: 'Խորը հետազոտություն · մոտ 4 րոպե', en: 'Deep research · about 4 min left' },
  e1: { hy: 'Պլանավորել հետազոտությունը', en: 'Plan the research' },
  e2: { hy: 'Որոնել գործող օրենսդրությունը', en: 'Search legislation in force' },
  e3: { hy: 'Որոնել վճռաբեկ պրակտիկան', en: 'Search Court of Cassation practice' },
  e4: { hy: 'Ստուգել ՄԻԵԴ պրակտիկան', en: 'Check ECHR practice' },
  e5: { hy: 'Գտնվել է 12 աղբյուր', en: '12 sources found' },
  // mock: wizard
  w1: { hy: 'Քայլ 3՝ 5-ից · Հիմքեր', en: 'Step 3 of 5 · Grounds' },
  w2: { hy: 'Վերաքննիչ բողոք', en: 'Appeal' },
  // mock: law on a date
  t1: { hy: 'ՀՀ աշխատանքային օրենսգիրք', en: 'Labour Code of the RA' },
  t2: { hy: 'Գործում էր', en: 'In force' },
  t3: { hy: 'Նվազագույն աշխատավարձ (նախկին խմբ.)', en: 'Minimum wage (earlier version)' },
  t4: { hy: 'Ուժը կորցրել էր', en: 'No longer in force' }, // repealed 31.12.2018 — before the picked date
};
const t = (k: string) => T[k][lang.value];
const CARDS = ['a', 'r', 'd', 'c', 's', 'w', 't'] as const;

// --- arrows: scroll one card; disabled at the ends
const track = ref<HTMLElement>();
const canPrev = ref(false), canNext = ref(true);
function sync() {
  const el = track.value; if (!el) return;
  canPrev.value = el.scrollLeft > 4;
  canNext.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
}
function go(d: 1 | -1) {
  const el = track.value; if (!el) return;
  const card = el.querySelector<HTMLElement>('.card'); const gap = parseFloat(getComputedStyle(el).columnGap) || 12;
  el.scrollBy({ left: d * ((card?.offsetWidth || 320) + gap), behavior: 'smooth' });
}
onMounted(() => { sync(); window.addEventListener('resize', sync); });
onBeforeUnmount(() => window.removeEventListener('resize', sync));
</script>

<template>
  <section class="sc" :class="'lang-' + lang" aria-labelledby="sc-title">
    <header class="head">
      <h2 id="sc-title" class="h2" :class="lang"><span class="l1">{{ t('h2a') }}</span> <span class="l2">{{ t('h2b') }}</span></h2>
      <p class="sub" v-html="t('sub')" />
      <div class="arrows">
        <button type="button" class="arr" :disabled="!canPrev" :aria-label="t('prev')" @click="go(-1)"><i class="pi pi-arrow-left" /></button>
        <button type="button" class="arr" :disabled="!canNext" :aria-label="t('next')" @click="go(1)"><i class="pi pi-arrow-right" /></button>
      </div>
    </header>

    <div ref="track" class="track" @scroll.passive="sync">
      <article v-for="(c, i) in CARDS" :key="c" class="card" :class="'k-' + c" :style="{ '--i': i }">
        <h3 class="ct">{{ t(c + 'T') }}</h3>
        <p class="cp" v-html="t(c + 'P')" />

        <!-- the product, in the corner -->
        <div class="mock" aria-hidden="true">
          <!-- answer with sources -->
          <template v-if="c === 'a'">
            <p class="bub">{{ t('q1') }}</p>
            <p class="ans"><span v-html="t('a1')" />&nbsp;<span class="cite on">2</span>{{ lang === 'hy' ? '։' : '.' }}</p>
            <div class="src">
              <span class="kick">{{ t('s2k') }}</span>
              <b>{{ t('s2t') }}</b>
              <span class="meta">{{ t('s2r') }}</span>
            </div>
          </template>

          <!-- refusal -->
          <template v-else-if="c === 'r'">
            <p class="bub">{{ t('q2') }}</p>
            <div class="ref">
              <span class="ref-ic"><i class="pi pi-shield" /></span>
              <b>{{ t('r1') }}</b>
              <span class="meta">{{ t('r2') }}</span>
              <span class="sugs"><span class="sug">{{ t('r3') }}</span><span class="sug">{{ t('r4') }}</span></span>
            </div>
          </template>

          <!-- document analysis -->
          <template v-else-if="c === 'd'">
            <div class="file">
              <span class="f-ic"><i class="pi pi-file-pdf" /></span>
              <span class="f-tx"><b>Termination_notice.pdf</b><span class="meta">180 KB</span></span>
              <span class="ok"><i class="pi pi-check" />{{ t('d1') }}</span>
            </div>
            <ul class="flags">
              <li><span class="tag amber">{{ t('d2') }}</span><span class="bar w80" /></li>
              <li><span class="tag blue">{{ t('d3') }}</span><span class="bar w60" /></li>
              <li><span class="tag red">{{ t('d4') }}</span><span class="bar w70" /></li>
            </ul>
          </template>

          <!-- court practice search -->
          <template v-else-if="c === 'c'">
            <div class="search"><i class="pi pi-search" /><span>{{ t('c1') }}</span></div>
            <div class="res">
              <span class="kick">{{ t('c2') }}</span>
              <b>{{ t('s2t') }}</b>
              <span class="meta">{{ t('s2r') }}</span>
              <p class="quote" v-html="t('c3')" />
            </div>
          </template>

          <!-- deep research -->
          <template v-else-if="c === 's'">
            <p class="dh"><i class="pi pi-compass" />{{ t('e0') }}</p>
            <ol class="steps">
              <li class="done"><span class="st"><i class="pi pi-check" /></span>{{ t('e1') }}</li>
              <li class="done"><span class="st"><i class="pi pi-check" /></span>{{ t('e2') }}</li>
              <li class="now"><span class="st"><span class="pulse" /></span>{{ t('e3') }}</li>
              <li><span class="st"><span class="dot" /></span>{{ t('e4') }}</li>
            </ol>
            <span class="found"><i class="pi pi-book" />{{ t('e5') }}</span>
          </template>

          <!-- drafting wizard -->
          <template v-else-if="c === 'w'">
            <div class="stepper"><span v-for="i in 5" :key="i" class="sd" :class="{ done: i < 3, now: i === 3 }">{{ i < 3 ? '' : i }}<i v-if="i < 3" class="pi pi-check" /></span></div>
            <p class="meta wl">{{ t('w1') }}</p>
            <div class="page">
              <b>{{ t('w2') }}</b>
              <span class="bar w90" /><span class="bar w75" /><span class="bar w85" /><span class="bar w50" />
            </div>
            <span class="fmts"><span class="fmt">Word</span><span class="fmt">PDF</span></span>
          </template>

          <!-- law on a date -->
          <template v-else>
            <div class="date"><i class="pi pi-calendar" />12.03.2019</div>
            <ul class="acts">
              <li><span class="a-t">{{ t('t1') }}<span class="meta">21.06.2005 —</span></span><span class="tag blue">{{ t('t2') }}</span></li>
              <li><span class="a-t">{{ t('t3') }}<span class="meta">01.07.2015 — 31.12.2018</span></span><span class="tag grey">{{ t('t4') }}</span></li>
            </ul>
          </template>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
/* tokens of the Orbit page */
.sc { --k800:#1A1A1A; --k700:#454545; --k600:#747474; --k500:#9A9A9A; --line:rgba(26,26,26,.08); --bg:#F5F5F5; --soft:#F7F7F6;
  --b600:#2550B5; --b500:#2E61D2; --b50:#EEF3FD; --amber:#B4690E; --amber50:#FDF3E4; --red:#C2352C; --red50:#FCEDEC;
  background:var(--bg); color:var(--k800); padding:calc(var(--bar-h, 68px) + 20px) 0 16px; /* clears the fixed nav bar (12+56 in 390-space) */ font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; }

/* phones (mobile first, 20.12.2026 — user: «контент чтобы весь был, как на вебе»): the card is as tall as its content, so the
   whole mock shows on every phone (it was cut by up to half on iPhone 14 when the card was squeezed to fit one screen).
   The row's cards stretch to the tallest one; tablet / desktop keep the one-screen height below. */
/* small phones (SE): swipe only, the peeking card already says «there is more» */
@media (max-width: 639px) and (max-height: 720px) { .sc .arrows { display:none; } }
/* phones: the row is a one-row grid, so every card gets the tallest card's height in every browser (iOS Safari did not
   stretch the flex row evenly — «один длинный, другой короткий», iPhone 18) */
@media (max-width: 639px) {
  .sc .track { display:grid; grid-auto-flow:column; grid-auto-columns:min(82vw, 320px); align-items:stretch; }
  .sc .card { width:auto; height:100%; }
}
@media (min-width: 640px) {
  .sc { --card-h:clamp(360px, calc(100dvh - 356px - var(--bar-h, 88px)), 540px); }
  .sc.lang-hy { --card-h:clamp(360px, calc(100dvh - 366px - var(--bar-h, 88px)), 540px); }
}
/* short laptop screens: tighter heading so the row still fits */
@media (min-width: 640px) and (max-height: 820px) {
  .sc { padding-top:calc(var(--bar-h, 88px) + 16px); --card-h:clamp(340px, calc(100dvh - 322px - var(--bar-h, 88px)), 540px); }
  .sc.lang-hy { --card-h:clamp(340px, calc(100dvh - 332px - var(--bar-h, 88px)), 540px); }
  .sc .h2 { font-size:44px; line-height:46px; }
  .sc .h2.hy { font-size:32px; line-height:40px; }
  .sc .sub { margin-top:12px; font-size:15px; line-height:22px; }
  .sc .arrows { margin-top:16px; }
  .sc .track { margin-top:24px; }
}

/* ── heading (mobile first) */
.head { max-width:760px; margin:0 auto; padding:0 20px; text-align:center; }
.h2 { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:40px; line-height:42px; letter-spacing:-.02em; }
.h2 .l1, .h2 .l2 { display:block; }
.h2 .l2 { font-style:italic; }
.h2.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:30px; line-height:38px; letter-spacing:-.01em; }
.h2.hy .l2 { font-style:normal; font-weight:500; }
.sub { margin:12px auto 0; max-width:560px; font-size:15px; line-height:22px; color:var(--k600); }
.arrows { display:flex; justify-content:center; gap:8px; margin-top:20px; }
.arr { width:44px; height:44px; border:0; border-radius:50%; background:#fff; color:var(--k800); display:grid; place-items:center; cursor:pointer;
  box-shadow:inset 0 0 0 1px var(--line); transition:background .2s ease, opacity .2s ease; }
.arr i { font-size:15px; }
.arr:hover:not(:disabled) { background:#EDEDEC; }
.arr:focus-visible { outline:2px solid var(--b500); outline-offset:2px; }
.arr:disabled { opacity:.35; cursor:default; }

/* ── the row */
.track { display:flex; gap:12px; margin-top:24px; padding:0 16px 20px; overflow-x:auto; scroll-snap-type:x mandatory; scroll-padding-inline:16px;
  scrollbar-width:none; -webkit-overflow-scrolling:touch; overscroll-behavior-x:contain; }
.track::-webkit-scrollbar { display:none; }
.card { position:relative; flex:0 0 auto; width:min(82vw, 320px); padding:24px 22px 0; border-radius:24px; background:#fff;
  border:1px solid rgba(26,26,26,.10); box-shadow:0 1px 2px rgba(26,26,26,.04), 0 10px 28px -12px rgba(26,26,26,.12); overflow:hidden; scroll-snap-align:start; display:flex; flex-direction:column; }
.ct { margin:0; font-size:20px; line-height:26px; font-weight:600; letter-spacing:-.01em; }
.cp { margin:8px 0 20px; font-size:15px; line-height:22px; color:var(--k600); }
.lang-hy .ct { font-size:18px; line-height:24px; }
.lang-hy .cp { font-size:14px; line-height:21px; }

/* ── mock: a piece of the app, anchored to the bottom-right corner (like the reference) */
.mock { position:relative; margin:auto -23px 0 0; flex:none; min-height:0; padding:16px 16px 18px; border-radius:16px 0 0 0; background:var(--soft);
  box-shadow:inset 1px 1px 0 var(--line); display:flex; flex-direction:column; gap:10px; overflow:hidden; font-size:12px; line-height:17px; }
.mock b { font-weight:600; color:var(--k800); }
.meta { color:var(--k600); font-size:11px; line-height:15px; }
.kick { font-size:9.5px; line-height:12px; font-weight:600; letter-spacing:.06em; color:var(--k500); }
.bub { align-self:flex-end; max-width:86%; margin:0; padding:8px 12px; border-radius:14px 14px 4px 14px; background:#EAEAE8; color:var(--k800); }
.ans { margin:0; color:var(--k700); }
.cite { display:inline; padding:1px 5px; border-radius:5px; white-space:nowrap; background:var(--b50); color:var(--b600);
  font-size:10px; font-weight:700; line-height:1; vertical-align:1px; }
.cite.on { background:var(--b500); color:#fff; }
.src, .res, .ref, .page, .file, .search, .date { background:#fff; border-radius:12px; box-shadow:inset 0 0 0 1px var(--line); }
.src { display:flex; flex-direction:column; gap:3px; padding:12px; box-shadow:inset 0 0 0 1px var(--line), inset 2px 0 0 var(--b500); }

.ref { display:flex; flex-direction:column; gap:4px; padding:14px; }
.ref-ic { width:28px; height:28px; border-radius:8px; background:var(--soft); display:grid; place-items:center; margin-bottom:4px; color:var(--k800); }
.ref-ic i { font-size:13px; }
.sugs { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.sug { padding:5px 10px; border-radius:999px; box-shadow:inset 0 0 0 1px var(--line); font-size:11px; line-height:15px; color:var(--k700); }

.file { display:flex; align-items:center; gap:10px; padding:10px 12px; }
.f-ic { width:30px; height:30px; flex:0 0 30px; border-radius:8px; background:var(--red50); color:var(--red); display:grid; place-items:center; }
.f-tx { display:flex; flex-direction:column; min-width:0; flex:1; }
.f-tx b { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ok { display:inline-flex; align-items:center; gap:4px; font-size:11px; color:var(--k600); white-space:nowrap; }
.ok i { font-size:10px; color:var(--b500); }
.flags { list-style:none; margin:2px 0 0; padding:0; display:flex; flex-direction:column; gap:8px; }
.flags li { display:flex; align-items:center; gap:10px; padding:10px 12px; background:#fff; border-radius:10px; box-shadow:inset 0 0 0 1px var(--line); }
.tag { flex:0 0 auto; padding:3px 8px; border-radius:6px; font-size:10.5px; line-height:14px; font-weight:600; }
.tag.amber { background:var(--amber50); color:var(--amber); }
.tag.blue { background:var(--b50); color:var(--b600); }
.tag.red { background:var(--red50); color:var(--red); }
.tag.grey { background:#EFEFEE; color:var(--k600); }
.bar { display:block; height:6px; border-radius:3px; background:#E6E6E4; }
.w50 { width:50%; } .w60 { width:60%; } .w70 { width:70%; } .w75 { width:75%; } .w80 { width:80%; } .w85 { width:85%; } .w90 { width:90%; }
.flags .bar { flex:1; }

.search { display:flex; align-items:center; gap:8px; padding:10px 12px; box-shadow:inset 0 0 0 1.5px var(--b500); color:var(--k800); }
.search i { font-size:12px; color:var(--k600); }
.res { display:flex; flex-direction:column; gap:3px; padding:12px; }
.quote { margin:8px 0 0; padding:8px 10px; border-radius:8px; background:var(--soft); box-shadow:inset 2px 0 0 var(--b500); color:var(--k700); font-size:11px; line-height:16px; }

.dh { margin:0; display:flex; align-items:center; gap:6px; font-weight:600; }
.dh i { font-size:12px; color:var(--b500); }
.steps { list-style:none; margin:0; padding:12px; display:flex; flex-direction:column; gap:10px; background:#fff; border-radius:12px; box-shadow:inset 0 0 0 1px var(--line); }
.steps li { display:flex; align-items:center; gap:10px; color:var(--k500); }
.steps li.done { color:var(--k700); }
.steps li.now { color:var(--k800); font-weight:600; }
.st { width:18px; height:18px; flex:0 0 18px; border-radius:50%; display:grid; place-items:center; }
.done .st { background:var(--b50); color:var(--b600); }
.done .st i { font-size:9px; }
.pulse { width:8px; height:8px; border-radius:50%; background:var(--b500); animation:sc-pulse 1.4s ease-in-out infinite; }
.dot { width:6px; height:6px; border-radius:50%; background:#D6D6D4; }
@keyframes sc-pulse { 0%,100% { transform:scale(1); opacity:1; } 50% { transform:scale(.6); opacity:.5; } }
.found { align-self:flex-start; display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border-radius:999px; background:#fff; box-shadow:inset 0 0 0 1px var(--line); color:var(--k700); font-size:11px; }
.found i { font-size:11px; color:var(--b500); }

.stepper { display:flex; align-items:center; gap:0; }
.sd { position:relative; width:22px; height:22px; border-radius:50%; display:grid; place-items:center; background:#fff; box-shadow:inset 0 0 0 1px var(--line);
  font-size:10px; font-weight:600; color:var(--k500); }
.sd + .sd { margin-left:22px; }
.sd + .sd::before { content:''; position:absolute; right:100%; top:50%; width:22px; height:1px; background:#DADAD8; }
.sd.done { background:var(--b50); box-shadow:none; color:var(--b600); }
.sd.done i { font-size:9px; }
.sd.now { background:var(--b500); box-shadow:none; color:#fff; }
.wl { margin:0; }
.page { display:flex; flex-direction:column; gap:8px; padding:14px 14px 18px; }
.page b { margin-bottom:2px; }
.fmts { display:flex; gap:6px; }
.fmt { padding:4px 10px; border-radius:6px; background:#fff; box-shadow:inset 0 0 0 1px var(--line); font-size:11px; font-weight:600; color:var(--k700); }

.date { align-self:flex-start; display:inline-flex; align-items:center; gap:8px; padding:9px 14px; font-weight:600; box-shadow:inset 0 0 0 1.5px var(--b500); }
.date i { font-size:12px; color:var(--b500); }
.acts { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
.acts li { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; padding:12px; background:#fff; border-radius:12px; box-shadow:inset 0 0 0 1px var(--line); }
.a-t { display:flex; flex-direction:column; gap:3px; font-weight:600; color:var(--k800); }
.a-t .meta { font-weight:400; }

/* scroll-linked arrival (the page sets --q 0→1 as this block comes up; defaults to 1 = static):
   heading rises, then the cards fan in from the right, each a bit further out than the one before — reversible */
.head > * { --k:clamp(0, calc(var(--q, 1) * 1.6 - var(--d, 0)), 1); opacity:var(--k); transform:translate3d(0, calc((1 - var(--k)) * 48px), 0); }
.sub { --d:.12; } .arrows { --d:.24; }
.card { --k:clamp(0, calc(var(--q, 1) * 1.5 - .25 - var(--i, 0) * .04), 1); opacity:clamp(0, calc(var(--k) * 1.4), 1);
  transform:translate3d(calc((1 - var(--k)) * (140px + var(--i, 0) * 70px)), calc((1 - var(--k)) * 24px), 0) rotate(calc((1 - var(--k)) * 2deg)); transform-origin:0 100%; }
@media (prefers-reduced-motion: reduce) { .pulse { animation:none; } .track { scroll-behavior:auto; }
  .head > *, .card { opacity:1; transform:none; } }

/* ── tablet / desktop */
@media (min-width: 640px) {
  .sc { padding:calc(var(--bar-h, 88px) + 24px) 0 16px; } /* clears the fixed nav bar (16+72 at stage scale) */
  .h2 { font-size:56px; line-height:58px; }
  .h2.hy { font-size:40px; line-height:50px; }
  .sub { margin-top:16px; font-size:17px; line-height:26px; }
  .arrows { margin-top:24px; }
  .track { gap:16px; margin-top:32px; padding:0 max(24px, calc((100% - 1248px) / 2)) 24px; scroll-padding-inline:max(24px, calc((100% - 1248px) / 2)); }
  .card { width:400px; height:var(--card-h); padding:32px 32px 0; }
  .ct { font-size:24px; line-height:30px; }
  .cp { font-size:16px; line-height:24px; }
  .lang-hy .ct { font-size:21px; line-height:28px; }
  .lang-hy .cp { font-size:15px; line-height:23px; }
  .mock { margin:auto -33px 0 8px; flex:0 1 316px; padding:20px 20px 0; gap:12px; font-size:13px; line-height:19px; }
  .meta { font-size:12px; line-height:16px; }
}
</style>
