<script setup lang="ts">
/* Draws only the rows in view. Every row has the same height, so the place in the list never shifts. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { extra, removeColumn, type Column } from '../columns'
import { REGIONS, regionLabel, regionName } from '../config'
import { linkedRegions, type Row } from '../sample'
import { readFormula } from '../formula'
import { chosen, go, open, pick, picked, say, view, whyNotLink } from '../state'
import ColumnDialog from './ColumnDialog.vue'
import ExtraCell from './ExtraCell.vue'
import Icon from './Icon'
import Loading from './Loading.vue'
import Stage from './Stage.vue'

const props = defineProps<{ rows?: Row[]; slow: boolean; error: string }>()
const emit = defineEmits<{ retry: []; clear: []; link: []; delete: [] }>()
const HIGH = 56, SPARE = 6
const grid = ref<HTMLElement>(), box = ref<HTMLElement>(), first = ref(0), fits = ref(20), cursor = ref(0)
const shown = computed(() => (props.rows ?? []).slice(first.value, first.value + fits.value))
const active = computed(() => view.id || cursor.value)

/* Columns that fit, so that the table never scrolls sideways. Name, region and stage always stay. The rest join in the
   order of `turn`; added columns that do not fit are still in the details. */
interface Shown { id: string; label: string; width: number; turn: number; own?: Column }
const wide = ref(1300), EDGE = 44
const all = computed<Shown[]>(() => [
  { id: 'name', label: 'Name', width: 116, turn: 0 }, { id: 'region', label: 'Region', width: 112, turn: 0 }, { id: 'description', label: 'Descriptions', width: 250, turn: 1 },
  { id: 'viewset', label: 'Viewset', width: 116, turn: 3 }, { id: 'category', label: 'Category', width: 126, turn: 4 }, { id: 'linked', label: 'Linked to', width: 200, turn: 5 }, { id: 'stage', label: 'Stage', width: 124, turn: 0 },
  ...extra.value.map(own => ({ id: own.id, label: own.name, width: 150, turn: 2, own }))
])
const columns = computed(() => {
  let left = wide.value - EDGE * 2
  const fit = new Set<string>()
  for (const c of [...all.value].sort((a, b) => a.turn - b.turn)) if (!c.turn || c.width <= left) { fit.add(c.id); left -= c.width }
  return all.value.filter(c => fit.has(c.id))
})
const stretch = computed(() => columns.value.some(c => c.id === 'description') ? 'description' : 'name')
const template = computed(() => [`${EDGE}px`, ...columns.value.map(c => c.id === stretch.value ? 'minmax(0,1fr)' : `${c.width}px`), `${EDGE}px`].join(' '))
const unseen = computed(() => extra.value.filter(c => !columns.value.some(s => s.id === c.id)))

const asking = ref(false), changing = ref<Column>()
function ask(column?: Column) { changing.value = column; asking.value = true }
function added(id: string) { const c = extra.value.find(x => x.id === id)!; say(columns.value.some(s => s.id === id) ? `Added ${c.name}. Click a cell to fill it in.` : `Added ${c.name}. There is no room for it here now, so find it in the details.`) }
function drop(column: Column) { if (view.sort.replace('-', '') === column.id) view.sort = ''; const undo = removeColumn(column); say(`Deleted the column ${column.name}.`, { label: 'Undo', run: () => { undo(); say(`Restored ${column.name}.`) } }) }
const every = computed(() => !!props.rows?.length && picked.value.size >= props.rows.length && props.rows.every(r => picked.value.has(r.id)))
const hidden = computed(() => { if (!picked.value.size || !props.rows) return 0; let seen = 0; for (const r of props.rows) if (picked.value.has(r.id)) seen++; return picked.value.size - seen })
const others = (row: Row) => { const ids = linkedRegions(row.id); return REGIONS.filter(r => r.id !== row.region && ids.includes(r.id)) }

