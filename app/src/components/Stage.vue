<script setup lang="ts">
import { STAGES } from '../config'
defineProps<{ stage: number; full?: boolean }>()
</script>
<template>
  <ol v-if="full" class="stages" :aria-label="`Stage: ${STAGES[stage]}`">
    <li v-for="(name, i) in STAGES" :key="name" :class="{ done: i < stage, now: i === stage }" :aria-current="i === stage ? 'step' : undefined">{{ name }}</li>
  </ol>
  <span v-else class="lozenge" :class="`s${stage}`">{{ STAGES[stage] }}</span>
</template>
