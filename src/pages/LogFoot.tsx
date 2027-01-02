import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import RunOrHike from '../components/foot/RunOrHike'
import TrailMap from '../components/foot/TrailMap'
import TrailTabs from '../components/foot/TrailTabs'
import TrailTotals from '../components/foot/TrailTotals'
import Scene from '../components/scene/Scene'
import Coachmark from '../components/tracker/Coachmark'
import FootFields from '../components/tracker/FootFields'
import YardEnd from '../components/yard/YardEnd'
import { useFootGuide } from '../hooks/useFootGuide'
import { usePageMeta } from '../hooks/usePageMeta'
import { guideSteps, sampleFoot } from '../lib/footGuide'
import { GpxError, gpxAccept, readGpx, type GpxProblem } from '../lib/gpx'
import {
  clearPending,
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

// A saved run or hike that started within this long of the file's start is probably the same one
const SAME_START_MS = 2 * 60_000

// Adding a run or hike, always afterwards (the tracker doesn't record GPS): from a GPX file your watch
// or app saved, read on this phone, or typed in by hand. Then the usual wrap-up (LogFinish) saves it.
// Like every logging screen, it's kept on this device as you go. The page is Pip's trail map in the forest (Part 181): your
// route on a big paper map, the totals on four signs, and everything to choose or type on a wooden board.
export default function LogFoot() {
  const { t, i18n } = useTranslation()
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
  // The runs and hikes guide, for a member with no runs or hikes yet (it asks the API once)
  const guide = useFootGuide(Boolean(session?.foot))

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
  // The guide's steps, all on this screen. From Run or hike on, with no file read yet, it walks through
  // a sample hike instead, so a member without a file at hand still sees the whole way
  const steps = guideSteps(session.foot.how, session.foot.route !== null)
  const guideStep = guide.active ? steps.find((step) => !guide.seen.includes(step)) : undefined
  const guideAt = guideStep ? steps.indexOf(guideStep) : -1
  const guideBefore = guideAt > 0 ? steps[guideAt - 1] : undefined
  const guideMore = guideAt >= 0 && steps.slice(guideAt + 1).some((step) => !guide.seen.includes(step))
  const sample = session.foot.how === 'file' && session.foot.route === null && (guideStep === 'type' || guideStep === 'review' || guideStep === 'zones')
  const foot = sample ? sampleFoot(now) : session.foot
  const type = sample ? 'hike' : session.type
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

  // Discard session: let go of it on this device and go back to the start page, as the other logging
  // screens do
  function discard() {
    clearPending()
    navigate('/dashboard/log')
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

  // How long it took (from the file, or as typed) and the pace, for the signs under the map
  const tookSeconds = seconds(foot)
  const pace = formatPace(distanceM ?? Number(foot.distance.replace(',', '.')) * 1000, tookSeconds)

  const hint =
    type === 'run'
      ? t('tracker.foot.runHint')
      : read && pace
        ? t('tracker.foot.looksLikeHike', { pace, climb: foot.climb === '' ? '–' : formatMetres(Number(foot.climb)) })
        : t('tracker.foot.hikeHint')

  const reviewLabel = distanceM ? t('tracker.foot.reviewDistance', { distance: formatDistance(distanceM) }) : t('tracker.foot.review')

  const picker = (
    <button type="button" disabled={reading} onClick={() => fileInput.current?.click()} className="yard-done" data-words>
      <span>{reading ? t('tracker.foot.reading') : t('tracker.foot.chooseFile')}</span>
    </button>
  )
  // Something to choose or type on the board: only how to get the file, until one is read
  const open = !fromFile || read

  return (
    // While the guide shows, extra room under the page lets its last item scroll up far enough for
    // the pop-up to fit beside it on a small phone
    <div className={guideStep ? 'max-lg:pb-96' : undefined}>
      <Scene look="trailmap" title={t('tracker.foot.sign')} back={{ to: '/dashboard', label: t('tracker.tabs.home'), long: t('tracker.log.backHomeKept') }}>
        {/* The file picker itself stays out of sight: the buttons open it */}
        <input ref={fileInput} id={`${id}-file`} type="file" accept={gpxAccept()} onChange={pickFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
        <TrailTabs value={foot.how} onChange={changeHow} />
        <TrailMap foot={foot} type={type}>
          <h2>{t('tracker.foot.pickTitle')}</h2>
          <div data-guide="foot-file">{picker}</div>
        </TrailMap>
        <TrailTotals distance={foot.distance.trim()} seconds={tookSeconds} climb={foot.climb.trim()} pace={pace} />

        <section aria-label={t('tracker.foot.details')} className="cream foot-board">
          <div className="foot-sheet">
            {fileProblem && (
              <p role="alert" className="foot-note" data-tone="bad">
                {t(`tracker.foot.fileProblems.${fileProblem}`)}
              </p>
            )}
            {duplicate && (
              <p role="status" className="foot-note">
                {t('tracker.foot.alreadySaved', { title: duplicate.title, day: formatDay(duplicate.startedAt) })}{' '}
                <Link to={`/dashboard/sessions/${duplicate.id}`}>{t('tracker.foot.openIt')}</Link>
              </p>
            )}

            {!open && (
              <div className="foot-how">
                <h2>{t('tracker.foot.howToExport')}</h2>
                <p>{t('tracker.foot.pickLine')}</p>
                <ul>
                  <li>{t('tracker.foot.exportZepp')}</li>
                  <li>{t('tracker.foot.exportStrava')}</li>
                  <li>{t('tracker.foot.exportAllTrails')}</li>
                </ul>
              </div>
            )}

            {open && (
              <>
                <RunOrHike value={type} hint={hint} onChange={(next) => changeFoot(foot, next)} />
                {/* A file without times (a route drawn on a map, say) still needs the day and how long it took */}
                {(!fromFile || !foot.fileTimes) && (
                  <div className="foot-fields">
                    {read && <p>{t('tracker.foot.noTimesInFile')}</p>}
                    <FootFields foot={foot} onChange={(next) => changeFoot(next)} />
                  </div>
                )}
                <div className="foot-title">
                  <label htmlFor={`${id}-title`}>{t('tracker.foot.title')}</label>
                  <input
                    id={`${id}-title`}
                    type="text"
                    maxLength={60}
                    autoComplete="off"
                    value={sample ? footTitle('hike', foot.time) : session.title}
                    onChange={(event) => update({ ...session, title: event.target.value })}
                  />
                </div>
                {read && foot.fileTimes && (
                  <p className="foot-day">
                    {t('tracker.foot.fileWhen', {
                      day: formatDay(foot.fileTimes.startedAt),
                      from: formatTime(foot.fileTimes.startedAt),
                      to: formatTime(foot.fileTimes.endedAt),
                    })}
                  </p>
                )}
                {read && (
                  <div role="group" aria-label={t('tracker.foot.yourFile')} className="foot-file">
                    <p>
                      <b>{foot.fileName}</b>
                      <span>{t('tracker.foot.readPoints', { count: foot.route?.length ?? 0, points: (foot.route?.length ?? 0).toLocaleString(i18n.language) })}</span>
                    </p>
                    <button type="button" disabled={reading} onClick={() => fileInput.current?.click()} className="clay-button">
                      {reading ? t('tracker.foot.reading') : t('tracker.foot.change')}
                    </button>
                  </div>
                )}
                {read && thinnedFrom !== null && (
                  <p className="foot-small">{t('tracker.foot.thinned', { count: thinnedFrom, points: thinnedFrom.toLocaleString(i18n.language) })}</p>
                )}
              </>
            )}
          </div>

          {open && problems.length > 0 && (
            <div role="alert" className="foot-note">
              <b>{t('tracker.log.problems.title')}</b>
              <ul>
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          )}
          {open && (
            <>
              <button type="button" data-guide="foot-review" disabled={reading} onClick={review} className="foot-review">
                {reviewLabel}
              </button>
              <p className="foot-small">{fromFile ? t('tracker.foot.fileStaysHere') : t('tracker.foot.chooseNext')}</p>
            </>
          )}
        </section>

        <YardEnd onDiscard={discard}>
          {/* Privacy zones are set in Settings, but a first run or hike is when you think of them, so
              they're a tap away here too. The guide's last step points at this. */}
          <Link to="/dashboard/settings/privacy-zones" data-guide="foot-zones" className="foot-zones">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>
              {t('tracker.zones.title')}
              <small>{t('tracker.zones.settingsLine')}</small>
            </span>
          </Link>
          {/* Once the guide is over (seen, skipped, or you've runs or hikes already), it can play again */}
          {guide.over && (
            <button type="button" onClick={guide.replay}>
              {t('tracker.foot.guide.showMe')}
            </button>
          )}
        </YardEnd>
      </Scene>

      {guideStep && (
        <Coachmark
          key={guideStep}
          target={`foot-${guideStep}`}
          kicker={t('tracker.foot.guide.stepOf', { step: steps.indexOf(guideStep) + 1, total: steps.length })}
          dots={{ at: steps.indexOf(guideStep), of: steps.length }}
          title={t(`tracker.foot.guide.${guideStep}.title`)}
          body={guideStep === 'type' ? t(fromFile ? 'tracker.foot.guide.type.bodyFile' : 'tracker.foot.guide.type.bodyHand') : t(`tracker.foot.guide.${guideStep}.body`)}
          primary={{ label: guideMore ? t('tracker.foot.guide.next') : t('tracker.foot.guide.gotIt'), onClick: guideMore ? () => guide.see(guideStep) : guide.end }}
          note={sample ? t('tracker.foot.guide.sampleNote') : undefined}
          secondary={guideBefore ? { label: t('tracker.foot.guide.back'), onClick: () => guide.unsee(guideBefore) } : undefined}
          onSkip={guide.end}
        />
      )}
    </div>
  )
}

// How long it took, in seconds: from the file to the second, or as typed
function seconds(foot: PendingFoot) {
  if (foot.fileTimes) return secondsBetween(foot.fileTimes.startedAt, foot.fileTimes.endedAt)
  return (Number(foot.hours.trim() || 0) * 60 + Number(foot.minutes.trim() || 0)) * 60
}
