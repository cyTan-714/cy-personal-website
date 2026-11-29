import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import { useContent } from '../content'
import ThemeToggle from './ThemeToggle'
import { iconButton } from './buttonStyles'

// `label` is a translation key from src/locales/en.json
const links = [
  { to: '/about', label: 'nav.about' },
  { to: '/projects', label: 'nav.projects' },
  { to: '/resume', label: 'nav.resume' },
  { to: '/contact', label: 'nav.contact' },
] as const

// NavLink tells us whether its page is the one being shown (isActive),
// so the current page's link can look different
function desktopLinkClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'font-medium text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
}

function mobileLinkClass({ isActive }: { isActive: boolean }) {
  return isActive
    ? 'block rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-2 font-medium text-slate-900 dark:text-white'
    : 'block rounded-lg px-3 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
}

function MenuIcon() {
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
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

function CloseIcon() {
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
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export default function Navbar() {
  const { t } = useTranslation()
  const { profile } = useContent()
  const [menuOpen, setMenuOpen] = useState(false)

  // While the phone menu is open, pressing Escape closes it. The cleanup
  // removes the key listener again as soon as the menu closes.
  useEffect(() => {
    if (!menuOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="border-b border-slate-200 dark:border-slate-800">
      <nav className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
        <Link to="/" onClick={closeMenu} className="text-lg font-semibold text-slate-900 dark:text-white">
          {profile.name}
        </Link>

        <div className="flex items-center gap-1 sm:gap-6">
          {/* hidden + sm:flex: hidden on phones, a row of links from 640px wide */}
          <ul className="hidden gap-6 text-sm sm:flex">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={desktopLinkClass}>
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
          </ul>

          <ThemeToggle />

          {/* Phones only. (open) => !open flips the previous value. */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className={`${iconButton} sm:hidden`}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <ul id="mobile-menu" className="space-y-1 border-t border-slate-200 dark:border-slate-800 px-4 py-3 sm:hidden">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} onClick={closeMenu} className={mobileLinkClass}>
                {t(link.label)}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </header>
  )
}
