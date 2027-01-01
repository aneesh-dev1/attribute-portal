<script setup lang="ts">
import { computed } from 'vue'
import { REGIONS } from '../config'
import { brokenBy, isLinked, remove, restore } from '../sample'
import { chosen, open, picked, say, view } from '../state'
import Icon from './Icon'

const shown = defineModel<boolean>({ required: true })
const rows = computed(() => chosen.value), one = computed(() => rows.value.length === 1), count = computed(() => `${rows.value.length.toLocaleString()} ${one.value ? 'attribute' : 'attributes'}`)
const regions = computed(() => REGIONS.map(r => ({ name: r.name, names: rows.value.filter(x => x.region === r.id).map(x => x.name) })).filter(r => r.names.length)), linked = computed(() => rows.value.filter(r => isLinked(r.id)).length), broken = computed(() => brokenBy(rows.value.map(r => r.id)))
function go() {
  const ids = rows.value.map(r => r.id), what = one.value ? rows.value[0]!.name : count.value
  remove(ids); picked.value = new Set(); if (ids.includes(view.id)) open(0, false)
  shown.value = false; say(`Deleted ${what}.`, { label: 'Undo', run: () => { restore(ids); say(`Restored ${what}.`) } })
}
</script>
<template>
  <q-dialog v-model="shown" transition-show="fade" transition-hide="fade" :transition-duration="120">
    <form class="sheet" aria-labelledby="delete-title" @submit.prevent="go">
      <div class="panel-head"><h2 id="delete-title">Delete {{ one ? rows[0]?.name : count }}?</h2><button type="button" class="ds-icon-btn" aria-label="Close" @click="shown = false"><Icon name="x" /></button></div>
      <ul class="plain"><li v-for="r in regions" :key="r.name"><b>{{ r.name }}</b> {{ r.names.slice(0, 4).join(', ') }}{{ r.names.length > 4 ? ` and ${(r.names.length - 4).toLocaleString()} more` : '' }}</li></ul>
      <p>{{ one ? 'It leaves' : 'They leave' }} the list for everyone. You can undo this for 10 seconds.{{ linked ? ` ${one ? 'It is' : linked === rows.length ? 'All are' : `${linked.toLocaleString()} ${linked === 1 ? 'is' : 'are'}`} linked to other regions, and ${linked === 1 ? 'that link ends' : 'those links end'} too.` : '' }}</p>
      <p v-if="broken.length" class="problem" role="alert">{{ broken.length.toLocaleString() }} complex {{ broken.length === 1 ? 'attribute uses' : 'attributes use' }} {{ one ? 'it' : 'these' }} and will stop working: {{ broken.slice(0, 3).map(r => r.name).join(', ') }}{{ broken.length > 3 ? ` and ${(broken.length - 3).toLocaleString()} more` : '' }}.</p>
      <div class="ends"><button type="button" class="subtle" @click="shown = false">Cancel</button><button class="danger"><Icon name="trash-2" />Delete {{ count }}</button></div>
    </form>
  </q-dialog>
</template>
