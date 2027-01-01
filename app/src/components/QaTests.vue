<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { TARGETS } from '../config'
import { rowById } from '../sample'
import { say } from '../state'
import { addTest, compare, templateOf, testsFor, type Test } from '../tests'
import Icon from './Icon'

const props = defineProps<{ id: number }>()
const tests = testsFor(props.id), chosen = ref(tests.map(t => t.id)), target = ref(TARGETS[0]!.value), screen = ref<'list' | 'run' | 'new' | 'code'>('list')
const all = computed({ get: () => chosen.value.length === tests.length ? true : chosen.value.length ? null : false, set: on => { chosen.value = on ? tests.map(t => t.id) : [] } })

interface Result { test: Test; state: 'Waiting' | 'Running' | 'Passed' | 'Failed' | 'Skipped'; rows: { inputs: string; fields: ReturnType<typeof compare> }[] }
const run = reactive({ results: [] as Result[], busy: false, stopped: false, started: 0, took: 0 })
const count = (state: Result['state']) => run.results.filter(r => r.state === state).length
const finished = computed(() => run.results.filter(r => !['Waiting', 'Running'].includes(r.state)).length)
const ICONS = { Waiting: 'clock', Running: 'loader-circle', Passed: 'circle-check', Failed: 'circle-x', Skipped: 'circle' }
let gone = false
onBeforeUnmount(() => { gone = true })
async function start() {
  Object.assign(run, { results: tests.filter(t => chosen.value.includes(t.id)).map(test => ({ test, state: 'Waiting', rows: [] })), busy: true, stopped: false, started: Date.now(), took: 0 })
  screen.value = 'run'
  for (const result of run.results) {
    if (run.stopped) { result.state = 'Skipped'; continue }
    result.state = 'Running'
    await new Promise(done => setTimeout(done, 900))
    if (gone) return
    if (run.stopped) { result.state = 'Skipped'; continue }
    result.rows = result.test.rows.map(r => ({ inputs: r.inputs, fields: compare(r.expected, templateOf(props.id, r.inputs.match(/\d+/)?.[0])) }))
    result.state = result.test.last = result.rows.every(r => r.fields.every(f => f.same)) ? 'Passed' : 'Failed'
  }
  run.busy = false; run.took = Math.round((Date.now() - run.started) / 100) / 10
}

