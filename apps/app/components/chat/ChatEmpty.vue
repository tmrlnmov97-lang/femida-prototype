<script setup lang="ts">
// Empty chat, in the AI Composer look (20.12.2026): the orb, one line, three suggestions; the composer waits docked below
// (pages/index.vue). One suggestion per mode (Auto / Document draft / Plan mode) — the mode's example; picking one also
// switches the composer to that mode, so the three modes are discoverable from the first screen.
import { MODES } from '#ui/data/mock';
const emit = defineEmits<{ (e: 'pick', q: string): void }>();
const { state } = useChat();
function pick(m: (typeof MODES)[number]) { state.mode = m.id; emit('pick', m.example); }
</script>

<template>
  <section class="hello">
    <AiOrb :size="40" />
    <h2>What does the law&nbsp;say?</h2>
    <div class="sugg">
      <button v-for="(m, i) in MODES" :key="m.id" type="button" class="chip" :style="{ animationDelay: `${80 + i * 60}ms` }" @click="pick(m)">{{ m.example }}</button>
    </div>
  </section>
</template>

<style scoped>
.hello { display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; width: 100%; max-width: 720px; margin: 0 auto; padding: 32px 0 40px; text-align: center; animation: hello-in .4s ease both; }
@keyframes hello-in { from { opacity: 0; transform: translateY(10px); } }
h2 { margin: 16px 0 0; color: var(--fd-ink); font: 600 26px/32px var(--fd-font-sans); letter-spacing: -.025em; }
.sugg { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 560px; margin-top: 20px; }
.chip {
  padding: 8px 14px; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--fd-ink) 4%, var(--fd-panel)); color: var(--fd-ink);
  font: 400 14px/19px var(--fd-font-sans); cursor: pointer; outline: none; transition: background-color .15s;
  animation: chip-in .45s cubic-bezier(.2, 1.2, .4, 1) both;
}
.chip:hover { background: color-mix(in srgb, var(--fd-ink) 7%, var(--fd-panel)); }
.chip:focus-visible { box-shadow: 0 0 0 2px color-mix(in srgb, var(--fd-focus) 60%, transparent); }
@keyframes chip-in { from { opacity: 0; transform: translateY(8px); } }
@media (max-width: 767px) { h2 { font-size: 22px; line-height: 28px; } .sugg { flex-direction: column; align-items: stretch; padding: 0 8px; } .chip { text-align: left; } }
@media (prefers-reduced-motion: reduce) { .hello, .chip { animation: none; } }
</style>
