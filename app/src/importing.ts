/* Importing a file: finding its table, matching its columns, and checking every row before anything is saved. */
import { extra, valueOf, type Column } from './columns'
import { CATEGORIES, REGIONS, STAGES, VIEWSETS, regionLabel } from './config'
import type { Sheet } from './reading'
import type { Answer } from './reading.worker'
import { findRow, type Given } from './sample'

/* `at` holds each row's number in the file, so that a message can say where to look. */
export interface File { name: string; heads: string[]; rows: string[][]; at: number[] }
const letter = (i: number): string => (i > 25 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26)
/* The headings are the first row with two or more filled cells, so a title above them does no harm. */
export function table(name: string, sheet: Sheet): File {
  const first = Math.max(0, sheet.rows.findIndex(r => r.cells.filter(c => c.trim()).length > 1)), body = sheet.rows.slice(first + 1), wide = Math.max(...sheet.rows.slice(first).map(r => r.cells.length)), seen = new Set<string>()
  const columns = Array.from({ length: wide }, (_, i) => i).filter(i => sheet.rows[first]!.cells[i]?.trim() || body.some(r => r.cells[i]?.trim()))
  const heads = columns.map(i => { const text = sheet.rows[first]!.cells[i]?.replace(/\s+/g, ' ').trim() || `Column ${letter(i)}`; let head = text; for (let n = 2; seen.has(head); n++) head = `${text} (${n})`; seen.add(head); return head })
  return { name, heads, rows: body.map(r => columns.map(i => r.cells[i] ?? '')), at: body.map(r => r.at) }
}
/* Reading happens in a worker, so the screen stays smooth. The file is not sent anywhere. */
export function readFile(file: globalThis.File): { done: Promise<Sheet[]>; stop: () => void } {
  const worker = new Worker(new URL('./reading.worker.ts', import.meta.url), { type: 'module' })
  const done = new Promise<Sheet[]>((resolve, reject) => {
    worker.onmessage = (event: MessageEvent<Answer>) => { worker.terminate(); 'why' in event.data ? reject(new Error(event.data.why)) : resolve(event.data.sheets) }
    worker.onerror = () => { worker.terminate(); reject(new Error('This file could not be read. Reload the page and try again.')) }
  })
  worker.postMessage(file)
  return { done, stop: () => worker.terminate() }
}

export const FIELDS = [{ id: 'name', label: 'Name' }, { id: 'description', label: 'Descriptions' }, { id: 'viewset', label: 'Viewset' }, { id: 'category', label: 'Category' }, { id: 'stage', label: 'Stage' }] as const
/* Where each column of the file goes: a table column, 'new' for a column made from it, or '' to leave it out. */
export type Match = Record<string, string>
const kept = new Map<string, Match>()
export const keep = (region: string, match: Match) => kept.set(region, match)
const HINTS: [string, RegExp][] = [['name', /\b(nm|name|attribute)\b/], ['description', /mean|desc|definition/], ['viewset', /view|deal/], ['category', /type|categ/], ['stage', /env|stage/]]
export function guess(region: string, heads: string[]): Match {
  const before = kept.get(region) ?? {}, match: Match = Object.create(null), free = (id: string) => !!id && !Object.values(match).includes(id)
  for (const head of heads) {
    const text = head.toLowerCase(), own = extra.value.find(c => c.name.toLowerCase() === text)?.id ?? '', was = Object.hasOwn(before, head) ? before[head] : undefined
    const found = was !== undefined && (!/^x/.test(was) || extra.value.some(c => c.id === was)) ? was : own || FIELDS.find(f => f.label.toLowerCase() === text)?.id || HINTS.find(([, like]) => like.test(text))?.[0] || ''
    match[head] = found === 'new' || free(found) ? found : ''
  }
  return match
}

const same = (list: readonly string[], text: string) => list.find(v => v.toLowerCase() === text.toLowerCase())
/* The value as the portal writes it, or undefined when it cannot be used. */
function tidy(id: string, text: string): string | undefined {
  if (id === 'stage') return same(STAGES, text) ?? STAGES[[/^dev/i, /^qa$/i, /^uat$/i, /^prod/i].findIndex(p => p.test(text))]
  if (id === 'viewset') return same(VIEWSETS, text) ?? (/^enquiry$/i.test(text) ? 'Inquiry' : undefined)
  if (id === 'category') return same(CATEGORIES, text)
  const own = extra.value.find(c => c.id === id)
  if (own?.kind === 'Number') return Number.isNaN(Number(text)) ? undefined : text
  if (own?.kind === 'Date') return /^\d{4}-\d\d-\d\d$/.test(text) ? text : undefined
  if (own?.kind === 'Choice') return same(own.choices, text)
  if (own?.kind === 'Tick box') return /^(yes|y|true|1|x)$/i.test(text) ? 'Yes' : /^(no|n|false|0)$/i.test(text) ? '' : undefined
  return text
}
export interface Checked { at: number; name: string; kind: 'new' | 'changed' | 'unchanged' | 'invalid'; why: string; given: Given; more: [head: string, target: string, value: string][]; changes: [what: string, now: string, then: string][] }
export function check(file: File, match: Match, region: string): Checked[] {
  const seen = new Map<string, number>(), label = (id: string, head: string) => FIELDS.find(f => f.id === id)?.label ?? extra.value.find(c => c.id === id)?.name ?? head
  return file.rows.map((cells, i) => {
    const at = file.at[i]!, get = (id: string) => cells[file.heads.findIndex(h => match[h] === id)]?.trim() ?? '', name = get('name').toUpperCase()
    const out: Checked = { at, name, kind: 'new', why: '', given: { name }, more: [], changes: [] }, bad = (why: string) => { out.kind = 'invalid'; out.why = why; return out }
    if (!name) return bad('The name is missing')
    if (seen.has(name)) return bad(`${name} is already on row ${seen.get(name)}`)
    seen.set(name, at)
    const row = findRow(name)
    if (row && row.region !== region) return bad(`${name} belongs to ${regionLabel(row.region)}`)
    for (const [c, head] of file.heads.entries()) {
      const id = match[head], text = cells[c]?.trim() ?? ''
      /* An empty cell leaves what is already there. */
      if (!id || id === 'name' || !text) continue
      const value = tidy(id, text)
      if (value === undefined) return bad(`“${text}” is not a ${label(id, head).toLowerCase()} the portal knows`)
      let now = ''
      if (id === 'new' || extra.value.some(c => c.id === id)) { out.more.push([head, id, value]); now = row && id !== 'new' ? valueOf(id, row.id) : '' }
      else if (id === 'stage') { out.given.stage = (STAGES as readonly string[]).indexOf(value); now = row ? STAGES[row.stage]! : '' }
      else { const key = id as 'description' | 'viewset' | 'category'; out.given[key] = value; now = row?.[key] ?? '' }
      if (row && now !== value) out.changes.push([label(id, head), now, value])
    }
    if (row) out.kind = out.changes.length ? 'changed' : 'unchanged'
    return out
  })
}
export const targets = (columns: Column[]) => [...FIELDS.map(f => ({ id: f.id as string, label: f.label as string })), ...columns.map(c => ({ id: c.id, label: c.name }))]
export const regionOptions = () => REGIONS.map(r => ({ label: `${r.name} (${r.label})`, value: r.id }))
