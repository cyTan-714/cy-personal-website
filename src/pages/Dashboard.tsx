import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../auth/authContext'
import PageHeader from '../components/PageHeader'
import TileSection from '../components/TileSection'
import { accentButton, primaryButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { loadPending, resumePath } from '../lib/pendingSession'

// The private page. RequireAuth (in App.tsx) only lets a signed-in user in.
export default function Dashboard() {
  const { t } = useTranslation()
  const { auth, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A session still in progress on this device (not saved yet), to carry on with
  const [pending] = useState(() => loadPending())
  usePageMeta({ title: t('nav.dashboard') })

  // RequireAuth already checked this, but TypeScript can't know that, so check
  // again. After this line TypeScript knows auth.user exists.
  if (auth.status !== 'signedIn') {
    return null
  }
  const { user } = auth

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

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <PageHeader
        title={t('auth.dashboardTitle', { name: user.displayName ?? user.email })}
        intro={t('auth.dashboardIntro')}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <TileSection title={t('auth.account')}>
          <dl className="space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-x-4">
              <dt className="font-medium text-slate-900 dark:text-white">{t('auth.email')}</dt>
              <dd className="break-all">{user.email}</dd>
            </div>
            {user.displayName && (
              <div className="flex flex-wrap justify-between gap-x-4">
                <dt className="font-medium text-slate-900 dark:text-white">{t('auth.name')}</dt>
                <dd>{user.displayName}</dd>
              </div>
            )}
          </dl>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={`mt-5 ${secondaryButton} disabled:cursor-wait disabled:opacity-60`}
          >
            {signingOut ? t('auth.signingOut') : t('auth.signOut')}
          </button>
          {error && (
            <p role="alert" className={`mt-3 ${formError}`}>
              {error}
            </p>
          )}
        </TileSection>

        <TileSection title={t('stats.title')}>
          <p className="leading-relaxed">{t('auth.statsSummary')}</p>
          <Link to="/dashboard/stats" className={`mt-5 ${primaryButton}`}>
            {t('auth.openStats')}
          </Link>
        </TileSection>

        <TileSection title={t('tracker.title')} className="md:col-span-2">
          <p className="leading-relaxed">
            {pending ? t('tracker.continueSummary', { title: pending.title }) : t('tracker.dashboardSummary')}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={pending ? resumePath(pending) : '/dashboard/log'} className={accentButton}>
              {pending ? t('tracker.continueSession') : t('tracker.logSession')}
            </Link>
            <Link to="/dashboard/workouts" className={secondaryButton}>
              {t('tracker.openWorkouts')}
            </Link>
            <Link to="/dashboard/places" className={secondaryButton}>
              {t('tracker.openPlaces')}
            </Link>
            <Link to="/dashboard/settings" className={secondaryButton}>
              {t('tracker.openSettings')}
            </Link>
          </div>
        </TileSection>
      </div>
    </div>
  )
}
