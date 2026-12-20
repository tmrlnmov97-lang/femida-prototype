<script setup lang="ts">
// The composer — a Vue port of the AI Composer reference (20.12.2026, user: «сам чат сделай вот таким»): white box,
// radius 24, hairline ring + soft shadow; `+` menu (rotates 45°), a mode pill whose menu grows out of it (our 9 modes in
// place of the reference's models; no web-search toggle — user decision), real dictation on the mic (live red waveform),
// a round send button that turns into Stop with a blue ring running round it while Femida works; drop a file anywhere on
// the box. Enter sends, Shift+Enter starts a new line. Femida specifics kept: one attached file per question (useChat
// models one), «Choose from Documents», the website gate (sending opens sign-in), prefill(), ?menu=mode|attach.
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { MODES, FILES, CASES, type ModeId } from '#ui/data/mock';

// gate: on the website the guest can type and pick a mode, but sending opens sign-in instead (emits `ask`)
// inputId: a page with two composers (the landing hero + final CTA) needs distinct ids
const props = withDefaults(defineProps<{ variant?: 'hero' | 'dock'; placeholder?: string; gate?: boolean; inputId?: string; sound?: boolean }>(), {
  variant: 'hero', placeholder: 'Ask a legal question or attach a document…', gate: false, inputId: 'composer-input', sound: true,
});
const emit = defineEmits<{ (e: 'lift', px: number): void; (e: 'ask', text: string): void }>();
const { state, modeObj, send, stop } = useChat();
const sfx = useUiSound(props.sound);
const haptic = useHaptics(); // phones only: a tap on send, a tick when the answer starts, a double tick when it lands
const reduce = ref(false);

const text = ref('');
const menu = ref<null | 'mode' | 'add'>(null);
const up = ref(true); // menus open above the box (docked), below when there is no room above
const popMax = ref(480);
const root = ref<HTMLElement>();
const ta = ref<HTMLTextAreaElement>();
const fileInput = ref<HTMLInputElement>();
const uploading = ref(100); // 100 = nothing uploading (files picked from Documents arrive ready)
const busy = computed(() => !props.gate && state.busy);
const canSend = computed(() => busy.value || !!text.value.trim() || !!state.file);

// ------------------------------------------------------------ the box grows with the words, up to six lines
const taH = ref(24);
function grow() {
  const el = ta.value; if (!el) return;
  el.style.height = '0px';
  const h = Math.min(6 * 22 + 2, Math.max(24, el.scrollHeight));
  el.style.height = '';
  taH.value = h;
}
watch(text, () => nextTick(grow));

// ------------------------------------------------------------ menus
function openMenu(which: 'mode' | 'add') {
  if (menu.value === which) { menu.value = null; return; }
  const r = root.value!.getBoundingClientRect();
  const above = r.top - 64 - 16, below = window.innerHeight - r.bottom - 16;
  const need = which === 'mode' ? 470 : 400;
  up.value = above >= need || above >= below;
  popMax.value = Math.max(200, up.value ? above : below);
  attachView.value = 'menu';
  menu.value = which;
  if (which === 'mode') {
    focusIdx.value = Math.max(0, MODES.findIndex((m) => m.id === state.mode));
    nextTick(() => (root.value?.querySelector(`[data-mode-idx="${focusIdx.value}"]`) as HTMLElement | null)?.focus({ preventScroll: true }));
  }
}
const focusIdx = ref(0);
function onListKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') { e.preventDefault(); focusIdx.value = (focusIdx.value + 1) % MODES.length; }
  else if (e.key === 'ArrowUp') { e.preventDefault(); focusIdx.value = (focusIdx.value - 1 + MODES.length) % MODES.length; }
  else return;
  nextTick(() => (root.value?.querySelector(`[data-mode-idx="${focusIdx.value}"]`) as HTMLElement | null)?.focus());
}
function pickMode(id: ModeId) { state.mode = id; menu.value = null; sfx.tick({ freq: 2400, gain: 0.04 }); }
// close a menu on a click elsewhere or Escape
function onDocDown(e: PointerEvent) { if (menu.value && !(e.target as HTMLElement).closest?.('[data-menu]')) menu.value = null; }
function onDocKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || !menu.value) return;
  if (attachView.value === 'docs') { attachView.value = 'menu'; return; }
  menu.value = null;
}

