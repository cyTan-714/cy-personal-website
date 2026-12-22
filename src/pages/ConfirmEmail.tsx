import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import WorldAuth from '../components/world/WorldAuth'
import { worldCardTitle, worldError } from '../components/world/worldForm'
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
    <>
      <meta name="robots" content="noindex" />
      <WorldAuth title={t('accounts.confirm.title')}>
        {result === 'confirming' && (
          <div aria-live="polite" className="world-ink2">
            <p>{t('accounts.confirm.confirming')}</p>
            <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
          </div>
        )}

        {result === 'confirmed' && (
          <div className="world-ink2 space-y-4">
            <h2 className={worldCardTitle}>{t('accounts.confirm.done')}</h2>
            <p>{t('accounts.confirm.doneText')}</p>
            {/* The installed app keeps its own sign-in, and this link opened in the browser */}
            {phonePlatform() && <p className="text-sm">{t('install.backToApp')}</p>}
            <Link to="/sign-in" className="world-btn-main">
              {t('auth.signIn')}
            </Link>
          </div>
        )}

        {result === 'invalid' && (
          <div className="world-ink2 space-y-4">
            <h2 className={worldCardTitle}>{t('accounts.confirm.invalid')}</h2>
            <p>{t('accounts.confirm.invalidText')}</p>
            <Link to="/sign-in" className="world-btn">
              {t('auth.signIn')}
            </Link>
          </div>
        )}

        {result === 'failed' && (
          <div className="space-y-4">
            <p role="alert" className={worldError}>
              {error}
            </p>
            <button type="button" onClick={handleRetry} className="world-btn-main">
              {t('accounts.confirm.retry')}
            </button>
          </div>
        )}
      </WorldAuth>
    </>
  )
}
