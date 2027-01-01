/* Made-up attributes for the prototype. Every name, rule and person here is invented. */
import { ref } from 'vue'
import { REGIONS, STAGES } from './config'
import { NAME, readFormula, type Rule } from './formula'

export interface Row { id: number; name: string; region: string; description: string; viewset: string; category: string; stage: number }
export interface Linked { id: number; name: string; region: string; stage: number; group: string }
export interface Part { id: number; name: string; title: string; complex: boolean }
export interface Details extends Row {
  title: string; steps: string[]; example: string; className: string; params: [string, string][]
  parts: Part[]; rules: Rule[]; written: string; formula: string; defining: string[]; regional: string[]; group: string; pseudo: string; linked: Linked[]
}
export interface Change { when: string; who: string; field: string; before: string; after: string; source: string }

const SUBJECTS = [
  ['AL', 'loans', ''], ['PL', 'personal loans', 'Personal loan'], ['CC', 'credit cards', 'Credit card'], ['HL', 'home loans', 'Home loan'],
  ['AU', 'car loans', 'Car loan'], ['GL', 'gold loans', 'Gold loan'], ['BA', 'farm business loans', 'Business agricultural'], ['TW', 'two-wheeler loans', 'Two-wheeler loan'],
  ['ED', 'education loans', 'Education loan'], ['CD', 'loans for household goods', 'Household goods loan'], ['OD', 'overdrafts', 'Overdraft'],
  ['SE', 'loans backed by property or goods', 'Any secured loan'], ['US', 'loans with no security', 'Any unsecured loan'], ['BL', 'business loans', 'Business loan']
] as const
/* code, viewset, class, title, description, what each step does, example */
const MEASURES: [string, string, string, string, string, string, string][] = [
  ['NT', 'Trade', 'CountTrades', 'Number of {s} opened', 'How many {s} were opened in the last {m} months.', 'Count the {s} that are left', 'If 3 {s} were opened in that time, the value is 3.'],
  ['OP', 'Trade', 'CountOpenTrades', 'Number of open {s}', 'How many {s} reported in the last {m} months are still open.', 'Count the ones that are still open', 'With 4 {s}, of which 1 is closed, the value is 3.'],
  ['SB', 'Trade', 'SumBalance', 'Total owed on {s}', 'The total amount still owed on {s} reported in the last {m} months.', 'Add up the amount still owed on each', 'Owing 20,000 on one and 15,000 on another gives 35,000.'],
  ['HB', 'Trade', 'MaxBalance', 'Highest amount owed on {s}', 'The largest amount owed on any one of the {s} reported in the last {m} months.', 'Take the largest amount owed', 'Owing 20,000 on one and 15,000 on another gives 20,000.'],
  ['TL', 'Trade', 'SumLimit', 'Total amount approved for {s}', 'The total amount approved across {s} reported in the last {m} months.', 'Add up the approved amounts', 'Approvals of 50,000 and 30,000 give 80,000.'],
  ['UT', 'Trade', 'Ratio', 'Share used on {s}', 'How much of the approved amount on {s} is in use, over the last {m} months.', 'Divide the amount owed by the amount approved', 'Owing 20,000 of an approved 80,000 gives 25%.'],
  ['AV', 'Trade', 'Difference', 'Amount still available on {s}', 'The approved amount not yet used on {s} reported in the last {m} months.', 'Take the amount owed away from the amount approved', 'An approved 80,000 with 20,000 owed leaves 60,000.'],
  ['AB', 'Trade', 'Ratio', 'Average owed across open {s}', 'The average amount owed across the open {s} reported in the last {m} months.', 'Divide the amount owed by the number still open', 'Owing 60,000 across 3 open {s} gives 20,000.'],
  ['WS', 'Trade', 'WorstStatus', 'Worst payment status on {s}', 'The latest that any payment on {s} has been in the last {m} months.', 'Take the longest delay in days', 'Delays of 0, 30 and 60 days give 60.'],
  ['AO', 'Trade', 'SumOverdue', 'Amount overdue on {s}', 'The total amount past its due date on {s} in the last {m} months.', 'Add up the overdue amounts', 'Overdue amounts of 500 and 700 give 1,200.'],
  ['OS', 'Trade', 'Ratio', 'Share overdue on {s}', 'How much of the amount owed on {s} is past its due date, over the last {m} months.', 'Divide the overdue amount by the amount owed', 'Overdue 5,000 out of 20,000 owed gives 25%.'],
  ['LP', 'Trade', 'CountLatePayments', 'Late payments on {s}', 'How many payments on {s} were 30 or more days late in the last {m} months.', 'Count the payments that were 30 or more days late', 'Two late payments out of twelve give 2.'],
  ['MN', 'Trade', 'MonthsSinceNewest', 'Time since the newest of the {s}', 'Months since the most recent of the {s} was opened, looking back {m} months.', 'Count the months since the newest one was opened', 'If the newest was opened in March and it is now July, the value is 4.'],
  ['RB', 'Trade', 'RiskBand', 'Risk band for {s}', 'A band from 1, the lowest risk, to 5, from late payments, amounts in use and the age of {s} over the last {m} months.', '', 'A payment 30 days late with 1,500 overdue gives 4.'],
  ['NE', 'Inquiry', 'CountInquiries', 'Number of applications for {s}', 'How many times lenders checked the record for {s} in the last {m} months.', 'Count the checks that are left', 'Five checks by lenders give 5.'],
  ['ME', 'Inquiry', 'MonthsSinceInquiry', 'Time since the last application for {s}', 'Months since a lender last checked the record for {s}, looking back {m} months.', 'Count the months since the latest check', 'A last check two months ago gives 2.'],
  ['SE', 'Inquiry', 'SumInquiryAmount', 'Total amount applied for, {s}', 'The total amount asked for in applications for {s} in the last {m} months.', 'Add up the amounts asked for', 'Applications for 50,000 and 25,000 give 75,000.']
]
/* Complex attributes: the attributes they use, and the rules that give the value, tried from the top. {0} is the first part.
   Each line of `when` after the first starts with "and" or "or". A rule without `when` applies when no other did. */
