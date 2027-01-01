<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { addColumn, extra, removeColumn, setValue, valueOf } from '../columns'
import Icon from '../components/Icon'
import Stage from '../components/Stage.vue'
import { REGIONS, regionLabel } from '../config'
import { check, FIELDS, guess, keep, regionOptions, sampleFile, targets, type File, type Match } from '../importing'
import { importRows } from '../sample'
import { go, say, view } from '../state'

const step = ref(0), names = ['Choose file', 'Match columns', 'Check and save'], region = ref(REGIONS.find(r => r.id === view.region)?.id ?? 'mfi')
const file = shallowRef<File>(), match = ref<Match>({})
const page = ref<HTMLElement>()
watch(step, async () => { await nextTick(); if (page.value) page.value.scrollTop = 0 })
function choose() { file.value = sampleFile(region.value); match.value = guess(region.value, file.value.heads); step.value = 1 }

const taken = computed(() => new Map(Object.entries(match.value).filter(([, to]) => to && to !== 'new').map(([head, to]) => [to, head])))
/* A table column takes one column of the file. One that is taken says by which, and can't be chosen twice. */
const options = (head: string) => [
  { label: 'Leave out', value: '' },
  ...targets(extra.value).map(t => { const by = taken.value.get(t.id); return { label: by && by !== head ? `${t.label} (already “${by}”)` : t.label, value: t.id, disable: !!by && by !== head } }),
  ...([...FIELDS.map(f => f.label as string), 'Region', 'Linked to', ...extra.value.map(c => c.name)].some(n => n.toLowerCase() === head.toLowerCase()) ? [] : [{ label: `New column “${head}”`, value: 'new' }])
]
const examples = (i: number) => [...new Set(file.value!.rows.map(r => r[i]!).filter(Boolean))].slice(0, 3)
const matched = computed(() => Object.values(match.value).filter(Boolean).length), named = computed(() => taken.value.has('name'))
const rows = computed(() => file.value ? check(file.value, match.value, region.value) : [])
const of = (kind: string) => rows.value.filter(r => r.kind === kind)
const preview = computed(() => rows.value.filter(r => r.kind !== 'invalid').slice(0, 3)), added = computed(() => file.value?.heads.filter(h => match.value[h] && !FIELDS.some(f => f.id === match.value[h])) ?? [])
const count = computed(() => of('new').length + of('changed').length), all = ref(false)
const plural = (n: number) => `${n} ${n === 1 ? 'attribute' : 'attributes'}`

