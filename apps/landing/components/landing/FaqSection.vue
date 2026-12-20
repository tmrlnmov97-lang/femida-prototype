<script setup lang="ts">
// Section 5 «FAQ» (20.12.2026, «давай сделаем FAQ»). Content = the old landing's FAQ (facts from the brief / live site: sources,
// refusal, 25 MB encrypted files, card data only at the bank, trial, organisations + Counsel) + one on credits (CLAUDE.md:
// one counter, one meaning — remaining; 1 question = 1 credit is [ASSUMPTION]). Mail femidai@femid.ai from the live site.
// v2 (20.12, user ref «fag сделай в таком формате»): centred big heading + sub with the mail inline (underlined), full-width
// list below — rows split by hairlines, a thin + on the right (no circle), all closed at start. Light Orbit theme kept.
// Answers open with a height animation (grid 0fr → 1fr), the + turns into ×. One open at a time.
// Scroll-linked arrival like the other sections.
import { ref, onMounted, onBeforeUnmount } from 'vue';

type Lang = 'hy' | 'en';
const lang = useState<Lang>('landing-lang', () => 'hy');

const T: Record<string, Record<Lang, string>> = {
  h1: { hy: 'Հաճախ տրվող', en: 'Frequently asked' },
  h2: { hy: 'հարցեր', en: 'questions' },
  sub: { hy: 'Այստեղ պատասխանել ենք ամենահաճախ տրվող հարցերին։ Եթե ձերը չգտաք, գրեք&nbsp;մեզ՝', en: 'Here are the answers to the questions we hear most. If yours isn’t here, write to&nbsp;us:' },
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
const open = ref<number | null>(null);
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
        <p class="sub"><span v-html="t('sub')" /> <a class="mail" href="mailto:femidai@femid.ai">femidai@femid.ai</a></p>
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
.fq { --k800:#1A1A1A; --k600:#747474; --line:rgba(26,26,26,.12); --b500:#2E61D2;
  background:#F5F5F5; color:var(--k800); padding:40px 0 40px; scroll-margin-top:48px; font-family:'Noto Sans','Noto Sans Armenian',system-ui,sans-serif; }
.in { max-width:1040px; margin:0 auto; padding:0 20px; }

/* intro — centred, big */
.intro { text-align:center; }
.h2 { margin:0; font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:48px; line-height:48px; letter-spacing:-.025em; text-wrap:balance; }
.h2 .l2 { font-style:italic; }
.h2.hy { font-family:'Noto Serif Armenian','Noto Serif',serif; font-size:34px; line-height:42px; letter-spacing:-.01em; }
.h2.hy .l2 { font-style:normal; font-weight:500; }
.sub { margin:20px auto 0; max-width:720px; font-size:16px; line-height:26px; color:var(--k600); text-wrap:pretty; }
.mail { color:var(--k800); text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:4px; text-decoration-color:rgba(26,26,26,.4);
  transition:text-decoration-color .2s ease; white-space:nowrap; }
.mail:hover { text-decoration-color:currentColor; }
.mail:focus-visible { outline:2px solid var(--b500); outline-offset:3px; border-radius:4px; }

/* list — full width, hairline under every row, thin + */
.list { margin-top:32px; }
.item { border-bottom:1px solid var(--line); }
.qh { margin:0; font:inherit; }
.q { width:100%; display:flex; align-items:center; justify-content:space-between; gap:24px; padding:22px 0; border:0; background:none; cursor:pointer;
  text-align:left; font:inherit; font-size:17px; line-height:24px; font-weight:500; color:var(--k800); }
.q:focus-visible { outline:2px solid var(--b500); outline-offset:4px; border-radius:6px; }
.pm { position:relative; flex:0 0 18px; width:18px; height:18px; transition:transform .35s cubic-bezier(.2,.8,.2,1); }
.pm::before, .pm::after { content:''; position:absolute; left:0; top:50%; width:18px; height:1.5px; margin-top:-.75px; border-radius:1px; background:var(--k800); }
.pm::after { transform:rotate(90deg); }
.q:hover .pm { transform:rotate(90deg); }
.open .pm, .open .q:hover .pm { transform:rotate(45deg); }
.a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .4s cubic-bezier(.2,.8,.2,1); }
.open .a { grid-template-rows:1fr; }
.a-in { overflow:hidden; }
.a p { margin:0; max-width:760px; padding:0 42px 24px 0; font-size:15px; line-height:24px; color:var(--k600); opacity:0; transform:translateY(-6px); transition:opacity .3s ease, transform .4s cubic-bezier(.2,.8,.2,1); }
.open .a p { opacity:1; transform:none; transition-delay:.08s; }

/* scroll-linked arrival (reversible) */
.intro > * { --k:clamp(0, calc(var(--r, 1) * 1.7 - var(--d, 0)), 1); opacity:var(--k); transform:translate3d(0, calc((1 - var(--k)) * 40px), 0); }
.sub { --d:.12; }
.item { --k:clamp(0, calc(var(--r, 1) * 1.6 - .3 - var(--i, 0) * .07), 1); opacity:clamp(0, calc(var(--k) * 1.4), 1); transform:translate3d(0, calc((1 - var(--k)) * 32px), 0); }
@media (prefers-reduced-motion: reduce) { .intro > *, .item { opacity:1; transform:none; } .a, .a p, .pm { transition:none; } }

@media (min-width: 640px) {
  .fq { padding:64px 0 48px; scroll-margin-top:40px; }
  .in { padding:0 32px; }
  .h2 { font-size:72px; line-height:70px; }
  .h2.hy { font-size:48px; line-height:58px; }
  .sub { margin-top:24px; font-size:18px; line-height:28px; }
  .list { margin-top:40px; }
  .q { padding:26px 0; font-size:18px; line-height:26px; }
  .a p { font-size:16px; line-height:26px; padding-bottom:28px; }
}
@media (min-width: 1024px) {
  .fq { padding:64px 0 48px; }
  .h2 { font-size:96px; line-height:90px; }
  .h2.hy { font-size:60px; line-height:72px; }
  .h2 .l1, .h2 .l2 { display:block; }
  .sub { font-size:19px; line-height:30px; }
  .list { margin-top:56px; }
  .q { padding:30px 0; font-size:19px; line-height:28px; }
}
</style>