const share: Rule[] = [{ when: ['{1} is 0'], then: 'No data' }, { when: [], then: '{0} ÷ {1}' }]
const COMPLEX: Record<string, { parts: string[]; rules: Rule[] }> = {
  UT: { parts: ['SB', 'TL'], rules: share }, AB: { parts: ['SB', 'OP'], rules: share }, OS: { parts: ['AO', 'SB'], rules: share },
  AV: { parts: ['TL', 'SB'], rules: [{ when: [], then: '{0} − {1}' }] },
  RB: { parts: ['NT', 'WS', 'AO', 'UT', 'LP', 'MN'], rules: [
    { when: ['{0} is 0'], then: 'No data' }, { when: ['{1} is 90 or more'], then: '5' }, { when: ['{1} is 30 or more', 'and {2} is above 1,000'], then: '4' },
    { when: ['{3} is above 90%', 'or {4} is 3 or more'], then: '3' }, { when: ['{5} is under 6', 'and {3} is above 50%', 'and {4} is 1 or more'], then: '2' }, { when: [], then: '1' }] }
}
const MONTHS = [3, 6, 9, 12, 18, 24, 30, 36, 48, 60]
const PEOPLE = ['Asha (sample)', 'Ravi (sample)', 'Meera (sample)']
const REGIONAL: Record<string, string[]> = { consumer: ['Account holder is a person', 'Exclude disputed accounts'], commercial: ['Account holder is a business', 'Exclude guarantor accounts'], mfi: ['Lender is a microfinance company', 'Include joint liability groups'] }

