<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { REGIONS, saveRegions } from '../config'
import { changes } from '../sample'
import { say } from '../state'
import Icon from './Icon'

const shown = defineModel<boolean>({ required: true })
const list = ref(REGIONS.map(r => ({ id: r.id, name: r.name, label: r.label }))), tried = ref(false), form = ref<HTMLFormElement>()
const problem = computed(() => {
  const names = list.value.map(r => r.name.trim().toLowerCase()), labels = list.value.map(r => r.label.trim().toUpperCase())
  if (names.includes('') || labels.includes('')) return 'Give every region a name and a label.'
  if (labels.some(l => !/^[A-Z0-9]+(-[A-Z0-9]+)*$/.test(l))) return 'Use only letters, numbers and hyphens in a label, such as IND-COMM.'
  return new Set(names).size < names.length || new Set(labels).size < labels.length ? 'Each region needs its own name and label.' : ''
})
async function add() { list.value.push({ id: '', name: '', label: '' }); await nextTick(); form.value?.querySelector<HTMLInputElement>('tbody tr:last-child input')?.focus() }
function save() {
  tried.value = true
  if (problem.value) return
  const added = list.value.filter(r => !r.id).map(r => r.name.trim())
  saveRegions(list.value.map(r => ({ id: r.id, name: r.name.trim(), label: r.label.trim().toUpperCase() })))
  changes.value++
  shown.value = false
  say(added.length ? `Added ${new Intl.ListFormat('en').format(added)}. Import a file to fill ${added.length > 1 ? 'them' : 'it'}.` : 'Saved the regions.')
}
</script>
<template>
  <q-dialog v-model="shown" transition-show="fade" transition-hide="fade" :transition-duration="120">
    <form ref="form" class="sheet regions" aria-labelledby="regions-title" novalidate @submit.prevent="save">
      <div class="panel-head"><h2 id="regions-title">Regions</h2><button type="button" class="ds-icon-btn" aria-label="Close" @click="shown = false"><Icon name="x" /></button></div>
      <p class="muted">The table shows the label. The “All India” filter includes every label that begins with IND-.</p>
      <table><thead><tr><th scope="col">Name</th><th scope="col">Label</th><td /></tr></thead>
        <tbody><tr v-for="(r, i) in list" :key="r.id || `new${i}`"><td><input v-model="r.name" type="text" maxlength="40" autocomplete="off" :aria-label="`Name of region ${i + 1}`"></td><td><input v-model="r.label" type="text" maxlength="12" autocomplete="off" spellcheck="false" class="label" :aria-label="`Label of region ${i + 1}`"></td><td><button v-if="!r.id" type="button" class="ds-icon-btn" aria-label="Take out this new region" @click="list.splice(i, 1)"><Icon name="x" /></button></td></tr></tbody></table>
      <button type="button" class="subtle" @click="add"><Icon name="plus" />Add a region</button>
      <p v-if="tried && problem" class="problem" role="alert">{{ problem }}</p>
      <div class="ends"><button type="button" class="subtle" @click="shown = false">Cancel</button><button class="primary">Save regions</button></div>
    </form>
  </q-dialog>
</template>