// ------------------------------------------------------------ attaching
type Kind = 'pdf' | 'image' | 'doc';
const KIND_COL: Record<Kind, string> = { pdf: '#ff3b30', image: '#0071e3', doc: '#5e5ce6' };
const kindOf = (name: string): Kind => (/\.pdf$/i.test(name) ? 'pdf' : /\.(png|jpe?g|gif|webp|heic)$/i.test(name) ? 'image' : 'doc');
const kindLabel = (k: Kind) => (k === 'pdf' ? 'PDF' : k === 'image' ? 'Image' : 'File');
const fmt = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const MAX = 25e6; // brief: up to 25 MB, encrypted
let upTimer: ReturnType<typeof setInterval> | undefined;
function attach(name: string, size: string) {
  state.file = { name, size };
  uploading.value = 0; clearInterval(upTimer);
  upTimer = setInterval(() => { uploading.value = Math.min(100, uploading.value + 9); if (uploading.value >= 100) clearInterval(upTimer); }, 60);
  sfx.note(880, { dur: 0.16, gain: 0.05, bell: 0.4 });
}
function takeFiles(list: File[]) {
  if (!list.length) return;
  const f = list[0];
  if (f.size > MAX) { note.value = `Files up to 25 MB — «${f.name}» is ${fmt(f.size)}.`; return; }
  attach(f.name, fmt(f.size));
  if (list.length > 1) note.value = `One file per question — attached «${f.name}».`;
}
function onPick(e: Event) { const input = e.target as HTMLInputElement; takeFiles(Array.from(input.files ?? [])); input.value = ''; }
function removeFile() { state.file = null; clearInterval(upTimer); uploading.value = 100; }
/* "Choose from Documents": the + menu switches to a searchable list of your files (like Claude's file picker).
   A file from Documents is already uploaded, so it attaches at once — no progress bar. */
const attachView = ref<'menu' | 'docs'>('menu');
const docQuery = ref('');
const docSearch = ref<HTMLInputElement>();
const caseOf = (id?: string) => (id ? CASES.find((c) => c.id === id)?.name : undefined);
const docs = computed(() => { const q = docQuery.value.trim().toLowerCase(); return [...FILES].sort((a, b) => b.ts - a.ts).filter((f) => !q || f.name.toLowerCase().includes(q) || (caseOf(f.caseId) ?? '').toLowerCase().includes(q)); });
function openDocs() { attachView.value = 'docs'; docQuery.value = ''; nextTick(() => docSearch.value?.focus({ preventScroll: true })); }
function pickDoc(f: { name: string; size: string }) { menu.value = null; state.file = { name: f.name, size: f.size }; uploading.value = 100; sfx.note(880, { dur: 0.16, gain: 0.05, bell: 0.4 }); }

// drop a file anywhere on the box
const drag = ref(false);
function onDragEnter(e: DragEvent) { if (Array.from(e.dataTransfer?.types ?? []).includes('Files')) { e.preventDefault(); drag.value = true; } }
function onDragOver(e: DragEvent) { if (drag.value) e.preventDefault(); }
function onDragLeave(e: DragEvent) { if (!root.value?.contains(e.relatedTarget as Node)) drag.value = false; }
function onDrop(e: DragEvent) { e.preventDefault(); drag.value = false; takeFiles(Array.from(e.dataTransfer?.files ?? [])); }

