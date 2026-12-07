import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth, type User } from '../auth/authContext'
import { usePageMeta } from '../hooks/usePageMeta'
import { memberName } from '../lib/accounts'
import { primaryButton, secondaryButton } from './buttonStyles'
import { formError } from './formStyles'
import { tile } from './layoutStyles'

type Props = {
  user: User
}

// What a new account sees on every /dashboard page until the owner lets it in. "Check again" asks the
// API, so someone approved while this screen was open gets in without signing out and back in.
export default function WaitingForApproval({ user }: Props) {
  const { t } = useTranslation()
  const { refreshUser, signOut } = useAuth()
  const [checking, setChecking] = useState(false)
  const [stillWaiting, setStillWaiting] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  usePageMeta({ title: t('accounts.waiting.title') })

  async function handleCheck() {
    setError(null)
    setStillWaiting(false)
    setChecking(true)
    try {
      // When approved, the sign-in state changes and RequireAuth shows the page instead of this
      await refreshUser()
      setStillWaiting(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setChecking(false)
    }
  }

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
    <div className="py-8 sm:py-16">
      <meta name="robots" content="noindex" />
      <section className={`${tile} mx-auto max-w-md p-6 sm:p-8`}>
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-full bg-accent-100 text-accent-800 dark:bg-accent-400/15 dark:text-accent-300"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 22h14" />
            <path d="M5 2h14" />
            <path d="M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22" />
            <path d="M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{t('accounts.waiting.title')}</h1>
        <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-400">
          {t('accounts.waiting.text', { name: memberName(user) })}
        </p>
        <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-400">
          {t('accounts.waiting.email')} <span className="font-medium break-words text-slate-900 dark:text-white">{user.email}</span>
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className={`${primaryButton} disabled:cursor-wait disabled:opacity-60`}
          >
            {checking ? t('accounts.waiting.checking') : t('accounts.waiting.checkAgain')}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={`${secondaryButton} disabled:cursor-wait disabled:opacity-60`}
          >
            {signingOut ? t('auth.signingOut') : t('auth.signOut')}
          </button>
        </div>

        {/* aria-live: screen readers hear the answer to "Check again" */}
        <div aria-live="polite">
          {stillWaiting && <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t('accounts.waiting.stillWaiting')}</p>}
        </div>
        {error && (
          <p role="alert" className={`mt-4 ${formError}`}>
            {error}
          </p>
        )}

        <p className="mt-6 border-t border-slate-100 pt-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t('accounts.waiting.meanwhile')}{' '}
          <Link to="/tracker" className="font-medium text-accent-700 hover:underline dark:text-accent-400">
            {t('accounts.waiting.seeTracker')}
          </Link>
        </p>
      </section>
    </div>
  )
}
