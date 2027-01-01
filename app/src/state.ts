/* What the user is looking at. It lives in the address bar, so links and the Back button work. */
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { REGIONS } from './config'
import { rowById } from './sample'

export const TABS = ['overview', 'regions', 'technical', 'tests', 'history'] as const
export const SCREENS = ['', 'import', 'runs', 'report'] as const
/* Prototype only: ?try=slow or ?try=fail shows the loading and error states. It stays in the address until taken out. */
export const trying = new URLSearchParams(location.search).get('try')
const blank = { screen: '', q: '', region: '', viewset: '', category: '', stage: '', sort: '', id: 0, tab: 'overview' }
function read() {
  const given = new URLSearchParams(location.search), tab = given.get('tab') ?? '', screen = given.get('screen') ?? ''
  return { screen: (SCREENS as readonly string[]).includes(screen) ? screen : '', q: given.get('q') ?? '', region: given.get('region') ?? '', viewset: given.get('viewset') ?? '', category: given.get('category') ?? '', stage: given.get('stage') ?? '', sort: given.get('sort') ?? '', id: Number(given.get('attribute')) || 0, tab: (TABS as readonly string[]).includes(tab) ? tab : 'overview' }
}
export const view = reactive({ ...blank, ...read() })
function address(only = false) {
  const q = new URLSearchParams()
  if (!only && view.screen) q.set('screen', view.screen)
  if (!only) for (const key of ['q', 'region', 'viewset', 'category', 'stage', 'sort'] as const) if (view[key]) q.set(key, view[key])
  if (view.id) { q.set('attribute', String(view.id)); if (view.tab !== 'overview' && !only) q.set('tab', view.tab) }
  if (!only && trying) q.set('try', trying)
  return `${location.pathname}${q.size ? '?' + q : ''}`
}
export const linkTo = () => location.origin + address(true)
/* Opening and closing can be undone with Back. Typing and arrow keys only update the current entry. */
let step = false
export function open(id: number, back = true) { step = back; view.screen = ''; view.id = id }
export function go(screen: string) { step = true; view.screen = screen }
watch(view, () => { const to = address(); if (to !== location.pathname + location.search) history[step ? 'pushState' : 'replaceState'](null, '', to); step = false }, { flush: 'post' })
addEventListener('popstate', () => Object.assign(view, blank, read()))

/* Selected attributes. They stay selected while the search or filters change. */
export const picked = shallowRef(new Set<number>())
export const chosen = computed(() => [...picked.value].map(id => rowById(id)).filter(row => !!row))
export function pick(ids: number[], on = !picked.value.has(ids[0]!)) { const next = new Set(picked.value); for (const id of ids) on ? next.add(id) : next.delete(id); picked.value = next }
/* Linking joins one attribute from each region, in the order of the regions. */
export const inOrder = computed(() => chosen.value.length > REGIONS.length ? [] : REGIONS.flatMap(r => chosen.value.filter(row => row.region === r.id)))
export const whyNotLink = computed(() => {
  if (chosen.value.length < 2) return 'To link, also select one from another region.'
  return chosen.value.length > REGIONS.length || new Set(chosen.value.map(r => r.region)).size < chosen.value.length ? 'To link, select only one from each region.' : ''
})

export interface Action { label: string; run: () => void }
export const message = ref(''), action = shallowRef<Action>()
let timer = 0
export function say(text: string, then?: Action) { message.value = text; action.value = then; clearTimeout(timer); timer = window.setTimeout(() => { message.value = ''; action.value = undefined }, then ? 10000 : 5000) }
export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text) } catch {
    /* Browsers allow the clipboard only on secure addresses; this older way also works without HTTPS. */
    const box = document.createElement('textarea'); box.value = text; box.style.position = 'fixed'; box.style.opacity = '0'
    document.body.append(box); box.select(); const done = document.execCommand('copy'); box.remove()
    if (!done) return say('Copying is blocked here. Copy the address from the address bar.')
  }
  say('Link copied.')
}
