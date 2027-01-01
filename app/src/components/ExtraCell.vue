<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { setValue, valueOf, type Column } from '../columns'
import { say } from '../state'

const props = defineProps<{ column: Column; id: number; of: string; tab?: number }>()
const value = computed(() => valueOf(props.column.id, props.id)), editing = ref(false), field = ref<HTMLInputElement | HTMLSelectElement>(), show = ref<HTMLButtonElement>()
const text = computed(() => value.value && props.column.kind === 'Date' ? new Date(value.value + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : value.value)
async function start() { editing.value = true; await nextTick(); field.value?.focus() }
async function finish(save: boolean, back = false) {
  if (!editing.value) return
  const el = field.value!
  if (save && el.validity.badInput) say(`That is not a complete ${props.column.kind.toLowerCase()}, so nothing was changed.`)
  else if (save) setValue(props.column.id, props.id, el.value.trim())
  editing.value = false
  if (back) { await nextTick(); show.value?.focus() }
}
</script>
<template>
  <label v-if="column.kind === 'Tick box'" class="extra tick" @click.stop><input type="checkbox" :tabindex="tab" :checked="!!value" :aria-label="`${column.name}, ${of}`" @keydown.stop @change="setValue(column.id, id, ($event.target as HTMLInputElement).checked ? 'Yes' : '')"></label>
  <span v-else-if="editing" class="extra" @click.stop @keydown.stop @keydown.enter.prevent="finish(true, true)" @keydown.esc.prevent="finish(false, true)">
    <select v-if="column.kind === 'Choice'" ref="field" :value="value" :aria-label="`${column.name}, ${of}`" @change="finish(true, true)" @blur="finish(true)"><option value="">None</option><option v-for="c in column.choices" :key="c">{{ c }}</option></select>
    <input v-else ref="field" :type="column.kind === 'Number' ? 'number' : column.kind === 'Date' ? 'date' : 'text'" step="any" :value="value" :aria-label="`${column.name}, ${of}`" @blur="finish(true)"></span>
  <button v-else ref="show" type="button" class="extra" :tabindex="tab" :aria-label="`${column.name}, ${of}: ${text || 'empty'}. Edit`" @click.stop="start" @keydown.stop><span v-if="text" :class="{ lozenge: column.kind === 'Choice' }">{{ text }}</span><span v-else class="empty">Add</span></button>
</template>
