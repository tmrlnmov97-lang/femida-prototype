<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { MODES, type ModeId } from '#ui/data/mock';
import type { AssistantMsg } from '#ui/composables/useChat';

const { state, isEmpty, outOfQuestions, low, newChat, demo, send, LIMIT } = useChat();
const route = useRoute();
const scroller = ref<HTMLElement>();
const dockComposer = ref();

const lastAssistant = computed(() => [...state.messages].reverse().find((m) => m.role === 'assistant') as AssistantMsg | undefined);
// Plan first waits for the user in the dock (questions / proceed) — no scroll-down button over the plan
const planWaiting = computed(() => lastAssistant.value?.status === 'asking' || lastAssistant.value?.status === 'plan');
const sourcesVisible = computed(() => !isEmpty.value && state.sourcesOpen && lastAssistant.value && !['refused', 'error'].includes(lastAssistant.value.status));
// Top-bar Sources toggle: shown once the answer has sources (the count grows while it streams)
const sourcesCount = computed(() => {
  const a = lastAssistant.value;
  if (isEmpty.value || !a || ['refused', 'error', 'plan'].includes(a.status)) return null;
  return a.sources?.length ? a.sources.length : null;
});
// Sidebar status dot for the open chat while deep research runs
const activeStatus = computed(() => (lastAssistant.value?.status === 'deep' ? 'running' : null));
// Breadcrumbs (like a chat inside a Claude project): My cases / Case / Chat
const crumbs = computed(() => (state.caseCtx
  ? [{ label: 'My cases', to: '/cases' }, { label: state.caseCtx.name, to: `/cases/${state.caseCtx.id}` }, { label: state.chatTitle || 'New chat' }]
  : undefined));
const sourcesLoading = computed(() => !!lastAssistant.value && ['searching', 'deep', 'streaming'].includes(lastAssistant.value.status));

/* Scrolling, like ChatGPT / Claude today: a new question moves to the top of the view and the answer is written below it.
   Nothing auto-scrolls while it streams, so the text never jumps. A spacer under the thread gives the question room to
   reach the top; it shrinks as the answer grows. The pinned position is held (the browser would otherwise clamp it when
   the thread shrinks for a frame, e.g. skeleton → first words) until you scroll yourself. If the answer runs below the
   view, a "↓" button appears above the composer. */
