import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import FootFields from '../components/tracker/FootFields'
import LogFooter from '../components/tracker/LogFooter'
import LogHeader from '../components/tracker/LogHeader'
import RouteOutline from '../components/tracker/RouteOutline'
import SegmentPicker from '../components/tracker/SegmentPicker'
import { bigAccentButton, statLabel } from '../components/tracker/trackerStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { GpxError, readGpx, type GpxProblem } from '../lib/gpx'
import {
  findProblems,
  footTitle,
  loadPending,
  pastTimesOf,
  readFoot,
  savePending,
  withFoot,
  type PendingFoot,
  type PendingSession,
} from '../lib/pendingSession'
import {
  formatDay,
  formatDistance,
  formatMetres,
  formatMinutes,
  formatPace,
  formatTime,
  getSessions,
  isOnFoot,
  minutesBetween,
  secondsBetween,
  type SessionListItem,
} from '../lib/tracker'

// Why a file couldn't be used: one of readGpx's reasons, or too big to keep on this phone
type FileProblem = GpxProblem | 'tooBig' | 'unreadable'

const statBox = 'rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800'
const statValue = 'font-display text-xl font-semibold text-slate-900 tabular-nums dark:text-white'
const statUnit = 'ml-1 font-sans text-[13px] font-medium text-slate-500 dark:text-slate-400'

// A saved run or hike that started within this long of the file's start is probably the same one
const SAME_START_MS = 2 * 60_000

