<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps<{ remaining: number; limit: number; sourcesCount?: number | null; sourcesOpen?: boolean; crumbs?: { label: string; to?: string }[] }>();
const emit = defineEmits<{ (e: 'menu'): void; (e: 'sources'): void; (e: 'new-chat'): void }>();

/* ---------- theme (the brief: users switch it in the top bar) ---------- */
const light = ref(false);
// The page may set the theme after this component mounts (?theme=light), so follow the <html> class.
let themeObs: MutationObserver | undefined;
const syncTheme = () => { light.value = document.documentElement.classList.contains('fd-light'); };
function setTheme(toLight: boolean) { document.documentElement.classList.toggle('fd-light', toLight); }
const signOut = useSignOut();

/* ---------- credit counter: one meaning — credits left (1 question = 1 credit) ---------- */
const ready = useState('fd-credits-ready', () => false); // skeleton until the number is known (never "0 / 0"); first load only
const tone = computed(() => (props.remaining <= 0 ? 'empty' : props.remaining <= 10 ? 'low' : 'normal'));
const share = computed(() => Math.max(0, Math.min(1, props.remaining / props.limit)));
const bump = ref(false);
watch(() => props.remaining, (n, o) => {
  if (n < o) { bump.value = true; setTimeout(() => (bump.value = false), 900); }
});
const usagePop = ref();

/* ---------- account menu ---------- */
const accountPop = ref();
const requestOpen = useState('fd-request-open', () => false); // phone / tablet: no floating button, the form opens from here

onMounted(() => {
  syncTheme();
  themeObs = new MutationObserver(syncTheme);
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  if (!ready.value) setTimeout(() => (ready.value = true), 500);
});
onBeforeUnmount(() => themeObs?.disconnect());
</script>

