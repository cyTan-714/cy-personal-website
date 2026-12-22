import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/authContext'
import ResendConfirmation from '../components/ResendConfirmation'
import WorldAuth from '../components/world/WorldAuth'
import { worldCardTitle, worldError, worldHint, worldInput, worldLabel, worldLink } from '../components/world/worldForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { DISPLAY_NAME_MAX, HOW_YOU_KNOW_ME_MAX } from '../lib/accounts'
import { apiFetch } from '../lib/api'

type Registration = 'checking' | 'open' | 'closed' | 'unreachable'

export default function SignUp() {
  const { t, i18n } = useTranslation()
  const { auth } = useAuth()
  usePageMeta({ title: t('auth.signUpTitle') })

  const [registration, setRegistration] = useState<Registration>('checking')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [howYouKnowMe, setHowYouKnowMe] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // The email the confirmation link went to, once the account is made
  const [sentTo, setSentTo] = useState<string | null>(null)

  // Ask the API whether sign-up is open (GET /api/auth/registration).
  // `cancelled` ignores the answer if you leave the page before it arrives.
  useEffect(() => {
    let cancelled = false
    apiFetch<{ open: boolean }>('/api/auth/registration')
      .then((result) => {
        if (!cancelled) setRegistration(result.open ? 'open' : 'closed')
      })
      .catch(() => {
        if (!cancelled) setRegistration('unreachable')
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (auth.status === 'signedIn') {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        // language: the site's language now, so the confirmation email comes in it
        body: { email, password, displayName: displayName.trim() || null, howYouKnowMe: howYouKnowMe.trim(), language: i18n.language },
      })
      // No signing in yet: the email has to be confirmed first, so show where the link went
      setSentTo(email)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  const footer = (
    <>
      {t('auth.haveAccount')}
      <Link to="/sign-in" className={worldLink}>
        {t('auth.signIn')}
      </Link>
    </>
  )

  if (sentTo) {
    return (
      <>
        <meta name="robots" content="noindex" />
        <WorldAuth title={t('accounts.checkEmail.title')} footer={footer}>
          <div className="world-ink2 space-y-4">
            <p>
              {t('accounts.checkEmail.sentTo')} <span className="world-ink font-semibold break-words">{sentTo}</span>
            </p>
            <p>{t('accounts.checkEmail.next')}</p>
            <p className="text-sm">{t('accounts.checkEmail.noEmail')}</p>
            {/* Sign-up answers the same for a taken email, so this page can't say which it was */}
            <p className="text-sm">{t('accounts.checkEmail.alreadyHaveAccount')}</p>
            <ResendConfirmation email={sentTo} />
          </div>
        </WorldAuth>
      </>
    )
  }

  return (
    <>
      {/* React 19 moves this into the page's <head>: keeps the page out of search results */}
      <meta name="robots" content="noindex" />
      <WorldAuth title={t('auth.signUpTitle')} intro={t('auth.signUpIntro')} footer={footer}>
        {registration === 'checking' && (
          <div aria-live="polite" className="world-ink2">
            <p>{t('auth.checkingSignUp')}</p>
            <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
          </div>
        )}

        {registration === 'unreachable' && (
          <p role="alert" className={worldError}>
            {t('errors.unreachable')}
          </p>
        )}

        {registration === 'closed' && (
          <div>
            <h2 className={worldCardTitle}>{t('auth.signUpClosed')}</h2>
            <p className="world-ink2 mt-2">{t('auth.signUpClosedMessage')}</p>
            <Link to="/" className="world-btn mt-5">
              {t('notFound.backHome')}
            </Link>
          </div>
        )}

        {registration === 'open' && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="displayName" className={worldLabel}>
                {t('auth.displayNameOptional')}
              </label>
              {/* nickname rather than name: browsers would fill in a full name, and everyone sees this */}
              <input
                id="displayName"
                name="displayName"
                type="text"
                autoComplete="nickname"
                maxLength={DISPLAY_NAME_MAX}
                aria-describedby="displayName-hint"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                className={worldInput}
              />
              <p id="displayName-hint" className={worldHint}>
                {t('auth.displayNameHint')}
              </p>
            </div>

            <div>
              <label htmlFor="email" className={worldLabel}>
                {t('auth.email')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={worldInput}
              />
            </div>

            <div>
              <label htmlFor="password" className={worldLabel}>
                {t('auth.password')}
              </label>
              {/* new-password: password managers offer to create a strong one */}
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                aria-describedby="password-hint"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={worldInput}
              />
              <p id="password-hint" className={worldHint}>
                {t('auth.passwordHint')}
              </p>
            </div>

            <div>
              <label htmlFor="howYouKnowMe" className={worldLabel}>
                {t('accounts.howYouKnowMe')}
              </label>
              <textarea
                id="howYouKnowMe"
                name="howYouKnowMe"
                required
                rows={3}
                maxLength={HOW_YOU_KNOW_ME_MAX}
                aria-describedby="how-hint"
                value={howYouKnowMe}
                onChange={(event) => setHowYouKnowMe(event.target.value)}
                className={`${worldInput} resize-y`}
              />
              <p id="how-hint" className={worldHint}>
                {t('accounts.howYouKnowMeHint')}
              </p>
            </div>

            {error && (
              <p role="alert" className={worldError}>
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting} className="world-btn-main w-full disabled:cursor-wait disabled:opacity-60">
              {submitting ? t('auth.signingUp') : t('auth.signUp')}
            </button>
          </form>
        )}
      </WorldAuth>
    </>
  )
}
