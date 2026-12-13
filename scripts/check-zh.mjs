// Lists the interface texts still missing from src/locales/zh.json, section by section, and checks
// the Chinese ones done so far: every {{value}} the English text uses must be in the Chinese one too,
// and zh.json mustn't have keys en.json doesn't (a typo, or a text that was removed).
//
//   node scripts/check-zh.mjs           how far zh.json is, per section
//   node scripts/check-zh.mjs tracker   also list every missing key under "tracker"
//   node scripts/check-zh.mjs --strict  fail (exit 1) if anything is missing, for when v4 is done
//
// Plurals: English has _one and _other, Chinese only _other (Chinese nouns don't change with the
// number), so both count as the same text.
import { readFileSync } from 'node:fs'

const read = (name) => JSON.parse(readFileSync(new URL(`../src/locales/${name}.json`, import.meta.url), 'utf8'))
const PLURAL = /_(zero|one|two|few|many|other)$/

// { "a": { "b_one": "x", "b_other": "y" } } becomes Map { "a.b" => ["x", "y"] }
function flatten(object, prefix = '', texts = new Map()) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') flatten(value, path, texts)
    else {
      const base = path.replace(PLURAL, '')
      texts.set(base, [...(texts.get(base) ?? []), String(value)])
    }
  }
  return texts
}

// The {{values}} a text fills in, apart from count (Chinese often writes the number some other way)
const values = (texts) => new Set(texts.flatMap((text) => [...text.matchAll(/\{\{\s*(\w+)/g)].map((m) => m[1])).filter((name) => name !== 'count'))

const en = flatten(read('en'))
const zh = flatten(read('zh'))
const args = process.argv.slice(2)
const strict = args.includes('--strict')
const listSections = args.filter((arg) => !arg.startsWith('--'))

const missing = [...en.keys()].filter((key) => !zh.has(key))
const extra = [...zh.keys()].filter((key) => !en.has(key))
const wrongValues = [...zh.keys()].filter((key) => en.has(key) && [...values(en.get(key))].some((name) => !values(zh.get(key)).has(name)))

const done = en.size - missing.length
console.log(`zh.json has ${done} of ${en.size} texts (${Math.floor((done / en.size) * 100)}%).`)
const sections = new Map()
for (const key of en.keys()) {
  const section = key.split('.')[0]
  const counts = sections.get(section) ?? { all: 0, missing: 0 }
  counts.all += 1
  if (!zh.has(key)) counts.missing += 1
  sections.set(section, counts)
}
for (const [section, counts] of sections) {
  const mark = counts.missing === 0 ? 'done' : `${counts.missing} missing`
  console.log(`  ${section.padEnd(14)} ${String(counts.all - counts.missing).padStart(4)} / ${String(counts.all).padEnd(5)} ${mark}`)
}
for (const section of listSections) {
  console.log(`\nMissing under ${section}:`)
  for (const key of missing.filter((k) => k === section || k.startsWith(`${section}.`))) console.log(`  ${key}`)
}
if (extra.length) console.log(`\nIn zh.json but not en.json (remove or rename):\n  ${extra.join('\n  ')}`)
if (wrongValues.length) console.log(`\nChinese text missing a {{value}} the English one uses:\n  ${wrongValues.join('\n  ')}`)

if (extra.length || wrongValues.length || (strict && missing.length)) process.exit(1)