const thread = ref<HTMLElement>();
const tail = ref<HTMLElement>();
const below = ref(false); // part of the conversation is under the fold
const PIN = 16; // gap above the pinned question
let pinTarget: number | null = null; // where the last question sits at the top
let pinHeld = false; // true once we've arrived there; cleared when you scroll yourself
function lastUser() { const all = thread.value?.querySelectorAll<HTMLElement>('.user-msg'); return all?.[all.length - 1]; }
function measure() {
  const sc = scroller.value, th = thread.value, u = lastUser();
  if (!sc || !th || !u) { if (tail.value) tail.value.style.height = '0px'; below.value = false; return; }
  const thR = th.getBoundingClientRect();
  // set synchronously (not via Vue) so the room exists in the same frame we restore the scroll
  if (tail.value) tail.value.style.height = `${Math.max(0, Math.round(sc.clientHeight - (thR.bottom - u.getBoundingClientRect().top) - PIN))}px`;
  if (pinHeld && pinTarget != null && Math.abs(sc.scrollTop - pinTarget) > 1) sc.scrollTop = pinTarget;
  below.value = th.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom > 24;
}
async function pinLast(behavior: ScrollBehavior = 'smooth') {
  await nextTick();
  const sc = scroller.value, u = lastUser();
  pinHeld = false; measure();
  if (!sc || !u) return;
  pinTarget = Math.round(u.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - PIN);
  sc.scrollTo({ top: pinTarget, behavior });
  if (behavior === 'auto' || Math.abs(sc.scrollTop - pinTarget) <= 1) pinHeld = true;
}
function onScroll() {
  const sc = scroller.value;
  if (sc && !pinHeld && pinTarget != null && Math.abs(sc.scrollTop - pinTarget) <= 1) pinHeld = true; // smooth scroll arrived
  measure();
}
function release() { pinHeld = false; pinTarget = null; } // you took over the scroll
// Typing in the composer is not scrolling: only scroll keys outside a text field, and a press on the scrollbar, count
const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
function onKey(e: KeyboardEvent) { if (!(e.target as HTMLElement).closest('textarea, input, [contenteditable]') && SCROLL_KEYS.includes(e.key)) release(); }
function onPointer(e: PointerEvent) { if (e.target === scroller.value) release(); }
function toBottom() {
  const sc = scroller.value, th = thread.value; if (!sc || !th) return;
  release();
  sc.scrollTo({ top: sc.scrollTop + th.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom + 24, behavior: 'smooth' });
}
watch(() => state.messages.length, (n, o) => { if (n > (o ?? 0)) pinLast(); else nextTick(measure); });
let ro: ResizeObserver | undefined;
watch(thread, (el, old) => { if (old) ro?.unobserve(old); if (el) ro?.observe(el); });
onBeforeUnmount(() => ro?.disconnect());
onMounted(() => {
  ro = new ResizeObserver(() => measure());
  if (thread.value) ro.observe(thread.value);
  window.addEventListener('resize', measure, { passive: true });
  const d = route.query.demo; if (typeof d === 'string') demo(d);
  // opened from a case page: keep the case for the breadcrumbs
  const cs = typeof route.query.case === 'string' ? useCases().byId(route.query.case) : undefined;
  if (cs) { state.caseCtx = { id: cs.id, name: cs.name, docs: cs.files.length }; state.chatTitle = typeof route.query.chat === 'string' ? route.query.chat : null; }
  // phone: the sources sheet opens only on demand (citation tap / Sources button)
  if (window.innerWidth < 768 && d !== 'fragment' && d !== 'sheet') state.sourcesOpen = false;
  if (d === 'sheet') { demo('answer'); state.sourcesOpen = true; }
  // Signed in on the website (apps/landing) with a question: it arrives in the URL (?ask, mode, file, size) and is sent
  // right away; the query is cleared so a reload doesn't ask again.
  const ask = typeof route.query.ask === 'string' ? route.query.ask.trim() : '';
  if (ask) {
    const { mode, file, size } = route.query;
    newChat();
    if (typeof mode === 'string' && MODES.some((m) => m.id === mode)) state.mode = mode as ModeId;
    if (typeof file === 'string' && file) state.file = { name: file, size: typeof size === 'string' ? size : '' };
    send(ask);
    navigateTo({ query: {} }, { replace: true });
  }
  pinLast('auto'); // an opened chat starts at its last question, not cut off at the bottom
});
onBeforeUnmount(() => window.removeEventListener('resize', measure));
</script>

