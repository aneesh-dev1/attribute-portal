import { reactive } from 'vue'
export interface Run { id: number; scope: string; target: string; who: string; when: string; took: string; total: number; passed: number; failed: number; skipped: number; done: number; busy: boolean; failures: { attribute: string; why: string }[] }
const made = (id: number, scope: string, when: string, who: string, total: number, failures: Run['failures'], skipped = 0): Run => ({ id, scope, target: 'Practice designer (QA)', who, when, took: `${Math.round(total * 0.9)} seconds`, total, failed: failures.length, skipped, passed: total - failures.length - skipped, done: total, busy: false, failures })
export const runs = reactive<Run[]>([
  made(4, 'India MFI', 'Today, 10:42', 'Meera (sample)', 48, [{ attribute: 'MALNT24S', why: 'The filter group has its old name' }, { attribute: 'MGLOP06S', why: 'Months is 12, expected 6' }]),
  made(3, 'India Consumer', 'Yesterday, 16:05', 'Ravi (sample)', 64, []),
  made(2, 'All India', '29 Dec, 11:20', 'Asha (sample)', 150, [{ attribute: 'BBANT12S', why: 'The loan type filter is missing' }], 20),
  made(1, 'India Commercial', '28 Dec, 09:15', 'Meera (sample)', 38, [])
])
