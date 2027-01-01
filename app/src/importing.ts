/* Reading an import. Phase 1 reads the real Excel file; here the file is made up, but matching, checking and saving work. */
import { extra, valueOf, type Column } from './columns'
import { CATEGORIES, REGIONS, STAGES, VIEWSETS, regionLabel } from './config'
import { findRow, missing, allRows, isGone, type Given } from './sample'

export interface File { name: string; heads: string[]; rows: string[][] }
export function sampleFile(region: string): File {
  const has = allRows.filter(r => r.region === region && !isGone(r.id)), old = has.filter((_, i) => i % 40 === 7).slice(0, 24), fresh = missing(region, old.length ? 8 : 24)
  const envs = ['DEV', 'QA', 'UAT', 'PROD'], teams = ['Bureau data', 'Scores', 'Partner feeds'], rows: string[][] = []
  let moved = 0
  for (const r of old) rows.push([r.name, r.description, r.viewset.toUpperCase(), r.category, envs[r.stage < 3 && moved++ < 3 ? r.stage + 1 : r.stage]!, '', teams[r.id % 3]!])
  fresh.forEach((r, i) => rows.push([r.name, r.description!, r.viewset!.toUpperCase(), r.category!, 'DEV', i % 3 ? '' : 'Asked for by the sample team', teams[i % 3]!]))
  rows.splice(5, 0, ['', 'How many loans were opened in the last 5 months.', 'TRADE', 'Simple', 'DEV', '', teams[0]!])
  /* A formula in the description, and no category given. */
  if (old.length > 1) rows.push([`${fresh[0]!.name.slice(0, -3)}98S`, `Share of two amounts. Formula: IF(${old[1]!.name}=0, 0, ${old[0]!.name}/${old[1]!.name})`, 'TRADE', '', 'DEV', '', teams[0]!])
  rows.push([...rows[0]!], [`${fresh[0]!.name.slice(0, -3)}99S`, fresh[0]!.description!, 'TRADE', 'Simple', 'LIVE', '', teams[1]!])
  return { name: `${regionLabel(region)} sample.xlsx`, heads: ['Attr Nm', 'Meaning', 'Deals With', 'Attr Type', 'Current Env', 'Remarks', 'Owner Team'], rows }
}

export const FIELDS = [{ id: 'name', label: 'Name' }, { id: 'description', label: 'Descriptions' }, { id: 'viewset', label: 'Viewset' }, { id: 'category', label: 'Category' }, { id: 'stage', label: 'Stage' }] as const
/* Where each column of the file goes: a table column, 'new' for a column made from it, or '' to leave it out. */
export type Match = Record<string, string>
const kept = new Map<string, Match>()
export const keep = (region: string, match: Match) => kept.set(region, match)
const HINTS: [string, RegExp][] = [['name', /\b(nm|name|attribute)\b/], ['description', /mean|desc|definition/], ['viewset', /view|deal/], ['category', /type|categ/], ['stage', /env|stage/]]
export function guess(region: string, heads: string[]): Match {
  const before = kept.get(region) ?? {}, match: Match = {}, free = (id: string) => !!id && !Object.values(match).includes(id)
  for (const head of heads) {
    const text = head.toLowerCase(), own = extra.value.find(c => c.name.toLowerCase() === text)?.id ?? '', was = before[head]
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
    const at = i + 2, get = (id: string) => cells[file.heads.findIndex(h => match[h] === id)]?.trim() ?? '', name = get('name').toUpperCase()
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
