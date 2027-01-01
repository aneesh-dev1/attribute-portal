<script setup lang="ts">
import { computed, ref } from 'vue'
import { addColumn, extra, KINDS, type Column } from '../columns'
import Icon from './Icon'

const props = defineProps<{ column?: Column; taken: string[] }>()
const shown = defineModel<boolean>({ required: true })
const emit = defineEmits<{ added: [id: string] }>()
const name = ref(props.column?.name ?? ''), kind = ref<Column['kind']>(props.column?.kind ?? 'Text'), list = ref(props.column?.choices.join(', ') ?? ''), tried = ref(false)
const choices = computed(() => [...new Set(list.value.split(',').map(c => c.trim()).filter(Boolean))])
const problem = computed(() => {
  const text = name.value.trim().toLowerCase()
  if (!text) return 'Give the column a name.'
  if ([...props.taken, ...extra.value.filter(c => c.id !== props.column?.id).map(c => c.name)].some(n => n.toLowerCase() === text)) return 'There is already a column with this name.'
  return kind.value === 'Choice' && choices.value.length < 2 ? 'Type at least two choices, with a comma between them.' : ''
})
function save() {
  tried.value = true
  if (problem.value) return
  const same = props.column && extra.value.find(c => c.id === props.column!.id)
  if (same) { same.name = name.value.trim(); same.choices = choices.value } else emit('added', addColumn({ name: name.value.trim(), kind: kind.value, choices: choices.value }))
  shown.value = false
}
</script>
<template>
  <q-dialog v-model="shown" transition-show="fade" transition-hide="fade" :transition-duration="120">
    <form class="sheet fields" aria-labelledby="column-title" novalidate @submit.prevent="save">
      <div class="panel-head"><h2 id="column-title">{{ column ? 'Edit column' : 'Add a column' }}</h2><button type="button" class="ds-icon-btn" aria-label="Close" @click="shown = false"><Icon name="x" /></button></div>
      <label>Name<input v-model="name" type="text" maxlength="40" autofocus autocomplete="off"></label>
      <div v-if="!column"><span id="column-kind">What goes in it</span><q-select v-model="kind" :options="[...KINDS]" aria-labelledby="column-kind" outlined dense options-dense /></div>
      <label v-if="kind === 'Choice'">Choices<input v-model="list" type="text" autocomplete="off" placeholder="High, Medium, Low"></label>
      <p v-if="tried && problem" class="problem" role="alert">{{ problem }}</p>
      <div class="ends"><button type="button" class="subtle" @click="shown = false">Cancel</button><button class="primary">{{ column ? 'Save column' : 'Add column' }}</button></div>
    </form>
  </q-dialog>
</template>