<template>
  <header class="topbar">
    <button class="icon-btn menu-btn" aria-label="Open navigation" @click="emit('menu')"><i class="pi pi-bars" /></button>

    <!-- Breadcrumbs only when the chat lives somewhere (e.g. inside a case) -->
    <nav v-if="props.crumbs?.length" class="crumbs" aria-label="Breadcrumb">
      <template v-for="(cr, i) in props.crumbs" :key="i">
        <span v-if="i" class="slash" :class="`lvl-${i}`" aria-hidden="true">/</span>
        <NuxtLink v-if="cr.to" :to="cr.to" class="crumb" :class="`lvl-${i}`">
          <i v-if="i === 0" class="pi pi-briefcase" />{{ cr.label }}
        </NuxtLink>
        <span v-else class="crumb current" :class="`lvl-${i}`" aria-current="page">{{ cr.label }}</span>
      </template>
    </nav>
    <div class="spacer" />

    <!-- Sources: a stable toggle (doesn't appear/disappear), count = sources in the answer -->
    <button v-if="props.sourcesCount != null" class="ctrl sources-btn t-label" :class="{ on: props.sourcesOpen }" :aria-pressed="!!props.sourcesOpen"
            :aria-label="`Sources, ${props.sourcesCount}`" @click="emit('sources')">
      <i class="pi pi-book" /><span class="lbl">Sources</span><span class="count">{{ props.sourcesCount }}</span>
    </button>

    <!-- Credit counter -->
    <!-- 20.12.2026 («выглядит как ИИ, сделай эстетично»): no pill, no database / info icons — the number in type,
         «credits» quiet, a short hairline meter that empties as credits are spent. Same one meaning: credits left. -->
    <PSkeleton v-if="!ready" class="counter-skel" width="112px" height="24px" border-radius="999px" />
    <button v-else class="counter" :class="[tone, { bump }]" aria-haspopup="dialog" :aria-label="`${props.remaining} of ${props.limit} credits remaining`"
            @click="usagePop.toggle($event)">
      <b :key="props.remaining" class="num">{{ props.remaining }}</b><span class="word">credits</span>
      <span class="meter" aria-hidden="true"><span :style="{ width: share * 100 + '%' }" /></span>
    </button>
    <PPopover ref="usagePop" class="fd-pop">
      <div class="usage" :class="tone">
        <div class="u-head">
          <span class="t-eyebrow muted">Credits</span>
          <span class="tag">Trial</span>
        </div>
        <div class="u-big"><b>{{ props.remaining }}</b><span class="muted"> of {{ props.limit }} remaining</span></div>
        <div class="u-bar" role="progressbar" :aria-valuenow="props.remaining" aria-valuemin="0" :aria-valuemax="props.limit" aria-label="Credits remaining">
          <span :style="{ width: `${share * 100}%` }" />
        </div>
        <p v-if="tone === 'low'" class="u-note"><i class="pi pi-exclamation-circle" />Running low. Choose a plan so you aren't stopped in the middle of a&nbsp;case.</p>
        <p v-else-if="tone === 'empty'" class="u-note"><i class="pi pi-exclamation-circle" />You're out of credits. Choose a plan to keep&nbsp;asking.</p>
        <p v-else class="u-hint t-caption muted">Your Trial includes {{ props.limit }} credits, one per question. You'll see the same number in Account and in&nbsp;emails.</p>
        <PButton label="See plans" icon="pi pi-arrow-right" icon-pos="right" size="small" class="u-cta" :severity="tone === 'normal' ? 'secondary' : undefined" @click="usagePop.hide(); navigateTo('/account?tab=plan')" />
      </div>
    </PPopover>

    <span class="divider" />

    <!-- Account -->
    <button class="user" aria-haspopup="menu" aria-label="Account menu" @click="accountPop.toggle($event)">
      <span class="avatar">DE</span>
      <span class="meta"><span class="email">dev@femid.ai</span><span class="plan">Trial</span></span>
      <i class="pi pi-angle-down chev" />
    </button>
    <!-- Phone (like the Claude app): New chat on the right; the account moves to the bottom of the drawer -->
    <button class="icon-btn new-btn" aria-label="New chat" @click="emit('new-chat')"><i class="pi pi-pen-to-square" /></button>
    <PPopover ref="accountPop" class="fd-pop">
      <div class="account" role="menu">
        <div class="a-head">
          <span class="avatar lg">DE</span>
          <span class="a-id"><span class="email">dev@femid.ai</span><span class="t-caption muted">Trial plan · {{ props.remaining }} of {{ props.limit }} credits</span></span>
        </div>
        <div class="a-sep" />
        <button class="a-item" role="menuitem" @click="accountPop.hide(); navigateTo('/account')"><i class="pi pi-user" />Account</button>
        <button class="a-item" role="menuitem" @click="accountPop.hide(); navigateTo('/account?tab=plan')"><i class="pi pi-credit-card" />Plans</button>
        <button class="a-item" role="menuitem"><i class="pi pi-building" />Organisation</button>
        <div class="a-sep" />
        <!-- Theme lives here, out of the bar (user decision 09.10.2026); the product is Armenian-only, so no language switch -->
        <div class="a-row">
          <span class="a-row-label"><i class="pi pi-palette" />Theme</span>
          <div class="seg" role="group" aria-label="Theme">
            <button :class="{ on: !light }" :aria-pressed="!light" aria-label="Dark theme" @click="setTheme(false)"><i class="pi pi-moon" />Dark</button>
            <button :class="{ on: light }" :aria-pressed="light" aria-label="Light theme" @click="setTheme(true)"><i class="pi pi-sun" />Light</button>
          </div>
        </div>
        <button class="a-item narrow-only" role="menuitem" @click="accountPop.hide(); requestOpen = true"><i class="pi pi-envelope" />Send a request</button>
        <div class="a-sep" />
        <button class="a-item danger" role="menuitem" @click="signOut()"><i class="pi pi-sign-out" />Log out</button>
      </div>
    </PPopover>
  </header>
</template>

<style scoped>
.topbar {
  display: flex; align-items: center; gap: 12px; height: var(--fd-topbar); padding: 0 20px 0 24px; flex-shrink: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--fd-line) 60%, transparent);
}
.spacer { flex: 1; }
.menu-btn { display: none; }
.new-btn { display: none; }