<template>
  <AppShell :active-chat="isEmpty || state.caseCtx ? null : 'c1'" :active-status="activeStatus" :sources-count="sourcesCount" :sources-open="!!sourcesVisible" :crumbs="crumbs"
            @new-chat="newChat()" @sources="state.sourcesOpen = !sourcesVisible">
        <div class="column">
          <div ref="scroller" class="scroll conversation" @scroll.passive="onScroll" @wheel.passive="release" @touchmove.passive="release" @keydown="onKey" @pointerdown="onPointer">
            <ChatEmpty v-if="isEmpty" @pick="dockComposer?.prefill($event)" />
            <div v-else ref="thread" class="thread">
              <template v-for="m in state.messages" :key="m.id">
                <div v-if="m.role === 'user'" class="user-msg">
                  <!-- the attached file flies up into the message as the same chip it was in the composer -->
                  <div v-if="m.file" class="file-chip">
                    <span class="kind" :class="/\.pdf$/i.test(m.file) ? 'pdf' : 'doc'"><AiIco :name="/\.pdf$/i.test(m.file) ? 'pdf' : 'doc'" :size="15" /></span>
                    <span class="fc-text"><span class="fc-name">{{ m.file }}</span><span class="fc-meta">{{ /\.pdf$/i.test(m.file) ? 'PDF' : 'File' }} · encrypted</span></span>
                  </div>
                  <div class="bubble">{{ m.text }}</div>
                </div>
                <AnswerMessage v-else :msg="m" />
              </template>
            </div>
            <div v-if="!isEmpty" ref="tail" class="tail" aria-hidden="true" />
          </div>
          <div class="dock" :class="{ empty: isEmpty }">
            <Transition name="fade">
              <button v-if="below && !planWaiting" class="to-bottom" aria-label="Scroll to the end of the answer" v-tooltip.top="'Scroll down'" @click="toBottom"><i class="pi pi-arrow-down" /></button>
            </Transition>
            <div class="dock-inner">
              <!-- Asked from My cases: the answer will use this case's documents -->
              <div v-if="isEmpty && state.caseCtx" class="case-ctx">
                <i class="pi pi-briefcase" />
                <span>Asking in <b>{{ state.caseCtx.name }}</b><template v-if="state.caseCtx.docs"> · answers use its {{ state.caseCtx.docs === 1 ? 'document' : `${state.caseCtx.docs} documents` }}</template></span>
                <button aria-label="Ask outside the case" v-tooltip.top="'Ask outside the case'" @click="state.caseCtx = null"><i class="pi pi-times" /></button>
              </div>
              <div v-if="low" class="low t-body-sm"><i class="pi pi-database" />{{ state.remaining }} of {{ LIMIT }} credits left<a href="#" class="t-label" @click.prevent>View plans</a></div>
              <!-- Plan first: the questions and "Would you like to proceed?" take the composer's place, like in Claude -->
              <PlanQuestions v-if="lastAssistant?.status === 'asking'" :key="'q' + lastAssistant.id" :msg="lastAssistant" />
              <PlanProceed v-else-if="lastAssistant?.status === 'plan'" :key="`p${lastAssistant.id}-${lastAssistant.revisions?.length || 0}`" :msg="lastAssistant" />
              <template v-else>
                <OutOfQuestions v-if="outOfQuestions" />
                <ChatComposer v-else ref="dockComposer" variant="dock" :placeholder="isEmpty ? 'Ask a legal question or attach a document…' : 'Ask a follow-up…'" />
                <SkipClarifying v-if="!outOfQuestions" />
                <p v-if="isEmpty" class="trust"><i class="pi pi-shield" />Answers cite legislation, court practice and ECHR decisions. No source — no&nbsp;answer.</p>
              </template>
            </div>
          </div>
        </div>
        <Transition name="slide">
          <div v-if="sourcesVisible" class="sources-wrap">
            <div class="backdrop" @click="state.sourcesOpen = false" />
            <SourcesPanel :sources="lastAssistant!.sources" :loading="sourcesLoading" />
          </div>
        </Transition>
    <template #overlay><DemoStates /><UpgradeDialog /></template>
  </AppShell>
</template>

<style scoped>
.column { position: relative; display: flex; flex-direction: column; flex: 1; min-width: 0; }
.conversation { flex: 1; display: flex; flex-direction: column; padding: 0 24px; overflow-anchor: none; } /* we place the scroll ourselves */
.thread { display: flex; flex-direction: column; gap: 28px; width: 100%; max-width: 720px; margin: 0 auto; padding: 32px 0 24px; animation: appear .22s ease both; }
.tail { flex-shrink: 0; }
/* the first question: the thread and the docked composer fade in instead of snapping from the centred hero */
@keyframes appear { from { opacity: 0; } }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } }
.to-bottom { position: absolute; left: 50%; top: -52px; z-index: 3; display: grid; place-items: center; width: 36px; height: 36px; margin-left: -18px; border-radius: 50%;
  border: 1px solid var(--fd-line); background: var(--fd-panel); color: var(--fd-ink); cursor: pointer; box-shadow: var(--fd-overlay-shadow); }
