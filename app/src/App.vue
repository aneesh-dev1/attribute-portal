<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { search } from './api'
import AttributeTable from './components/AttributeTable.vue'
import DetailsPanel from './components/DetailsPanel.vue'
import Finder from './components/Finder.vue'
import Icon, { symbol } from './components/Icon'
import ImportButton from './components/ImportButton.vue'
import SideBar from './components/SideBar.vue'
import { useLoad } from './load'
import { changes } from './sample'
import { action, go, message, open, picked, view } from './state'

const LinkDialog = defineAsyncComponent(() => import('./components/LinkDialog.vue'))
const DeleteDialog = defineAsyncComponent(() => import('./components/DeleteDialog.vue'))
const ExportDialog = defineAsyncComponent(() => import('./components/ExportDialog.vue'))
const Screens: Record<string, ReturnType<typeof defineAsyncComponent>> = { runs: defineAsyncComponent(() => import('./screens/TestRuns.vue')), report: defineAsyncComponent(() => import('./screens/QaReport.vue')) }
const loadImport = () => import('./components/ImportDialog.vue'), ImportDialog = defineAsyncComponent(loadImport)
const NAMES: Record<string, string> = { arrow_drop_down: 'chevron-down', cancel: 'x', clear: 'x', chevron_left: 'chevron-left', chevron_right: 'chevron-right' }
useQuasar().iconMapFn = name => NAMES[name] ? { icon: symbol(NAMES[name]) } : undefined

const typed = ref(view.q), finder = ref<HTMLInputElement>(), table = ref<InstanceType<typeof AttributeTable>>(), exporting = ref(false), linking = ref(false), deleting = ref(false)
/* Import is a dialog with an address of its own, so Back closes it. Once opened it is kept, so closing it loses no work. */
const importing = computed(() => view.screen === 'import'), opened = ref(importing.value), other = computed(() => !!view.screen && !importing.value)
watch(importing, on => { if (on) opened.value = true }, { flush: 'sync' })
let timer = 0
watch(typed, text => { clearTimeout(timer); timer = window.setTimeout(() => { if (view.q !== text.trim()) { view.q = text.trim(); view.screen = '' } }, 150) })
watch(() => view.q, q => { if (q !== typed.value.trim()) typed.value = q })
const { data: found, error, slow, retry } = useLoad(() => [view.q, view.region, view.viewset, view.category, view.stage, view.sort, changes.value].join('\n'), () => search({ ...view }), true)
const rows = computed(() => found.value?.rows)
function clear() { Object.assign(view, { q: '', region: '', viewset: '', category: '', stage: '' }); finder.value?.focus() }

/* The list changes width once: when the panel starts to open, or after it has gone. Only the panel itself moves. */
const shownId = ref(view.id), beside = ref(!!view.id), wide = ref(false), share = ref(40)
watch(() => view.id, id => { if (id) { shownId.value = id; beside.value = true } })
function close() { open(0); wide.value = false; table.value?.focus() }
const room = ref<HTMLElement>(), small = ref(false), full = computed(() => small.value || wide.value)
const sizes = new ResizeObserver(([entry]) => { small.value = entry!.contentRect.width < 860 })


const line = ref<number>()
function drag(event: PointerEvent) {
  const bar = event.currentTarget as HTMLElement, room = bar.parentElement!.getBoundingClientRect(), at = (e: PointerEvent) => Math.min(70, Math.max(40, (e.clientX - room.left) / room.width * 100))
  bar.setPointerCapture(event.pointerId); line.value = 100 - share.value
  const move = (e: PointerEvent) => { line.value = at(e) }
  const end = (e: PointerEvent) => { if (e.type === 'pointerup') share.value = 100 - at(e); line.value = undefined; bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', end); bar.removeEventListener('pointercancel', end) }
  bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end)
}
const nudge = (by: number) => { share.value = Math.min(60, Math.max(30, share.value + by)) }

function key(event: KeyboardEvent) {
  const from = event.target as HTMLElement
  if (event.defaultPrevented || document.querySelector('.q-dialog,.q-menu')) return
  if (view.screen) { if (event.key !== '/' || from.closest('input,textarea')) return; event.preventDefault(); finder.value?.select() }
  else if (event.key === 'Escape' && view.id) { event.preventDefault(); close() }
  else if (event.key === '/' && !from.closest('input,textarea')) { event.preventDefault(); finder.value?.select() }
  else if (/^Arrow(Up|Down)$/.test(event.key) && (from === finder.value || (view.id && !from.closest('input,textarea,.q-field,.divider')))) { event.preventDefault(); if (from === finder.value) table.value?.focus(); table.value?.move(event.key === 'ArrowDown' ? 1 : -1) }
}
onMounted(() => { addEventListener('keydown', key); sizes.observe(room.value!); if (!view.id) finder.value?.focus() })
onBeforeUnmount(() => { removeEventListener('keydown', key); sizes.disconnect() })
</script>
<template>
  <div class="frame">
    <SideBar />
    <header>
      <h1 class="sr">Attribute Portal</h1>
      <div class="top"><div class="find"><Icon name="search" /><input ref="finder" v-model="typed" type="search" placeholder="Search by name or meaning" aria-label="Search attributes by name or meaning" autocomplete="off" spellcheck="false"><kbd v-if="!typed" aria-hidden="true">/</kbd></div>
        <template v-if="!other"><ImportButton :open="importing" @pointerenter="loadImport" @focus="loadImport" @click="go('import')" /><button class="primary" :disabled="!rows?.length" @click="exporting = true"><Icon name="download" />Export</button></template></div>
      <Finder v-if="!other" :found="found" @clear="clear" />
    </header>
    <main ref="room" class="room" :class="{ beside, full: full && beside, dragging: line !== undefined }" :style="{ '--share': share + '%' }">
      <AttributeTable ref="table" :rows="rows" :slow="slow" :error="error" :inert="(full && !!view.id) || other || undefined" @retry="retry" @clear="clear" @link="linking = true" @delete="deleting = true" />
      <Transition name="slide" appear @after-leave="beside = !!view.id">
        <div v-if="view.id" class="panel-out" :inert="other || undefined"><DetailsPanel :id="shownId" :wide="wide" :small="small" @close="close" @widen="wide = !wide" /></div>
      </Transition>
      <div v-if="beside && view.id && !full" class="divider" role="separator" aria-orientation="vertical" aria-label="Width of the details" :aria-valuenow="share" aria-valuemin="30" aria-valuemax="60" tabindex="0" @pointerdown="drag" @dblclick="share = 40" @keydown.left.prevent="nudge(5)" @keydown.right.prevent="nudge(-5)" />
      <div v-if="other" class="screen"><component :is="Screens[view.screen]" /></div>
      <div v-if="line !== undefined" class="guide" :style="{ left: line + '%' }" />
    </main>
    <ImportDialog v-if="opened" />
    <LinkDialog v-if="linking" v-model="linking" />
    <DeleteDialog v-if="deleting" v-model="deleting" />
    <ExportDialog v-if="exporting" v-model="exporting" :count="rows?.length ?? 0" />
    <div class="toast" role="status" aria-live="polite" :class="{ shown: message, acts: action, raised: picked.size && !view.screen }">{{ message }}<button v-if="action" @click="action.run()">{{ action.label }}</button></div>
  </div>
</template>
