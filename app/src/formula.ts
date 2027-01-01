/* Finds a formula inside a description and, when it is certain of the structure, splits it into rules.
   It never works a formula out, and never guesses: anything unusual gives no rules, and is shown as it was written. */
export interface Rule { when: string[]; then: string }
export interface Formula { meaning: string; written: string; names: string[]; rules: Rule[] }

/* An attribute's name: capitals and at least one digit, such as AT01S. */
export const NAME = /\b(?=[A-Z0-9_]*\d)[A-Z][A-Z0-9_]{3,}\b/g, ONE = NAME.source
const LABEL = /\b(?:formula|calculation|logic)\s*[:=]\s*/i
const IF = /\bif\b(?=[^]*(?:\bthen\b|\breturn\b|\belse\b|\botherwise\b|:|=>))|\bIF\s*\(/i
const SUM = new RegExp(`\\(*\\s*${ONE}\\s*(?:[-+*/÷×−]\\s*\\(*\\s*(?:${ONE}|\\d))`)

const seen = new Map<string, Formula | undefined>()
export function readFormula(text: string): Formula | undefined {
  if (!seen.has(text)) { if (seen.size > 20000) seen.clear(); seen.set(text, read(text)) }
  return seen.get(text)
}
function read(text: string): Formula | undefined {
  const label = LABEL.exec(text), start = label ?? [IF, SUM].map(p => p.exec(text)).filter(m => !!m).sort((a, b) => a.index - b.index)[0]
  if (!start) return
  const written = text.slice(start.index + (label ? label[0].length : 0)).trim(), names = [...new Set(written.match(NAME) ?? [])]
  if (!names.length) return
  const numbered = (t: string) => t.replace(NAME, n => `{${names.indexOf(n)}}`)
  const rules = /\{\d+\}/.test(written) ? undefined : split(written.replace(/\s+/g, ' ').replace(/[.;]$/, ''))
  return { meaning: text.slice(0, start.index).replace(/[\s:=,-]+$/, '').trim(), written, names, rules: rules?.map(r => ({ when: r.when.map(numbered), then: numbered(r.then) })) ?? [] }
}

function split(text: string): Rule[] | undefined {
  if (/^IF\s*\(/i.test(text) && closes(text)) return excel(text)
  if (!/^if\b/i.test(text)) { const then = value(text); return then === undefined ? undefined : [{ when: [], then }] }
  /* if … then … else if … then … else … */
  const bits = text.split(/[,;.]?\s*\b(else\s*if|elif|otherwise,? if|or if|else|otherwise|if)\b[:,]?\s*/i).slice(1), rules: Rule[] = []
  for (let i = 0; i < bits.length; i += 2) {
    const word = bits[i]!.toLowerCase(), rest = bits[i + 1]!, last = /^(else|otherwise)$/.test(word)
    if ((i === 0) !== (word === 'if') || (last && i + 2 < bits.length)) return
    if (last) { const then = value(rest.replace(/^(then|return)\s+/i, '')); if (then === undefined) return; rules.push({ when: [], then }); continue }
    const parts = rest.split(/,?\s*(?:\bthen\b(?:\s+return\b)?|\breturn\b|=>|:)\s*/i)
    if (parts.length !== 2) return
    const when = lines(parts[0]!), then = value(parts[1]!)
    if (!when || then === undefined) return
    rules.push({ when, then })
  }
  return rules
}
/* IF(condition, value, otherwise), where "otherwise" may be another IF. */
function excel(text: string): Rule[] | undefined {
  const args = list(text.slice(text.indexOf('(') + 1, -1))
  if (args.length < 2 || args.length > 3) return
  const when = lines(args[0]!), then = value(args[1]!)
  if (!when || then === undefined) return
  const rules = [{ when, then }]
  if (args.length === 2) return rules
  if (/^IF\s*\(/i.test(args[2]!)) { const more = closes(args[2]!) ? excel(args[2]!) : undefined; return more && [...rules, ...more] }
  const other = value(args[2]!)
  return other === undefined ? undefined : [...rules, { when: [], then: other }]
}
/* One line for each part of a condition. "and" mixed with "or" depends on brackets, so it is left as written. */
function lines(text: string): string[] | undefined {
  const call = /^(AND|OR)\s*\(/i.exec(text)
  if (call && closes(text)) { const args = list(text.slice(call[0].length, -1)); return args.some(a => !a || /\b(and|or|if)\b/i.test(a)) ? undefined : args.map((a, i) => i ? `${call[1]!.toLowerCase()} ${a}` : a) }
  const bits = text.trim().split(/\s+(and|or)\s+/i), words = new Set(bits.filter((_, i) => i % 2).map(w => w.toLowerCase()))
  if (!text.trim() || words.size > 1 || /\b(if|and|or)\s*\(/i.test(text) || bits.some((b, i) => i % 2 === 0 && !balanced(b))) return
  return bits.filter((_, i) => i % 2 === 0).map((b, i) => i ? `${[...words][0]} ${b}` : b)
}
function value(text: string): string | undefined {
  const t = text.trim().replace(/^"([^"]*)"$|^'([^']*)'$/, '$1$2')
  return !t || !balanced(t) || /\b(if|then|else|otherwise)\b|[.;]\s|[,;:=<>]/i.test(t) ? undefined : t
}
function balanced(text: string) { let deep = 0; for (const c of text) { if (c === '(') deep++; else if (c === ')' && --deep < 0) return false } return !deep }
/* Whether the first bracket closes at the very end. */
function closes(text: string) { let deep = 0; for (let i = 0; i < text.length; i++) { if (text[i] === '(') deep++; else if (text[i] === ')' && !--deep) return i === text.length - 1 } return false }
function list(text: string) { const out = ['']; let deep = 0, quoted = false; for (const c of text) { if (c === '"') quoted = !quoted; if (!quoted) { if (c === '(') deep++; if (c === ')') deep-- } if (c === ',' && !deep && !quoted) out.push(''); else out[out.length - 1] += c } return out.map(t => t.trim()) }
