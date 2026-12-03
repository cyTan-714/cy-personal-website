import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { ApiError, isWakingUp } from '../lib/api'
import {
  describeSets,
  findProblems,
  loadPending,
  clearPending,
  savePending,
  sessionTotals,
  toSaveRequest,
  type PendingSession,
} from '../lib/pendingSession'
import {
  VISIBILITIES,
  formatDay,
  formatKg,
  formatMinutes,
  formatVolume,
  minutesBetween,
  saveSession,
  type SavedSession,
  type SessionRecord,
} from '../lib/tracker'

// review: checking it over · saving: the first try · waking: trying again while the server
// wakes up · stuck: it didn't wake up in time · saved: done
type Phase = 'review' | 'saving' | 'waking' | 'stuck' | 'saved'

// While the server wakes up, the save is tried every 5 seconds, for about two minutes
const RETRY_MS = 5000
const MAX_TRIES = 24

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const eyebrow = 'text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400'
const pageTitle = 'mt-2 text-4xl leading-tight font-semibold tracking-tight text-slate-900 md:text-5xl dark:text-white'
const statBox = 'rounded-xl bg-slate-100 p-3 dark:bg-slate-800'
const statLabel = 'text-xs font-medium text-slate-500 dark:text-slate-400'
const statValue = 'mt-1 font-display text-2xl font-semibold text-slate-900 tabular-nums dark:text-white'
const statMuted = 'mt-1 pt-2 text-base font-medium text-slate-500 dark:text-slate-400'

