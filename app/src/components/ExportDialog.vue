<script setup lang="ts">
import { computed, ref } from 'vue'
import { extra } from '../columns'
import { REGION_GROUPS, regionName } from '../config'
import { say, view } from '../state'
import Icon from './Icon'

const props = defineProps<{ count: number }>()
const shown = defineModel<boolean>({ required: true })
const format = ref('PDF'), chosen = ref(['Name', 'Region', 'Descriptions', 'Viewset', 'Category', 'Stage'])
const all = ['Name', 'Region', 'Descriptions', 'Viewset', 'Category', 'Stage', 'Class', 'Parameters', 'Filter group', 'Names in other regions', ...extra.value.map(c => c.name)]
const filters = computed(() => [view.q && `“${view.q}”`, view.region && (REGION_GROUPS.find(g => g.id === view.region)?.name ?? regionName(view.region)), view.viewset, view.category, view.stage].filter(Boolean).join(', ') || 'No filters, so the whole list')
function go() { shown.value = false; say(`In phase 1 this saves a ${format.value} of ${props.count.toLocaleString()} attributes. The prototype makes no files.`) }
</script>
<template>
  <q-dialog v-model="shown" transition-show="fade" transition-hide="fade" :transition-duration="120">
    <form class="sheet" aria-labelledby="export-title" @submit.prevent="go">
      <div class="panel-head"><h2 id="export-title">Export {{ count.toLocaleString() }} {{ count === 1 ? 'attribute' : 'attributes' }}</h2><button type="button" class="ds-icon-btn" aria-label="Close" @click="shown = false"><Icon name="x" /></button></div>
      <p class="muted">{{ filters }}</p>
      <div class="ds-segmented" role="group" aria-label="File type"><button v-for="f in ['PDF', 'CSV']" :key="f" type="button" :aria-pressed="format === f" @click="format = f">{{ f }}</button></div>
      <fieldset><legend>Columns</legend><q-checkbox v-for="c in all" :key="c" v-model="chosen" :val="c" :label="c" dense :disable="c === 'Name'" /></fieldset>
      <div class="ends"><button type="button" class="subtle" @click="shown = false">Cancel</button><button class="primary">Export {{ format }}</button></div>
    </form>
  </q-dialog>
</template>
