<script setup lang="ts">
/* Narrows the list: region, viewset and category, then the four stages in order with how many attributes are at each.
   Every count follows the search and the other filters, so it says what a click will show. */
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import type { Found } from '../api'
import { CATEGORIES, REGION_GROUPS, REGIONS, STAGES, VIEWSETS } from '../config'
import { view } from '../state'
import Icon from './Icon'
import RegionDialog from './RegionDialog.vue'

const props = defineProps<{ found?: Found }>()
defineEmits<{ clear: [] }>()
const areas = ref(false), $q = useQuasar()
/* Regions are buttons while they fit, and a menu once there are too many. */
const fits = computed(() => $q.screen.width >= 1340 ? 7 : $q.screen.width >= 1000 ? 5 : 4)
const tabs = computed(() => {
  const count = (ids: string[]) => ids.reduce((n, id) => n + (props.found?.regions[id] ?? 0), 0), all = REGIONS.map(r => r.id)
  const groups = REGION_GROUPS.map(g => ({ id: g.id as string, label: g.name as string, name: g.name as string, ids: REGIONS.filter(r => r.label.startsWith(g.starts)).map(r => r.id) })).filter(g => g.ids.length < all.length)
  return [{ id: '', label: 'All regions', name: 'All regions', ids: all }, ...groups, ...REGIONS.map(r => ({ id: r.id, label: r.label, name: r.name, ids: [r.id] }))].map(t => ({ ...t, count: count(t.ids) }))
})
const total = computed(() => props.found?.stages.reduce((n, c) => n + c, 0) ?? 0)
const narrowed = computed(() => !!(view.q || view.region || view.viewset || view.category || view.stage))
const any = (label: string, list: readonly string[]) => [{ label, value: '' }, ...list.map(v => ({ label: v, value: v }))]
const number = (n: number) => props.found ? n.toLocaleString() : ''
</script>
<template>
  <div class="filters">
    <div v-if="tabs.length <= fits" class="areas" role="group" aria-label="Region"><button v-for="t in tabs" :key="t.id" :aria-pressed="view.region === t.id" :title="t.name" @click="view.region = t.id">{{ t.label }}<span>{{ number(t.count) }}</span></button></div>
    <q-select v-else v-model="view.region" :options="tabs.map(t => ({ label: t.id ? `${t.name} (${t.count.toLocaleString()})` : t.name, value: t.id }))" aria-label="Region" outlined dense emit-value map-options options-dense class="pick-region" />
    <button class="ds-icon-btn" aria-label="Add or change regions" title="Add or change regions" @click="areas = true"><Icon name="pencil" /></button>
    <button v-if="narrowed" class="link clear" @click="$emit('clear')">Clear all</button>
    <q-select v-model="view.viewset" :options="any('All viewsets', VIEWSETS)" aria-label="Viewset" outlined dense emit-value map-options options-dense />
    <q-select v-model="view.category" :options="any('All categories', CATEGORIES)" aria-label="Category" outlined dense emit-value map-options options-dense />
  </div>
  <p class="sr" role="status">{{ found ? `${found.rows.length.toLocaleString()} ${found.rows.length === 1 ? 'attribute' : 'attributes'}` : '' }}</p>
  <div class="track" role="group" aria-label="Stage">
    <button :aria-pressed="!view.stage" title="Show every stage" @click="view.stage = ''"><b>{{ number(total) }}</b><span>{{ total === 1 ? 'attribute' : 'attributes' }}</span></button>
    <button v-for="(s, i) in STAGES" :key="s" :class="`s${i}`" :aria-pressed="view.stage === s" :title="view.stage === s ? 'Show every stage' : `Show only ${s}`" @click="view.stage = view.stage === s ? '' : s"><i aria-hidden="true" :style="{ transform: `scaleX(${total ? (found?.stages[i] ?? 0) / total : 0})` }" /><b>{{ number(found?.stages[i] ?? 0) }}</b><span>{{ s }}</span></button>
  </div>
  <RegionDialog v-if="areas" v-model="areas" />
</template>
