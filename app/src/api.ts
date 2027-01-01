/* Stands in for the server. Phase 1 replaces the bodies with real requests and keeps the same functions. */
import { REGION_GROUPS, REGIONS, STAGES, regionLabel } from './config'
import { extra, valueOf } from './columns'
import { allRows, isGone, linkedRegions, detailsOf, historyOf, type Change, type Details, type Row } from './sample'
import { trying } from './state'

export interface Query { q: string; region: string; viewset: string; category: string; stage: string; sort: string }

/* Numbers inside text sort as numbers: 3 months, 6 months, 12 months. */
const order = new Intl.Collator('en', { numeric: true })

/* `regions` counts as if no region were chosen, and `stages` as if no stage were, so the filters can show both. */
export interface Found { rows: Row[]; regions: Record<string, number>; stages: number[] }

async function reply<T>(ms: number, make: () => T): Promise<T> {
  await new Promise(done => setTimeout(done, trying === 'slow' ? ms + 1800 : ms))
  if (trying === 'fail') throw new Error('The portal could not be reached. Check your connection, then try again.')
  return make()
}

/* Exact name first, then names that start with the text, other names, and last descriptions holding every word. */
function rank(row: Row, text: string, words: string[]) {
  const name = row.name.toLowerCase()
  if (!text || name === text) return 0
  if (name.startsWith(text)) return 1
  if (name.includes(text)) return 2
  const about = row.description.toLowerCase()
  return words.every(w => about.includes(w)) ? 3 : -1
}
export function search({ q, region, viewset, category, stage, sort }: Query) {
  return reply(40, () => {
    const text = q.trim().toLowerCase(), words = text.split(/\s+/), starts = REGION_GROUPS.find(g => g.id === region)?.starts, group = starts && REGIONS.filter(r => r.label.startsWith(starts)).map(r => r.id)
    const found: [number, Row][] = [], regions: Record<string, number> = {}, stages = STAGES.map(() => 0)
    for (const row of allRows) {
      if (isGone(row.id) || (category && row.category !== category) || (viewset && row.viewset !== viewset)) continue
      const score = rank(row, text, words)
      if (score < 0) continue
      const here = !region || (group ? group.includes(row.region) : row.region === region), now = !stage || STAGES[row.stage] === stage
      if (now) regions[row.region] = (regions[row.region] ?? 0) + 1
      if (here) stages[row.stage]!++
      if (here && now) found.push([score, row])
    }
    const done = (rows: Row[]): Found => ({ rows, regions, stages })
    /* Every column sorts. Empty cells in an added column always go last. */
    const down = sort.startsWith('-') ? -1 : 1, key = sort.replace('-', ''), own = extra.value.find(c => c.id === key)
    const read: Record<string, (row: Row) => string | number> = { name: r => r.name, region: r => regionLabel(r.region), description: r => r.description, viewset: r => r.viewset, category: r => r.category, linked: r => linkedRegions(r.id).length, stage: r => r.stage }
    const get = own ? (r: Row) => { const v = valueOf(own.id, r.id); return v && own.kind === 'Number' ? Number(v) : v } : read[key]
    if (get) return done(found.map(([, row]) => ({ row, v: get(row) })).sort((a, b) => (+(a.v === '') - +(b.v === '')) || (typeof a.v === 'number' && typeof b.v === 'number' ? a.v - b.v : order.compare(String(a.v), String(b.v))) * down || (a.row.name < b.row.name ? -1 : 1)).map(x => x.row))
    found.sort(([x, a], [y, b]) => x - y || (a.name < b.name ? -1 : 1))
    return done(found.map(([, row]) => row))
  })
}
export const details = (id: number): Promise<Details | undefined> => reply(60, () => detailsOf(id))
export const history = (id: number, from: number): Promise<{ items: Change[]; total: number }> => reply(90, () => { const all = historyOf(id); return { items: all.slice(from, from + 6), total: all.length } })