// ------------------------------------------------------------ sending, stopping
function submit() {
  if (busy.value) { stop(); haptic.send(); return; }
  if (!text.value.trim() && !state.file) return;
  if (props.gate) { emit('ask', text.value.trim() || 'Please analyse the attached document.'); return; } // text stays in the field
  haptic.send();
  sfx.whoosh(600, 2200, { dur: 0.3, gain: 0.05 });
  sfx.note(988, { dur: 0.2, gain: 0.05, at: 0.05 });
  send(text.value);
  text.value = '';
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!busy.value) submit(); }
}
// haptics follow the answer: first words → tick, done → double tick, refused / error → firmer double tap
watch(() => { const m = state.messages[state.messages.length - 1]; return m && m.role === 'assistant' ? `${m.id}:${m.status}` : ''; }, (now, was) => {
  if (props.gate || !now || now === was) return;
  const [id, status] = now.split(':'); const [wasId, wasStatus] = (was || '').split(':');
  if (id !== wasId && status !== 'searching' && status !== 'planning') return; // a chat opened on an old answer: stay still
  if (status === 'streaming' && wasStatus !== 'streaming') haptic.start();
  else if (status === 'done') haptic.done();
  else if (status === 'refused' || status === 'error') haptic.alert();
});
// a soft chime when the answer lands
watch(() => state.busy, (b, was) => {
  if (props.gate || b || !was) return;
  const last = state.messages[state.messages.length - 1];
  if (last && last.role === 'assistant' && last.status === 'done') sfx.note(1319, { dur: 0.35, gain: 0.04, bell: 0.5 });
});

// ------------------------------------------------------------ the microphone: real dictation where the browser can
type SpeechRec = { continuous: boolean; interimResults: boolean; lang: string; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
const rec = ref(false);
const note = ref<string | null>(null);
let noteT: ReturnType<typeof setTimeout> | undefined;
watch(note, (n) => { clearTimeout(noteT); if (n) noteT = setTimeout(() => (note.value = null), 2600); });
const levels = new Float32Array(48);
let micStop = () => {};
async function startMic() {
  menu.value = null;
  let stream: MediaStream | null = null; let ctx: AudioContext | null = null; let analyser: AnalyserNode | null = null; let sr: SpeechRec | null = null;
  if (navigator.mediaDevices?.getUserMedia) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      ctx = new AudioContext(); analyser = ctx.createAnalyser(); analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
    } catch { stream = null; }
  }
  if (!stream) { note.value = "The microphone isn't available here."; return; }
  const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const SR = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  const before = text.value;
  if (SR) {
    try {
      sr = new SR(); sr.continuous = true; sr.interimResults = true; sr.lang = navigator.language || 'en-US';
      sr.onresult = (e) => { let said = ''; for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript; text.value = (before ? before + ' ' : '') + said.trim(); };
      sr.start();
    } catch { sr = null; }
  } else note.value = 'Dictation isn’t supported in this browser — you can still type.';
  rec.value = true;
  sfx.note(660, { dur: 0.18, gain: 0.05 }); sfx.note(990, { dur: 0.22, gain: 0.05, at: 0.08 });
  const buf = new Uint8Array(128);
  let raf = 0;
  const tick = () => {
    analyser!.getByteTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) s += ((buf[i] - 128) / 128) ** 2;
    levels.copyWithin(0, 1); levels[levels.length - 1] = Math.min(1, Math.sqrt(s / buf.length) * 5);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  nextTick(drawWave);
  micStop = () => {
    cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); void ctx?.close(); sr?.stop(); levels.fill(0);
    rec.value = false; micStop = () => {};
    sfx.note(990, { dur: 0.16, gain: 0.05 }); sfx.note(660, { dur: 0.2, gain: 0.05, at: 0.07 });
    setTimeout(() => ta.value?.focus(), 50);
  };
}
// the live voice: the latest levels as bars, newest on the right, mirrored about the middle
const wave = ref<HTMLCanvasElement>();
let waveRaf = 0;
function drawWave() {
  const cv = wave.value; const g = cv?.getContext('2d'); if (!cv || !g) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1); const shown = new Float32Array(levels.length);
  const draw = () => {
    if (!rec.value) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const n = levels.length, step = w / n;
    for (let i = 0; i < n; i++) {
      shown[i] += (levels[i] - shown[i]) * (reduce.value ? 1 : 0.35);
      const bh = Math.max(3, shown[i] * (h - 2)), x = i * step + step / 2;
      g.globalAlpha = 0.25 + 0.75 * (i / n); g.fillStyle = '#ff3b30';
      g.beginPath(); g.roundRect(x - 1.25, h / 2 - bh / 2, 2.5, bh, 1.25); g.fill();
    }
    waveRaf = requestAnimationFrame(draw);
  };
  cancelAnimationFrame(waveRaf); waveRaf = requestAnimationFrame(draw);
}

