import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { useAuth } from '../auth/authContext'
import { useContent } from '../content'
import { siteLinks } from '../lib/siteLinks'
import { isFocusPath, isTrackerPath } from '../lib/trackerRoutes'
import LanguageToggle from './LanguageToggle'
import ThemeToggle from './ThemeToggle'

// Shown only while signed in. There's no "Sign in" here on purpose, so sign-up stays low-key:
// visitors find the way in on the public tracker page (JoinTile), and members can bookmark /sign-in.
const dashboardLink = { to: '/dashboard', label: 'nav.dashboard' } as const

// CY's World (Part 111) lists Home first, like the rest of the site's own pages
const homeLink = { to: '/', label: 'nav.home' } as const

// Pages that belong to a menu link without sitting under its path: a place's page is part of the
// tracker (its breadcrumb starts with Tracker), so the Tracker link stays lit there too
const sections: Partial<Record<string, string>> = { '/tracker': '/places/' }

function inSection(to: string, pathname: string) {
  const prefix = sections[to]
  return prefix !== undefined && pathname.startsWith(prefix)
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
  const { auth } = useAuth()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  // The Dashboard link joins the menu once you're signed in, and stays while the app was opened offline
  // (a member's device, the site just can't ask yet)
  const navLinks = auth.status === 'signedIn' || auth.status === 'offline' ? [...siteLinks, dashboardLink] : siteLinks
  // On phones, the tracker's pages have their own tabs at the bottom, so the bar keeps just your name
  // and the theme switch (More links to the site's pages). The screens you log a session on hide it.
  const tracker = isTrackerPath(pathname)
  const focus = isFocusPath(pathname)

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

  const links = [homeLink, ...navLinks]
  // end on Home: '/' would otherwise count as the start of every page
  const isOn = (to: string, isActive: boolean) => isActive || inSection(to, pathname)

  // One bar for the whole site (CY's World, Part 111), so walking from the public pages into the tracker
  // doesn't feel like changing site (Part 120). Only the tracker on a phone has its own, slimmer one.
  return (
    <>
      {tracker && <TrackerPhoneBar name={profile.name} focus={focus} />}
      <header className={`world-header sticky top-0 z-40 ${tracker ? 'world-colours max-sm:hidden' : ''}`}>
        <nav className="mx-auto flex max-w-[82rem] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:py-4">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5">
            <span className="world-badge" aria-hidden="true">
              {profile.initials}
            </span>
            <span className="font-world text-base font-extrabold tracking-tight whitespace-nowrap text-[var(--w-ink)] sm:text-[1.375rem]">
              {profile.name}
            </span>
          </Link>

          {/* The links float in a pill from 1024px; below that the menu button opens them */}
          <ul className="world-pill hidden lg:flex">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => `world-link ${isOn(link.to, isActive) ? 'world-link-on' : ''}`}
                >
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="relative flex items-center gap-2">
            {/* A page's own buttons (BarTools). They hang outside the row, so the links don't move for them. */}
            <div id="bar-tools" className="absolute right-full mr-2 hidden gap-2 xl:flex" />
            <LanguageToggle world />
            <ThemeToggle world />
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              className="world-chip-btn lg:hidden"
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </nav>

        {menuOpen && (
          <ul id="mobile-menu" className="world-menu space-y-0.5 lg:hidden">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  onClick={closeMenu}
                  className={({ isActive }) => `world-menu-link ${isOn(link.to, isActive) ? 'world-menu-on' : ''}`}
                >
                  {t(link.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </header>
    </>
  )
}

// The tracker's bar on phones: just your name and the switches, because its tabs are at the bottom of the
// screen. sticky keeps it at the top while you scroll, and the see-through background with a blur gives
// the "frosted glass" look. The screens you log a session on (focus) have no bar at all.
function TrackerPhoneBar({ name, focus }: { name: string; focus: boolean }) {
  return (
    <header
      className={`sticky top-0 z-40 border-b border-slate-200/70 bg-slate-50/75 backdrop-blur-md sm:hidden dark:border-slate-800/70 dark:bg-slate-950/75 ${focus ? 'max-sm:hidden' : ''}`}
    >
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
        <Link to="/" className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          {name}
        </Link>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
