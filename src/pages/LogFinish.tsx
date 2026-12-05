import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import ReviewDialog from '../components/tracker/ReviewDialog'
import ShareIcon from '../components/tracker/ShareIcon'
import { usePageMeta } from '../hooks/usePageMeta'
import { ApiError, isWakingUp } from '../lib/api'
import {
  boulderTotals,
  describeSets,
  findProblems,
  loadPending,
  clearPending,
  savePending,
  sessionPath,
  sessionTotals,
  toSaveRequest,
  type PendingClimb,
  type PendingSession,
} from '../lib/pendingSession'
import {
  VISIBILITIES,
  formatDay,
  formatKg,
  formatMinutes,
  formatVolume,
  gradeLabel,
  minutesBetween,
  placeName,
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

// The wrap-up screen, for the gym and bouldering: the totals, who can see the session, a note, then
// saving it. Saving keeps trying while the free server wakes up, and the session stays on this
// device until it's saved.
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
  // After a bouldering session: rating the place, if you haven't yet
  const [rating, setRating] = useState(false)
  const [rated, setRated] = useState<number | null>(null)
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
    const bouldering = saved.type === 'bouldering'
    const savedSystem = saved.gradeSystem ?? 'bumpDots'
    // The place, if you haven't rated it yet: after a session there is a good time to
    const ratePlace = bouldering && session?.place && session.place.myStars === null ? session.place : null
    let savedTitle = t('tracker.log.savedTitle')
    if (bouldering && saved.climbRecord) {
      savedTitle = t('tracker.bouldering.firstGrade', { grade: gradeLabel(t, savedSystem, saved.climbRecord.grade) })
    } else if (saved.records.length > 0) {
      savedTitle = t('tracker.log.recordsTitle', { count: saved.records.length })
    }

    return (
      <div className="space-y-8">
        <meta name="robots" content="noindex" />
        <header role="status" className="max-w-2xl">
          <p className={eyebrow}>{t('tracker.log.savedEyebrow')}</p>
          <h1 className={pageTitle}>{savedTitle}</h1>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-400">
            {t('tracker.log.savedIntro', { title: saved.title, day: formatDay(saved.startedAt) })}
          </p>
        </header>

        {bouldering && saved.climbRecord && (
          <div className="max-w-2xl rounded-2xl border border-amber-500/40 bg-amber-50 p-5 dark:border-amber-400/30 dark:bg-amber-400/10">
            <p className="font-medium text-slate-900 dark:text-white">{t('tracker.bouldering.newHardest')}</p>
            <p className="mt-1 font-display text-3xl font-semibold text-slate-900 dark:text-white">
              {gradeLabel(t, savedSystem, saved.climbRecord.grade)}
            </p>
            <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">
              {t('tracker.bouldering.previousBest', { grade: gradeLabel(t, savedSystem, saved.climbRecord.previousBest) })}
            </p>
          </div>
        )}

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

        {bouldering ? (
          <dl className="grid max-w-2xl grid-cols-3 gap-3">
            <div className={statBox}>
              <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
              <dd className={statValue}>{saved.sends}</dd>
            </div>
            <div className={statBox}>
              <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
              <dd className={statValue}>{saved.hardestSend ? gradeLabel(t, savedSystem, saved.hardestSend) : '–'}</dd>
            </div>
            <div className={statBox}>
              <dt className={statLabel}>{t('tracker.bouldering.flashes')}</dt>
              <dd className={statValue}>{saved.flashes}</dd>
            </div>
          </dl>
        ) : (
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
        )}
        <p className="max-w-2xl text-sm">
          {t('tracker.log.savedAs', { visibility: t(`tracker.visibility.${saved.visibility}`) })}
        </p>

        {ratePlace &&
          (rated === null ? (
            <div className={`${plainTile} max-w-2xl p-5`}>
              <p className="font-medium text-slate-900 dark:text-white">
                {t('tracker.bouldering.rateAsk', { name: placeName(ratePlace) })}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('tracker.bouldering.rateHint')}</p>
              <button type="button" onClick={() => setRating(true)} className={`${secondaryButton} mt-3`}>
                {t('tracker.places.rate')}
              </button>
            </div>
          ) : (
            <p className="max-w-2xl text-sm">{t('tracker.bouldering.rated', { name: placeName(ratePlace), stars: rated })}</p>
          ))}

        <div className="flex flex-wrap gap-3">
          <Link to="/dashboard" className={accentButton}>
            {t('tracker.log.toDashboard')}
          </Link>
          <Link to={`/dashboard/sessions/${saved.id}/share`} className={secondaryButton}>
            <ShareIcon />
            {t('tracker.share.button')}
          </Link>
          <Link to={`/dashboard/sessions/${saved.id}`} className={secondaryButton}>
            {t('tracker.log.openSession')}
          </Link>
          <Link to="/dashboard/log" className={secondaryButton}>
            {t('tracker.log.logAnother')}
          </Link>
        </div>

        {rating && ratePlace && (
          <ReviewDialog
            place={ratePlace}
            onSaved={(stars) => {
              setRating(false)
              setRated(stars)
            }}
            onClose={() => setRating(false)}
          />
        )}
      </div>
    )
  }

  // Nothing to wrap up here: back to where the session (if any) carries on
  if (!session) {
    return <Navigate to="/dashboard/log" replace />
  }
  if ((session.mode === 'live' && !session.reviewing) || session.startedAt === null) {
    return <Navigate to={sessionPath(session)} replace />
  }
  const startedAt = session.startedAt
  const bouldering = session.type === 'bouldering'
  const system = session.gradeSystem ?? 'bumpDots'
  const totals = sessionTotals(session)
  const boulder = boulderTotals(session)
  // What still needs fixing before it can be saved
  const issues = findProblems(session, now)
  const busy = phase === 'saving' || phase === 'waking'

  function update(next: PendingSession) {
    setSession(next)
    savePending(next)
  }

  function backToSession(current: PendingSession) {
    // Back to logging: for a live session the clock carries on, so the end time goes
    savePending({ ...current, reviewing: false, endedAt: current.mode === 'live' ? null : current.endedAt })
    navigate(sessionPath(current))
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

  // "7 dots flash", "7 dots in 6 attempts" or "7 dots not yet"
  function climbLine(climb: PendingClimb) {
    const grade = gradeLabel(t, system, climb.grade)
    if (climb.sent && climb.attempts === 1) return t('tracker.bouldering.climbFlash', { grade })
    return climb.sent
      ? t('tracker.bouldering.climbSent', { grade, count: climb.attempts })
      : t('tracker.bouldering.climbNotYet', { grade })
  }

  // What your public page would show for each choice
  const day = formatDay(startedAt)
  const titlePart =
    bouldering && session.place ? t('tracker.bouldering.titleAt', { title: session.title, place: placeName(session.place) }) : session.title
  const headline = [titlePart, day, ...(session.endedAt ? [lengthText(startedAt, session.endedAt)] : [])].join(' · ')
  const totalsLine = bouldering
    ? [
        t('tracker.bouldering.sendCount', { count: boulder.sends }),
        ...(boulder.hardest ? [t('tracker.bouldering.hardestIs', { grade: gradeLabel(t, system, boulder.hardest) })] : []),
        t('tracker.bouldering.flashCount', { count: boulder.flashes }),
      ].join(' · ')
    : `${t('tracker.log.setCount', { count: totals.sets })} · ${t('tracker.log.lifted', { volume: formatVolume(totals.volumeKg) })}`
  // Public shows every exercise or problem; the preview lists the first few
  const details = bouldering
    ? session.climbs.map(climbLine)
    : session.exercises
        .map((exercise) => ({ name: exercise.name, sets: describeSets(session.mode, exercise) }))
        .filter((exercise) => exercise.sets !== null)
        .map((exercise) => `${exercise.name} ${exercise.sets}`)
  const shown = bouldering ? 3 : 2
  const setsLine = [
    ...details.slice(0, shown),
    ...(details.length > shown ? [t('tracker.log.andMore', { count: details.length - shown })] : []),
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

      {bouldering ? (
        <dl className="grid max-w-2xl grid-cols-3 gap-3">
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.bouldering.sends')}</dt>
            <dd className={statValue}>{boulder.sends}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.bouldering.hardest')}</dt>
            <dd className={statValue}>{boulder.hardest ? gradeLabel(t, system, boulder.hardest) : '–'}</dd>
          </div>
          <div className={statBox}>
            <dt className={statLabel}>{t('tracker.bouldering.flashes')}</dt>
            <dd className={statValue}>{boulder.flashes}</dd>
          </div>
        </dl>
      ) : (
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
      )}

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
          {/* What a visitor sees: nothing for Only me and Community, the totals for a public summary,
              and the sets or problems too for Public */}
          {session.visibility === 'private' || session.visibility === 'community' ? (
            <p className="mt-2 text-sm">
              {t(session.visibility === 'private' ? 'tracker.log.previewPrivate' : 'tracker.log.previewCommunity')}
            </p>
          ) : (
            <>
              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white">{headline}</p>
              <p className="text-sm">{totalsLine}</p>
              {session.visibility === 'public' && setsLine && <p className="mt-1 text-sm">{setsLine}</p>}
            </>
          )}
          {session.visibility === 'summary' && (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.log.previewMembers')}</p>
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

      {issues.length > 0 && (
        <div className="max-w-2xl rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
          <p className="font-semibold">{t('tracker.log.problems.title')}</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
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
          disabled={issues.length > 0 || busy}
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