// ------------------------------------------------------------ lifecycle
const route = useRoute();
onMounted(() => {
  reduce.value = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('pointerdown', onDocDown); document.addEventListener('keydown', onDocKey);
  grow();
  if (props.gate) return;
  if (route.query.menu === 'mode') setTimeout(() => openMenu('mode'), 600);
  if (route.query.menu === 'attach') setTimeout(() => openMenu('add'), 300);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocDown); document.removeEventListener('keydown', onDocKey);
  micStop(); cancelAnimationFrame(waveRaf); clearInterval(upTimer); clearTimeout(noteT);
});

/** Lets starter suggestions prefill the composer. */
function prefill(q: string) { text.value = q; nextTick(() => ta.value?.focus()); }
// A draft handed over from another page (e.g. Watch → Ask about it) lands in the composer once
onMounted(() => { if (state.draft) { prefill(state.draft); state.draft = ''; } });
defineExpose({ prefill });
</script>

<template>
  <div class="aic" :class="[`is-${props.variant}`]">
    <div ref="root" class="box" :class="{ drag, rec }" @dragenter="onDragEnter" @dragover="onDragOver" @dragleave="onDragLeave" @drop="onDrop">
      <!-- the attachment -->
      <Transition name="chips">
        <div v-if="state.file" class="chips">
          <div class="chip">
            <span class="kind" :style="{ background: `linear-gradient(160deg, ${KIND_COL[kindOf(state.file.name)]}cc, ${KIND_COL[kindOf(state.file.name)]})` }">
              <AiIco :name="kindOf(state.file.name)" :size="15" />
            </span>
            <span class="chip-text">
              <span class="chip-name">{{ state.file.name }}</span>
              <span class="chip-meta">{{ uploading < 100 ? `Uploading… ${uploading}%` : `${kindLabel(kindOf(state.file.name))}${state.file.size ? ` · ${state.file.size}` : ''} · encrypted` }}</span>
            </span>
            <span v-if="uploading < 100" class="chip-bar"><span :style="{ width: uploading + '%' }" /></span>
            <button type="button" class="chip-x" :aria-label="`Remove ${state.file.name}`" @click="removeFile"><AiIco name="x" :size="9" /></button>
          </div>
        </div>
      </Transition>

      <!-- the words, or the voice -->
      <div class="words">
        <div class="words-in" :style="{ height: taH + 'px' }">
          <label class="sr-only" :for="props.inputId">Your question</label>
          <textarea :id="props.inputId" ref="ta" v-model="text" rows="1" :placeholder="props.placeholder" :class="{ hidden: rec }" @keydown="onKey" />
          <Transition name="fade">
            <div v-if="rec" class="voice">
              <canvas ref="wave" class="wave" aria-hidden="true" />
              <span v-if="text" class="said">{{ text }}</span>
            </div>
          </Transition>
        </div>
      </div>

      <!-- the tools -->
      <div class="tools">
        <div class="anchor" data-menu>
          <button type="button" class="ib" aria-label="Attach" aria-haspopup="menu" :aria-expanded="menu === 'add'" @click="openMenu('add')">
            <span class="plus" :class="{ open: menu === 'add' }"><AiIco name="plus" :size="17" /></span>
          </button>
          <Transition name="pop">
            <div v-if="menu === 'add'" class="pop" :class="{ up, wide: attachView === 'docs' }" :style="{ maxHeight: popMax + 'px', transformOrigin: up ? '0 100%' : '0 0' }" role="menu">
              <template v-if="attachView === 'menu'">
                <button type="button" role="menuitem" class="pi-row" @click="fileInput?.click(); menu = null">
                  <span class="pi-ic"><AiIco name="clip" :size="16" /></span>
                  <span class="pi-text"><span>Upload a file</span><span class="pi-note">PDF, Word · up to 25 MB, encrypted</span></span>
                </button>
                <button v-if="!props.gate" type="button" role="menuitem" class="pi-row" aria-haspopup="listbox" @click="openDocs">
                  <span class="pi-ic"><AiIco name="doc" :size="16" /></span>
                  <span class="pi-text"><span>Choose from Documents</span><span class="pi-note">Files you already uploaded</span></span>
                </button>
              </template>
              <!-- your Documents, searchable; one click attaches -->
              <div v-else class="docs">
                <div class="docs-head">
                  <button type="button" class="docs-back" aria-label="Back" @click="attachView = 'menu'"><AiIco name="caret" :size="10" /></button>
                  <span>Choose from Documents</span>
                </div>
                <label class="docs-search">
                  <i class="pi pi-search" />
                  <input ref="docSearch" v-model="docQuery" type="search" placeholder="Search files or cases" aria-label="Search your documents" />
                </label>
                <div class="docs-list" role="listbox" aria-label="Your documents">
                  <button v-for="f in docs" :key="f.id" type="button" class="doc" role="option" :aria-selected="state.file?.name === f.name" @click="pickDoc(f)">
                    <span class="kind sm" :style="{ background: `linear-gradient(160deg, ${KIND_COL[kindOf(f.name)]}cc, ${KIND_COL[kindOf(f.name)]})` }"><AiIco :name="kindOf(f.name)" :size="13" /></span>
                    <span class="doc-text">
                      <span class="doc-name">{{ f.name }}</span>
                      <span class="doc-meta">{{ caseOf(f.caseId) ? `${caseOf(f.caseId)} · ` : '' }}{{ f.size }} · {{ f.date }}</span>
                    </span>
                    <span v-if="state.file?.name === f.name" class="tick"><AiIco name="check" :size="13" /></span>
                  </button>
                  <p v-if="!docs.length" class="docs-empty">No files match «{{ docQuery.trim() }}»</p>
                </div>
                <NuxtLink to="/documents" class="docs-foot" @click="menu = null">Open Documents</NuxtLink>
              </div>
            </div>
          </Transition>
          <input ref="fileInput" type="file" accept=".pdf,.doc,.docx,.txt,.md" class="sr-only" tabindex="-1" aria-hidden="true" @change="onPick" />
        </div>

        <div class="anchor" data-menu>
          <button type="button" class="pill" aria-haspopup="listbox" :aria-expanded="menu === 'mode'" aria-label="Mode" @click="openMenu('mode')">
            <i :class="modeObj.icon" class="pill-ic" />
            <span class="pill-name"><Transition name="swap" mode="out-in"><span :key="modeObj.id">{{ modeObj.label }}</span></Transition></span>
            <span class="chev" :class="{ open: menu === 'mode' }"><AiIco name="caret" :size="10" /></span>
          </button>
          <Transition name="pop">
            <div v-if="menu === 'mode'" class="pop wide modes" :class="{ up }" :style="{ maxHeight: popMax + 'px', transformOrigin: up ? '20% 100%' : '20% 0' }" role="listbox" aria-label="Task for the next question" @keydown="onListKey">
              <button v-for="(m, i) in MODES" :key="m.id" type="button" role="option" class="opt" :class="{ on: m.id === state.mode }" :aria-selected="m.id === state.mode" :data-mode-idx="i"
                      @focus="focusIdx = i" @click="pickMode(m.id)">
                <span class="tile"><i :class="m.icon" /></span>
                <span class="opt-text">
                  <span class="opt-name">{{ m.label }}</span>
                  <span class="opt-note">{{ m.hint }}</span>
                </span>
                <span class="tick"><AiIco v-if="m.id === state.mode" name="check" :size="14" /></span>
              </button>
            </div>
          </Transition>
        </div>

        <div class="end">
          <button type="button" class="ib mic" :class="{ on: rec }" :aria-label="rec ? 'Stop dictating' : 'Dictate'" :aria-pressed="rec" @click="rec ? micStop() : startMic()">
            <span v-if="rec" class="sq" /><AiIco v-else name="mic" :size="16" />
          </button>
          <button type="button" class="send" :class="{ ready: canSend && !busy, busy }" :aria-label="busy ? 'Stop' : 'Send'" :disabled="!canSend" @click="submit">
            <svg v-if="busy && !reduce" class="ring" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="19.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="30 100" /></svg>
            <Transition name="flip" mode="out-in">
              <span :key="busy ? 'stop' : 'up'" class="glyph"><AiIco :name="busy ? 'stop' : 'up'" :size="busy ? 13 : 16" /></span>
            </Transition>
          </button>
        </div>
      </div>

      <Transition name="fade">
        <div v-if="drag" class="drop"><span><AiIco name="clip" :size="14" /> Drop to attach</span></div>
      </Transition>
    </div>
    <Transition name="note">
      <p v-if="note" class="note" role="status">{{ note }}</p>
    </Transition>
  </div>
