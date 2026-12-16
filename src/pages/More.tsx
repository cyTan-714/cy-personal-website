import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../auth/authContext'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import MemberAvatar from '../components/publicTracker/MemberAvatar'
import AvatarSheet from '../components/tracker/AvatarSheet'
import InstallSheet from '../components/tracker/InstallSheet'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiFetch } from '../lib/api'
import { phonePlatform } from '../lib/install'
import { isInstalledApp } from '../lib/installedApp'
import { siteLinks } from '../lib/siteLinks'

type Row = {
  to?: string // a page, or
  onClick?: () => void // something on this page, like a sheet
  title: string
  text: string
  icon: ReactNode
  badge?: string // a small label after the title, like "2 waiting"
  badgeAccent?: boolean // the badge in the accent colour, for something that needs you
}

const sectionHeading = 'mb-1.5 font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400'

function Icon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  )
}

// One white card of links, each a row with an icon, a title, a line about it and an arrow
function LinkList({ rows }: { rows: Row[] }) {
  return (
    <ul className="desk-slab divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
      {rows.map((row) => (
        <li key={row.to ?? row.title}>
          <RowLink row={row} />
        </li>
      ))}
    </ul>
  )
}

// One row: a link to a page, or a button for something on this one (Install the app)
function RowLink({ row }: { row: Row }) {
  const className = 'group flex min-h-15 w-full items-center gap-3 py-2 text-left text-slate-900 dark:text-white'
  const content = (
    <>
      {row.icon}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 font-medium group-hover:text-accent-700 dark:group-hover:text-accent-400">
          {row.title}
          {row.badge && (
            <span
              className={`rounded-full px-2 text-[11px] font-semibold ${
                row.badgeAccent
                  ? 'bg-accent-100 text-accent-800 dark:bg-accent-400/15 dark:text-accent-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {row.badge}
            </span>
          )}
        </span>
        <span className="block text-[13px] text-slate-500 dark:text-slate-400">{row.text}</span>
      </span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400 dark:text-slate-500">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </>
  )
  if (row.onClick) {
    return (
      <button type="button" onClick={row.onClick} className={className}>
        {content}
      </button>
    )
  }
  return (
    <Link to={row.to ?? '/dashboard'} className={className}>
      {content}
    </Link>
  )
}

// The More tab: the tracker pages that don't need a tab of their own, your public page and the owner's
// tools (for the site's owner), your account with Sign out, and the website's other pages (on phones
// the tracker shows no menu, so they're here instead).
export default function More() {
  const { t } = useTranslation()
  const { auth, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [choosingAvatar, setChoosingAvatar] = useState(false)
  const [installing, setInstalling] = useState(false)
  // Install the app shows on an iPhone or Android phone, until the site runs as the installed app. Only
  // approved members get this far (RequireAuth), so nobody else is offered it.
  const platform = phonePlatform()
  const offerInstall = platform !== null && !isInstalledApp()
  // How many sign-ups wait for the owner, for the badge on Members. Only the owner asks.
  const [waiting, setWaiting] = useState(0)
  usePageMeta({ title: t('tracker.more.title') })

  const isOwner = auth.status === 'signedIn' && auth.user.isOwner
  useEffect(() => {
    if (!isOwner) return
    let cancelled = false
    apiFetch<{ count: number }>('/api/members/waiting-count')
      .then((result) => {
        if (!cancelled) setWaiting(result.count)
      })
      // No badge is better than an error on the More page: the Members page says what went wrong
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isOwner])

  // RequireAuth already checked this; after this line TypeScript knows auth.user exists
  if (auth.status !== 'signedIn') return null
  const { user } = auth
  const name = user.displayName ?? user.email.split('@')[0]

  async function handleSignOut() {
    setError(null)
    setSigningOut(true)
    try {
      await signOut() // when it works, the site reloads on the homepage
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSigningOut(false)
    }
  }

  const training: Row[] = [
    {
      to: '/dashboard/workouts',
      title: t('tracker.more.workouts'),
      text: t('tracker.more.workoutsText'),
      icon: (
        <Icon>
          <rect width="8" height="4" x="8" y="2" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="M12 11h4" />
          <path d="M12 16h4" />
          <path d="M8 11h.01" />
          <path d="M8 16h.01" />
        </Icon>
      ),
    },
    {
      to: '/dashboard/places',
      title: t('tracker.more.places'),
      text: t('tracker.more.placesText'),
      icon: (
        <Icon>
          <path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0" />
          <circle cx="12" cy="10" r="3" />
        </Icon>
      ),
    },
    {
      to: '/dashboard/weight/goal',
      title: t('tracker.more.goal'),
      text: t('tracker.more.goalText'),
      icon: (
        <Icon>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </Icon>
      ),
    },
    {
      to: '/dashboard/settings',
      title: t('tracker.more.settings'),
      text: t('tracker.more.settingsText'),
      icon: (
        <Icon>
          <path d="M20 7h-9" />
          <path d="M14 17H5" />
          <circle cx="17" cy="17" r="3" />
          <circle cx="7" cy="7" r="3" />
        </Icon>
      ),
    },
    {
      // Home opens the first-time tour when it sees ?tour=1, for anyone, however long they've been here
      to: '/dashboard?tour=1',
      title: t('tracker.more.tour'),
      text: t('tracker.more.tourText'),
      icon: (
        <Icon>
          <circle cx="12" cy="12" r="10" />
          <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z" />
        </Icon>
      ),
    },
    ...(offerInstall
      ? [
          {
            onClick: () => setInstalling(true),
            title: t('tracker.more.install'),
            text: t('tracker.more.installText'),
            icon: (
              <Icon>
                <rect width="12" height="20" x="6" y="2" rx="2" />
                <path d="M12 6v7" />
                <path d="m9 10 3 3 3-3" />
                <path d="M11 18h2" />
              </Icon>
            ),
          },
        ]
      : []),
  ]

  // The Community: everyone's shared sessions, then your own page. The public tracker page shows the
  // site owner's training; a member who chose a handle has their own page at /u/handle. Without a
  // handle there's no page, so only the feed shows.
  const globe = (
    <Icon>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </Icon>
  )
  const memberPage: Row[] = user.handle
    ? [{ to: `/u/${user.handle}`, title: t('tracker.more.memberPage'), text: t('tracker.more.memberPageText', { handle: user.handle }), icon: globe }]
    : []
  const yourPage: Row[] = user.isOwner
    ? [
        {
          to: '/tracker',
          title: t('tracker.more.publicPage'),
          text: t('tracker.more.publicPageText'),
          icon: globe,
        },
      ]
    : memberPage
  const community: Row[] = [
    {
      to: '/dashboard/feed',
      title: t('tracker.more.feed'),
      text: t('tracker.more.communityText'),
      icon: (
        <Icon>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </Icon>
      ),
    },
    ...yourPage,
  ]

  // What only the site's owner can do: read the visitor stats and let new members in
  const ownerTools: Row[] = user.isOwner
    ? [
        {
          to: '/dashboard/members',
          title: t('accounts.members.title'),
          text: t('tracker.more.membersText'),
          badge: waiting > 0 ? t('tracker.more.waitingBadge', { count: waiting }) : undefined,
          badgeAccent: true,
          icon: (
            <Icon>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </Icon>
          ),
        },
        {
          to: '/dashboard/stats',
          title: t('stats.title'),
          text: t('tracker.more.statsText'),
          icon: (
            <Icon>
              <path d="M3 3v16a2 2 0 0 0 2 2h16" />
              <path d="M18 17V9" />
              <path d="M13 17V5" />
              <path d="M8 17v-3" />
            </Icon>
          ),
        },
      ]
    : []

  return (
    <div className="max-w-2xl space-y-8">
      <meta name="robots" content="noindex" />
      <h1 className="text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">
        {t('tracker.more.title')}
      </h1>

      <section aria-labelledby="more-training">
        <h2 id="more-training" className={sectionHeading}>
          {t('tracker.more.training')}
        </h2>
        <LinkList rows={training} />
      </section>

      <section aria-labelledby="more-community">
        <h2 id="more-community" className={sectionHeading}>
          {t('community.title')}
        </h2>
        <LinkList rows={community} />
      </section>

      {ownerTools.length > 0 && (
        <section aria-labelledby="more-owner">
          <h2 id="more-owner" className={sectionHeading}>
            {t('tracker.more.ownerTools')}
          </h2>
          <LinkList rows={ownerTools} />
        </section>
      )}

      <section aria-labelledby="more-account" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 id="more-account" className={sectionHeading}>
          {t('auth.account')}
        </h2>
        <div className="mt-2 flex items-center gap-3">
          {/* Your picture as everyone else sees it (so from your display name, never your email). Tapping
              it opens the same choices as Settings > Sharing. */}
          <button
            type="button"
            onClick={() => setChoosingAvatar(true)}
            aria-label={t('avatar.change')}
            className="relative shrink-0 rounded-full p-0.5"
          >
            <MemberAvatar name={user.displayName} avatar={user.avatar} />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex size-5 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </span>
          </button>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-slate-900 dark:text-white">{name}</span>
            <span className="block truncate text-[13px] text-slate-500 dark:text-slate-400">{user.email}</span>
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={`${secondaryButton} shrink-0 disabled:cursor-wait disabled:opacity-60`}
          >
            {signingOut ? t('auth.signingOut') : t('auth.signOut')}
          </button>
        </div>
        {error && (
          <p role="alert" className={`mt-3 ${formError}`}>
            {error}
          </p>
        )}
      </section>

      {/* The website's own pages, laid out like the sections above: on phones the tracker shows no
          menu, so this is how you get to them */}
      <nav aria-labelledby="more-site">
        <h2 id="more-site" className={sectionHeading}>
          {t('tracker.more.site')}
        </h2>
        <ul className="desk-slab divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {siteLinks.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="group flex min-h-12 items-center justify-between gap-3 font-medium text-slate-900 hover:text-accent-700 dark:text-white dark:hover:text-accent-400"
              >
                {t(link.label)}
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400 dark:text-slate-500">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {choosingAvatar && <AvatarSheet onClose={() => setChoosingAvatar(false)} />}
      {installing && platform && <InstallSheet platform={platform} onClose={() => setInstalling(false)} />}
    </div>
  )
}
