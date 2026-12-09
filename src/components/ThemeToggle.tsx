import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { setThemeColor } from '../lib/themeColor'
import { iconButton } from './buttonStyles'

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-5"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.28 5.28l1.77 1.77M16.95 16.95l1.77 1.77M5.28 18.72l1.77-1.77M16.95 7.05l1.77-1.77" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M11.23 3.54A8.5 8.5 0 1 0 20.34 13.65A7 7 0 0 1 11.23 3.54Z" />
    </svg>
  )
}

// Switches between light and dark mode. The choice is saved in localStorage, and on the
// next visit the small script in index.html applies it before the page is drawn.
export default function ThemeToggle() {
  const { t } = useTranslation()
  // A function passed to useState only runs on the first render.
  // It starts from whatever the index.html script already decided.
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))

  function toggleTheme() {
    const next = !isDark
    document.documentElement.classList.toggle('dark', next)
    setThemeColor(next)
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Storage can be blocked (some private windows do this). The theme still
      // switches; it just won't be remembered next time.
    }
    setIsDark(next)
  }

  const label = isDark ? t('theme.toLight') : t('theme.toDark')

  return (
    <button type="button" onClick={toggleTheme} aria-label={label} title={label} className={iconButton}>
      {/* The icon shows what you'll switch to */}
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}
