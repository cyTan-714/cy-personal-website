import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { htmlLang, startLanguage } from './lib/language'
import en from './locales/en.json'
import zh from './locales/zh.json'

// Short interface text (menu labels, buttons, headings) lives in
// src/locales/<language>.json. en.json has every text; zh.json has the
// Chinese ones done so far, and any it doesn't have yet show in English
// (fallbackLng). `node scripts/check-zh.mjs` lists the ones still missing.
i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    zh: { translation: zh },
  },
  lng: startLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false, // React already protects against injected HTML
  },
})

// <html lang> tells the browser which language the page is in: screen readers pick the right
// voice, and the browser picks Chinese glyphs and stops offering to translate the page
document.documentElement.lang = htmlLang(i18n.language)
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = htmlLang(language)
})

// Tells TypeScript which keys exist, so a typo like t('nav.abuot')
// shows up as an error instead of silently printing the key.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof en }
  }
}

export default i18n
