import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/authContext'
import NoticeLinks, { type NoticeLink } from '../components/more/NoticeLinks'
import NoticePip from '../components/more/NoticePip'
import MemberAvatar from '../components/publicTracker/MemberAvatar'
import AvatarSheet from '../components/tracker/AvatarSheet'
import InstallSheet from '../components/tracker/InstallSheet'
import WhatsNew from '../components/tracker/WhatsNew'
import { usePageMeta } from '../hooks/usePageMeta'
import { apiFetch } from '../lib/api'
import { phonePlatform } from '../lib/install'
import { isInstalledApp } from '../lib/installedApp'
import { siteLinks } from '../lib/siteLinks'

// The website's pages' icons
const siteIcons: Record<(typeof siteLinks)[number]['to'], Pick<NoticeLink, 'tone' | 'icon'>> = {
  '/about': {
    tone: '#3b82f6',
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
      </>
    ),
  },
  '/projects': {
    tone: '#8b5cf6',
    icon: (
      <>
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </>
    ),
  },
  '/tracker': {
    tone: '#10b981',
    icon: (
      <>
        <path d="M3 3v16a2 2 0 0 0 2 2h16" />
        <path d="m7 14 4-4 4 3 5-6" />
      </>
    ),
  },
  '/resume': {
    tone: '#f97316',
    icon: (
      <>
        <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
        <path d="M14 2v4a2 2 0 0 0 2 2h4" />
        <path d="M8 13h8M8 17h5" />
      </>
    ),
  },
  '/contact': {
    tone: '#ec4899',
    icon: (
      <>
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </>
    ),
  },
}

