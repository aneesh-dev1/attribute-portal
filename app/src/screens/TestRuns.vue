<script setup lang="ts">
import { computed, ref } from 'vue'
import Icon from '../components/Icon'
import { REGIONS, TARGETS } from '../config'
import { allRows } from '../sample'
import { runs, type Run } from '../runs'
import { open, say } from '../state'

const at = ref(runs[0]!.id), now = computed(() => runs.find(r => r.id === at.value)!), scope = ref('All India'), target = ref(TARGETS[0]!.label), stop = ref(false)
const scopes = ['All India', ...REGIONS.map(r => r.name)]
const line = (r: Run) => r.busy ? `Running ${r.done} of ${r.total}` : r.failed ? `${r.failed} failed, ${r.passed} passed` : `All ${r.passed} passed`
async function start() {
  runs.unshift({ id: Math.max(...runs.map(r => r.id)) + 1, scope: scope.value, target: target.value, who: 'You', when: 'Just now', took: '', total: scope.value === 'All India' ? 150 : 48, passed: 0, failed: 0, skipped: 0, done: 0, busy: true, failures: [] })
  const run = runs[0]!, from = Date.now(); at.value = run.id; stop.value = false
  while (run.done < run.total && !stop.value) { await new Promise(r => setTimeout(r, 120)); run.done = Math.min(run.total, run.done + 4); if (run.done >= 24 && !run.failed) { run.failed = 1; run.failures.push({ attribute: 'CALNT09S', why: 'Months is 6, expected 9' }) } run.passed = run.done - run.failed }
  run.skipped = run.total - run.done; run.busy = false; run.took = `${Math.round((Date.now() - from) / 1000)} seconds`
}
const show = (name: string) => { const row = allRows.find(r => r.name === name); row ? open(row.id) : say('That attribute is not in the sample.') }
</script>
<template>
  <div class="two">
    <section class="queue" aria-label="Runs"><header><h2>Test runs</h2>
      <div class="start"><q-select v-model="scope" :options="scopes" aria-label="Attributes to test" outlined dense options-dense /><q-select v-model="target" :options="TARGETS.map(t => t.label)" aria-label="Run against" outlined dense options-dense /><button class="primary" :disabled="runs.some(r => r.busy)" @click="start"><Icon name="play" />Run all tests</button></div></header>
      <ul class="scrolls"><li v-for="r in runs" :key="r.id"><button :aria-current="r.id === at || undefined" @click="at = r.id"><b>{{ r.scope }}</b><small>{{ r.when }}</small><span class="result" :class="r.busy ? '' : r.failed ? 'failed' : 'passed'"><Icon :name="r.busy ? 'clock' : r.failed ? 'circle-x' : 'circle-check'" />{{ line(r) }}</span></button></li></ul></section>
    <section class="sheet-page" aria-label="Run report"><div class="scrolls">
      <h2>{{ line(now) }}</h2><p class="muted">{{ now.scope }} on {{ now.target }}. Started by {{ now.who }}, {{ now.when.toLowerCase() }}{{ now.took ? `, took ${now.took}` : '' }}.</p>
      <q-linear-progress v-if="now.busy" :value="now.done / now.total" rounded size="6px" :animation-speed="150" aria-label="Progress" />
      <dl class="facts three"><div><dt>Passed</dt><dd>{{ now.passed }}</dd></div><div><dt>Failed</dt><dd>{{ now.failed }}</dd></div><div><dt>Skipped</dt><dd>{{ now.skipped }}</dd></div></dl>
      <template v-if="now.failures.length"><h3>What failed</h3><ul class="plain"><li v-for="f in now.failures" :key="f.attribute"><button class="link" @click="show(f.attribute)">{{ f.attribute }}</button> {{ f.why }}</li></ul></template>
      <p class="note">These are template tests. Calculated values are not checked.</p></div>
      <footer><button v-if="now.busy" class="subtle" @click="stop = true">Cancel run</button><button v-else class="subtle" @click="say('Reports can be downloaded as HTML or PDF from phase 4.')"><Icon name="download" />Download report</button></footer></section>
  </div>
</template>
