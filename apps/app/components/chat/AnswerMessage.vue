<script setup lang="ts">
// A reply, in the AI Composer look (20.12.2026): the glass orb on the left (it quickens while Femida works), a shimmering
// status while it searches, «Thought for Ns» once it answers, words fading in one by one behind a blue caret, then a row
// of quiet icon actions. Femida's own states stay: citations + Sources, plan first, deep research, refusal, three errors.
import { ref, computed } from 'vue';
import { ANSWER, MODES } from '#ui/data/mock';
import { ANSWER_BLOCKS, type AssistantMsg } from '#ui/composables/useChat';

const props = defineProps<{ msg: AssistantMsg }>();
const { state, openSource, retry, send } = useChat();
// Plan first: the plan stages render in PlanFlow; once approved the plan folds into one line above the answer
const planStage = computed(() => ['planning', 'asking', 'plan'].includes(props.msg.status) || (props.msg.status === 'stopped' && props.msg.mode === 'plan' && !props.msg.approved));
const working = computed(() => ['searching', 'planning', 'deep', 'streaming'].includes(props.msg.status));
const streaming = computed(() => props.msg.status === 'streaming');
const stopped = computed(() => props.msg.status === 'stopped' && !planStage.value);
const answered = computed(() => ['streaming', 'done'].includes(props.msg.status) || (stopped.value && props.msg.progress > 0));
const showHow = ref(false);
const copied = ref(false);
const liked = ref(false);
// "Save to notes" really saves into My notes (shared store)
const notes = useNotes();
const saved = computed(() => !!notes.byQuestion(props.msg.question));
function toggleSave() {
  const n = notes.byQuestion(props.msg.question);
  if (n) notes.remove(n.id);
  else notes.saveAnswer(props.msg.question, { caseId: state.caseCtx?.id, chat: state.chatTitle ?? undefined });
}