/* Breadcrumbs: My cases / Case / Chat */
.crumbs { display: flex; align-items: center; gap: 2px; min-width: 0; margin-left: -8px; }
.crumb {
  display: inline-block; min-width: 0; height: 32px; padding: 0 8px; border-radius: var(--fd-radius-md); overflow: hidden; text-overflow: ellipsis;
  color: var(--fd-muted); text-decoration: none; white-space: nowrap; font: 500 15px/32px var(--fd-font-sans); transition: color .15s, background-color .15s;
}
.crumb .pi { margin-right: 8px; font-size: 13px; }
a.crumb { flex-shrink: 1; max-width: 220px; }
a.crumb.lvl-0 { flex-shrink: 0; }
a.crumb:hover { color: var(--fd-ink); background: color-mix(in srgb, var(--fd-ink) 6%, transparent); }
.crumb.current { flex: 0 1 auto; color: var(--fd-ink); }
.slash { color: color-mix(in srgb, var(--fd-muted) 55%, transparent); font: 400 15px/20px var(--fd-font-sans); }

/* Right-side controls: one height, one surface */
.ctrl {
  display: inline-flex; align-items: center; height: 38px; border-radius: 999px; flex-shrink: 0; cursor: pointer;
  border: 1px solid var(--fd-line); background: var(--fd-panel); color: var(--fd-ink); white-space: nowrap;
  transition: border-color .15s, background-color .15s, color .15s;
}
.ctrl:hover { border-color: color-mix(in srgb, var(--fd-ink) 22%, transparent); }

.sources-btn { gap: 8px; padding: 0 6px 0 12px; }
.sources-btn .pi { color: var(--fd-accent-text); font-size: 14px; }
.sources-btn .count {
  display: grid; place-items: center; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 999px;
  background: var(--fd-panel-2); color: var(--fd-muted); font: 600 12px/1 var(--fd-font-sans);
}
.sources-btn.on { background: var(--fd-accent-soft); border-color: color-mix(in srgb, var(--fd-accent) 35%, transparent); }
.sources-btn.on .count { background: var(--fd-accent); color: var(--fd-on-accent); }

