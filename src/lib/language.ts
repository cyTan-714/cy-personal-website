import i18n from 'i18next'

// The site's languages: English, and Chinese (Simplified, v4)
export const LANGUAGES = ['en', 'zh'] as const
export type Language = (typeof LANGUAGES)[number]

// Each language's name in itself, for the choice in Settings. Not translated on purpose: someone
// who can't read the current language still finds their own.
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', zh: '中文' }

// True since Part 77, when every screen was translated and checked: a Chinese browser opens the site
// in Chinese, and the CN / EN button shows. Set it to false to hide Chinese again (a Chinese browser
// then gets English and the button hides, but ?lang=zh still opens the site in Chinese for checking).
export const CHINESE_READY = true

// localStorage key for a language someone chose (the button, Settings or ?lang=)
const STORAGE_KEY = 'language'

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value)
}

function readSaved(): Language | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return isLanguage(saved) ? saved : null
  } catch {
    return null // storage blocked, as in some private windows
  }
}

function save(language: Language) {
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // The switch still works; it just isn't remembered next time
  }
}

// The language a visit starts in, worked out once before the first render (i18n.ts):
// 1. ?lang=en or ?lang=zh in the address. It's saved, then taken out of the address, so a later
//    switch isn't undone by a reload. That's what makes a link like tancheeyang.com/?lang=zh work.
// 2. A language chosen earlier on this device.
// 3. The browser's first language, once Chinese is ready (zh, zh-CN, zh-TW, zh-Hans... all count).
// 4. English.
// Only a choice is saved, never the browser's language, so changing the browser later still counts.
export function startLanguage(): Language {
  try {
    const url = new URL(window.location.href)
    const asked = url.searchParams.get('lang')
    if (isLanguage(asked)) {
      save(asked)
      url.searchParams.delete('lang')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
      return asked
    }
  } catch {
    // No address to read (not in a browser): carry on with the saved choice
  }
  const saved = readSaved()
  if (saved) return saved
  if (CHINESE_READY && typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh')) return 'zh'
  return 'en'
}

// What <html lang> and lang="" say for a language. zh-Hans tells browsers and screen readers it's
// Simplified Chinese, so they pick Simplified glyphs and a Mandarin voice.
export function htmlLang(language: string) {
  return language === 'zh' ? 'zh-Hans' : 'en'
}

// Whether someone chose a language on this device (the button, Settings or ?lang=)
export const hasChosenLanguage = () => readSaved() !== null

// Switches the whole site and remembers the choice on this device. i18n.ts keeps <html lang> in step.
export function switchLanguage(language: Language) {
  save(language)
  void i18n.changeLanguage(language)
}
