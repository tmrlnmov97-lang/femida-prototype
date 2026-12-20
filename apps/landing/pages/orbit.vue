<script setup lang="ts">
// Hero v2 «Orbit» on Henaket — standalone review page (/orbit). Figma twin: «Femida» → page «Hero», frame 22:14.
useHead({ title: 'femid.ai — Ask about Armenian law' });
</script>

<template>
  <main class="orbit-page"><OrbitHero /><SourcesCarousel /></main>
</template>

<style scoped>
/* the shared ui layer locks body scroll (app shell), so the page scrolls itself — same as index.vue */
.orbit-page { height:100dvh; overflow-y:auto; overflow-x:hidden; background:#F5F5F5; }
</style>