// Adding a run or hike, always afterwards (the tracker doesn't record GPS): from a GPX file your watch
// or app saved, read on this phone, or typed in by hand. Then the usual wrap-up (LogFinish) saves it.
// Like every logging screen, it's kept on this device as you go.
export default function LogFoot() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const id = useId()
  usePageMeta({ title: t('tracker.foot.addTitle') })
  const [session, setSession] = useState(() => loadPending())
  const [now] = useState(() => Date.now())
  const [tried, setTried] = useState(false) // Review was tapped, so what's missing shows
  const [reading, setReading] = useState(false)
  const [fileProblem, setFileProblem] = useState<FileProblem | null>(null)
  const [thinnedFrom, setThinnedFrom] = useState<number | null>(null)
  const [duplicate, setDuplicate] = useState<SessionListItem | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const start = session?.foot?.fileTimes?.startedAt ?? null

  // A file you might have imported before: your latest sessions, looked at once the file is read.
  // Only a warning, as two runs can start close together.
  useEffect(() => {
    if (!start) return
    let cancelled = false
    getSessions()
      .then((sessions) => {
        if (cancelled) return
        const same = sessions.find((item) => isOnFoot(item.type) && Math.abs(Date.parse(item.startedAt) - Date.parse(start)) < SAME_START_MS)
        setDuplicate(same ?? null)
      })
      .catch(() => {
        // Only the warning depends on it
      })
    return () => {
      cancelled = true
    }
  }, [start])

  if (!session || !session.foot || !isOnFoot(session.type)) {
    return <Navigate to="/dashboard/log" replace />
  }
  const foot = session.foot
  const type = session.type
  const fromFile = foot.how === 'file'
  const read = fromFile && foot.route !== null
  const problems = tried ? findProblems(session, now) : []
  const result = readFoot(foot, now)
  const distanceM = result.ok ? result.value.distanceM : null

  // Every change goes to the screen and to this device's storage at once. Returns whether it was kept.
  function update(next: PendingSession) {
    const current = { ...next, reviewing: false }
    setSession(current)
    return savePending(current)
  }

  // A title it gave itself follows the type and the start time; one you typed stays
  function retitle(current: PendingSession, nextType: 'run' | 'hike', nextFoot: PendingFoot) {
    const auto = isOnFoot(current.type) && current.title === footTitle(current.type, current.foot?.time ?? '')
    return auto ? footTitle(nextType, nextFoot.time) : current.title
  }

  function changeFoot(nextFoot: PendingFoot, nextType: 'run' | 'hike' = type) {
    update({ ...withFoot(session as PendingSession, nextFoot, Date.now()), type: nextType, title: retitle(session as PendingSession, nextType, nextFoot) })
  }

  // From a file to typing it in keeps what the file filled in, as numbers you can change, and lets go
  // of the route
  function changeHow(how: PendingFoot['how']) {
    setFileProblem(null)
    setDuplicate(null)
    if (how === 'hand') changeFoot({ ...foot, how, fromRoute: false, route: null, fileName: null, fileTimes: null })
    else changeFoot({ ...foot, how })
  }

  async function pickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so picking the same file again still counts
    if (!file) return
    setReading(true)
    setFileProblem(null)
    setDuplicate(null)
    try {
      const route = readGpx(await file.text())
      const times = route.startedAt && route.endedAt ? { startedAt: route.startedAt, endedAt: route.endedAt } : null
      // The fields under it hold the file's numbers too, so switching to By hand keeps them. A file
      // with no times lets go of the last file's, so you type this one's; times you typed stay.
      const shown = times ? pastTimesOf(times.startedAt, times.endedAt) : null
      const minutes = times ? minutesBetween(times.startedAt, times.endedAt) : null
      const keep = foot.fileTimes === null
      const nextFoot: PendingFoot = {
        ...foot,
        how: 'file',
        date: shown?.date ?? foot.date,
        time: shown?.time ?? (keep ? foot.time : ''),
        hours: minutes === null ? (keep ? foot.hours : '') : String(Math.floor(minutes / 60)),
        minutes: minutes === null ? (keep ? foot.minutes : '') : String(minutes % 60),
        distance: String(Math.round(route.distanceM / 10) / 100),
        climb: route.climbM === null ? '' : String(route.climbM),
        fromRoute: true,
        route: route.points,
        fileName: file.name,
        fileTimes: times,
      }
      const nextType = route.guess
      const next = {
        ...withFoot(session as PendingSession, nextFoot, Date.now()),
        type: nextType,
        title: retitle(session as PendingSession, nextType, nextFoot),
      }
      setThinnedFrom(route.thinnedFrom)
      if (!update(next)) setFileProblem('tooBig')
    } catch (err) {
      setFileProblem(err instanceof GpxError ? err.problem : 'unreadable')
    } finally {
      setReading(false)
    }
  }

  function review() {
    setTried(true)
    const current = session as PendingSession
    if (findProblems(current, Date.now()).length > 0 || (fromFile && !read)) return
    const next = { ...withFoot(current, foot, Date.now()), reviewing: true }
    setSession(next)
    // The wrap-up reads the session from storage: a route too long for this browser's storage would be
    // lost there, so it stays here and says so
    if (!savePending(next)) {
      setFileProblem('tooBig')
      return
    }
    navigate('/dashboard/log/finish')
  }

  const hint = read
    ? type === 'hike'
      ? t('tracker.foot.looksLikeHike', { pace: formatPace(distanceM, seconds(foot)) ?? '–', climb: foot.climb === '' ? '–' : formatMetres(Number(foot.climb)) })
      : t('tracker.foot.runHint')
    : type === 'hike'
      ? t('tracker.foot.hikeHint')
      : t('tracker.foot.runHint')

  // How long it took (from the file, or as typed) and the pace, for the stats under the route
  const tookSeconds = seconds(foot)
  const pace = formatPace(distanceM ?? Number(foot.distance) * 1000, tookSeconds)

  const reviewLabel = distanceM ? t('tracker.foot.reviewDistance', { distance: formatDistance(distanceM) }) : t('tracker.foot.review')

  // On phones the bottom padding keeps the end of the page clear of Review
  return (
    <div className="max-sm:pb-40">
      <meta name="robots" content="noindex" />
      <LogHeader backTo="/dashboard" backLabel={t('tracker.log.backHomeKept')} title={t('tracker.foot.addTitle')} />

      <div className="mt-3 max-w-2xl space-y-4 sm:mt-6">
        <SegmentPicker
          label={t('tracker.foot.how')}
          options={[
            { value: 'file', label: t('tracker.foot.fromFile') },
            { value: 'hand', label: t('tracker.foot.byHandShort') },
          ]}
          value={foot.how}
          onChange={changeHow}
        />

        {/* The file picker itself stays out of sight: the buttons below open it */}
        <input ref={fileInput} id={`${id}-file`} type="file" accept=".gpx,application/gpx+xml" onChange={pickFile} className="sr-only" tabIndex={-1} />

        {fromFile && !read && (
          <section aria-labelledby={`${id}-pick`} className="rounded-2xl border-2 border-dashed border-slate-300 px-4 py-5 text-center dark:border-slate-700">
            <h2 id={`${id}-pick`} className="font-sans text-base font-semibold text-slate-900 dark:text-white">
              {t('tracker.foot.pickTitle')}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-[13px] leading-snug text-slate-500 dark:text-slate-400">{t('tracker.foot.pickLine')}</p>
            <button type="button" disabled={reading} onClick={() => fileInput.current?.click()} className={`${bigAccentButton} mx-auto mt-3 max-w-xs`}>
              {reading ? t('tracker.foot.reading') : t('tracker.foot.chooseFile')}
            </button>
            <details className="mt-3 text-left text-[13px] leading-snug text-slate-600 dark:text-slate-300">
              <summary className="mx-auto flex min-h-11 w-fit cursor-pointer items-center font-semibold text-accent-700 dark:text-accent-400">
                {t('tracker.foot.howToExport')}
              </summary>
              <ul className="mt-1 list-disc space-y-1.5 pl-5">
                <li>{t('tracker.foot.exportZepp')}</li>
                <li>{t('tracker.foot.exportStrava')}</li>
                <li>{t('tracker.foot.exportAllTrails')}</li>
              </ul>
            </details>
          </section>
        )}

        {fileProblem && (
          <p role="alert" className="rounded-xl bg-red-50 p-3.5 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-300">
            {t(`tracker.foot.fileProblems.${fileProblem}`)}
          </p>
        )}

        {read && (
          <section aria-label={t('tracker.foot.yourFile')} className={`${plainTile} flex items-center gap-3 py-2.5 pr-2.5 pl-3`}>
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-300">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">{foot.fileName}</p>
              <p className="text-[13px] text-slate-500 dark:text-slate-400">
                {t('tracker.foot.readPoints', { count: foot.route?.length ?? 0, points: (foot.route?.length ?? 0).toLocaleString() })}
              </p>
            </div>
            <button
              type="button"
              disabled={reading}
              onClick={() => fileInput.current?.click()}
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {reading ? t('tracker.foot.reading') : t('tracker.foot.change')}
            </button>
          </section>
        )}
        {read && thinnedFrom !== null && (
          <p className="text-[13px] text-slate-500 dark:text-slate-400">{t('tracker.foot.thinned', { count: thinnedFrom, points: thinnedFrom.toLocaleString() })}</p>
        )}
        {duplicate && (
          <p role="status" className="rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            {t('tracker.foot.alreadySaved', { title: duplicate.title, day: formatDay(duplicate.startedAt) })}{' '}
            <Link to={`/dashboard/sessions/${duplicate.id}`} className="font-semibold underline">
              {t('tracker.foot.openIt')}
            </Link>
          </p>
        )}

        {(!fromFile || read) && (
          <div>
            <h2 className="mb-1.5 font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.foot.whatWasIt')}</h2>
            <SegmentPicker
              label={t('tracker.foot.whatWasIt')}
              options={[
                { value: 'run', label: t('tracker.foot.run') },
                { value: 'hike', label: t('tracker.foot.hike') },
              ]}
              value={type}
              onChange={(next) => changeFoot(foot, next)}
            />
            <p className="mt-1.5 px-0.5 text-[13px] text-slate-500 dark:text-slate-400">{hint}</p>
          </div>
        )}

        {read && foot.route && (
          <section aria-label={t('tracker.foot.routeAndTotals')} className={`${plainTile} p-3`}>
            <div className={`rounded-xl p-1 ${type === 'hike' ? 'bg-violet-50 dark:bg-violet-400/10' : 'bg-sky-50 dark:bg-sky-400/10'}`}>
              <RouteOutline points={foot.route} type={type} label={t('tracker.foot.outlineLabel')} className="h-28 w-full" />
            </div>
            <dl className="mt-2.5 grid grid-cols-2 gap-2">
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.foot.distance')}</dt>
                <dd className={statValue}>
                  {foot.distance}
                  <span className={statUnit}>{t('tracker.foot.kmUnit')}</span>
                </dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.foot.time')}</dt>
                <dd className={statValue}>{tookSeconds > 0 ? formatMinutes(Math.round(tookSeconds / 60)) : '–'}</dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.foot.climb')}</dt>
                <dd className={statValue}>
                  {foot.climb === '' ? '–' : foot.climb}
                  {foot.climb !== '' && <span className={statUnit}>{t('tracker.foot.metresUp')}</span>}
                </dd>
              </div>
              <div className={statBox}>
                <dt className={statLabel}>{t('tracker.foot.pace')}</dt>
                <dd className={statValue}>
                  {pace ?? '–'}
                  {pace && <span className={statUnit}>{t('tracker.foot.perKm')}</span>}
                </dd>
              </div>
            </dl>
            {foot.fileTimes && (
              <p className="mt-2.5 flex min-h-11 items-center justify-between gap-2 px-0.5 text-sm">
                <span className="text-slate-500 dark:text-slate-400">{t('tracker.log.when')}</span>
                <span className="text-right font-semibold text-slate-900 dark:text-white">
                  {t('tracker.foot.fileWhen', {
                    day: formatDay(foot.fileTimes.startedAt),
                    from: formatTime(foot.fileTimes.startedAt),
                    to: formatTime(foot.fileTimes.endedAt),
                  })}
                </span>
              </p>
            )}
          </section>
        )}

        {/* A file without times (a route drawn on a map, say) still needs the day and how long it took */}
        {(!fromFile || (read && !foot.fileTimes)) && (
          <div className={`${plainTile} p-3.5`}>
            {read && <p className="mb-3 text-[13px] text-slate-600 dark:text-slate-300">{t('tracker.foot.noTimesInFile')}</p>}
            <FootFields foot={foot} onChange={(next) => changeFoot(next)} />
          </div>
        )}

        {(!fromFile || read) && (
          <div>
            <label htmlFor={`${id}-title`} className={fieldLabel}>
              {t('tracker.foot.title')}
            </label>
            <input
              id={`${id}-title`}
              type="text"
              maxLength={60}
              autoComplete="off"
              value={session.title}
              onChange={(event) => update({ ...session, title: event.target.value })}
              className={textInput}
            />
          </div>
        )}

        {problems.length > 0 && (
          <div role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <p className="font-semibold">{t('tracker.log.problems.title')}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        )}
        {tried && fromFile && !read && !fileProblem && (
          <p role="alert" className={formError}>
            {t('tracker.foot.pickFirst')}
          </p>
        )}
      </div>

      {/* Until a file is read, Choose a GPX file is the only thing to do, so there's no Review */}
      {fromFile && !read ? null : (
        <LogFooter>
          <button type="button" disabled={reading} onClick={review} className={bigAccentButton}>
            {reviewLabel}
          </button>
          <p className="mt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
            {fromFile ? t('tracker.foot.fileStaysHere') : t('tracker.foot.chooseNext')}
          </p>
        </LogFooter>
      )}
    </div>
  )
}

// How long it took, in seconds: from the file to the second, or as typed
function seconds(foot: PendingFoot) {
  if (foot.fileTimes) return secondsBetween(foot.fileTimes.startedAt, foot.fileTimes.endedAt)
  return (Number(foot.hours.trim() || 0) * 60 + Number(foot.minutes.trim() || 0)) * 60
}
