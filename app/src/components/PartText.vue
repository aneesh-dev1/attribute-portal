<script setup lang="ts">
/* Text such as "{0} ÷ {1}", with each number replaced by a link to that attribute. With `written`, the names in the text are the links. */
import { computed } from 'vue'
import { NAME } from '../formula'
import type { Part } from '../sample'
import { open } from '../state'

const props = defineProps<{ text: string; parts: Part[]; written?: boolean }>()
const bits = computed(() => props.text.split(props.written ? new RegExp(`(${NAME.source})`) : /\{(\d+)\}/).map((t, i) => i % 2 ? (props.written ? props.parts.find(p => p.name === t) : props.parts[Number(t)]) ?? t : t))
</script>
<template><template v-for="(b, i) in bits" :key="i"><template v-if="typeof b === 'string'">{{ b }}</template><button v-else class="part" :disabled="!b.id" :title="b.id ? b.title : 'Not in the portal'" @click="open(b.id)">{{ b.name }}</button></template></template>
