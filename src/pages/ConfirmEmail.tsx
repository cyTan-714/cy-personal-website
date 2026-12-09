import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import PageHeader from '../components/PageHeader'
import { primaryButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { confirmEmail } from '../lib/accounts'
import { ApiError } from '../lib/api'
import { phonePlatform } from '../lib/install'

type Result = 'confirming' | 'confirmed' | 'invalid' | 'failed'

// Where the link in the confirmation email lands: /confirm-email?user=…&token=…. It sends both to the
// API as soon as it opens, like a Laravel signed route that verifies the email when visited.
export default function ConfirmEmail() {
  const { t } = useTranslation()
  usePageMeta({ title: t('accounts.confirm.title') })
  const [params] = useSearchParams()
  const userId = params.get('user')
  const token = params.get('token')
  const hasLink = Boolean(userId && token)

  const [result, setResult] = useState<Result>(hasLink ? 'confirming' : 'invalid')
  const [error, setError] = useState<string | null>(null)
  // Bumped by "Try again", so the effect below sends the link once more
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!userId || !token) return
    let cancelled = false
    confirmEmail(userId, token)
      .then(() => {
        if (!cancelled) setResult('confirmed')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        // 400: the link is old or broken. Anything else (no reply, a server error) is worth retrying.
        if (err instanceof ApiError && err.status === 400) {
          setResult('invalid')
        } else {
          setError(err instanceof Error ? err.message : String(err))
          setResult('failed')
        }
      })
    return () => {
      cancelled = true
    }
  }, [userId, token, attempt])

  function handleRetry() {
    setError(null)
    setResult('confirming')
    setAttempt((count) => count + 1)
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <PageHeader title={t('accounts.confirm.title')} />

      {result === 'confirming' && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('accounts.confirm.confirming')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {result === 'confirmed' && (
        <section className={`${tile} max-w-md space-y-4 p-6`}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('accounts.confirm.done')}</h2>
          <p>{t('accounts.confirm.doneText')}</p>
          {/* The installed app keeps its own sign-in, and this link opened in the browser */}
          {phonePlatform() && <p className="text-sm text-slate-500 dark:text-slate-400">{t('install.backToApp')}</p>}
          <Link to="/sign-in" className={primaryButton}>
            {t('auth.signIn')}
          </Link>
        </section>
      )}

      {result === 'invalid' && (
        <section className={`${tile} max-w-md space-y-4 p-6`}>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{t('accounts.confirm.invalid')}</h2>
          <p>{t('accounts.confirm.invalidText')}</p>
          <Link to="/sign-in" className={secondaryButton}>
            {t('auth.signIn')}
          </Link>
        </section>
      )}

      {result === 'failed' && (
        <section className={`${tile} max-w-md space-y-4 p-6`}>
          <p role="alert" className={formError}>
            {error}
          </p>
          <button type="button" onClick={handleRetry} className={primaryButton}>
            {t('accounts.confirm.retry')}
          </button>
        </section>
      )}
    </div>
  )
}
