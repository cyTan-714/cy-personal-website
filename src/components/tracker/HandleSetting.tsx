import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../../auth/authContext'
import { HANDLE_MAX, checkHandle, handleProblem, saveHandle } from '../../lib/accounts'
import { errorText } from '../../lib/apiErrors'
import { secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'

type Status =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'free' }
  | { kind: 'problem'; message: string }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'cleared' }

// How long typing has to pause before the site asks the API whether the handle is free
const CHECK_DELAY_MS = 400

// Your handle: your page's address, /u/handle. Having one is your yes to a page of your own, so it's
// empty until you choose one. Like the display name it has a Save button, and as you type it says
// whether the handle is free (GET /api/auth/handle/check), after a short pause.
export default function HandleSetting() {
  const { t } = useTranslation()
  const { auth, refreshUser } = useAuth()
  const current = auth.status === 'signedIn' ? (auth.user.handle ?? '') : ''
  const [handle, setHandle] = useState(current)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const changed = handle !== current
  const address = `${window.location.host}/u/${handle}`

  // Ask the API once typing pauses. State only changes in the timer and the promise, never straight in
  // the effect (see CLAUDE.md), and a newer keystroke cancels the older check.
  useEffect(() => {
    if (!changed || handle === '' || handleProblem(handle)) return
    let stale = false
    const timer = window.setTimeout(() => {
      setStatus({ kind: 'checking' })
      checkHandle(handle)
        .then((check) => {
          if (stale) return
          if (check.available) setStatus({ kind: 'free' })
          else setStatus({ kind: 'problem', message: check.error ? errorText({ code: check.code, args: check.args }, check.error) : t('tracker.settings.handleTaken') })
        })
        // The check is only a help: if it fails, Save still finds out
        .catch(() => {
          if (!stale) setStatus({ kind: 'idle' })
        })
    }, CHECK_DELAY_MS)
    return () => {
      stale = true
      window.clearTimeout(timer)
    }
  }, [handle, changed, t])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = handle === '' ? null : handleProblem(handle)
    if (problem) {
      setStatus({ kind: 'problem', message: t(problem) })
      return
    }
    setStatus({ kind: 'saving' })
    try {
      const user = await saveHandle(handle || null)
      setHandle(user.handle ?? '')
      setStatus({ kind: user.handle ? 'saved' : 'cleared' })
      // Updates the handle everywhere else on the site. If it fails, the handle is still saved.
      refreshUser().catch(() => undefined)
    } catch (err) {
      setStatus({ kind: 'problem', message: err instanceof Error ? err.message : String(err) })
    }
  }

  // What the line under the field says. A rule the site can check needs no API call, so it shows at once.
  const localProblem = changed && handle !== '' ? handleProblem(handle) : null
  let line: { text: string; tone: 'muted' | 'good' | 'bad' } | null = null
  if (status.kind === 'saved') line = { text: t('tracker.settings.handleSaved'), tone: 'good' }
  else if (status.kind === 'cleared') line = { text: t('tracker.settings.handleCleared'), tone: 'muted' }
  else if (status.kind === 'problem') line = { text: status.message, tone: 'bad' }
  else if (localProblem) line = { text: t(localProblem), tone: 'bad' }
  else if (changed && handle === '') line = { text: t('tracker.settings.handleNone'), tone: 'muted' }
  else if (status.kind === 'checking') line = { text: t('tracker.settings.handleChecking'), tone: 'muted' }
  else if (status.kind === 'free' && changed) line = { text: t('tracker.settings.handleFree', { address }), tone: 'good' }
  else if (!current && !changed) line = { text: t('tracker.settings.handleNone'), tone: 'muted' }
  const bad = line?.tone === 'bad'

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="handle" className="block font-medium text-slate-900 dark:text-white">
        {t('tracker.settings.handle')}
      </label>
      <p id="handle-hint" className="text-sm text-slate-500 dark:text-slate-400">
        {t('tracker.settings.handleHint')}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <div
          className={`flex min-w-0 flex-1 basis-48 items-center rounded-xl border bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--focus-color) dark:bg-slate-950 ${
            bad ? 'border-red-600 dark:border-red-400' : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          <span aria-hidden="true" className="pl-3.5 text-slate-500 dark:text-slate-400">
            /u/
          </span>
          <input
            id="handle"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={HANDLE_MAX}
            aria-describedby="handle-hint handle-status"
            aria-invalid={bad}
            value={handle}
            onChange={(event) => {
              // Handles are lower case, so capitals turn into small letters as you type
              setHandle(event.target.value.trim().toLowerCase())
              setStatus({ kind: 'idle' })
            }}
            className="min-w-0 flex-1 rounded-xl bg-transparent py-2.5 pr-3.5 pl-0.5 text-slate-900 outline-none dark:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={!changed || status.kind === 'saving'}
          className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {status.kind === 'saving' ? t('tracker.settings.savingName') : t('tracker.settings.saveHandle')}
        </button>
      </div>
      <p id="handle-status" aria-live="polite" className="mt-2 min-h-5 text-sm">
        {line && (
          <span
            className={
              line.tone === 'bad'
                ? formError
                : line.tone === 'good'
                  ? 'text-accent-700 dark:text-accent-400'
                  : 'text-slate-500 dark:text-slate-400'
            }
          >
            {line.text}
          </span>
        )}
      </p>
      {/* Your page, once the handle is saved and the field hasn't changed since */}
      {current && !changed && (
        <p className="-mt-2 text-sm">
          <Link
            to={`/u/${current}`}
            className="inline-flex min-h-11 items-center font-medium text-accent-700 hover:text-accent-800 dark:text-accent-400 dark:hover:text-accent-300"
          >
            {t('tracker.settings.openPage', { address: `${window.location.host}/u/${current}` })}
          </Link>
        </p>
      )}
      <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.settings.handleNote')}</p>
    </form>
  )
}
