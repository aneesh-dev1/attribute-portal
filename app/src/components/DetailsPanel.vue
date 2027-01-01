<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { details } from '../api'
import { REGIONS, regionName } from '../config'
import { readFormula } from '../formula'
import { useLoad } from '../load'
import { changes, rowById, unlink } from '../sample'
import { copy, linkTo, open, say, view } from '../state'
import { extra } from '../columns'
import Calculation from './Calculation.vue'
import ExtraCell from './ExtraCell.vue'
import Icon from './Icon'
import Loading from './Loading.vue'
import Stage from './Stage.vue'

const QaTests = defineAsyncComponent(() => import('./QaTests.vue'))
const HistoryTab = defineAsyncComponent(() => import('./HistoryTab.vue'))
const props = defineProps<{ id: number; wide: boolean; small: boolean }>()
defineEmits<{ close: []; widen: [] }>()
const { data, error, slow, busy, retry } = useLoad(() => props.id, details)
/* The name is already known from the list, so the heading changes at once. */
const row = computed(() => { void changes.value; return rowById(props.id) }), item = computed(() => data.value?.id === props.id || busy.value ? data.value : undefined)
const regions = computed(() => REGIONS.map(r => ({ ...r, has: item.value?.linked.filter(l => l.region === r.id) ?? [] })))
watch(changes, retry)
function part(other: { id: number; name: string }) { unlink(other.id); say(`Unlinked ${other.name}.`) }
/* A formula in the description has its own section, so only the meaning stands at the top. */
const meaning = (text: string) => { const read = readFormula(text); return read ? read.meaning : text }
const body = ref<HTMLElement>()
watch(() => [props.id, view.tab], () => { if (body.value) body.value.scrollTop = 0 })
</script>
<template>
  <aside class="panel-in" aria-label="Attribute details">
    <header>
      <div class="panel-head"><div><h2>{{ row?.name ?? 'Attribute not found' }}</h2><p v-if="row">{{ regionName(row.region) }}, {{ row.category.toLowerCase() }} {{ row.viewset.toLowerCase() }} attribute</p></div>
        <button class="ds-icon-btn" aria-label="Copy link to this attribute" title="Copy link" @click="copy(linkTo())"><Icon name="link" /></button>
        <button v-if="!small" class="ds-icon-btn" :aria-label="wide ? 'Show the list again' : 'Use the full width'" :title="wide ? 'Show the list again' : 'Use the full width'" @click="$emit('widen')"><Icon :name="wide ? 'panel-left-open' : 'panel-left-close'" /></button>
        <button class="ds-icon-btn" aria-label="Close details" title="Close (Esc)" @click="$emit('close')"><Icon name="x" /></button></div>
      <q-tabs v-if="row" v-model="view.tab" dense no-caps align="left" :breakpoint="0" aria-label="Details">
        <q-tab name="overview" label="Overview" /><q-tab name="regions" label="Regions" /><q-tab name="technical" label="Technical" /><q-tab name="tests" label="QA tests" /><q-tab name="history" label="History" />
      </q-tabs>
    </header>
    <div ref="body" class="panel-body" role="tabpanel" tabindex="-1" :aria-label="view.tab">
      <div v-if="!row" class="nothing"><h2>This attribute is not here</h2><p>The link may be old, or the attribute may have been deleted.</p><button class="subtle" @click="$emit('close')">Show all attributes</button></div>
      <QaTests v-else-if="view.tab === 'tests'" :id="id" :key="id" />
      <HistoryTab v-else-if="view.tab === 'history'" :id="id" :key="id" />
      <Loading v-else-if="error || slow" :slow="slow" :error="error" :lines="8" @retry="retry" />
      <template v-else-if="item">
        <template v-if="view.tab === 'overview'">
          <section><h3 v-if="item.title && item.title !== meaning(item.description)" class="lead">{{ item.title }}</h3><p v-if="meaning(item.description)" class="lead">{{ meaning(item.description) }}</p></section>
          <section v-if="extra.length"><h3>Added columns</h3><dl class="facts"><div v-for="c in extra" :key="c.id"><dt>{{ c.name }}</dt><dd><ExtraCell :key="id" :id="id" :column="c" :of="item.name" /></dd></div></dl></section>
          <section><h3>Stage</h3><Stage :stage="item.stage" full /></section>
          <Calculation v-if="item.rules.length || item.written" :key="id" :item="item" />
          <section v-else><h3>How it is worked out</h3><ol class="steps"><li v-for="step in item.steps" :key="step">{{ step }}</li></ol><p class="example"><b>Example</b> {{ item.example }}</p></section>
          <section><h3>Same calculation in other regions</h3>
            <ul v-if="item.linked.length > 1" class="others"><li v-for="l in item.linked.filter(l => l.id !== id)" :key="l.id"><button @click="open(l.id)"><b>{{ l.name }}</b><span>{{ regionName(l.region) }}</span><Stage :stage="l.stage" /></button></li></ul>
            <p v-else class="muted">Not linked yet. Select it in the list with one from another region, then choose Link.</p></section>
        </template>
        <template v-else-if="view.tab === 'regions'">
          <section v-for="r in regions" :key="r.id" class="region"><div class="region-head"><h3>{{ r.name }}</h3><button v-for="l in r.has.filter(l => l.id !== id)" :key="l.id" class="link" :aria-label="`Unlink ${l.name}`" @click="part(l)">Unlink</button></div>
            <template v-for="l in r.has" :key="l.id"><dl class="facts"><div><dt>Name here</dt><dd><button v-if="l.id !== id" class="link" @click="open(l.id)">{{ l.name }}</button><template v-else>{{ l.name }} (open now)</template></dd></div><div><dt>Filter group</dt><dd>{{ l.group }}</dd></div></dl><Stage :stage="l.stage" full /></template>
            <p v-if="!r.has.length" class="muted">No linked attribute in this region.</p></section>
        </template>
        <template v-else>
          <section><h3>Class</h3><p class="code">{{ item.className }}</p></section>
          <section><h3>Parameters</h3><dl class="facts"><div v-for="[name, value] in item.params" :key="name"><dt>{{ name }}</dt><dd class="code">{{ value }}</dd></div></dl></section>
          <section><h3>Filters that define it</h3><p class="muted">Part of the meaning. Attributes only match when these are the same.</p><ul class="plain"><li v-for="f in item.defining" :key="f">{{ f }}</li><li v-if="!item.defining.length">None, every loan type counts</li></ul></section>
          <section><h3>Filters for {{ regionName(item.region) }}</h3><p class="muted">From the group “{{ item.group }}”. These differ by region.</p><ul class="plain"><li v-for="f in item.regional" :key="f">{{ f }}</li></ul></section>
          <section><h3>Pseudo code</h3><pre class="code">{{ item.pseudo }}</pre></section>
        </template>
      </template>
    </div>
  </aside>
</template>