function place() {
  const el = box.value
  if (!el) return
  wide.value = el.clientWidth
  fits.value = Math.ceil(el.clientHeight / HIGH) + SPARE * 2
  const at = Math.max(0, Math.floor(el.scrollTop / HIGH) - SPARE)
  if (at !== first.value) first.value = at
}
function reveal(id: number) {
  const el = box.value, at = props.rows?.findIndex(r => r.id === id) ?? -1
  if (!el || at < 0) return
  const top = at * HIGH
  if (top < el.scrollTop) el.scrollTop = top
  else if (top + HIGH > el.scrollTop + el.clientHeight) el.scrollTop = top + HIGH - el.clientHeight
  place()
}
function move(by: number) {
  const list = props.rows
  if (!list?.length) return
  const now = list.findIndex(r => r.id === active.value), next = list[Math.min(list.length - 1, Math.max(0, now < 0 ? 0 : now + by))]!
  cursor.value = next.id
  if (view.id) open(next.id, false)
  reveal(next.id)
}
function key(event: KeyboardEvent) {
  const page = Math.max(1, Math.floor((box.value?.clientHeight ?? 0) / HIGH) - 1), by = { ArrowDown: 1, ArrowUp: -1, PageDown: page, PageUp: -page, Home: -1e9, End: 1e9 }[event.key]
  if (by) { event.preventDefault(); move(by) }
  else if (event.key === 'Enter' && event.target === grid.value && cursor.value) { event.preventDefault(); open(cursor.value) }
  else if (event.key === ' ' && event.target === grid.value && active.value) { event.preventDefault(); pick([active.value]) }
}
/* Shift and click selects, or clears, every row from the last one clicked. */
let last = 0
function choose(id: number, event: MouseEvent) {
  const on = (event.target as HTMLInputElement).checked, list = props.rows ?? [], from = event.shiftKey ? list.findIndex(r => r.id === last) : -1, to = list.findIndex(r => r.id === id)
  pick(from < 0 ? [id] : list.slice(Math.min(from, to), Math.max(from, to) + 1).map(r => r.id), on)
  last = cursor.value = id; focus()
}
const sort = (name: string) => { view.sort = view.sort === name ? '-' + name : view.sort === '-' + name ? '' : name }
const sorted = (name: string) => view.sort === name ? 'ascending' : view.sort === '-' + name ? 'descending' : 'none'
const focus = () => grid.value?.focus({ preventScroll: true })
defineExpose({ move, focus })