const draft = reactive({ name: '', rows: [{ inputs: '', expected: '' }], error: '' })
function write() { Object.assign(draft, { name: '', error: '', rows: [{ inputs: `months ${templateOf(props.id).months}`, expected: JSON.stringify(templateOf(props.id)) }] }); screen.value = 'new' }
/* Cells copied from Excel arrive as lines, with a tab between columns. */
function paste(event: ClipboardEvent, at: number) {
  const text = event.clipboardData?.getData('text/plain') ?? ''
  if (!/[\t\n]/.test(text.trim())) return
  event.preventDefault()
  const unquote = (s = '') => /^".*"$/s.test(s.trim()) ? s.trim().slice(1, -1).replaceAll('""', '"') : s.trim()
  const rows = text.trim().split(/\r?\n/).map(line => { const [inputs, expected] = line.split('\t'); return { inputs: unquote(inputs), expected: unquote(expected) } })
  draft.rows.splice(at, 1, ...rows); say(`${rows.length} rows pasted.`)
}
function save() {
  const bad = draft.rows.findIndex(r => { try { return !r.inputs.trim() || typeof JSON.parse(r.expected) !== 'object' || !JSON.parse(r.expected) } catch { return true } })
  if (!draft.name.trim()) draft.error = 'Give the test a name.'
  else if (bad >= 0) draft.error = `Row ${bad + 1} needs an input and a complete JSON template.`
  else { addTest(props.id, { name: draft.name.trim(), mode: 'Form', className: templateOf(props.id).class, rows: draft.rows.map(r => ({ ...r })) }); chosen.value.push(tests.at(-1)!.id); screen.value = 'list'; say('Test saved.') }
}
const reading = ref<Test>()
function convert() { reading.value!.mode = 'Code'; say('This test now stays in code. The editor itself arrives in phase 4.') }
</script>
<template>
  <template v-if="screen === 'list'">
    <p class="note">These tests check the template that the TAD UI makes. They do not check the calculated value.</p>
    <div class="test-top"><q-checkbox v-model="all" dense label="Select all" /><button class="subtle" @click="write"><Icon name="plus" />New test</button></div>
    <ul class="tests"><li v-for="t in tests" :key="t.id"><q-checkbox v-model="chosen" :val="t.id" dense :aria-label="t.name" /><button @click="reading = t; screen = 'code'"><b>{{ t.name }}</b><span>{{ t.mode }}, {{ t.rows.length }} {{ t.rows.length === 1 ? 'row' : 'rows' }}</span></button><span v-if="t.last" class="result" :class="t.last.toLowerCase()"><Icon :name="ICONS[t.last]" />{{ t.last }}</span><span v-else class="muted">Not run</span></li></ul>
    <div class="dock"><q-select v-model="target" :options="TARGETS" aria-label="Run against" prefix="On " outlined dense emit-value map-options options-dense /><button class="primary" :disabled="!chosen.length" @click="start"><Icon name="play" />Run {{ chosen.length }} {{ chosen.length === 1 ? 'test' : 'tests' }}</button></div>
  </template>

  <template v-else-if="screen === 'run'">
    <button class="link back" :disabled="run.busy" @click="screen = 'list'"><Icon name="arrow-left" />All tests</button>
    <section aria-live="polite"><h3 class="lead">{{ run.busy ? `Running ${finished + 1} of ${run.results.length}` : run.stopped ? 'Run cancelled' : count('Failed') ? `${count('Failed')} of ${run.results.length} tests failed` : `All ${run.results.length} passed` }}</h3>
      <p class="muted">{{ rowById(id)?.name }} on {{ TARGETS.find(t => t.value === target)?.label }}<template v-if="!run.busy">, started by you, {{ run.took }} seconds</template></p></section>
    <q-linear-progress v-if="run.busy" :value="finished / run.results.length" rounded size="6px" :animation-speed="150" aria-label="Progress" />
    <dl v-else class="facts three"><div><dt>Passed</dt><dd>{{ count('Passed') }}</dd></div><div><dt>Failed</dt><dd>{{ count('Failed') }}</dd></div><div><dt>Skipped</dt><dd>{{ count('Skipped') }}</dd></div></dl>
    <section v-for="r in run.results" :key="r.test.id" class="outcome"><div><b>{{ r.test.name }}</b><span class="result" :class="r.state.toLowerCase()"><Icon :name="ICONS[r.state]" />{{ r.state }}</span></div>
      <template v-for="(row, i) in r.state === 'Failed' ? r.rows : []" :key="i"><p v-if="row.fields.every(f => f.same)" class="muted">Row {{ i + 1 }}, {{ row.inputs }}: as expected</p>
        <table v-else><caption>Row {{ i + 1 }}, {{ row.inputs }}</caption><thead><tr><th scope="col">Field</th><th scope="col">Expected</th><th scope="col">Actual</th></tr></thead><tbody><tr v-for="f in row.fields" :key="f.field" :class="{ differs: !f.same }"><th scope="row">{{ f.field }}<span v-if="!f.same"> differs</span></th><td>{{ f.expected }}</td><td>{{ f.actual }}</td></tr></tbody></table></template>
      <p v-if="r.state === 'Failed'" class="shot"><Icon name="eye" />A screenshot of the page appears here in real runs.</p></section>
    <div class="dock"><button v-if="run.busy" class="subtle" @click="run.stopped = true">Cancel run</button><template v-else><button class="subtle" @click="say('Reports can be downloaded as HTML or PDF from phase 4.')"><Icon name="download" />Download report</button><button class="primary" @click="start"><Icon name="rotate-ccw" />Run again</button></template></div>
  </template>

  <form v-else-if="screen === 'new'" class="draft" novalidate @submit.prevent="save">
    <button type="button" class="link back" @click="screen = 'list'"><Icon name="arrow-left" />All tests</button>
    <h3 class="lead">New test</h3>
    <label>Name<input v-model="draft.name" maxlength="120" autocomplete="off"></label>
    <p class="muted">The test chooses the class <span class="code">{{ templateOf(id).class }}</span> in the designer, enters each input, and checks the template it makes. Paste rows from Excel into any input box.</p>
    <fieldset v-for="(r, i) in draft.rows" :key="i"><legend>Row {{ i + 1 }}</legend><label>Input<input v-model="r.inputs" autocomplete="off" @paste="paste($event, i)"></label><label>Expected template<textarea v-model="r.expected" class="code" rows="4" spellcheck="false" /></label><button v-if="draft.rows.length > 1" type="button" class="link" @click="draft.rows.splice(i, 1)">Remove row {{ i + 1 }}</button></fieldset>
    <button type="button" class="subtle" @click="draft.rows.push({ inputs: '', expected: '' })"><Icon name="plus" />Add row</button>
    <p v-if="draft.error" class="problem" role="alert">{{ draft.error }}</p>
    <div class="dock"><button type="button" class="subtle" @click="screen = 'list'">Cancel</button><button class="primary">Save test</button></div>
  </form>

  <template v-else-if="reading">
    <button class="link back" @click="screen = 'list'"><Icon name="arrow-left" />All tests</button>
    <h3 class="lead">{{ reading.name }}</h3>
    <section v-if="reading.mode === 'Form'"><dl v-for="(r, i) in reading.rows" :key="i" class="facts one"><div><dt>Input, row {{ i + 1 }}</dt><dd>{{ r.inputs }}</dd></div><div><dt>Expected template</dt><dd class="code">{{ r.expected }}</dd></div></dl></section>
    <template v-else><p class="muted">Written in code.</p><pre class="code">{{ reading.code }}</pre></template>
    <section v-if="reading.mode === 'Form'" class="note"><p>You can turn this test into code to extend it. Once you edit the code, it cannot go back to a form.</p><button class="subtle" @click="convert"><Icon name="file-code" />Turn into code</button></section>
  </template>
</template>
