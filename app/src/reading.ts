/* Reads an Excel (.xlsx, .xlsm) or CSV file into rows of text. It runs in a worker, and the file never leaves the computer.
   An Excel file is a ZIP of XML parts; the browser unpacks it, so no extra package is needed. Macros and formulas are never run:
   for a formula, the value Excel last saved is used. */
export interface Row { at: number; cells: string[] }
export interface Sheet { name: string; rows: Row[] }
/* A reason the user can act on. Anything else that goes wrong is reported as a damaged file. */
export class CannotRead extends Error {}

const MB = 1024 * 1024
export const LIMITS = { file: 25 * MB, unpacked: 300 * MB, rows: 50000, columns: 300 }

export async function read(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<Sheet[]> {
  if (!bytes.length) throw new CannotRead('This file is empty.')
  if (bytes.length > LIMITS.file) throw new CannotRead(`This file is larger than ${LIMITS.file / MB} MB.`)
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new CannotRead('This is an old .xls file, or it is protected with a password. Open it in Excel, remove any password, and save it as an Excel Workbook (.xlsx).')
  const sheets = bytes[0] === 0x50 && bytes[1] === 0x4b ? await workbook(bytes) : /\.csv$/i.test(name) ? [{ name: 'CSV', rows: csv(decode(bytes)) }] : undefined
  if (!sheets) throw new CannotRead('This is not an Excel or CSV file. Choose one that ends in .xlsx, .xlsm or .csv.')
  const used = sheets.map(s => ({ ...s, rows: s.rows.filter(r => r.cells.some(c => c.trim())) })).filter(s => s.rows.length)
  if (!used.length) throw new CannotRead('There is nothing in this file.')
  return used
}

/* ZIP. Every part carries a checksum. Without checking it, a damaged file could lose rows and still look right. */
const SUMS = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n })
async function unzip(bytes: Uint8Array<ArrayBuffer>) {
  const at = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), names = new TextDecoder(), parts = new Map<string, { how: number; from: number; size: number; sum: number }>()
  let end = bytes.length - 22
  while (end >= 0 && at.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('No ZIP directory')
  for (let n = at.getUint16(end + 10, true), p = at.getUint32(end + 16, true); n > 0; n--) {
    if (at.getUint32(p, true) !== 0x02014b50) throw new Error('Bad ZIP directory')
    const size = at.getUint32(p + 20, true), long = at.getUint16(p + 28, true)
    parts.set(names.decode(bytes.subarray(p + 46, p + 46 + long)).replace(/\\/g, '/').replace(/^\//, '').toLowerCase(), { how: at.getUint16(p + 10, true), from: at.getUint32(p + 42, true), size, sum: at.getUint32(p + 16, true) })
    p += 46 + long + at.getUint16(p + 30, true) + at.getUint16(p + 32, true)
  }
  let left = LIMITS.unpacked
  return async (name: string) => {
    const part = parts.get(name.toLowerCase())
    if (!part) return undefined
    const start = part.from + 30 + at.getUint16(part.from + 26, true) + at.getUint16(part.from + 28, true), packed = bytes.subarray(start, start + part.size)
    if (part.how !== 0 && part.how !== 8) throw new Error('Unknown ZIP method')
    const text = new TextDecoder(), stream = part.how ? new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw')) : new Blob([packed]).stream(), from = stream.getReader()
    const out: string[] = []
    let sum = 0xffffffff
    for (;;) {
      const { done, value } = await from.read()
      if (done) break
      /* A small file can unpack to an enormous one. */
      if ((left -= value.length) < 0) { await from.cancel(); throw new CannotRead('This file is too large to read once it is unpacked.') }
      for (let i = 0; i < value.length; i++) sum = SUMS[(sum ^ value[i]!) & 255]! ^ (sum >>> 8)
      out.push(text.decode(value, { stream: true }))
    }
    if ((sum ^ 0xffffffff) >>> 0 !== part.sum) throw new Error('Wrong checksum')
    return out.join('') + text.decode()
  }
}

/* XML: only the few tags a workbook needs. A tag may have a prefix, such as x:row. */
const plain = (text: string) => text.replace(/<!\[CDATA\[([^]*?)\]\]>|&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, raw, hex, dec, name) => raw ?? (name ? { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[name as 'amp']! : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)))).replace(/_x000D_/g, '').replace(/\r\n?/g, '\n')
const tags = (xml: string, name: string) => xml.matchAll(new RegExp(`<(?:\\w+:)?${name}(\\s[^>]*?)?(?:/>|>([^]*?)</(?:\\w+:)?${name}\\s*>)`, 'g'))
const has = (attributes: string | undefined, name: string) => { const found = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(attributes ?? ''); return found ? plain(found[1] ?? found[2]!) : undefined }
const words = (xml: string) => [...tags(xml.replace(/<(?:\w+:)?rPh\b[^]*?<\/(?:\w+:)?rPh>/g, ''), 't')].map(t => plain(t[2] ?? '')).join('')