// The wrap-up screen: who can see the session, a note, then saving it. Saving keeps trying
// while the free server wakes up, and the session stays on this device until it's saved.
export default function LogFinish() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.log.finishTitle') })
  const [session, setSession] = useState(() => loadPending())
  const [now] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('review')
  const [tries, setTries] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedSession | null>(null)
  // Whether this page is still open, so the retries stop when you leave it
  const open = useRef(false)

  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])

  // "+2.5 kg on your best", or "+1 rep at your best weight"
  function recordGain(record: SessionRecord) {
    const kg = Math.round((record.weightKg - record.previousWeightKg) * 100) / 100
    return kg > 0
      ? t('tracker.log.recordKg', { value: formatKg(kg) })
      : t('tracker.log.recordReps', { count: record.reps - record.previousReps })
  }

  function lengthText(startedAt: string, endedAt: string | null) {
    return endedAt ? formatMinutes(minutesBetween(startedAt, endedAt)) : t('tracker.log.noLength')
  }

  if (saved) {
    return (
      <div className="space-y-8">
        <meta name="robots" content="noindex" />
        <header role="status" className="max-w-2xl">
          <p className={eyebrow}>{t('tracker.log.savedEyebrow')}</p>
          <h1 className={pageTitle}>
            {saved.records.length > 0
              ? t('tracker.log.recordsTitle', { count: saved.records.length })
              : t('tracker.log.savedTitle')}
          </h1>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-400">
            {t('tracker.log.savedIntro', { title: saved.title, day: formatDay(saved.startedAt) })}
          </p>
        </header>

        {saved.records.length > 0 && (
          <ul className="max-w-2xl space-y-3">
            {saved.records.map((record) => (
              <li
                key={record.exerciseId}
                className="rounded-2xl border border-amber-500/40 bg-amber-50 p-5 dark:border-amber-400/30 dark:bg-amber-400/10"
              >
                <p className="font-medium text-slate-900 dark:text-white">{record.name}</p>
                <p className="mt-1 font-display text-3xl font-semibold text-slate-900 tabular-nums dark:text-white">
                  {formatKg(record.weightKg)} kg × {record.reps}
                </p>
                <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">{recordGain(record)}</p>
              </li>
            ))}
          </ul>
        )}

        <dl className="grid max-w-2xl grid-cols-3 gap-3">
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.log.statSets')}</dt>
            <dd className={statValue}>{saved.setsDone}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.log.statLifted')}</dt>
            <dd className={statValue}>{formatVolume(saved.volumeKg)}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.log.statLength')}</dt>
            <dd className={saved.endedAt ? statValue : statMuted}>
              {lengthText(saved.startedAt, saved.endedAt)}
            </dd>
          </div>
        </dl>
        <p className="max-w-2xl text-sm">
          {t('tracker.log.savedAs', { visibility: t(`tracker.visibility.${saved.visibility}`) })}
        </p>

        <div className="flex flex-wrap gap-3">
          <Link to="/dashboard" className={accentButton}>
            {t('tracker.log.toDashboard')}
          </Link>
          <Link to="/dashboard/log" className={secondaryButton}>
            {t('tracker.log.logAnother')}
          </Link>
        </div>
      </div>
    )
  }

  // Nothing to wrap up here: back to where the session (if any) carries on
  if (!session) {
    return <Navigate to="/dashboard/log" replace />
  }
  if (session.mode === 'live' && !session.reviewing) {
    return <Navigate to="/dashboard/log/live" replace />
  }
  if (session.startedAt === null) {
    return <Navigate to="/dashboard/log/past" replace />
  }
  const startedAt = session.startedAt
  const totals = sessionTotals(session)
  const problems = findProblems(session, now)
  const busy = phase === 'saving' || phase === 'waking'

  function update(next: PendingSession) {
    setSession(next)
    savePending(next)
  }

  function backToSession(current: PendingSession) {
    // Back to logging: for a live session the clock carries on, so the end time goes
    savePending({ ...current, reviewing: false, endedAt: current.mode === 'live' ? null : current.endedAt })
    navigate(current.mode === 'live' ? '/dashboard/log/live' : '/dashboard/log/past')
  }

  // Sends the session, and while the server is waking up, sends it again every few seconds.
  // Sending it twice is safe: the clientId tells the API it's the same session.
  async function save(current: PendingSession) {
    setError(null)
    setPhase('saving')
    const request = toSaveRequest(current)
    for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
      try {
        const result = await saveSession(request)
        clearPending() // saved on the server, so this device can let it go
        setSaved(result)
        setPhase('saved')
        window.scrollTo(0, 0)
        return
      } catch (err) {
        if (!isWakingUp(err)) {
          setError(
            err instanceof ApiError && err.status === 401
              ? t('tracker.log.signedOut')
              : err instanceof Error
                ? err.message
                : String(err),
          )
          setPhase('review')
          return
        }
        if (!open.current) return // you left the page: the session waits on this device
        setTries(attempt)
        setPhase('waking')
        await wait(RETRY_MS)
        if (!open.current) return
      }
    }
    setPhase('stuck')
  }

  // What your public page would show for each choice
  const day = formatDay(startedAt)
  const headline = [session.title, day, ...(session.endedAt ? [lengthText(startedAt, session.endedAt)] : [])].join(' · ')
  const totalsLine = `${t('tracker.log.setCount', { count: totals.sets })} · ${t('tracker.log.lifted', { volume: formatVolume(totals.volumeKg) })}`
  const described = session.exercises
    .map((exercise) => ({ name: exercise.name, sets: describeSets(session.mode, exercise) }))
    .filter((exercise) => exercise.sets !== null)
  const setsLine = [
    ...described.slice(0, 2).map((exercise) => `${exercise.name} ${exercise.sets}`),
    ...(described.length > 2 ? [t('tracker.log.andMore', { count: described.length - 2 })] : []),
  ].join(' · ')

  if (phase === 'waking' || phase === 'stuck') {
    return (
      <div className="space-y-6">
        <meta name="robots" content="noindex" />
        <section role="status" className={`${plainTile} max-w-2xl p-6`}>
          <p className={eyebrow}>{session.title}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {phase === 'waking' ? t('tracker.log.wakingTitle') : t('tracker.log.stuckTitle')}
          </h1>
          <p className="mt-3 leading-relaxed">
            {phase === 'waking' ? t('tracker.log.wakingText') : t('tracker.log.stuckText')}
          </p>
          <p className="mt-3 font-medium text-slate-900 dark:text-white">{t('tracker.log.safeOnDevice')}</p>
          {phase === 'waking' && (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-amber-500" />
              {t('tracker.log.tryingAgain', { attempt: tries })}
            </p>
          )}
        </section>
        <div className="flex flex-wrap gap-3">
          {phase === 'stuck' && (
            <button type="button" onClick={() => save(session)} className={accentButton}>
              {t('tracker.log.tryAgain')}
            </button>
          )}
          <Link to="/dashboard" className={secondaryButton}>
            {t('tracker.log.leaveForNow')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <header className="max-w-2xl">
        <p className={eyebrow}>{t('tracker.log.wrapUp')}</p>
        <h1 className={pageTitle}>{t('tracker.log.niceWork')}</h1>
        <p className="mt-3 text-lg text-slate-600 dark:text-slate-400">
          {headline}
          {!session.endedAt && ` · ${t('tracker.log.noLength')}`}
        </p>
      </header>

      <dl className="grid max-w-2xl grid-cols-3 gap-3">
        <div className={statBox}>
          <dt className={statLabel}>{t('tracker.log.statSets')}</dt>
          <dd className={statValue}>{totals.sets}</dd>
        </div>
        <div className={statBox}>
          <dt className={statLabel}>{t('tracker.log.statLifted')}</dt>
          <dd className={statValue}>{formatVolume(totals.volumeKg)}</dd>
        </div>
        <div className={statBox}>
          <dt className={statLabel}>{t('tracker.log.statRecords')}</dt>
          <dd className={statValue}>{totals.records}</dd>
        </div>
      </dl>

      <fieldset className="max-w-2xl" disabled={busy}>
        <legend className="text-lg font-semibold text-slate-900 dark:text-white">{t('tracker.log.whoSees')}</legend>
        <div className="mt-3 space-y-2">
          {VISIBILITIES.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-300 has-checked:border-accent-700 has-checked:bg-accent-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:has-checked:border-accent-400 dark:has-checked:bg-accent-400/10"
            >
              <input
                type="radio"
                name="visibility"
                value={option}
                checked={session.visibility === option}
                onChange={() => update({ ...session, visibility: option })}
                className="mt-1 size-4 shrink-0 accent-accent-700 dark:accent-accent-400"
              />
              <span>
                <span className="block font-medium text-slate-900 dark:text-white">{t(`tracker.visibility.${option}`)}</span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">{t(`tracker.visibilityHint.${option}`)}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
          <p className={eyebrow}>{t('tracker.log.onPublicPage')}</p>
          {session.visibility === 'private' ? (
            <p className="mt-2 text-sm">{t('tracker.log.previewPrivate')}</p>
          ) : (
            <>
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white">{headline}</p>
              <p className="text-sm">{totalsLine}</p>
              {session.visibility === 'public' && setsLine && <p className="mt-1 text-sm">{setsLine}</p>}
            </>
          )}
        </div>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.log.changeLater')}</p>
      </fieldset>

      <div className="max-w-2xl">
        <label htmlFor="session-note" className={fieldLabel}>
          {t('tracker.log.sessionNote')}{' '}
          <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
        </label>
        <textarea
          id="session-note"
          rows={3}
          maxLength={1000}
          disabled={busy}
          value={session.note}
          onChange={(event) => update({ ...session, note: event.target.value })}
          placeholder={t('tracker.log.sessionNotePlaceholder')}
          className={textInput}
        />
      </div>

      {problems.length > 0 && (
        <div className="max-w-2xl rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
          <p className="font-semibold">{t('tracker.log.problems.title')}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className={`max-w-2xl ${formError}`}>
          {error}
        </p>
      )}

      <div className="flex max-w-2xl flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={problems.length > 0 || busy}
          onClick={() => save(session)}
          className={accentButton}
        >
          {phase === 'saving' ? t('tracker.log.saving') : t('tracker.log.save')}
        </button>
        <button type="button" disabled={busy} onClick={() => backToSession(session)} className={`${secondaryButton} disabled:opacity-50`}>
          {t('tracker.log.backToSession')}
        </button>
      </div>
      {phase === 'saving' && (
        <p aria-live="polite" className="-mt-5 text-sm text-slate-500 dark:text-slate-400">
          {t('auth.wakeNote')}
        </p>
      )}
    </div>
  )
}
