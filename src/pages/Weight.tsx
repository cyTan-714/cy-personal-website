import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import PipLoader from '../components/pip/PipLoader'
import ScaleCard from '../components/pip/ScaleCard'
import { accentButton, rowIconButton, secondaryButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import KgStepper from '../components/tracker/KgStepper'
import PastDayPicker from '../components/tracker/PastDayPicker'
import WeightChart from '../components/tracker/WeightChart'
import { usePageMeta } from '../hooks/usePageMeta'
import { today } from '../lib/pendingSession'
import { scaleScene } from '../lib/pip/scale'
import {
  dayLabel,
  daysBetween,
  deleteWeighIn,
  formatDate,
  formatWeight,
  formatWeightChange,
  getWeight,
  goalProgress,
  readWeight,
  saveWeighIn,
  type WeighIn,
  type WeightOverview,
} from '../lib/tracker'

// How many weigh-ins the Recent list shows
const RECENT_COUNT = 7

// Your body weight: today's weigh-in (or another day's), your goal, the last 12 weeks as a chart
// and your recent weigh-ins. One weigh-in a day: saving the same day again replaces it.
export default function Weight() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.weight.title') })
  const [overview, setOverview] = useState<WeightOverview | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // The day being logged, like "2026-12-03", and its weight as typed
  const [day, setDay] = useState(() => today())
  const [value, setValue] = useState('')
  const [pickingDay, setPickingDay] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState<string | null>(null)
  // After a save: the change since the weigh-in before it, like "+0.3 kg since Tuesday."
  const [change, setChange] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    getWeight()
      .then((loaded) => {
        if (cancelled) return
        setOverview(loaded)
        // Today's weigh-in if there is one, otherwise your latest, as a starting point
        const start = loaded.entries.find((entry) => entry.date === today()) ?? loaded.latest
        if (start) setValue(formatWeight(start.weightKg))
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // "yesterday", "Tuesday" for a day in the last week, or "Nov 26" for an older one
  function sinceLabel(date: string) {
    const ago = daysBetween(date, today())
    if (ago === 1) return t('tracker.weight.sinceYesterday')
    if (ago > 1 && ago < 7) return formatDate(date, { weekday: 'long' })
    return formatDate(date, { day: 'numeric', month: 'short' })
  }

  // The line under Save: the change since your weigh-in before this one, when this one is your
  // latest. A change the way your goal points gets a "Nice".
  function changeLine(result: WeightOverview, savedDay: string) {
    const { latest, previous, goal } = result
    if (!latest || latest.date !== savedDay || !previous) return null
    const delta = Math.round((latest.weightKg - previous.weightKg) * 10) / 10
    const since = sinceLabel(previous.date)
    if (delta === 0) return t('tracker.weight.sameAs', { since })
    const line = t('tracker.weight.changeSince', { change: formatWeightChange(delta), since })
    if (goal?.direction === 'gain' && delta > 0) return `${line} ${t('tracker.weight.keepEating')}`
    if (goal?.direction === 'lose' && delta < 0) return `${line} ${t('tracker.weight.keepGoing')}`
    return line
  }

  // Picks another day. A day you've weighed in already shows its weight, ready to change.
  function pickDay(date: string) {
    setDay(date)
    setStatus('idle')
    setChange(null)
    setError(null)
    const existing = overview?.entries.find((entry) => entry.date === date)
    if (existing) setValue(formatWeight(existing.weightKg))
  }

  // From the Recent list: that day's weigh-in goes into the form above, to change it
  function editWeighIn(entry: WeighIn) {
    pickDay(entry.date)
    setPickingDay(false)
    setValue(formatWeight(entry.weightKg))
    input.current?.focus()
  }

  async function save() {
    const kg = readWeight(value)
    if (day === '') {
      setError(t('tracker.weight.pickDay'))
      return
    }
    if (kg === null) {
      setError(t('tracker.weight.badWeight'))
      return
    }
    setError(null)
    setStatus('saving')
    try {
      const result = await saveWeighIn(day, kg)
      setOverview(result)
      setChange(changeLine(result, day))
      setStatus('saved')
      setPickingDay(false)
    } catch (err) {
      setStatus('idle')
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function remove(date: string) {
    setDeleting(true)
    setError(null)
    try {
      setOverview(await deleteWeighIn(date))
      setConfirmDelete(null)
      if (date === day) {
        setStatus('idle')
        setChange(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setDeleting(false)
    }
  }

  // "Today · Thu, Dec 3", "Yesterday · Wed, Dec 2", or just "Mon, Nov 30"
  const label = day === '' ? '' : dayLabel(day)
  const header = day === '' ? t('tracker.weight.pickDay') : label === formatDate(day) ? label : `${label} · ${formatDate(day)}`
  const savedAlready = overview?.entries.some((entry) => entry.date === day) ?? false
  const recent = overview ? [...overview.entries].reverse().slice(0, RECENT_COUNT) : []
  const goal = overview?.goal ?? null
  const latest = overview?.latest ?? null
  const progress = goal && latest ? goalProgress(goal, latest.weightKg) : null

  // "3.6 kg to go" or "Reached" for gain and lose; for keep, how far you are from it
  function distance() {
    if (!goal || !progress) return ''
    if (goal.direction !== 'keep') {
      return progress.toGo > 0 ? t('tracker.weight.toGo', { weight: formatWeight(progress.toGo) }) : t('tracker.weight.reached')
    }
    if (progress.offBy === 0) return t('tracker.weight.onIt')
    const weight = formatWeight(Math.abs(progress.offBy))
    return progress.offBy > 0 ? t('tracker.weight.above', { weight }) : t('tracker.weight.below', { weight })
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <PageHeader title={t('tracker.weight.title')} intro={t('tracker.weight.intro')} />

      {!overview && loadError && (
        <p role="alert" className={formError}>
          {loadError}
        </p>
      )}
      {/* Pip weighing in until your weigh-ins arrive */}
      {!overview && !loadError && (
        <PipLoader scene={scaleScene} stillAt={3200} viewBox="-40 -58 80 70" title={t('tracker.weight.loadingTitle')}>
          <ScaleCard />
        </PipLoader>
      )}

      {overview && (
        <div className="max-w-2xl space-y-6">
          <section aria-labelledby="weigh-in-day" className={`${plainTile} p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h2 id="weigh-in-day" className="font-sans text-sm font-medium text-slate-500 dark:text-slate-400">
                {header}
              </h2>
              <button
                type="button"
                aria-expanded={pickingDay}
                onClick={() => setPickingDay(!pickingDay)}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-700 hover:underline dark:text-accent-400"
              >
                {t('tracker.weight.changeDay')}
              </button>
            </div>
            {pickingDay && (
              <div className="mt-2 mb-4">
                <PastDayPicker value={day} onChange={pickDay} />
              </div>
            )}
            <div className="mt-2">
              <KgStepper
                id="weigh-in"
                label={t('tracker.weight.weightOn', { day: header })}
                value={value}
                step={0.1}
                start={latest?.weightKg}
                invalid={error === t('tracker.weight.badWeight')}
                inputRef={input}
                onChange={(next) => {
                  setValue(next)
                  setStatus('idle')
                  setChange(null)
                }}
              />
            </div>
            {/* Before your first weigh-in there's no number to start from, so say how to give one */}
            {!latest && value.trim() === '' && (
              <p className="mt-1 text-center text-sm text-slate-500 dark:text-slate-400">{t('tracker.weight.firstHint')}</p>
            )}
            <button
              type="button"
              onClick={save}
              disabled={status === 'saving' || value.trim() === ''}
              className={`${accentButton} mt-4 w-full`}
            >
              {status === 'saving'
                ? t('tracker.weight.saving')
                : status === 'saved'
                  ? t('tracker.weight.saved')
                  : savedAlready
                    ? t('tracker.weight.update')
                    : t('tracker.weight.save')}
            </button>
            {status === 'saved' && change && (
              <p role="status" className="mt-3 text-center text-sm font-medium text-accent-700 dark:text-accent-400">
                {change}
              </p>
            )}
            {status === 'saving' && <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>}
            {error && (
              <p role="alert" className={`mt-3 ${formError}`}>
                {error}
              </p>
            )}
          </section>

          {latest &&
            (goal && progress ? (
              <section aria-labelledby="goal-line">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <h2 id="goal-line" className="font-sans font-medium text-slate-900 dark:text-white">
                    {t(`tracker.weight.goalLine.${goal.direction}`, { weight: formatWeight(goal.targetKg) })}
                  </h2>
                  <span className="flex items-baseline gap-3">
                    <span className="text-slate-500 dark:text-slate-400">{distance()}</span>
                    <Link
                      to="/dashboard/weight/goal"
                      className="-my-3 inline-flex min-h-11 items-center font-semibold text-accent-700 hover:underline dark:text-accent-400"
                    >
                      {t('tracker.weight.changeGoal')}
                    </Link>
                  </span>
                </div>
                {goal.direction !== 'keep' && (
                  <div
                    role="img"
                    aria-label={t('tracker.dashboard.goalProgress', {
                      percent: Math.round(progress.share * 100),
                      start: formatWeight(goal.startKg),
                      target: formatWeight(goal.targetKg),
                    })}
                    className="mt-2 h-2 rounded-full bg-accent-100 dark:bg-accent-400/15"
                  >
                    <div className="h-full rounded-full bg-accent-600 dark:bg-accent-400" style={{ width: `${Math.round(progress.share * 100)}%` }} />
                  </div>
                )}
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('tracker.weight.started', {
                    weight: formatWeight(goal.startKg),
                    date: formatDate(goal.startDate, { day: 'numeric', month: 'short' }),
                  })}
                  {goal.targetDate &&
                    ` · ${t('tracker.weight.by', { date: formatDate(goal.targetDate, { day: 'numeric', month: 'short', year: 'numeric' }) })}`}
                </p>
              </section>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <p>{t('tracker.weight.noGoal')}</p>
                <Link to="/dashboard/weight/goal" className={secondaryButton}>
                  {t('tracker.weight.setGoal')}
                </Link>
              </div>
            ))}

          {/* A goal starts from your latest weigh-in, so there's nothing to set before the first */}
          {!latest && <p className="text-sm">{t('tracker.weight.goalAfterFirst')}</p>}

          <section className={`${plainTile} p-5`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <SectionHeading>{t('tracker.weight.chartTitle')}</SectionHeading>
              {overview.entries.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span aria-hidden="true" className="h-0.5 w-3.5 rounded-full bg-accent-600 dark:bg-accent-400" />
                  {t('tracker.weight.average')}
                </span>
              )}
            </div>
            <WeightChart entries={overview.entries} from={overview.from} to={overview.to} />
          </section>

          {/* Nothing to list before your first weigh-in: the chart above already says so */}
          {latest && (
            <section aria-labelledby="recent-weigh-ins">
              <h2 id="recent-weigh-ins" className="font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
                {t('tracker.weight.recent')}
              </h2>
              {recent.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.weight.noEntries')}</p>
              ) : (
                <ul className={`${plainTile} mt-2 divide-y divide-slate-200 dark:divide-slate-800`}>
                  {recent.map((entry) => (
                    <li key={entry.date} className="px-4">
                      {confirmDelete === entry.date ? (
                        <div className="py-3">
                          <p className="text-sm text-slate-900 dark:text-white">
                            {t('tracker.weight.deleteConfirm', { day: dayLabel(entry.date) })}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button type="button" disabled={deleting} onClick={() => remove(entry.date)} className={secondaryButton}>
                              {t('tracker.weight.deleteYes')}
                            </button>
                            <button type="button" autoFocus onClick={() => setConfirmDelete(null)} className={secondaryButton}>
                              {t('tracker.weight.deleteNo')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => editWeighIn(entry)}
                            className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 text-left"
                          >
                            <span className="text-sm">{dayLabel(entry.date)}</span>
                            <span className="font-display font-semibold text-slate-900 tabular-nums dark:text-white">
                              {t('tracker.weight.pointValue', { weight: formatWeight(entry.weightKg) })}
                            </span>
                            <span className="sr-only">{t('tracker.weight.editHint')}</span>
                          </button>
                          <button
                            type="button"
                            aria-label={t('tracker.weight.delete', { day: dayLabel(entry.date) })}
                            onClick={() => setConfirmDelete(entry.date)}
                            className={`${rowIconButton} -mr-2`}
                          >
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6l-1 14H6L5 6" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