</template>

<style scoped>
.aic { position: relative; width: 100%; font-family: var(--fd-font-sans); }
.box {
  position: relative; border-radius: 24px; background: var(--fd-panel); color: var(--fd-ink);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--fd-ink) 9%, transparent), 0 14px 30px -20px rgb(0 0 0 / .35);
  transition: box-shadow .25s ease;
}
.box.drag { box-shadow: 0 0 0 2px var(--fd-accent), 0 0 0 6px color-mix(in srgb, var(--fd-accent) 15%, transparent), 0 16px 36px -18px color-mix(in srgb, var(--fd-accent) 60%, transparent); }
.box.rec { box-shadow: 0 0 0 1.5px rgb(255 59 48 / .55), 0 0 0 5px rgb(255 59 48 / .10), 0 14px 30px -18px rgb(0 0 0 / .4); }

/* attachment chip */
.chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 12px 0; }
.chip {
  position: relative; display: flex; align-items: center; gap: 10px; height: 44px; max-width: 260px; padding: 0 12px 0 6px; border-radius: 14px;
  background: color-mix(in srgb, var(--fd-ink) 4%, var(--fd-panel)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fd-ink) 4%, transparent);
}
.kind { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; border-radius: 10px; color: #fff; box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); }
.kind.sm { width: 30px; height: 30px; border-radius: 9px; }
.chip-text { display: grid; min-width: 0; }
.chip-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 500 14px/1.25 var(--fd-font-sans); }
.chip-meta { color: var(--fd-muted); font: 400 12px/1.3 var(--fd-font-sans); white-space: nowrap; }
.chip-bar { position: absolute; left: 46px; right: 12px; bottom: 5px; height: 2px; border-radius: 2px; background: color-mix(in srgb, var(--fd-ink) 8%, transparent); overflow: hidden; }
.chip-bar span { display: block; height: 100%; background: var(--fd-accent); transition: width .06s linear; }
.chip-x {
  position: absolute; top: -6px; right: -6px; display: grid; place-items: center; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%;
  background: var(--fd-ink); color: var(--fd-panel); box-shadow: 0 0 0 2px var(--fd-panel); cursor: pointer; opacity: 0; transition: opacity .15s;
}
.chip:hover .chip-x, .chip-x:focus-visible { opacity: 1; }
@media (hover: none) { .chip-x { opacity: 1; } }
.chips-enter-active, .chips-leave-active { transition: opacity .2s ease, transform .3s cubic-bezier(.2, .9, .3, 1.2); }
.chips-enter-from, .chips-leave-to { opacity: 0; transform: translateY(8px) scale(.8); transform-origin: 0 100%; }