// The More tab: the tracker pages that don't need a tab of their own, your public page and the owner's
// tools (for the site's owner), your account with Sign out, and the website's other pages (on phones
// the tracker shows no menu, so they're here instead). Part 148: all of it hangs on one painted notice
// board on the island. The board, the trees and the grass are a picture (notice-* in index.css), and
// everything on it is live.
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

  const training: NoticeLink[] = [
    {
      to: '/dashboard/workouts',
      title: t('tracker.more.workouts'),
      text: t('tracker.more.workoutsText'),
      tone: '#8b5cf6',
      icon: (
        <>
          <rect width="8" height="4" x="8" y="2" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="M12 11h4" />
          <path d="M12 16h4" />
          <path d="M8 11h.01" />
          <path d="M8 16h.01" />
        </>
      ),
    },
    {
      to: '/dashboard/places',
      title: t('tracker.more.places'),
      text: t('tracker.more.placesText'),
      tone: '#f97316',
      icon: (
        <>
          <path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0" />
          <circle cx="12" cy="10" r="3" />
        </>
      ),
    },
    {
      to: '/dashboard/weight/goal',
      title: t('tracker.more.goal'),
      text: t('tracker.more.goalText'),
      tone: '#10b981',
      icon: (
        <>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </>
      ),
    },
    {
      to: '/dashboard/settings',
      title: t('tracker.more.settings'),
      text: t('tracker.more.settingsText'),
      tone: '#64748b',
      icon: (
        <>
          <path d="M20 7h-9" />
          <path d="M14 17H5" />
          <circle cx="17" cy="17" r="3" />
          <circle cx="7" cy="7" r="3" />
        </>
      ),
    },
    {
      // Home opens the first-time tour when it sees ?tour=1, for anyone, however long they've been here
      to: '/dashboard?tour=1',
      title: t('tracker.more.tour'),
      text: t('tracker.more.tourText'),
      tone: '#0ea5e9',
      icon: (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z" />
        </>
      ),
    },
    {
      // The same pop-up Home shows once, with the earlier updates under it
      onClick: () => setReadingNews(true),
      title: t('tracker.news.title'),
      text: t('tracker.more.newsText'),
      tone: '#ec4899',
      icon: (
        <>
          <path d="M12 3c.5 5.2 3.8 8.5 9 9-5.2.5-8.5 3.8-9 9-.5-5.2-3.8-8.5-9-9 5.2-.5 8.5-3.8 9-9Z" />
        </>
      ),
    },
  ]

  const install: NoticeLink[] = offerInstall
    ? [
        {
          onClick: () => setInstalling(true),
          title: t('tracker.more.install'),
          text: t('tracker.more.installText'),
          tone: '#6366f1',
          icon: (
            <>
              <rect width="12" height="20" x="6" y="2" rx="2" />
              <path d="M12 6v7" />
              <path d="m9 10 3 3 3-3" />
              <path d="M11 18h2" />
            </>
          ),
        },
      ]
    : []

  // The Community: everyone's shared sessions, then your own page. The public tracker page shows the
  // site owner's training; a member who chose a handle has their own page at /u/handle. Without a
  // handle there's no page, so only the feed shows.
  const globe = {
    tone: '#8b5cf6',
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
        <path d="M2 12h20" />
      </>
    ),
  }
  const memberPage: NoticeLink[] = user.handle
    ? [{ to: `/u/${user.handle}`, title: t('tracker.more.memberPage'), text: t('tracker.more.memberPageText', { handle: user.handle }), ...globe }]
    : []
  const yourPage: NoticeLink[] = user.isOwner
    ? [
        {
          to: '/tracker',
          title: t('tracker.more.publicPage'),
          text: t('tracker.more.publicPageText'),
          ...globe,
        },
      ]
    : memberPage
  const community: NoticeLink[] = [
    {
      to: '/dashboard/feed',
      title: t('tracker.more.feed'),
      text: t('tracker.more.communityText'),
      tone: '#3b82f6',
      icon: (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      ),
    },
    ...yourPage,
  ]

  // What only the site's owner can do: read the visitor stats and let new members in
  const ownerTools: NoticeLink[] = user.isOwner
    ? [
        {
          to: '/dashboard/members',
          title: t('accounts.members.title'),
          text: t('tracker.more.membersText'),
          badge: waiting > 0 ? t('tracker.more.waitingBadge', { count: waiting }) : undefined,
          tone: '#f59e0b',
          icon: (
            <>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </>
          ),
        },
        {
          to: '/dashboard/stats',
          title: t('stats.title'),
          text: t('tracker.more.statsText'),
          tone: '#a855f7',
          icon: (
            <>
              <path d="M3 3v16a2 2 0 0 0 2 2h16" />
              <path d="M18 17V9" />
              <path d="M13 17V5" />
              <path d="M8 17v-3" />
            </>
          ),
        },
      ]
    : []

  const site: NoticeLink[] = siteLinks.map((link) => ({ to: link.to, title: t(link.label), ...siteIcons[link.to] }))

  return (
    <>
      <div className="notice">
        <meta name="robots" content="noindex" />
        {/* The picture in three pieces: only the middle one, plain board and grass, stretches with the list */}
        <div aria-hidden="true" className="notice-art">
          <i />
          <i />
          <i />
        </div>
        <h1 className="notice-title">{t('tracker.more.title')}</h1>

        <div className="notice-face">
          <section aria-labelledby="more-training" className="notice-training">
            <h2 id="more-training">{t('tracker.more.training')}</h2>
            <NoticeLinks links={training} look="tiles" />
            {install.length > 0 && <NoticeLinks links={install} look="rows" />}
          </section>

          <section aria-labelledby="more-community" className="notice-community">
            <h2 id="more-community">{t('community.title')}</h2>
            <NoticeLinks links={community} look="rows" />
          </section>

          {ownerTools.length > 0 && (
            <section aria-labelledby="more-owner" className="notice-owner">
              <h2 id="more-owner">{t('tracker.more.ownerTools')}</h2>
              <NoticeLinks links={ownerTools} look="rows" />
            </section>
          )}

          <section aria-labelledby="more-account" className="notice-account">
            <h2 id="more-account">{t('auth.account')}</h2>
            <div className="notice-who">
              {/* Your picture as everyone else sees it (so from your display name, never your email). Tapping
                  it opens the same choices as Settings > Sharing. */}
              <button type="button" onClick={() => setChoosingAvatar(true)} aria-label={t('avatar.change')} className="notice-avatar">
                <MemberAvatar name={user.displayName} avatar={user.avatar} />
                <span aria-hidden="true">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </span>
              </button>
              <p>
                <b>{name}</b>
                <span>{user.email}</span>
              </p>
              <button type="button" onClick={handleSignOut} disabled={signingOut} className="notice-button">
                {signingOut ? t('auth.signingOut') : t('auth.signOut')}
              </button>
            </div>
            {error && (
              <p role="alert" className="notice-error">
                {error}
              </p>
            )}
          </section>

          {/* The website's own pages: on phones the tracker shows no menu, so this is how you get to them */}
          <nav aria-labelledby="more-site" className="notice-site">
            <h2 id="more-site">{t('tracker.more.site')}</h2>
            <NoticeLinks links={site} look="small" />
          </nav>
        </div>
        <NoticePip />
      </div>

      {choosingAvatar && <AvatarSheet onClose={() => setChoosingAvatar(false)} />}
      {readingNews && <WhatsNew history onClose={() => setReadingNews(false)} />}
      {installing && platform && <InstallSheet platform={platform} onClose={() => setInstalling(false)} />}
    </>
  )
}