/* The same number every time for the same input, so that links and screenshots stay valid. */
const pick = (seed: number, size: number) => { let x = Math.imul(seed + 1, 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x = (x ^ (x >>> 13)) >>> 0; return x % size }
interface Algo { s: number; m: number; w: number }
const algos: Algo[] = [], owner: number[] = [], rows: Row[] = [], family = new Map<number, number[]>()
const fill = (text: string, a: Algo) => text.replaceAll('{s}', SUBJECTS[a.s]![1]).replaceAll('{m}', String(MONTHS[a.w]))

for (let w = 0; w < MONTHS.length; w++) for (let m = 0; m < MEASURES.length; m++) for (let s = 0; s < SUBJECTS.length; s++) algos.push({ s, m, w })
outer: for (let a = 0; a < algos.length; a++) for (let r = 0; r < REGIONS.length; r++) {
  if (a > 30 && pick(a * 3 + r, 13) === 0) continue
  if (rows.length === 5000) break outer
  const algo = algos[a]!, measure = MEASURES[algo.m]!, id = rows.length + 1
  rows.push({ id, name: `${REGIONS[r]!.prefix}${SUBJECTS[algo.s]![0]}${measure[0]}${String(MONTHS[algo.w]).padStart(2, '0')}S`, region: REGIONS[r]!.id, description: fill(measure[4], algo), viewset: measure[1], category: COMPLEX[measure[0]] ? 'Complex' : 'Simple', stage: [3, 3, 3, 2, 1, 0][pick(id, 6)]! })
  owner[id] = a
  family.set(a, [...(family.get(a) ?? []), id])
}
const gone = new Set<number>()
const byName = new Map(rows.map(r => [r.name, r.id])), measureOf = (id: number) => MEASURES[algos[owner[id]!]!.m]!
/* Some descriptions hold the formula itself. `#` stands for the region's letter. */
const WRITTEN: Record<string, string> = {
  AV06: 'The approved amount not yet used on {s}. Formula: #@TL06S - #@SB06S', AB06: '#@SB06S / #@OP06S',
  RB24: 'Risk band for {s}, 1 is the lowest risk.\nIf #@NT24S = 0 then No data\nelse if #@WS24S >= 90 then 5\nelse if #@WS24S >= 30 and #@AO24S > 1000 then 4\nelse if #@UT24S > 90% or #@LP24S >= 3 then 3\nelse 1',
  RB18: 'Risk band for {s}: IF(#@NT18S=0,"No data",IF(AND(#@WS18S>=30,#@AO18S>1000),4,1))',
  OS09: 'Share overdue on {s}.\nIf #@SB09S > 0 and (#@AO09S > 500 or #@LP09S >= 2) then #@AO09S / #@SB09S\nelse 0'
}
for (const r of rows) { const text = WRITTEN[r.name.slice(3, 7)]; if (text) r.description = fill(text, algos[owner[r.id]!]!).replaceAll('#', r.name[0]!).replaceAll('@', r.name.slice(1, 3)) }
function partsOf(id: number): Part[] {
  const read = readFormula(rows[id - 1]!.description)
  if (read) return read.names.map(name => { const at = byName.get(name) ?? 0, known = at && !gone.has(at), row = rows[at - 1]; return { id: known ? at : 0, name, title: row ? titleOf(at) : name, complex: row?.category === 'Complex' } })
  const row = rows[id - 1]!, algo = algos[owner[id]!]!
  return (COMPLEX[measureOf(id)[0]]?.parts ?? []).map(code => { const name = row.name.slice(0, 3) + code + row.name.slice(5), at = byName.get(name) ?? 0; return { id: at && !gone.has(at) ? at : 0, name, title: fill(MEASURES.find(m => m[0] === code)![3], algo), complex: !!COMPLEX[code] } })
}
const made = rows.length
/* An imported attribute has only what its file said, so its description stands in for the title. */
const titleOf = (id: number) => { const text = rows[id - 1]!.description; return id <= made ? fill(measureOf(id)[3], algos[owner[id]!]!) : readFormula(text)?.meaning || text }
/* Complex attributes that would lose a part if these were deleted. */
export function brokenBy(ids: number[]) {
  const going = new Set(ids), broken = new Set<Row>(), complex = rows.filter(r => (r.category === 'Complex' || readFormula(r.description)) && !gone.has(r.id) && !going.has(r.id))
  /* Again until nothing new turns up, because a complex attribute can use another one. */
  for (let before = -1; before < broken.size;) { before = broken.size; for (const r of complex) if (!broken.has(r) && partsOf(r.id).some(p => going.has(p.id))) { broken.add(r); going.add(r.id) } }
  return [...broken]
}
export const allRows = rows
/* Goes up whenever links or the list change, so that open views read them again. */
export const changes = ref(0)
export const isGone = (id: number) => gone.has(id)
export function remove(ids: number[]) { for (const id of ids) gone.add(id); changes.value++ }
export function restore(ids: number[]) { for (const id of ids) gone.delete(id); changes.value++ }
export const rowById = (id: number) => gone.has(id) ? undefined : rows[id - 1]
const groupOf = (region: string) => REGIONS.find(r => r.id === region)!.group

/* Which attributes are linked: those with the same number. Some start apart, so that there is something to link. */
const tie = rows.map(r => { const a = owner[r.id]!; return algos[a]!.s === 0 || pick(a, 4) === 0 ? -r.id : a })
let fresh = algos.length
const linkedTo = (id: number) => family.get(owner[id]!)!.filter(other => !gone.has(other) && tie[other - 1] === tie[id - 1])
export const isLinked = (id: number) => linkedTo(id).length > 1
export const linkedRegions = (id: number) => { void changes.value; return linkedTo(id).map(other => rows[other - 1]!.region) }
export const areLinked = (ids: number[]) => ids.every(id => tie[id - 1] === tie[ids[0]! - 1])
export function link(ids: number[]) { const all = ids.flatMap(linkedTo), to = fresh++; for (const id of all) tie[id - 1] = to; changes.value++ }
export function unlink(id: number) { tie[id - 1] = fresh++; changes.value++ }

/* Importing: changes the attributes that exist and adds the others. Gives back their numbers, and a way to undo it all. */
export interface Given { name: string; description?: string; viewset?: string; category?: string; stage?: number }
const codes = new Map(algos.map((a, i) => [`${SUBJECTS[a.s]![0]}${MEASURES[a.m]![0]}${String(MONTHS[a.w]).padStart(2, '0')}S`, i]))
export const findRow = (name: string) => rowById(byName.get(name) ?? 0)
export function missing(region: string, count: number): Given[] {
  const start = REGIONS.find(r => r.id === region)!.prefix, list: Given[] = []
  for (const [code, i] of codes) { if (list.length === count) break; if (!findRow(start + code)) { const a = algos[i]!, m = MEASURES[a.m]!; list.push({ name: start + code, description: fill(m[4], a), viewset: m[1], category: COMPLEX[m[0]] ? 'Complex' : 'Simple' }) } }
  return list
}
export function importRows(region: string, list: Given[]) {
  const old: Row[] = [], added: number[] = [], back: number[] = []
  const ids = list.map(given => {
    const known = byName.get(given.name)
    if (known) { const row = rows[known - 1]!; old.push({ ...row }); if (gone.delete(known)) back.push(known); Object.assign(row, given); return known }
    const id = rows.length + 1, a = codes.get(given.name.slice(1)) ?? 0
    /* With no category in the file, a formula that uses two or more attributes makes this one complex. */
    rows.push({ id, region, description: '', viewset: '', category: (readFormula(given.description ?? '')?.names.length ?? 0) > 1 ? 'Complex' : '', stage: 0, ...given })
    owner[id] = a; family.set(a, [...(family.get(a) ?? []), id]); tie.push(-id); byName.set(given.name, id); added.push(id)
    return id
  })
  changes.value++
  return { ids, undo() { for (const row of old) Object.assign(rows[row.id - 1]!, row); for (const id of [...added, ...back]) gone.add(id); changes.value++ } }
}

export function detailsOf(id: number): Details | undefined {
  const row = rowById(id)
  if (!row) return
  const algo = algos[owner[id]!]!, measure = MEASURES[algo.m]!, subject = SUBJECTS[algo.s]!, months = MONTHS[algo.w]!, trade = measure[1] === 'Trade', source = trade ? 'accounts' : 'inquiries', parts = partsOf(id), read = readFormula(row.description), rules = read ? read.rules : COMPLEX[measure[0]]?.rules ?? [], named = (text: string, key: 'name' | 'title') => text.replace(/\{(\d+)\}/g, (_, n) => parts[Number(n)]![key])
  const defining = subject[2] ? [`${trade ? 'Loan type' : 'Inquiry purpose'} is ${subject[2]}`] : []
  return {
    ...row, parts, rules, written: read?.written ?? '', formula: read && !rules.length ? read.written.replace(NAME, n => parts[read.names.indexOf(n)]?.title ?? n) : rules.map((r, i) => `${rules.length < 2 ? '' : !r.when.length ? 'Otherwise: ' : `${i ? 'Or if' : 'If'} ${named(r.when.join(' '), 'title')}: `}${named(r.then, 'title')}`).join('. '), title: titleOf(id), className: measure[2], params: [['months', String(months)], ['source', source]], defining, regional: REGIONAL[row.region] ?? [], group: groupOf(row.region),
    steps: parts.length ? [] : [`Start with every ${trade ? 'loan and card' : 'check by a lender'} on the record`, `Keep only ${subject[1]} from the last ${months} months`, fill(measure[5], algo)],
    example: read ? '' : fill(measure[6], algo),
    pseudo: read && !rules.length ? read.written : parts.length ? rules.map((r, i) => `${!r.when.length ? (i ? 'else: ' : '') : `${i ? 'else if' : 'if'} ${named(r.when.join(' '), 'name')}: `}return ${r.then === 'No data' ? '"no data"' : named(r.then, 'name')}`).join('\n') : `items = ${source} reported in the last ${months} months\n${defining.length ? `items = items where ${defining[0]!.toLowerCase()}\n` : ''}items = items that pass "${groupOf(row.region)}"\nif items is empty: return "no data"\nreturn ${measure[2]}(items)`,
    linked: linkedTo(id).map(other => { const o = rowById(other)!; return { id: o.id, name: o.name, region: o.region, stage: o.stage, group: groupOf(o.region) } })
  }
}

export function historyOf(id: number): Change[] {
  const row = rowById(id)!, list: Change[] = [], day = (n: number) => new Date(Date.UTC(2026, 5, 1 + n, 9, 30)).toISOString()
  list.push({ when: day(0), who: PEOPLE[pick(id, 3)]!, field: 'Attribute', before: '', after: 'Added', source: 'First import' })
  for (let n = 0; n < 3 + pick(id, 9); n++) list.push(n % 2 ? { when: day(4 + n * 9), who: PEOPLE[pick(id + n, 3)]!, field: 'Filter group', before: `${groupOf(row.region)} v${n}`, after: `${groupOf(row.region)} v${n + 1}`, source: 'Import' } : { when: day(4 + n * 9), who: PEOPLE[pick(id + n, 3)]!, field: 'Description', before: `Earlier wording ${n / 2 + 1}`, after: n + 2 >= 3 + pick(id, 9) ? row.description : `Earlier wording ${n / 2 + 2}`, source: 'Edited in the portal' })
  for (let s = 1; s <= row.stage; s++) list.push({ when: day(20 + s * 40), who: PEOPLE[pick(id + s, 3)]!, field: 'Stage', before: STAGES[s - 1]!, after: STAGES[s]!, source: 'Edited in the portal' })
  return list.sort((a, b) => b.when.localeCompare(a.when))
}
