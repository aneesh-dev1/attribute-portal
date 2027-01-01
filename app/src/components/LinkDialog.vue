<script setup lang="ts">
import { computed } from 'vue'
import { regionName } from '../config'
import { areLinked, detailsOf, link } from '../sample'
import { inOrder, picked, say } from '../state'
import Icon from './Icon'
import Stage from './Stage.vue'

const shown = defineModel<boolean>({ required: true })
const items = computed(() => inOrder.value.map(r => detailsOf(r.id)!))
type Item = (typeof items.value)[number]
const facts = computed<[string, (d: Item) => string][]>(() => [
  ['Viewset', d => d.viewset], ['Class', d => d.className], ['Parameters', d => d.params.map(p => p.join(' = ')).join(', ')], ['Filters that define it', d => d.defining.join(', ') || 'None'],
  ...(items.value.some(d => d.formula) ? [['What it combines', (d: Item) => d.formula || 'Nothing, it is simple'] as [string, (d: Item) => string]] : []),
  ['Filters for the region', d => d.regional.join(', ')], ['Filter group', d => d.group]
])
const rows = computed(() => facts.value.map(([name, read]) => { const values = items.value.map(read); return { name, values, counts: !/region|group/.test(name), same: values.every(v => v === values[0]) } }))
const differ = computed(() => rows.value.filter(r => r.counts && !r.same).map(r => r.name.toLowerCase())), already = computed(() => areLinked(inOrder.value.map(r => r.id)))
const names = computed(() => new Intl.ListFormat('en').format(items.value.map(d => d.name)))
function go() { const done = names.value; link(inOrder.value.map(r => r.id)); picked.value = new Set(); shown.value = false; say(`Linked ${done}.`) }
</script>
<template>
  <q-dialog v-model="shown" transition-show="fade" transition-hide="fade" :transition-duration="120">
    <form class="sheet wide" aria-labelledby="link-title" @submit.prevent="go">
      <div class="panel-head"><h2 id="link-title">{{ already ? 'These are already linked' : differ.length ? 'These cannot be linked' : 'Link as the same calculation?' }}</h2><button type="button" class="ds-icon-btn" aria-label="Close" @click="shown = false"><Icon name="x" /></button></div>
      <p v-if="differ.length" class="problem" role="alert">The {{ new Intl.ListFormat('en').format(differ) }} {{ differ.length > 1 || !/^(class|viewset)$/.test(differ[0]!) ? 'are' : 'is' }} different, so these are not the same calculation.</p>
      <p v-else class="muted">{{ already ? 'To separate them, open one and use Unlink on its Regions tab.' : 'Everything that defines the calculation matches. Each attribute will show the others on its Regions tab.' }}</p>
      <table class="versus"><thead><tr><th scope="col"><span class="sr">Detail</span></th><th v-for="d in items" :key="d.id" scope="col"><b>{{ d.name }}</b><span>{{ regionName(d.region) }}</span><Stage :stage="d.stage" /></th></tr></thead>
        <tbody><tr v-for="r in rows" :key="r.name" :class="{ counts: r.counts, wrong: r.counts && !r.same }"><th scope="row">{{ r.name }}<span class="result" :class="{ passed: r.same && r.counts, failed: !r.same && r.counts }"><Icon :name="r.same ? 'check' : r.counts ? 'x' : 'arrow-left-right'" />{{ r.same ? 'Same' : r.counts ? 'Different' : 'Differs, allowed' }}</span></th><td v-for="(v, i) in r.values" :key="i">{{ v }}</td></tr></tbody></table>
      <div class="ends"><button type="button" class="subtle" @click="shown = false">{{ already || differ.length ? 'Close' : 'Cancel' }}</button><button v-if="!already && !differ.length" class="primary"><Icon name="link" />Link {{ items.length }} attributes</button></div>
    </form>
  </q-dialog>
</template>