.to-bottom:hover { background: var(--fd-panel-2); }
.to-bottom:focus-visible { outline: 2px solid var(--fd-focus); outline-offset: 2px; }
.to-bottom .pi { font-size: 13px; }
.fade-enter-active, .fade-leave-active { transition: opacity .15s ease, transform .15s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(4px); }
.user-msg { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; animation: user-in .42s cubic-bezier(.2, 1, .3, 1) both; transform-origin: 100% 100%; }
@keyframes user-in { from { opacity: 0; transform: translateY(40px) scale(.96); } }
/* AI Composer reference: light grey bubble, radius 20 with a tighter bottom-right corner */
.bubble { max-width: 85%; padding: 10px 16px; border-radius: 20px 20px 6px 20px; background: var(--chat-bubble, var(--fd-panel-2)); color: var(--fd-ink); white-space: pre-wrap; font: 400 15px/1.45 var(--fd-font-sans); }
.file-chip { display: flex; align-items: center; gap: 10px; height: 44px; max-width: 260px; padding: 0 12px 0 6px; border-radius: 14px; background: color-mix(in srgb, var(--fd-ink) 4%, var(--fd-panel)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fd-ink) 4%, transparent); }
.file-chip .kind { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; border-radius: 10px; color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); background: linear-gradient(160deg, #5e5ce6cc, #5e5ce6); }
.file-chip .kind.pdf { background: linear-gradient(160deg, #ff3b30cc, #ff3b30); }
.fc-text { display: grid; min-width: 0; }
.fc-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--fd-ink); font: 500 14px/1.25 var(--fd-font-sans); }
.fc-meta { color: var(--fd-muted); font: 400 12px/1.3 var(--fd-font-sans); }
.dock { position: relative; z-index: 5; padding: 0 24px 20px; }
.dock::before { content: ''; position: absolute; left: 0; right: 0; top: -40px; height: 40px; pointer-events: none; background: linear-gradient(180deg, transparent, var(--chat-bg, var(--fd-bg))); }
.dock.empty::before { display: none; }
.trust { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 2px 0 0; color: var(--fd-muted); text-align: center; font: 400 14px/19px var(--fd-font-sans); }
.trust .pi { color: var(--fd-accent-text); font-size: 12px; }
.case-ctx {
  display: inline-flex; align-items: center; gap: 10px; justify-self: start; max-width: 100%; height: 36px; padding: 0 6px 0 12px; border-radius: 999px;
  background: var(--fd-accent-soft); color: var(--fd-ink); font: 400 14px/20px var(--fd-font-sans);
}
.case-ctx > .pi { font-size: 13px; color: var(--fd-accent-text); }
.case-ctx span { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.case-ctx b { font-weight: 600; }
.case-ctx button { display: grid; place-items: center; width: 24px; height: 24px; flex-shrink: 0; border: 0; border-radius: 50%; background: transparent; color: var(--fd-muted); cursor: pointer; }
.case-ctx button:hover { background: color-mix(in srgb, var(--fd-ink) 8%, transparent); color: var(--fd-ink); }
.case-ctx button .pi { font-size: 10px; }
.dock-inner { display: grid; gap: 10px; max-width: 720px; margin: 0 auto; animation: rise .22s var(--fd-easing, ease) both; }
.low { display: flex; align-items: center; gap: 8px; color: var(--fd-amber); padding-left: 4px; }
.low a { color: var(--fd-accent-text); text-decoration: none; margin-left: 4px; }
.sources-wrap { position: relative; display: flex; }
.backdrop { display: none; }
.slide-enter-active, .slide-leave-active { transition: transform .25s var(--fd-easing, ease), opacity .25s ease; }
.slide-enter-from, .slide-leave-to { transform: translateX(24px); opacity: 0; }
/* tablet: sources overlay the conversation */
@media (max-width: 959px) and (min-width: 768px) {
  .sources-wrap { position: absolute; right: 0; top: 0; bottom: 0; z-index: 20; box-shadow: var(--fd-overlay-shadow); }
}
/* phone: drawer nav, sources as a bottom sheet */
@media (max-width: 767px) {
  .trust { display: block; max-width: 320px; margin: 2px auto 0; text-wrap: balance; }
  .trust .pi { margin-right: 6px; vertical-align: -1px; }
  .conversation { padding: 0 16px; }
  .thread { padding-top: 20px; }
  .dock { padding: 0 16px calc(12px + env(safe-area-inset-bottom)); }
  .sources-wrap { position: fixed; inset: 0; z-index: 60; display: flex; align-items: flex-end; box-shadow: none; }
  .backdrop { display: block; position: absolute; inset: 0; background: rgb(0 0 0 / .5); }
  .sources-wrap :deep(.sources) { position: relative; }
  .slide-enter-from, .slide-leave-to { transform: translateY(40px); }
}
</style>
