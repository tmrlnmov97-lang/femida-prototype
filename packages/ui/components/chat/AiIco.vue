<script setup lang="ts">
// One icon from the AI Composer reference set (packages/ui/data/aiIcons.ts), drawn in currentColor.
import { AI_ICONS, type AiIconName } from '#ui/data/aiIcons';
const props = withDefaults(defineProps<{ name: AiIconName; size?: number }>(), { size: 16 });
</script>

<template>
  <svg viewBox="0 0 256 256" :width="props.size" :height="props.size" style="display: block" aria-hidden="true"><path fill="currentColor" :d="AI_ICONS[props.name]" /></svg>
</template>
