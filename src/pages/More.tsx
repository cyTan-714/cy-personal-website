import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../auth/authContext'
import { secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import MemberAvatar from '../components/publicTracker/MemberAvatar'
import AvatarSheet from '../components/tracker/AvatarSheet'
import InstallSheet from '../components/tracker/InstallSheet'
import WhatsNew from '../components/tracker/WhatsNew'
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
  icon: ReactNode // an Icon, in the row's colour on phones
  badge?: string // a small label after the title, like "2 waiting"
  badgeAccent?: boolean // the badge in the accent colour, for something that needs you
}

const sectionHeading = 'more-pill mb-1.5 font-sans text-xs font-semibold tracking-[0.06em] text-slate-500 uppercase dark:text-slate-400'

// On phones (Part 106) More has a look of its own: glass panels over a climbing wall, each section's
// heading a pill in its colour (more-pill reads --pill), each icon a glossy tile in its row's colour
// (more-icon reads --tone). From sm up these colours aren't used.
const colours = {
  training: '#0284c7',
  community: '#059669',
  owner: '#d97706',
  account: '#0ea5e9',
  site: '#7c3aed',
}
const pill = (colour: string) => ({ '--pill': colour }) as CSSProperties

function Icon({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      style={{ '--tone': tone } as CSSProperties}
      className="more-icon flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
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
    <ul className="more-panel desk-slab divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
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
  const className =
    'group flex min-h-15 w-full items-center gap-3 py-2 text-left text-slate-900 max-sm:min-h-13 max-sm:gap-2.5 max-sm:text-[14px] max-sm:leading-tight dark:text-white'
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
        {/* Phones leave the line out: the titles say enough, and the two columns are narrow */}
        <span className="block text-[13px] text-slate-500 max-sm:hidden dark:text-slate-400">{row.text}</span>
      </span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400 max-sm:-mr-1 max-sm:size-4 dark:text-slate-500">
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

// The website's pages' icons on phones
const siteIcons: Record<(typeof siteLinks)[number]['to'], ReactNode> = {
  '/about': (
    <Icon tone="#3b82f6">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </Icon>
  ),
  '/projects': (
    <Icon tone="#8b5cf6">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </Icon>
  ),
  '/tracker': (
    <Icon tone="#10b981">
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <path d="m7 14 4-4 4 3 5-6" />
    </Icon>
  ),
  '/resume': (
    <Icon tone="#f97316">
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M8 13h8M8 17h5" />
    </Icon>
  ),
  '/contact': (
    <Icon tone="#ec4899">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </Icon>
  ),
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
  const [readingNews, setReadingNews] = useState(false)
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
        <Icon tone="#8b5cf6">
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
        <Icon tone="#f97316">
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
        <Icon tone="#10b981">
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
        <Icon tone="#64748b">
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
        <Icon tone="#0ea5e9">
          <circle cx="12" cy="12" r="10" />
          <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z" />
        </Icon>
      ),
    },
    {
      // The same pop-up Home shows once, with the earlier updates under it
      onClick: () => setReadingNews(true),
      title: t('tracker.news.title'),
      text: t('tracker.more.newsText'),
      icon: (
        <Icon tone="#ec4899">
          <path d="M12 3c.5 5.2 3.8 8.5 9 9-5.2.5-8.5 3.8-9 9-.5-5.2-3.8-8.5-9-9 5.2-.5 8.5-3.8 9-9Z" />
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
              <Icon tone="#6366f1">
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
    <Icon tone="#8b5cf6">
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
        <Icon tone="#3b82f6">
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
            <Icon tone="#f59e0b">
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
            <Icon tone="#a855f7">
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
    <div className="more-bg max-w-2xl space-y-8 max-sm:space-y-4">
      <meta name="robots" content="noindex" />
      <h1 className="text-3xl leading-tight font-semibold tracking-tight text-slate-900 md:text-4xl dark:text-white">
        {t('tracker.more.title')}
      </h1>

      {/* Phones: Your training on the left, Community, Owner privileges and Account stacked on the
          right (more-top). From sm up they're plain columns that keep the sections 2rem apart. */}
      <div className="more-top">
      <section aria-labelledby="more-training">
        <h2 id="more-training" className={sectionHeading} style={pill(colours.training)}>
          {t('tracker.more.training')}
        </h2>
        <LinkList rows={training} />
      </section>

      <div className="more-stack">
      <section aria-labelledby="more-community">
        <h2 id="more-community" className={sectionHeading} style={pill(colours.community)}>
          {t('community.title')}
        </h2>
        <LinkList rows={community} />
      </section>

      {ownerTools.length > 0 && (
        <section aria-labelledby="more-owner">
          <h2 id="more-owner" className={sectionHeading} style={pill(colours.owner)}>
            {t('tracker.more.ownerTools')}
          </h2>
          <LinkList rows={ownerTools} />
        </section>
      )}

      <section aria-labelledby="more-account" className="more-panel desk-slab rounded-2xl border border-slate-200 bg-white p-4 max-sm:p-3 dark:border-slate-800 dark:bg-slate-900">
        <h2 id="more-account" className={sectionHeading} style={pill(colours.account)}>
          {t('auth.account')}
        </h2>
        {/* Phones: the picture and name on one line, Sign out full width under them */}
        <div className="mt-2 flex items-center gap-3 max-sm:flex-wrap max-sm:gap-2">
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
            className={`${secondaryButton} shrink-0 disabled:cursor-wait disabled:opacity-60 max-sm:w-full`}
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
      </div>
      </div>

      {/* The website's own pages, laid out like the sections above: on phones the tracker shows no
          menu, so this is how you get to them */}
      <nav aria-labelledby="more-site">
        <h2 id="more-site" className={sectionHeading} style={pill(colours.site)}>
          {t('tracker.more.site')}
        </h2>
        <ul className="more-panel desk-slab divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-3 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {siteLinks.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="group flex min-h-12 items-center justify-between gap-3 font-medium text-slate-900 hover:text-accent-700 dark:text-white dark:hover:text-accent-400"
              >
                <span className="flex items-center gap-3">
                  {/* the glossy icons are for phones only, like the rest of this look */}
                  <span className="hidden max-sm:contents">{siteIcons[link.to]}</span>
                  {t(link.label)}
                </span>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400 dark:text-slate-500">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {choosingAvatar && <AvatarSheet onClose={() => setChoosingAvatar(false)} />}
      {readingNews && <WhatsNew history onClose={() => setReadingNews(false)} />}
      {installing && platform && <InstallSheet platform={platform} onClose={() => setInstalling(false)} />}
    </div>
  )
}
