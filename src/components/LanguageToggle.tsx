import { useTranslation } from 'react-i18next'
import { CHINESE_READY, htmlLang, switchLanguage } from '../lib/language'
import { iconButton } from './buttonStyles'

// The CN / EN button next to the theme switch, in the bar on every page and at every width.
// Like the theme switch, it shows what you'll switch to (language.short), and its label says so in
// that language (language.switch), so someone who can't read the page can still find their way back.
export default function LanguageToggle({ world = false }: { world?: boolean }) {
  const { t, i18n } = useTranslation()
  const chinese = i18n.language === 'zh'
  // Hidden until v4 is finished, except to get back to English after ?lang=zh
  if (!CHINESE_READY && !chinese) return null
  const to = chinese ? 'en' : 'zh'
  const label = t('language.switch')

  return (
    <button
      type="button"
      onClick={() => switchLanguage(to)}
      aria-label={label}
      title={label}
      lang={htmlLang(to)}
      className={`${world ? 'world-chip-btn' : iconButton} text-[13px] font-semibold`}
    >
      {t('language.short')}
    </button>
  )
}