function save() {
  const list = rows.value.filter(r => r.kind === 'new' || r.kind === 'changed'), made = new Map<string, string>(), told = `Imported into ${regionLabel(region.value)}: ${of('new').length} new, ${of('changed').length} changed.`
  for (const head of file.value!.heads) if (match.value[head] === 'new') made.set(head, addColumn({ name: head, kind: 'Text', choices: [] }))
  const done = importRows(region.value, list.map(r => r.given)), before: [string, number, string][] = []
  list.forEach((r, i) => { for (const [head, to, value] of r.more) { const column = made.get(head) ?? to, id = done.ids[i]!; before.push([column, id, valueOf(column, id)]); setValue(column, id, value) } })
  keep(region.value, Object.fromEntries(Object.entries(match.value).map(([head, to]) => [head, made.get(head) ?? to])))
  /* Sorting by a column this import added brings the imported attributes to the top. */
  Object.assign(view, { q: '', viewset: '', category: '', stage: '', sort: [...made.values()][0] ?? '', region: region.value, id: 0 })
  go('')
  say(told, { label: 'Undo', run: () => {
    for (const [column, id, value] of before) setValue(column, id, value)
    for (const id of made.values()) { const c = extra.value.find(x => x.id === id); if (c) removeColumn(c); if (view.sort.replace('-', '') === id) view.sort = '' }
    done.undo(); say('Took the import back out.')
  } })
}
</script>
<template>
  <section class="sheet-page alone" aria-labelledby="import-title"><div ref="page" class="scrolls">
    <h2 id="import-title">{{ file && step ? `Import ${file.name}` : 'Import attributes from Excel' }}</h2>
    <ol class="stages three"><li v-for="(n, i) in names" :key="n" :class="{ done: i < step, now: i === step }" :aria-current="i === step ? 'step' : undefined">{{ i + 1 }}. {{ n }}</li></ol>
    <template v-if="step === 0"><div class="ask"><span id="ir">Region</span><q-select v-model="region" :options="regionOptions()" aria-labelledby="ir" outlined dense emit-value map-options options-dense /></div>
      <div class="dropbox"><Icon name="file-spreadsheet" /><b>Drop an Excel file here</b><span>The prototype uses a made-up file and reads nothing of yours</span><button class="subtle" @click="choose">Use the sample file</button></div></template>
    <template v-else-if="step === 1 && file">
      <p class="muted" role="status">{{ matched }} of {{ file.heads.length }} columns have a place in the table. Choose where the others go, or leave them out.</p>
      <table class="match mapping"><thead><tr><th scope="col">Column in your file</th><th scope="col">What is in it</th><th scope="col">Column in the table</th></tr></thead>
        <tbody><tr v-for="(h, i) in file.heads" :key="h" :class="{ out: !match[h] }"><th scope="row">{{ h }}</th><td>{{ examples(i).join(', ') }}</td><td><div><Icon name="arrow-right" /><q-select v-model="match[h]" :options="options(h)" :aria-label="`Where ${h} goes`" outlined dense emit-value map-options options-dense /></div></td></tr></tbody></table>
      <p v-if="!named" class="problem" role="alert">Choose which column holds the name. Every attribute needs one.</p>
      <section v-else class="preview"><h3>How the first rows will look</h3><div><table class="match"><thead><tr><th v-for="f in FIELDS" :key="f.id" scope="col">{{ f.label }}</th><th v-for="h in added" :key="h" scope="col">{{ extra.find(c => c.id === match[h])?.name ?? h }}</th></tr></thead>
        <tbody><tr v-for="r in preview" :key="r.at"><th scope="row">{{ r.name }}</th><td>{{ r.given.description ?? '–' }}</td><td>{{ r.given.viewset ?? '–' }}</td><td>{{ r.given.category ?? '–' }}</td><td><Stage v-if="r.given.stage !== undefined" :stage="r.given.stage" /><template v-else>–</template></td><td v-for="h in added" :key="h">{{ r.more.find(m => m[0] === h)?.[2] ?? '–' }}</td></tr></tbody></table></div></section>
    </template>
    <template v-else>
      <dl class="facts four"><div><dt>New</dt><dd>{{ of('new').length }}</dd></div><div><dt>Changed</dt><dd>{{ of('changed').length }}</dd></div><div><dt>Unchanged</dt><dd>{{ of('unchanged').length }}</dd></div><div><dt>Left out</dt><dd>{{ of('invalid').length }}</dd></div></dl>
      <p v-if="of('new').length && !taken.has('stage')" class="note">No column goes to Stage, so new attributes start in Development.</p>
      <section v-if="of('invalid').length"><h3>Left out, because something is wrong</h3><ul class="plain"><li v-for="r in of('invalid')" :key="r.at"><b>Row {{ r.at }}</b> {{ r.why }}</li></ul></section>
      <section v-if="of('changed').length"><h3>Changed</h3><table class="match"><thead><tr><th scope="col">Attribute</th><th scope="col">Column</th><th scope="col">Now</th><th scope="col">In the file</th></tr></thead><tbody><template v-for="r in all ? of('changed') : of('changed').slice(0, 5)" :key="r.at"><tr v-for="(c, i) in r.changes" :key="c[0]"><th scope="row">{{ i ? '' : r.name }}</th><td>{{ c[0] }}</td><td>{{ c[1] || 'Empty' }}</td><td>{{ c[2] || 'Empty' }}</td></tr></template></tbody></table><button v-if="of('changed').length > 5 && !all" class="link" @click="all = true">Show all {{ of('changed').length }}</button></section>
      <section v-if="of('new').length"><h3>New</h3><p>{{ of('new').map(r => r.name).join(', ') }}</p></section>
    </template></div>
    <footer><button v-if="step" class="subtle" @click="step--">Back</button><button v-if="step === 1" class="primary" :disabled="!named" @click="step = 2">Check the rows</button><button v-if="step === 2" class="primary" :disabled="!count" @click="save">{{ count ? `Save ${plural(count)}` : 'Nothing to save' }}</button></footer></section>
</template>
