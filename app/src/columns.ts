/* Columns that users add to the table. The prototype keeps them only until the page is reloaded. */
import { ref } from 'vue'
export const KINDS = ['Text', 'Number', 'Date', 'Choice', 'Tick box'] as const
export interface Column { id: string; name: string; kind: (typeof KINDS)[number]; choices: string[] }
export const extra = ref<Column[]>([])
const cells = new Map<string, Map<number, string>>(), edits = ref(0)
let next = 1
export const valueOf = (column: string, id: number) => { void edits.value; return cells.get(column)?.get(id) ?? '' }
export function setValue(column: string, id: number, value: string) { const all = cells.get(column) ?? new Map<number, string>(); if (value) all.set(id, value); else all.delete(id); cells.set(column, all); edits.value++ }
export function addColumn(column: Omit<Column, 'id'>) { const id = `x${next++}`; extra.value.push({ ...column, id }); return id }
/* Values stay in memory, so that Undo brings the column back whole. */
export function removeColumn(column: Column) { const at = extra.value.findIndex(c => c.id === column.id), [old] = extra.value.splice(at, 1); return () => { extra.value.splice(at, 0, old!) } }
