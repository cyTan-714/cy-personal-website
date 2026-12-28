import i18n from '../i18n'
import en from '../locales/en.json'
import { builtInName } from './builtInNames'
import { formatKg, type SessionMatch } from './tracker'

// What the API accepts
export const SEARCH_MAX = 60
const NAMES_MAX = 100

// "  bench   bangsar " as its words. \s also matches the wide space of Chinese keyboards.
export const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean)

// The built-in exercises are stored in English, so in another language the site looks up which ones you mean:
// the names whose translation has every word you typed.
export function storedNames(text: string): string[] {
  const words = wordsOf(text.toLowerCase())
  if (i18n.language.startsWith('en') || words.length === 0) return []
  return Object.values(en.exerciseNames)
    .filter((name) => {
      const shown = builtInName(name).toLowerCase()
      return words.every((word) => shown.includes(word))
    })
    .slice(0, NAMES_MAX)
}

// The line that says why a session was found: "Bench press 82.5 kg × 5", a place, or a piece of a note
export function matchLine({ kind, text, weightKg, reps }: SessionMatch) {
  if (kind !== 'exercise') return text
  const name = builtInName(text)
  if (!reps) return name
  return weightKg ? `${name} ${i18n.t('tracker.log.setText', { weight: formatKg(weightKg), reps })}` : `${name} × ${reps}`
}

// A text cut at the words you searched for, to mark them. Every second piece is one: "Incline ", "bench", " press".
export function cutAtWords(text: string, words: string[]) {
  if (words.length === 0) return [text]
  // the longest first, so "benches" isn't cut short by "bench". A typed . or ( means itself.
  const found = [...words].sort((a, b) => b.length - a.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return text.split(new RegExp(`(${found.join('|')})`, 'giu'))
}

// ----- Months, as "2026-12" -----

export const isMonth = (value: string | null): value is string => /^20\d\d-(0[1-9]|1[0-2])$/.test(value ?? '')

export const monthOf = (year: number, index: number) => `${year}-${String(index + 1).padStart(2, '0')}`

// The first moment of the month after it, where you are: everything before that is in the month or older
export function endOfMonth(month: string) {
  const [year, number] = month.split('-').map(Number)
  return new Date(year, number, 1).toISOString()
}

// "December 2026", or only "Dec"
export function monthName(month: string, options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' }) {
  const [year, number] = month.split('-').map(Number)
  return new Intl.DateTimeFormat(i18n.language, options).format(new Date(year, number - 1, 1))
}