/* the words */
.words { padding: 12px 16px 0; }
.words-in { position: relative; transition: height .22s cubic-bezier(.2, .8, .2, 1); }
textarea {
  display: block; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; outline: none; resize: none; background: transparent;
  color: var(--fd-ink); font: 400 15px/22px var(--fd-font-sans);
}
textarea::placeholder { color: var(--fd-muted); }
textarea.hidden { opacity: 0; }
.voice { position: absolute; inset: 0; display: flex; align-items: center; gap: 12px; }
.wave { flex: 1; min-width: 0; height: 24px; }
.said { min-width: 0; max-width: 45%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--fd-muted); font: 400 14px/1 var(--fd-font-sans); }

/* the tools */
.tools { display: flex; align-items: center; gap: 6px; padding: 8px 10px 10px; }
.anchor { position: relative; }
.end { display: flex; align-items: center; gap: 6px; margin-left: auto; }
.ib {
  display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--fd-ink);
  cursor: pointer; outline: none; transition: background-color .15s, color .15s;
}
.ib:hover { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); }
.ib:focus-visible, .pill:focus-visible, .send:focus-visible, .opt:focus-visible, .pi-row:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--fd-focus) 60%, transparent); }
.plus { display: block; transition: transform .35s cubic-bezier(.3, 1.6, .5, 1); }
.plus.open { transform: rotate(45deg); }
.mic.on { background: #ff3b30; color: #fff; }
.sq { width: 10px; height: 10px; border-radius: 3px; background: #fff; }
.pill {
  display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 12px; border: 0; border-radius: 999px; background: transparent; color: var(--fd-ink);
  cursor: pointer; outline: none; font: 500 14px/1 var(--fd-font-sans); transition: background-color .15s;
}
.pill:hover { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); }
.pill-ic { font-size: 13px; color: var(--fd-muted); }
.pill-name { display: block; overflow: hidden; white-space: nowrap; }
.pill-name > span { display: block; }
.chev { color: var(--fd-muted); transition: transform .25s ease; }
.chev.open { transform: rotate(180deg); }
.swap-enter-active, .swap-leave-active { transition: transform .18s cubic-bezier(.2, .9, .3, 1), opacity .14s; }
.swap-enter-from { transform: translateY(14px); opacity: 0; }
.swap-leave-to { transform: translateY(-14px); opacity: 0; }

.send {
  position: relative; display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; cursor: pointer; outline: none;
  background: color-mix(in srgb, var(--fd-ink) 18%, var(--fd-panel)); color: #fff; transition: background-color .2s, transform .1s;
}
.send.ready { background: var(--fd-accent); color: var(--fd-on-accent); }
.send.busy { background: var(--fd-ink); color: var(--fd-panel); }
.send:active:not(:disabled) { transform: scale(.9); }
.send:disabled { cursor: default; }
.send:focus-visible { box-shadow: 0 0 0 2px var(--fd-panel), 0 0 0 4px color-mix(in srgb, var(--fd-focus) 60%, transparent); }
.ring { position: absolute; inset: -3px; width: 42px; height: 42px; color: var(--fd-accent); animation: spin 1.1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.glyph { display: block; }
.flip-enter-active { transition: transform .3s cubic-bezier(.3, 1.5, .5, 1), opacity .15s; }
.flip-leave-active { transition: transform .12s, opacity .12s; }
.flip-enter-from { transform: scale(.3) rotate(90deg); opacity: 0; }
.flip-leave-to { transform: scale(.3); opacity: 0; }

/* menus that grow out of their button */
.pop {
  position: absolute; left: 0; z-index: 40; width: 220px; padding: 6px; overflow-y: auto; border-radius: 16px;
  background: color-mix(in srgb, var(--fd-panel) 95%, transparent); backdrop-filter: blur(24px);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--fd-ink) 7%, transparent), 0 22px 44px -18px rgb(0 0 0 / .4);
  scrollbar-width: thin; scrollbar-color: var(--fd-line) transparent;
}
.pop.up { bottom: calc(100% + 10px); }
.pop:not(.up) { top: calc(100% + 10px); }
.pop.wide { width: 300px; } /* reference 268; 300 since mode notes are 14px (user: smallest text 14) */
.pop.wide:has(.docs) { width: min(340px, calc(100vw - 40px)); }
.pop-enter-active { transition: opacity .14s, transform .3s cubic-bezier(.2, 1, .3, 1), filter .18s; }
.pop-leave-active { transition: opacity .12s, transform .14s, filter .12s; }
.pop-enter-from { opacity: 0; transform: scale(.9) translateY(6px); filter: blur(4px); }
.pop-leave-to { opacity: 0; transform: scale(.94) translateY(4px); filter: blur(2px); }
.pi-row, .opt {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px; border: 0; border-radius: 12px; background: transparent; color: var(--fd-ink);
  text-align: left; cursor: pointer; outline: none; font: 400 14px/1.3 var(--fd-font-sans);
}
.pi-row:hover, .opt:hover { background: color-mix(in srgb, var(--fd-ink) 4%, transparent); }
.pi-ic { color: var(--fd-muted); }
.pi-text, .opt-text { display: grid; gap: 1px; min-width: 0; flex: 1; }
.pi-note, .opt-note { color: var(--fd-muted); font: 400 14px/1.35 var(--fd-font-sans); }
.opt { gap: 12px; }
.opt.on { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); }
.tile { display: grid; place-items: center; flex-shrink: 0; width: 32px; height: 32px; border-radius: 10px; background: color-mix(in srgb, var(--fd-ink) 4%, var(--fd-panel)); color: var(--fd-ink); }
.tile .pi { font-size: 14px; }
.opt-name { font-weight: 500; }
.opt-note { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tick { flex-shrink: 0; width: 16px; color: var(--fd-accent); }

/* Choose from Documents */
.docs { display: flex; flex-direction: column; }
.docs-head { display: flex; align-items: center; gap: 6px; padding: 2px 6px 8px 2px; font: 500 14px/1 var(--fd-font-sans); }
.docs-back { display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--fd-muted); cursor: pointer; }
.docs-back svg { transform: rotate(90deg); }
.docs-back:hover { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); color: var(--fd-ink); }
.docs-search { display: flex; align-items: center; gap: 10px; height: 38px; margin: 0 2px 6px; padding: 0 12px; border-radius: 12px; background: color-mix(in srgb, var(--fd-ink) 4%, var(--fd-panel)); cursor: text; }
.docs-search:focus-within { box-shadow: 0 0 0 2px color-mix(in srgb, var(--fd-focus) 50%, transparent); }
.docs-search .pi { font-size: 12px; color: var(--fd-muted); }
.docs-search input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--fd-ink); font: 400 14px/20px var(--fd-font-sans); }
.docs-search input::placeholder { color: var(--fd-muted); }
.docs-search input::-webkit-search-cancel-button { display: none; }
.docs-list { display: flex; flex-direction: column; gap: 2px; height: 252px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--fd-line) transparent; }
.doc { display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 8px; border: 0; border-radius: 12px; background: transparent; color: var(--fd-ink); text-align: left; cursor: pointer; outline: none; }
.doc:hover, .doc:focus-visible { background: color-mix(in srgb, var(--fd-ink) 5%, transparent); }
.doc-text { display: grid; gap: 1px; flex: 1; min-width: 0; }
.doc-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: 500 14px/1.3 var(--fd-font-sans); }
.doc-meta { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--fd-muted); font: 400 14px/1.3 var(--fd-font-sans); }
.docs-empty { margin: 0; padding: 20px 12px; color: var(--fd-muted); text-align: center; font: 400 14px/20px var(--fd-font-sans); }
.docs-foot { display: grid; place-items: center; height: 38px; margin-top: 4px; border-top: 1px solid var(--fd-line); color: var(--fd-muted); text-decoration: none; font: 500 14px/1 var(--fd-font-sans); }
.docs-foot:hover { color: var(--fd-ink); }

/* drop to attach */
.drop { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 24px; pointer-events: none; background: color-mix(in srgb, var(--fd-accent) 6%, transparent); backdrop-filter: blur(2px); }
.drop span { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; background: var(--fd-panel); color: var(--fd-accent-text); font: 500 14px/1 var(--fd-font-sans); box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--fd-accent) 60%, transparent); }

.note { position: absolute; left: 0; right: 0; top: -28px; margin: 0; color: var(--fd-muted); text-align: center; font: 400 14px/20px var(--fd-font-sans); }
.note-enter-active, .note-leave-active { transition: opacity .2s, transform .2s; }
.note-enter-from { opacity: 0; transform: translateY(6px); }
.note-leave-to { opacity: 0; }
.fade-enter-active, .fade-leave-active { transition: opacity .18s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .words-in, .plus, .chev, .pop-enter-active, .pop-leave-active, .chips-enter-active, .flip-enter-active, .swap-enter-active { transition: none; }
  .ring { animation: none; }
}
</style>