.counter-skel { flex-shrink: 0; }
.counter {
  display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; flex-shrink: 0; border: 0; border-radius: 999px;
  background: transparent; color: var(--fd-ink); cursor: pointer; white-space: nowrap; outline: none; transition: background-color .15s;
}
.counter:hover, .counter[aria-expanded='true'] { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); }
.counter:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--fd-focus) 60%, transparent); }
.meter { position: relative; width: 28px; height: 3px; margin-left: 4px; border-radius: 3px; overflow: hidden; flex-shrink: 0; background: color-mix(in srgb, var(--fd-ink) 12%, transparent); }
.meter span { position: absolute; inset: 0 auto 0 0; border-radius: 3px; background: var(--fd-ink); transition: width .6s cubic-bezier(.2, .8, .2, 1); }
.counter .num { display: inline-block; font: 600 15px/20px var(--fd-font-sans); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
.counter .word { margin-left: -4px; color: var(--fd-muted); font: 400 15px/20px var(--fd-font-sans); }
.counter.bump .num { animation: tick .5s var(--fd-easing, ease) both; }
@keyframes tick { from { transform: translateY(-8px); opacity: 0; } }
/* few left / none left: the number and the ring turn amber — a quiet warning, no tinted pill */
.counter.low .num, .counter.empty .num { color: var(--fd-amber); }
.counter.low .meter span { background: var(--fd-amber); }
.counter.empty .meter { background: color-mix(in srgb, var(--fd-amber) 40%, transparent); }

.divider { width: 1px; height: 28px; margin: 0 4px; background: color-mix(in srgb, var(--fd-line) 80%, transparent); flex-shrink: 0; }

.user {
  display: inline-flex; align-items: center; gap: 10px; height: 44px; padding: 0 8px 0 4px; border: 0; border-radius: 999px;
  background: transparent; color: var(--fd-ink); cursor: pointer; flex-shrink: 0; transition: background-color .15s;
}
.user:hover { background: var(--fd-panel-2); }
.avatar {
  display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;
  background: var(--fd-accent); color: var(--fd-on-accent); font: 600 14px/1 var(--fd-font-sans); letter-spacing: .02em;
}
.avatar.lg { width: 40px; height: 40px; font-size: 14px; }
.meta { display: grid; text-align: left; }
.email { font: 500 14px/18px var(--fd-font-sans); }
.plan { color: var(--fd-muted); font: 400 12px/17px var(--fd-font-sans); }
.chev { font-size: 12px; color: var(--fd-muted); }

/* Usage card (counter popover) */
.usage { display: grid; gap: 12px; width: 300px; padding: 12px; }
.u-head { display: flex; align-items: center; justify-content: space-between; }
.u-big { font: 400 15px/24px var(--fd-font-sans); }
.u-big b { font: 600 32px/36px var(--fd-font-sans); letter-spacing: -.01em; margin-right: 2px; }
.u-bar { height: 6px; border-radius: 999px; background: var(--fd-panel-2); overflow: hidden; }
.u-bar span { display: block; height: 100%; border-radius: inherit; background: var(--fd-accent); transition: width .5s ease; }
.usage.low .u-bar span, .usage.empty .u-bar span { background: var(--fd-amber); }
.usage.low .u-big b, .usage.empty .u-big b { color: var(--fd-amber); }
.u-hint { margin: 0; text-wrap: pretty; }
.u-note {
  display: flex; gap: 8px; margin: 0; padding: 10px 12px; border-radius: var(--fd-radius-md);
  background: var(--fd-amber-soft); color: var(--fd-amber); font: 400 14px/20px var(--fd-font-sans); text-wrap: pretty;
}
.u-note .pi { margin-top: 3px; font-size: 13px; }
.u-cta { width: 100%; }

/* Account menu */
.account { display: grid; width: 288px; padding: 4px; }
.a-head { display: flex; align-items: center; gap: 12px; padding: 10px 10px 12px; }
.a-id { display: grid; min-width: 0; }
.a-sep { height: 1px; margin: 4px 8px; background: color-mix(in srgb, var(--fd-line) 70%, transparent); }
.a-item {
  display: flex; align-items: center; gap: 12px; width: 100%; height: 38px; padding: 0 10px; border: 0; border-radius: var(--fd-radius-md);
  background: transparent; color: var(--fd-ink); text-align: left; cursor: pointer; font: 400 15px/20px var(--fd-font-sans);
}
.a-item .pi, .a-row-label .pi { width: 16px; font-size: 15px; color: var(--fd-muted); }
.a-item:hover, .a-item:focus-visible { background: color-mix(in srgb, var(--fd-ink) 6%, transparent); outline: none; }
.a-item.danger, .a-item.danger .pi { color: var(--fd-red); }
.a-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 42px; padding: 0 6px 0 10px; }
.a-row-label { display: inline-flex; align-items: center; gap: 12px; font: 400 15px/20px var(--fd-font-sans); }
.seg { display: inline-flex; gap: 2px; padding: 2px; border-radius: 999px; border: 1px solid var(--fd-line); background: var(--fd-bg); }
.seg button {
  display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border: 0; border-radius: 999px; background: transparent; color: var(--fd-muted); cursor: pointer;
  font: 500 14px/20px var(--fd-font-sans); transition: color .15s, background-color .15s;
}
.seg button .pi { font-size: 12px; }
.seg button:hover { color: var(--fd-ink); }
.seg button.on { background: var(--fd-panel-2); color: var(--fd-ink); }
.narrow-only { display: none; }

@media (max-width: 1279px) {
  .meta { display: none; }
  .crumb.lvl-0, .slash.lvl-1 { display: none; } /* tablet: Case / Chat */
  .narrow-only { display: flex; } /* the floating feedback button is hidden below 1280 */
}
@media (max-width: 767px) {
  .topbar { padding: 0 12px; gap: 8px; }
  .menu-btn { display: inline-grid; margin-left: -6px; }
  .divider, .chev, .sources-btn .lbl { display: none; } /* the counter keeps its word: «42» alone + a dash read as nothing (user 20.12) */
  .crumbs { margin-left: 0; }
  .crumb.current, .slash.lvl-2 { display: none; } /* phone: just the way back to the case */
  .crumb.lvl-1 { max-width: 46vw; padding: 0 6px; }
  .crumb.lvl-1::before { content: '‹ '; }
  .sources-btn { padding: 0 6px 0 10px; }
  .counter { gap: 8px; padding: 0 8px; }
  .user { display: none; }
  .new-btn { display: inline-grid; margin-right: -6px; }
  .new-btn .pi { font-size: 17px; }
}
</style>