async function workbook(bytes: Uint8Array<ArrayBuffer>): Promise<Sheet[]> {
  const part = await unzip(bytes), book = await part('xl/workbook.xml')
  if (!book) throw new CannotRead(await part('xl/workbook.bin') ? 'This is an Excel binary file (.xlsb). Save it in Excel as an Excel Workbook (.xlsx).' : 'This is a ZIP file, not an Excel workbook.')
  const targets = new Map([...tags(await part('xl/_rels/workbook.xml.rels') ?? '', 'Relationship')].map(r => [has(r[1], 'Id'), has(r[1], 'Target') ?? '']))
  const shared = [...tags(await part('xl/sharedStrings.xml') ?? '', 'si')].map(s => words(s[2] ?? '')), dated = dates(await part('xl/styles.xml') ?? ''), from1904 = /^(1|true)$/.test(has([...tags(book, 'workbookPr')][0]?.[1], 'date1904') ?? '')
  const sheets: Sheet[] = []
  for (const s of tags(book, 'sheet')) {
    /* Hidden sheets usually hold lists for Excel itself. */
    if (/hidden/i.test(has(s[1], 'state') ?? '')) continue
    const target = targets.get(has(s[1], '(?:\\w+:)?id')) ?? '', xml = await part(target.startsWith('/') ? target.slice(1) : `xl/${target}`)
    if (xml === undefined) throw new Error('A sheet is missing')
    if (/worksheets\//i.test(target)) sheets.push({ name: has(s[1], 'name') ?? 'Sheet', rows: cells(xml, shared, dated, from1904) })
  }
  return sheets
}
function cells(xml: string, shared: string[], dated: boolean[], from1904: boolean): Row[] {
  const rows: Row[] = []
  let at = 0
  for (const r of tags(xml, 'row')) {
    at = Number(has(r[1], 'r')) || at + 1
    const row: string[] = []
    let column = -1
    for (const c of tags(r[2] ?? '', 'c')) {
      const where = /^[A-Z]+/.exec(has(c[1], 'r') ?? '')?.[0]
      column = where ? [...where].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : column + 1
      if (column >= LIMITS.columns) continue
      const type = has(c[1], 't'), inside = c[2] ?? '', raw = plain([...tags(inside, 'v')][0]?.[2] ?? '')
      row[column] = type === 's' ? shared[Number(raw)] ?? '' : type === 'inlineStr' ? words(inside) : type === 'b' ? (raw === '1' ? 'Yes' : raw ? 'No' : '') : type === 'str' || type === 'e' || type === 'd' || !raw ? raw : dated[Number(has(c[1], 's') ?? 0)] ? day(Number(raw), from1904) : String(Number(Number(raw).toPrecision(15)))
    }
    if (row.length) rows.push({ at, cells: Array.from(row, c => c ?? '') })
    if (rows.length > LIMITS.rows) throw new CannotRead(`This file has more than ${LIMITS.rows.toLocaleString('en')} rows. Split it into smaller files.`)
  }
  return rows
}
/* Excel keeps a date as a number of days, and only the cell's style says that it is a date. */
function dates(styles: string): boolean[] {
  const own = new Map([...tags(styles, 'numFmt')].map(f => [Number(has(f[1], 'numFmtId')), /[dmyhs]/i.test((has(f[1], 'formatCode') ?? '').replace(/"[^"]*"|\\.|\[(?!h|m|s)[^\]]*\]|general/gi, ''))]))
  return [...tags([...tags(styles, 'cellXfs')][0]?.[2] ?? '', 'xf')].map(x => { const id = Number(has(x[1], 'numFmtId') ?? 0); return own.get(id) ?? ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) })
}
function day(days: number, from1904: boolean): string {
  const moment = new Date(Math.round(((from1904 ? days + 1462 : days < 60 ? days + 1 : days) - 25569) * 86400) * 1000)
  if (Number.isNaN(moment.getTime())) return String(days)
  const [date, time] = moment.toISOString().split('T') as [string, string]
  return days < 1 && !from1904 ? time.slice(0, 5) : days % 1 ? `${date} ${time.slice(0, 5)}` : date
}

/* CSV, as Excel saves it in any region: commas, semicolons or tabs. */
function decode(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes) } catch { return new TextDecoder('windows-1252').decode(bytes) }
}
function csv(text: string): Row[] {
  const first = text.split(/\r?\n/).find(l => l.trim()) ?? '', bare = first.replace(/"[^"]*"/g, ''), by = [',', ';', '\t'].reduce((a, b) => bare.split(b).length > bare.split(a).length ? b : a)
  const rows: Row[] = []
  let row: string[] = [], cell = '', quoted = false, line = 1, at = 1
  const next = () => { row.push(cell); cell = '' }, done = () => { next(); rows.push({ at, cells: row }); row = []; if (rows.length > LIMITS.rows) throw new CannotRead(`This file has more than ${LIMITS.rows.toLocaleString('en')} rows. Split it into smaller files.`) }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) { if (c !== '"') { cell += c; if (c === '\n') line++ } else if (text[i + 1] === '"') { cell += c; i++ } else quoted = false }
    else if (c === '"' && !cell) quoted = true
    else if (c === by) next()
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; done(); at = ++line }
    else cell += c
  }
  if (cell || row.length) done()
  return rows
}
