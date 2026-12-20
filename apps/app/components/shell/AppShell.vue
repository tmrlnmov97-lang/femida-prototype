<script setup lang="ts">
import { ref, onMounted } from 'vue';

// Shared app frame: sidebar (desktop rail / phone drawer) + top bar + feedback button. Pages put their body in the slot.
const props = defineProps<{ activeChat?: string | null; activeStatus?: 'running' | null; sourcesCount?: number | null; sourcesOpen?: boolean; crumbs?: { label: string; to?: string }[] }>();
const emit = defineEmits<{ (e: 'new-chat'): void; (e: 'sources'): void }>();
const { state, newChat, LIMIT } = useChat();
const route = useRoute();
const collapsed = ref(false);
const drawer = ref(false);

onMounted(() => {
  if (route.query.theme === 'light') document.documentElement.classList.add('fd-light');
  if (route.query.theme === 'dark') document.documentElement.classList.remove('fd-light'); // light is the default since 20.12.2026
  if (route.query.palette === 'jade') document.documentElement.classList.add('palette-jade');
  collapsed.value = window.innerWidth < 1280; // tablet: icon rail
});
function start() {
  drawer.value = false;
  if (route.path === '/') emit('new-chat');
  else { newChat(); navigateTo('/'); }
}
/* Floating button bottom-right (brief) → "Send a request" form in a centred dialog (RequestForm). */
const requestOpen = useState('fd-request-open', () => false);
function select() {
  drawer.value = false;
  state.caseCtx = null; state.chatTitle = null; // a sidebar chat is not inside a case → no breadcrumbs
  if (route.path !== '/') navigateTo({ path: '/', query: { demo: 'answer' } }); // prototype: any past chat opens the sample answer
}
</script>

<template>
  <div class="app" :class="{ collapsed }">
    <AppSidebar class="desk-sidebar" :collapsed="collapsed" :active-chat="props.activeChat" :active-status="props.activeStatus" @toggle="collapsed = !collapsed" @new-chat="start" @select="select" />
    <PDrawer v-model:visible="drawer" class="nav-drawer" :show-close-icon="false" position="left">
      <AppSidebar mobile :active-chat="props.activeChat" :active-status="props.activeStatus" @toggle="drawer = false" @new-chat="start" @select="select" />
    </PDrawer>

    <main class="main">
      <AppTopbar :remaining="state.remaining" :limit="LIMIT" :sources-count="props.sourcesCount" :sources-open="!!props.sourcesOpen" :crumbs="props.crumbs"
                 @menu="drawer = true" @sources="emit('sources')" @new-chat="start" />
      <div class="body"><slot /></div>
    </main>

    <button class="feedback" :class="{ open: requestOpen }" aria-label="Send a request" aria-haspopup="dialog" @click="requestOpen = true"><i class="pi pi-envelope" /></button>
    <RequestForm />
    <slot name="overlay" />
  </div>
</template>

<style scoped>
.app { display: flex; height: 100dvh; background: var(--fd-bg); }
.main { position: relative; display: flex; flex-direction: column; flex: 1; min-width: 0; }
.body { position: relative; display: flex; flex: 1; min-height: 0; }
.feedback {
  position: fixed; right: 20px; bottom: 20px; z-index: 30; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%;
  border: 1px solid var(--fd-line); background: var(--fd-panel-2); color: var(--fd-accent-text); cursor: pointer; box-shadow: var(--fd-overlay-shadow);
  transition: background-color .15s, color .15s;
}
.feedback:hover, .feedback.open { background: var(--fd-panel); color: var(--fd-ink); }
.feedback:focus-visible { outline: 2px solid var(--fd-focus); outline-offset: 2px; }
.feedback .pi { font-size: 16px; }
:global(.nav-drawer.p-drawer) { width: min(320px, 86vw) !important; background: var(--fd-panel); border: 0; }
:global(.nav-drawer .p-drawer-header) { display: none; }
:global(.nav-drawer .p-drawer-content) { padding: 0; }
@media (max-width: 1279px) { .feedback { display: none; } } /* there: account menu → Send a request */
@media (max-width: 767px) { .desk-sidebar { display: none; } }
</style>

<style>
/* Light theme v2 (20.12.2026, the Orbit landing look): sidebar and top bar sit on the grey page, the page body is one white
   card — radius 20, hairline ring, soft long shadow (AI Composer reference card). Dark (ChatGPT greys, 20.12.2026): flat — sidebar on --fd-rail #171717, page #212121, no dividers. */
:root.fd-light .app > .main > .body {
  --chat-bg: var(--fd-panel);
  margin: 0 8px 8px 0; border-radius: 20px; overflow: hidden; background: var(--fd-panel); box-shadow: var(--fd-card-shadow);
}
:root.fd-light .app .sidebar { background: var(--fd-bg); border-right-color: transparent; }
:root.fd-light .app .sidebar .period { background: var(--fd-bg); }
:root.fd-light .app .topbar { border-bottom-color: transparent; }
:root.fd-light .app .sidebar .nav-item.current,
:root.fd-light .app .sidebar .chat-row.active { background: var(--fd-panel); box-shadow: 0 0 0 1px rgb(0 0 0 / .05), 0 1px 2px rgb(0 0 0 / .04); }
:root.fd-light .nav-drawer .sidebar { background: var(--fd-panel); }
:root:not(.fd-light) .app .sidebar { background: var(--fd-rail); border-right-color: transparent; }
:root:not(.fd-light) .app .sidebar .period { background: var(--fd-rail); }
:root:not(.fd-light) .app .topbar { border-bottom-color: transparent; }
:root:not(.fd-light) .app .sidebar .nav-item.current,
:root:not(.fd-light) .app .sidebar .chat-row.active { background: var(--fd-panel); }
:root:not(.fd-light) .nav-drawer.p-drawer { background: var(--fd-rail); }
@media (max-width: 767px) {
  :root.fd-light .app { background: var(--fd-panel); }
  :root.fd-light .app > .main > .body { margin: 0; border-radius: 0; box-shadow: none; }
  :root.fd-light .app .topbar { border-bottom-color: color-mix(in srgb, var(--fd-line) 60%, transparent); }
}
</style>
