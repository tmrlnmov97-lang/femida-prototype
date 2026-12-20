<script setup lang="ts">
// Section 5 «FAQ» (20.12.2026, «давай сделаем FAQ»). Content = the old landing's FAQ (facts from the brief / live site: sources,
// refusal, 25 MB encrypted files, card data only at the bank, trial, organisations + Counsel) + one on credits (CLAUDE.md:
// one counter, one meaning — remaining; 1 question = 1 credit is [ASSUMPTION]). Mail femidai@femid.ai from the live site.
// Layout as the old landing, in the Orbit style: desktop — heading + mail on the left (sticky), hairline accordion on the right;
// phone — stacked. Answers open with a height animation (grid 0fr → 1fr), the + turns into ×. One open at a time.
// Scroll-linked arrival like the other sections.
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');

const T: Record<string, Record<Lang, string>> = {
  h1: { hy: 'Հարցեր', en: 'Questions,' },
  h2: { hy: 'և պատասխաններ։', en: 'answered.' },
  more: { hy: 'Ուրիշ հարց ունե՞ք։ Գրեք մեզ, և&nbsp;մենք&nbsp;կպատասխանենք։', en: 'Something else? Write to us and we’ll&nbsp;answer.' },
};
const FAQ: { q: Record<Lang, string>; a: Record<Lang, string> }[] = [
  { q: { hy: 'Որտեղի՞ց են վերցվում պատասխանները։', en: 'Where do the answers come&nbsp;from?' },
    a: { hy: 'ՀՀ օրենսդրությունից, դատական պրակտիկայից, հարկային պարզաբանումներից և&nbsp;ՄԻԵԴ որոշումներից։ Պատասխանի յուրաքանչյուր պնդում հղվում է այն&nbsp;աղբյուրին, որի վրա&nbsp;հիմնված&nbsp;է։',
         en: 'From Armenian legislation, court practice, tax rulings and ECHR decisions. Every statement in an answer links to the source it is based&nbsp;on.' } },
  { q: { hy: 'Ի՞նչ է լինում, եթե աղբյուր&nbsp;չկա։', en: 'What happens if there is no&nbsp;source?' },
    a: { hy: 'Մենք չենք պատասխանում։ Կստանաք հստակ «աղբյուր չգտնվեց» հաղորդագրություն և&nbsp;վերաձևակերպման գաղափարներ, երբեք՝&nbsp;ենթադրություն։',
         en: 'We don’t answer. You get a clear “no source found” message with ideas for rephrasing — never a&nbsp;guess.' } },
  { q: { hy: 'Ի՞նչ է կրեդիտը։', en: 'What is a&nbsp;credit?' },
    a: { hy: 'Մեկ հարցը ծախսում է մեկ կրեդիտ։ Մնացած կրեդիտները միշտ տեսանելի են՝ վերին տողում, ձեր հաշվում և&nbsp;նամակներում, ամենուր&nbsp;նույն&nbsp;թիվը։',
         en: 'One question uses one credit. You always see how many are left — in the top bar, in your account and in emails, the same number&nbsp;everywhere.' } },
  { q: { hy: 'Ի՞նչ է ներառում անվճար&nbsp;փորձը։', en: 'What does the free trial&nbsp;include?' },
    a: { hy: '50 կրեդիտ՝ ձեր սեփական հարցերի համար։ Քարտ պետք&nbsp;չէ։', en: '50 credits for your own questions. No card&nbsp;needed.' } },
  { q: { hy: 'Ապահո՞վ են իմ տվյալները։', en: 'Is my data&nbsp;safe?' },
    a: { hy: 'Վերբեռնված ֆայլերը գաղտնագրվում են, յուրաքանչյուրը՝ մինչև 25&nbsp;ՄԲ։ Քարտի տվյալները մշակում է միայն բանկը. femid.ai-ն դրանք չի տեսնում և&nbsp;չի&nbsp;պահում։',
         en: 'Uploaded files are encrypted, up to 25&nbsp;MB each. Card details are handled only by the bank; femid.ai never sees or stores&nbsp;them.' } },
  { q: { hy: 'Կարո՞ղ է ամբողջ ընկերությունն&nbsp;օգտվել։', en: 'Can my whole firm use&nbsp;it?' },
    a: { hy: 'Այո։ Կազմակերպությունները ստանում են ընդհանուր տեղեր և&nbsp;հրավերներ, իսկ Counsel ռեժիմը գործում է կազմակերպության պայմանագրով։',
         en: 'Yes. Organisations get shared seats and invites, and Counsel mode works under an organisation&nbsp;contract.' } },
];
const t = (k: string) => T[k][lang.value];
const open = ref<number | null>(0);
const toggle = (i: number) => { open.value = open.value === i ? null : i; };

