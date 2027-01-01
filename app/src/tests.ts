/* Practice tests and runs, kept until the page is reloaded. */
import { reactive } from 'vue'
import { detailsOf } from './sample'

export interface TestRow { inputs: string; expected: string }
export interface Test { id: number; name: string; mode: 'Form' | 'Code'; className: string; rows: TestRow[]; last: '' | 'Passed' | 'Failed'; code: string }
const kept = reactive(new Map<number, Test[]>())
let next = 1
export const templateOf = (id: number, months?: string) => { const d = detailsOf(id)!; return { class: d.className, months: Number(months ?? d.params[0]![1]), source: d.params[1]![1], filters: d.defining.map(f => f.split(' is ')[1]), group: d.group } }
export const codeFor = (t: Test) => `@Test\nvoid ${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}() {\n  designer.open();\n  designer.chooseClass("${t.className}");\n${t.rows.map(r => `  designer.enter("${r.inputs}");\n  designer.checkTemplate(${JSON.stringify(r.expected)});`).join('\n')}\n}`
export function testsFor(id: number) {
  if (!kept.has(id)) {
    const right = JSON.stringify(templateOf(id)), className = templateOf(id).class, make = (name: string, rows: TestRow[], mode: Test['mode'] = 'Form'): Test => { const t: Test = { id: next++, name, mode, className, rows, last: '', code: '' }; t.code = codeFor(t); return t }
    kept.set(id, [
      make('Template has the right class and months', [{ inputs: `months ${templateOf(id).months}`, expected: right }]),
      make('Template keeps the region filter group', [{ inputs: 'months 12', expected: JSON.stringify(templateOf(id, '12')) }, { inputs: 'months 24', expected: JSON.stringify({ ...templateOf(id, '24'), group: 'Old group name' }) }]),
      make('Template opens again after saving', [{ inputs: `months ${templateOf(id).months}`, expected: right }], 'Code')
    ])
  }
  return kept.get(id)!
}
export const addTest = (id: number, t: Omit<Test, 'id' | 'last' | 'code'>) => { const made: Test = { ...t, id: next++, last: '', code: '' }; made.code = codeFor(made); testsFor(id).push(made) }

/* Field by field, so the order of keys and the spacing do not matter. */
export function compare(expected: string, actual: Record<string, unknown>) {
  const want = JSON.parse(expected) as Record<string, unknown>, text = (v: unknown) => v === undefined ? 'missing' : typeof v === 'string' ? v : JSON.stringify(v)
  return [...new Set([...Object.keys(want), ...Object.keys(actual)])].map(field => ({ field, expected: text(want[field]), actual: text(actual[field]), same: JSON.stringify(want[field]) === JSON.stringify(actual[field]) }))
}
