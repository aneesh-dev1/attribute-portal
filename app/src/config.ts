/* Names the company can change. In phase 1 these come from the portal's configuration, not from code. */
import { reactive } from 'vue'
export interface Region { id: string; name: string; label: string; prefix: string; group: string }
export const REGIONS = reactive<Region[]>([
  { id: 'consumer', name: 'India Consumer', label: 'IND-CONS', prefix: 'C', group: 'Retail standard' },
  { id: 'commercial', name: 'India Commercial', label: 'IND-COMM', prefix: 'B', group: 'Business lending standard' },
  { id: 'mfi', name: 'India MFI', label: 'IND-MFI', prefix: 'M', group: 'Microfinance standard' }
])
/* A region group holds every region whose label begins the same way, so a new region joins it by its label. */
export const REGION_GROUPS = [{ id: 'india', name: 'All India', starts: 'IND-' }] as const
/* Renames regions that exist and adds those without an id. In the prototype this lasts until the page is reloaded. */
export function saveRegions(list: { id: string; name: string; label: string }[]) {
  for (const { id, name, label } of list) {
    const now = REGIONS.find(r => r.id === id)
    if (now) Object.assign(now, { name, label }); else REGIONS.push({ id: label.toLowerCase(), name, label, prefix: [...label.split('-').at(-1)!, ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c => !REGIONS.some(r => r.prefix === c)) ?? 'X', group: 'None yet' })
  }
}
/* Viewset: which records the attribute reads, Trade or Inquiry. Category: a simple attribute stands alone,
   a complex attribute combines two or more others with a calculation. */
export const VIEWSETS = ['Trade', 'Inquiry'] as const
export const CATEGORIES = ['Simple', 'Complex'] as const
export const STAGES = ['Development', 'QA', 'UAT', 'Production'] as const
export const TARGETS = [{ label: 'Practice designer (QA)', value: 'practice-qa' }, { label: 'Practice designer (UAT)', value: 'practice-uat' }]
export const regionName = (id: string) => REGIONS.find(r => r.id === id)?.name ?? id
export const regionLabel = (id: string) => REGIONS.find(r => r.id === id)?.label ?? id