// scroll-linked arrival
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
  <section id="faq" ref="root" class="fq" :class="'lang-' + lang" aria-labelledby="fq-title">
    <div class="in">
      <div class="intro">
        <h2 id="fq-title" class="h2" :class="lang"><span class="l1">{{ t('h1') }}</span> <span class="l2">{{ t('h2') }}</span></h2>
        <p class="more" v-html="t('more')" />
        <a class="mail" href="mailto:femidai@femid.ai">femidai@femid.ai<i class="pi pi-arrow-right" /></a>
      </div>

      <div class="list">
        <div v-for="(f, i) in FAQ" :key="i" class="item" :class="{ open: open === i }" :style="{ '--i': i }">
          <h3 class="qh">
            <button :id="`fq-q${i}`" type="button" class="q" :aria-expanded="open === i" :aria-controls="`fq-a${i}`" @click="toggle(i)">
              <span v-html="f.q[lang]" />
              <span class="pm" aria-hidden="true" />
            </button>
          </h3>
          <div :id="`fq-a${i}`" class="a" role="region" :aria-labelledby="`fq-q${i}`">
            <div class="a-in"><p v-html="f.a[lang]" /></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.fq { --k800:#1A1A1A; --k700:#454545; --k600:#747474; --line:rgba(26,26,26,.12); --b600:#2550B5; --b500:#2E61D2;
  background:#F5F5F5; color:var(--k800); padding:64px 0 96px; scroll-margin-top:24px; font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; }
.in { max-width:1248px; margin:0 auto; padding:0 20px; }

/* intro (phone: centred on top) */
.intro { text-align:center; }
.h2 { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:40px; line-height:44px; letter-spacing:-.02em; }
.h2 .l2 { font-style:italic; }
.h2.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:30px; line-height:38px; letter-spacing:-.01em; }
.h2.hy .l2 { font-style:normal; font-weight:500; }
.more { margin:14px auto 0; max-width:420px; font-size:15px; line-height:22px; color:var(--k600); }
.mail { display:inline-flex; align-items:center; gap:8px; margin-top:12px; font-size:15px; line-height:22px; font-weight:600; color:var(--b600); text-decoration:none; }
.mail i { font-size:12px; transition:transform .25s ease; }
.mail:hover i { transform:translateX(3px); }
.mail:focus-visible { outline:2px solid var(--b500); outline-offset:3px; border-radius:4px; }

/* accordion — hairlines, + → × */
.list { margin-top:32px; border-top:1px solid var(--line); }
.item { border-bottom:1px solid var(--line); }
.qh { margin:0; font:inherit; }
.q { width:100%; display:flex; align-items:center; justify-content:space-between; gap:20px; padding:20px 0; border:0; background:none; cursor:pointer;
  text-align:left; font:inherit; font-size:17px; line-height:24px; font-weight:600; color:var(--k800); letter-spacing:-.01em; }
.lang-hy .q { font-size:16px; line-height:24px; }
.q:focus-visible { outline:2px solid var(--b500); outline-offset:4px; border-radius:6px; }
.pm { position:relative; flex:0 0 32px; width:32px; height:32px; border-radius:50%; background:#fff; box-shadow:inset 0 0 0 1px var(--line); transition:background .2s ease, transform .35s cubic-bezier(.2,.8,.2,1); }
.pm::before, .pm::after { content:''; position:absolute; left:50%; top:50%; width:12px; height:1.6px; margin:-.8px 0 0 -6px; border-radius:1px; background:var(--k800); }
.pm::after { transform:rotate(90deg); }
.q:hover .pm { background:#EDEDEC; }
.open .pm { transform:rotate(45deg); background:var(--k800); }
.open .pm::before, .open .pm::after { background:#fff; }
.a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1); }
.open .a { grid-template-rows:1fr; }
.a-in { overflow:hidden; }
.a p { margin:0; padding:0 52px 22px 0; font-size:15px; line-height:24px; color:var(--k600); opacity:0; transform:translateY(-6px); transition:opacity .3s ease, transform .4s cubic-bezier(.2,.8,.2,1); }
.open .a p { opacity:1; transform:none; transition-delay:.08s; }

/* scroll-linked arrival (reversible) */
.intro > * { --k:clamp(0, calc(var(--r, 1) * 1.7 - var(--d, 0)), 1); opacity:var(--k); transform:translate3d(0, calc((1 - var(--k)) * 40px), 0); }
.more { --d:.12; } .mail { --d:.2; }
.item { --k:clamp(0, calc(var(--r, 1) * 1.6 - .25 - var(--i, 0) * .07), 1); opacity:clamp(0, calc(var(--k) * 1.4), 1); transform:translate3d(0, calc((1 - var(--k)) * 32px), 0); }
@media (prefers-reduced-motion: reduce) { .intro > *, .item { opacity:1; transform:none; } .a, .a p, .pm { transition:none; } }

/* desktop: heading + mail on the left (sticky), accordion on the right — 4 / 8 of the 12-col grid */
@media (min-width: 1024px) {
  .fq { padding:104px 0 128px; scroll-margin-top:0; }
  .in { display:grid; grid-template-columns:repeat(12, minmax(0, 1fr)); column-gap:24px; padding:0 24px; }
  .intro { grid-column:1 / span 4; text-align:left; align-self:start; position:sticky; top:calc(var(--bar-h, 88px) + 32px); }
  .h2 { font-size:56px; line-height:58px; }
  .h2.hy { font-size:40px; line-height:50px; }
  .h2 .l1, .h2 .l2 { display:block; }
  .more { margin:20px 0 0; font-size:17px; line-height:26px; }
  .mail { margin-top:16px; font-size:16px; }
  .list { grid-column:6 / span 7; margin-top:0; }
  .q { padding:24px 0; font-size:19px; line-height:28px; }
  .lang-hy .q { font-size:17px; line-height:26px; }
  .a p { font-size:16px; line-height:26px; padding-bottom:26px; }
}
@media (min-width: 640px) and (max-width: 1023px) {
  .fq { padding:96px 0 112px; }
  .in { max-width:760px; padding:0 24px; }
  .h2 { font-size:56px; line-height:60px; }
  .h2.hy { font-size:40px; line-height:52px; }
  .more { font-size:17px; line-height:26px; }
  .list { margin-top:40px; }
  .q { font-size:18px; line-height:26px; }
}
@media (min-width: 1296px) { .in { padding:0; } }
</style>