/* A new search starts at the top. Deleting or restoring keeps the place. */
let asked = ''
watch(() => props.rows, async (now, before) => { const ask = [view.q, view.region, view.viewset, view.category, view.stage, view.sort].join('\n'), same = ask === asked; asked = ask; await nextTick(); if (before && !same && box.value) box.value.scrollTop = 0; place(); if (same) return; if (view.id) reveal(view.id) })
watch(() => view.id, id => { if (id) { cursor.value = id; reveal(id) } })
const sizes = new ResizeObserver(place)
onMounted(() => { if (box.value) sizes.observe(box.value); place() })
onBeforeUnmount(() => sizes.disconnect())
</script>
<template>
  <section class="list" :class="{ busy: picked.size }" aria-label="Attributes">
    <div ref="grid" class="grid" role="grid" tabindex="0" aria-label="Attributes" aria-multiselectable="true" :style="{ '--cols': template }" :aria-rowcount="(rows?.length ?? 0) + 1" :aria-activedescendant="active ? `a${active}` : undefined" @keydown="key">
      <div class="record head" role="row" aria-rowindex="1">
        <label role="columnheader" class="pick"><input type="checkbox" :checked="every" :indeterminate.prop="!every && picked.size > hidden" :disabled="!rows?.length" aria-label="Select every attribute in this view" title="Select every attribute in this view" @change="pick(rows!.map(r => r.id), ($event.target as HTMLInputElement).checked)"></label>
        <div v-for="c in columns" :key="c.id" role="columnheader" :aria-sort="sorted(c.id)">
          <button class="sort" :title="`Sort by ${c.label}`" @click="sort(c.id)"><span>{{ c.label }}</span><Icon :name="sorted(c.id) === 'none' ? 'arrow-down-up' : sorted(c.id) === 'ascending' ? 'arrow-up' : 'arrow-down'" :class="{ on: sorted(c.id) !== 'none' }" /></button>
          <button v-if="c.own" class="more" :aria-label="`Options for ${c.label}`" aria-haspopup="menu"><Icon name="chevron-down" /><q-menu anchor="bottom right" self="top right" :transition-duration="100"><q-list dense><q-item v-close-popup clickable @click="ask(c.own)"><q-item-section>{{ c.own.kind === 'Choice' ? 'Edit name and choices' : 'Rename' }}</q-item-section></q-item><q-item v-close-popup clickable @click="drop(c.own)"><q-item-section>Delete column</q-item-section></q-item></q-list></q-menu></button>
        </div>
        <div role="columnheader" class="plus"><button aria-label="Add a column" :title="unseen.length ? `Add a column. No room for ${unseen.map(c => c.name).join(', ')} here, see the details` : 'Add a column'" @click="ask()"><Icon name="plus" /></button></div>
      </div>
      <div ref="box" class="rows" role="rowgroup" @scroll.passive="place">
        <div v-if="rows?.length" :style="{ height: rows.length * HIGH + 'px' }">
          <div :style="{ transform: `translateY(${first * HIGH}px)` }">
            <div v-for="(row, i) in shown" :id="`a${row.id}`" :key="row.id" class="record" role="row" :aria-rowindex="first + i + 2" :aria-selected="picked.has(row.id)" :aria-current="row.id === view.id || undefined" :class="{ cursor: row.id === cursor }" @click="open(row.id)">
              <label role="gridcell" class="pick" @click.stop><input type="checkbox" tabindex="-1" :checked="picked.has(row.id)" :aria-label="`Select ${row.name}`" title="Select. Hold Shift to select a range" @click="choose(row.id, $event)"></label>
              <div v-for="c in columns" :key="c.id" role="gridcell" :class="c.own ? 'own' : c.id">
                <b v-if="c.id === 'name'">{{ row.name }}</b><span v-else-if="c.id === 'region'" :title="regionName(row.region)">{{ regionLabel(row.region) }}</span><span v-else-if="c.id === 'description'" :title="readFormula(row.description) ? row.description : undefined"><template v-if="readFormula(row.description)"><small class="fx">Formula</small>{{ readFormula(row.description)!.meaning || readFormula(row.description)!.written }}</template><template v-else>{{ row.description }}</template></span><span v-else-if="c.id === 'viewset'">{{ row.viewset }}</span><span v-else-if="c.id === 'category'">{{ row.category }}</span>
                <template v-else-if="c.id === 'linked'"><span v-for="r in others(row).slice(0, others(row).length > 2 ? 1 : 2)" :key="r.id" class="tag" :title="r.name">{{ r.label }}</span><span v-if="others(row).length > 2" class="tag" :title="others(row).slice(1).map(r => r.label).join(', ')">+{{ others(row).length - 1 }}</span><span v-if="!others(row).length" class="empty">Not linked</span></template>
                <Stage v-else-if="c.id === 'stage'" :stage="row.stage" /><ExtraCell v-else-if="c.own" :id="row.id" :column="c.own" :of="row.name" :tab="row.id === active ? 0 : -1" />
              </div><div role="presentation" />
            </div>
          </div>
        </div>
        <div v-else-if="rows && view.region && !view.q && !view.viewset && !view.category && !view.stage" class="nothing"><h2>No attributes in this region yet</h2><p>Import an Excel file to add them.</p><button class="subtle" @click="go('import')">Import attributes</button></div>
        <div v-else-if="rows" class="nothing"><h2>No attributes match</h2><p>Try fewer words, or part of a name such as 06S.</p><button class="subtle" @click="emit('clear')">Clear search and filters</button></div>
        <Loading v-else-if="error" :slow="false" :error="error" @retry="emit('retry')" />
        <div v-else-if="slow" role="status" aria-label="Loading attributes"><div v-for="n in 14" :key="n" class="record idle"><div /><div v-for="c in columns" :key="c.id"><q-skeleton type="text" width="100%" animation="fade" /></div><div /></div></div>
      </div>
    </div>
    <Transition name="rise"><div v-if="picked.size" class="picking" role="toolbar" aria-label="Selected attributes">
      <button class="bar-btn" aria-label="Clear the selection" title="Clear the selection" @click="picked = new Set(); focus()"><Icon name="x" /></button>
      <span role="status"><b>{{ picked.size.toLocaleString() }} selected</b><template v-if="hidden">, {{ hidden.toLocaleString() }} not in this view</template></span>
      <span class="hint">{{ whyNotLink || chosen.map(r => r.name).join(', ') }}</span>
      <button class="bar-btn" :aria-disabled="!!whyNotLink || undefined" @click="whyNotLink ? say(whyNotLink) : emit('link')"><Icon name="link" />Link</button>
      <button class="bar-btn" @click="emit('delete')"><Icon name="trash-2" />Delete</button>
    </div></Transition>
    <ColumnDialog v-if="asking" v-model="asking" :column="changing" :taken="all.filter(c => !c.own).map(c => c.label)" @added="added" />
  </section>
</template>