const mode = computed(() => MODES.find((m) => m.id === props.msg.mode));
// visible slice of each block while streaming
const slices = computed(() => {
  let left = props.msg.progress;
  return ANSWER_BLOCKS.map((b) => { let s = b.slice(0, Math.max(0, left)); if (s.length < b.length) s = s.replace(/\[\d?$/, ''); left -= b.length; return s; });
});
const activeBlock = computed(() => slices.value.findIndex((s, i) => s.length < ANSWER_BLOCKS[i].length));
// Tokens for rendering: words (each fades in once), or a "glue" group = last word(s) + citation chip (never wraps apart).
type Tok = { text: string } | { glue: string; cite: number; punct: string };
const parts = (text: string): Tok[] => {
  const raw = text.split(/(\[\d\])/g).filter(Boolean);
  const out: Tok[] = [];
  raw.forEach((p, i) => {
    const m = p.match(/^\[(\d)\]$/);
    if (!m) { out.push({ text: p }); return; }
    const prev = out[out.length - 1];
    let glue = '';
    if (prev && 'text' in prev) { const mm = prev.text.match(/^(.*\s)?(\S+\s\S+\s?)$/s) || prev.text.match(/^(.*\s)?(\S+\s?)$/s); if (mm) { prev.text = mm[1] || ''; glue = mm[2]; } }
    const next = raw[i + 1]; const punct = next && /^[.,;:]/.test(next) ? next[0] : '';
    if (punct) raw[i + 1] = next.slice(1);
    out.push({ glue: glue + '\u2060', cite: Number(m[1]), punct });
  });
  return out.filter((t) => !('text' in t) || t.text);
};
const words = (s: string) => s.split(/(\s+)/).filter(Boolean);
const nShort = 1, nPar = ANSWER.paragraphs.length;
function copy() {
  const plain = slices.value.filter(Boolean).join('\n\n').replace(/\[\d\]/g, '');
  void navigator.clipboard?.writeText(plain).catch(() => {});
  copied.value = true; setTimeout(() => (copied.value = false), 1600);
}
function again() { if (!state.busy) send(props.msg.question); }
</script>

<template>
  <article class="reply" aria-live="polite">
    <div class="orb-col"><AiOrb :busy="working" :size="22" /></div>
    <div class="col">
      <!-- the status line: shimmering while it searches, then how long it thought -->
      <p v-if="msg.status === 'searching'" class="thinking"><span class="shimmer">Searching legislation and court practice…</span></p>
      <p v-else-if="answered" class="meta">
        Thought for {{ msg.thought ?? 3 }}s<template v-if="mode && mode.id !== 'auto'"><span class="dot">·</span>{{ mode.label }}</template>
        <template v-if="msg.sources.length"><span class="dot">·</span><button class="src-link" @click="state.sourcesOpen = true">{{ msg.sources.length }} {{ msg.sources.length === 1 ? 'source' : 'sources' }}</button></template>
      </p>

      <PlanDoc v-if="msg.approved && msg.approved !== 'direct'" :msg="msg" collapsed />
      <div v-else-if="msg.approved === 'direct'" class="plan-done t-caption"><i class="pi pi-bolt" />Answered directly, without the plan</div>

      <!-- searching: skeleton lines under the shimmer -->
      <div v-if="msg.status === 'searching'" class="sk"><PSkeleton width="92%" height="12px" /><PSkeleton width="80%" height="12px" /><PSkeleton width="56%" height="12px" /></div>
      <!-- plan first: reading → questions (dock) → plan document → proceed (dock) -->
      <PlanFlow v-else-if="planStage" :msg="msg" />
      <DeepResearch v-else-if="msg.status === 'deep'" :step="msg.deepStep" :found="msg.deepStep * 4" />
      <RefusalCard v-else-if="msg.status === 'refused'" />
      <ChatError v-else-if="msg.status === 'error'" :kind="msg.errorKind || 'temporary'" @retry="retry" />
      <p v-else-if="stopped && !msg.progress" class="stopped-line"><i class="pi pi-stop-circle" />Stopped. No credits were&nbsp;used.</p>

      <!-- the answer, word by word -->
      <div v-else class="text">
        <div v-if="slices[0]" class="short">
          <span class="label">Short answer</span>
          <p>
            <template v-for="(p, k) in parts(slices[0])" :key="k">
              <span v-if="'cite' in p" class="glue w">{{ p.glue }}<button class="cite" :class="{ active: state.activeSource === p.cite }" :aria-label="`Source ${p.cite}`" @click="openSource(p.cite)">{{ p.cite }}</button>{{ p.punct }}</span>
              <template v-else><template v-for="(w, j) in words(p.text)" :key="j"><span v-if="w.trim()" class="w">{{ w }}</span><template v-else>{{ w }}</template></template></template>
            </template><span v-if="streaming && activeBlock === 0" class="caret" />
          </p>
        </div>
        <p v-for="(s, i) in slices.slice(nShort, nShort + nPar)" v-show="s" :key="'p' + i" class="para">
          <template v-for="(p, k) in parts(s)" :key="k">
            <span v-if="'cite' in p" class="glue w">{{ p.glue }}<button class="cite" :class="{ active: state.activeSource === p.cite }" :aria-label="`Source ${p.cite}`" @click="openSource(p.cite)">{{ p.cite }}</button>{{ p.punct }}</span>
            <template v-else><template v-for="(w, j) in words(p.text)" :key="j"><span v-if="w.trim()" class="w">{{ w }}</span><template v-else>{{ w }}</template></template></template>
          </template><span v-if="streaming && activeBlock === nShort + i" class="caret" />
        </p>
        <ul v-if="slices[nShort + nPar]" class="steps">
          <li v-for="(s, i) in slices.slice(nShort + nPar)" v-show="s" :key="'s' + i">
            <template v-for="(p, k) in parts(s)" :key="k">
              <span v-if="'cite' in p" class="glue w">{{ p.glue }}<button class="cite" :class="{ active: state.activeSource === p.cite }" :aria-label="`Source ${p.cite}`" @click="openSource(p.cite)">{{ p.cite }}</button>{{ p.punct }}</span>
              <template v-else><template v-for="(w, j) in words(p.text)" :key="j"><span v-if="w.trim()" class="w">{{ w }}</span><template v-else>{{ w }}</template></template></template>
            </template><span v-if="streaming && activeBlock === nShort + nPar + i" class="caret" />
          </li>
        </ul>
        <span v-if="stopped" class="stopped-tag">(stopped)</span>

        <Transition name="fade-up">
          <div v-if="msg.status === 'done' || stopped" class="footer">
            <div class="actions">
              <button class="ib" :aria-label="copied ? 'Copied' : 'Copy'" v-tooltip.top="copied ? 'Copied' : 'Copy'" @click="copy"><AiIco :name="copied ? 'check' : 'copy'" :size="14" /></button>
              <button class="ib" :class="{ on: liked }" aria-label="Good answer" :aria-pressed="liked" v-tooltip.top="'Good answer'" @click="liked = !liked"><AiIco name="good" :size="14" /></button>
              <button class="ib" aria-label="Try again" v-tooltip.top="'Try again'" :disabled="state.busy" @click="again"><AiIco name="again" :size="14" /></button>
              <span class="sep" />
              <button class="act" :class="{ on: saved }" @click="toggleSave"><i class="pi" :class="saved ? 'pi-bookmark-fill' : 'pi-bookmark'" />{{ saved ? 'Saved to notes' : 'Save to notes' }}</button>
              <NuxtLink v-if="saved" to="/notes" class="act open-notes">Open My notes<i class="pi pi-arrow-right" /></NuxtLink>
              <button class="act" :aria-expanded="showHow" @click="showHow = !showHow"><i class="pi pi-shield" />How this answer was found<i class="pi pi-angle-down chev" :class="{ open: showHow }" /></button>
            </div>
            <Transition name="fade-up">
              <ol v-if="showHow" class="how">
                <li v-for="h in ANSWER.howFound" :key="h"><i class="pi pi-check" />{{ h }}</li>
              </ol>
            </Transition>
          </div>
        </Transition>
      </div>
    </div>
  </article>
</template>

<style scoped>
.reply { display: flex; gap: 12px; animation: reply-in .45s cubic-bezier(.2, .9, .3, 1) .12s both; }
@keyframes reply-in { from { opacity: 0; transform: translateY(10px); } }
.orb-col { padding-top: 1px; }
.col { display: flex; flex-direction: column; gap: 12px; flex: 1; min-width: 0; }
.thinking { margin: 0; font: 500 14px/22px var(--fd-font-sans); }
.thinking .shimmer {
  background: linear-gradient(90deg, var(--fd-muted) 0%, var(--fd-muted) 40%, var(--fd-ink) 50%, var(--fd-muted) 60%, var(--fd-muted) 100%);
  background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: aic-shimmer 1.6s linear infinite;
}
@keyframes aic-shimmer { from { background-position: 100% 0; } to { background-position: -150% 0; } }
.meta { display: flex; flex-wrap: wrap; align-items: center; margin: 0 0 -6px; color: var(--fd-muted); font: 400 14px/22px var(--fd-font-sans); }
.meta .dot { margin: 0 6px; }
.src-link { padding: 0; border: 0; background: none; color: var(--fd-accent-text); font: inherit; cursor: pointer; }
.src-link:hover { text-decoration: underline; }
.sk { display: grid; gap: 10px; }
.plan-done { display: inline-flex; align-items: center; gap: 8px; color: var(--fd-accent-text); } .plan-done .pi { font-size: 13px; }
.stopped-line { display: inline-flex; align-items: center; gap: 8px; margin: 0; color: var(--fd-muted); font: 400 15px/24px var(--fd-font-sans); } .stopped-line .pi { font-size: 14px; }

.text { display: flex; flex-direction: column; gap: 14px; color: var(--fd-ink); font: 400 15px/1.6 var(--fd-font-sans); }
.text p { margin: 0; }
.short { display: grid; gap: 4px; padding: 2px 0 2px 14px; border-left: 2px solid var(--fd-accent); }
.short .label { color: var(--fd-muted); font: 600 12px/17px var(--fd-font-sans); letter-spacing: .06em; text-transform: uppercase; }
.short p { font-weight: 500; }
.steps { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.steps li { position: relative; padding-left: 24px; }
.steps li::before { content: ''; position: absolute; left: 7px; top: 10px; width: 5px; height: 5px; border-radius: 50%; background: var(--fd-muted); }
/* each word fades in once, out of a slight blur */
.w { display: inline-block; animation: word-in .38s cubic-bezier(.22, 1, .36, 1) both; }
.glue { white-space: nowrap; }
@keyframes word-in { from { opacity: 0; filter: blur(6px); transform: translateY(3px); } }
.caret { display: inline-block; width: 2px; height: 1.05em; margin-left: 2px; border-radius: 2px; vertical-align: -3px; background: var(--fd-accent); animation: caret-blink .9s ease-in-out infinite; }
@keyframes caret-blink { 50% { opacity: 0; } }
.stopped-tag { margin-top: -8px; color: var(--fd-muted); font: 400 14px/1 var(--fd-font-sans); }

.footer { display: grid; gap: 10px; margin-top: -4px; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; margin-left: -4px; }
.ib { display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--fd-muted); cursor: pointer; outline: none; transition: background-color .15s, color .15s; }
.ib:hover:not(:disabled) { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); color: var(--fd-ink); }
.ib.on { color: var(--fd-accent-text); }
.ib:disabled { opacity: .4; cursor: default; }
.ib:focus-visible, .act:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--fd-focus) 60%, transparent); }
.sep { width: 1px; height: 16px; margin: 0 6px; background: var(--fd-line); }
.act {
  display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 0; border-radius: 999px; outline: none;
  background: transparent; color: var(--fd-muted); cursor: pointer; font: 500 14px/1 var(--fd-font-sans); transition: background-color .15s, color .15s;
}
.act .pi { font-size: 12px; }
.act:hover { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); color: var(--fd-ink); }
.act.on, .act.open-notes { color: var(--fd-accent-text); text-decoration: none; }
.act.open-notes .pi { font-size: 10px; }
.chev { transition: transform .2s ease; } .chev.open { transform: rotate(180deg); }
.how { display: grid; gap: 6px; margin: 0; padding: 12px 16px; list-style: none; border-radius: 14px; background: color-mix(in srgb, var(--fd-ink) 3%, var(--fd-panel)); color: var(--fd-muted); font: 400 14px/20px var(--fd-font-sans); }
.how li { display: flex; align-items: center; gap: 10px; } .how .pi { color: var(--fd-accent-text); font-size: 12px; }
@media (prefers-reduced-motion: reduce) { .w, .reply { animation: none; } .thinking .shimmer { animation: none; color: var(--fd-muted); } }
@media (max-width: 767px) { .reply { gap: 10px; } .act { padding: 0 8px; } }
</style>
