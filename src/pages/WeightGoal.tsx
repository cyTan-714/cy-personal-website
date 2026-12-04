import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { accentButton, secondaryButton } from '../components/buttonStyles'
import { fieldLabel, formError, textInput } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import KgStepper from '../components/tracker/KgStepper'
import { usePageMeta } from '../hooks/usePageMeta'
import { today } from '../lib/pendingSession'
import {
  GOAL_DIRECTIONS,
  addDays,
  daysBetween,
  deleteGoal,
  formatDate,
  formatWeight,
  getWeight,
  readWeight,
  saveGoal,
  type GoalDirection,
  type WeightOverview,
} from '../lib/tracker'

// The arrow on each direction button: up, down, or level
const DIRECTION_ICONS: Record<GoalDirection, string> = {
  gain: 'M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6',
  lose: 'M22 17 13.5 8.5 8.5 13.5 2 7M16 17h6v-6',
  keep: 'M5 9h14M5 15h14',
}

const directionButton = 'flex h-21 flex-col items-center justify-center gap-1.5 rounded-2xl border text-[15px] font-semibold transition'
const directionChosen = 'border-accent-600 bg-accent-50 text-slate-900 dark:border-accent-400 dark:bg-accent-400/10 dark:text-white'
const directionIdle =
  'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'

// Setting or changing your body-weight goal: gain, lose or keep, a target weight, and a date if you
// like. Nothing is suggested: a new goal's target starts at your current weight, and you move it.
export default function WeightGoal() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.goal.title') })
  const [overview, setOverview] = useState<WeightOverview | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [direction, setDirection] = useState<GoalDirection | null>(null)
  const [target, setTarget] = useState('')
  const [dateOn, setDateOn] = useState(false)
  const [date, setDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [todayDate] = useState(() => today())

  useEffect(() => {
    let cancelled = false
    getWeight()
      .then((loaded) => {
        if (cancelled) return
        setOverview(loaded)
        if (loaded.goal) {
          setDirection(loaded.goal.direction)
          setTarget(formatWeight(loaded.goal.targetKg))
          setDateOn(loaded.goal.targetDate !== null)
          setDate(loaded.goal.targetDate ?? '')
        } else if (loaded.latest) {
          setTarget(formatWeight(loaded.latest.weightKg))
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  const latest = overview?.latest ?? null
  const goal = overview?.goal ?? null
  const current = latest?.weightKg ?? 0
  const targetKg = readWeight(target)
  const diff = targetKg === null ? null : Math.round((targetKg - current) * 10) / 10
  // The target has to fit the direction: above your current weight to gain, below it to lose
  const fits =
    direction === 'keep' || (direction === 'gain' && diff !== null && diff > 0) || (direction === 'lose' && diff !== null && diff < 0)
  const days = dateOn && date !== '' ? daysBetween(todayDate, date) : null
  const dateOk = !dateOn || (days !== null && days > 0)
  const canSave = latest !== null && direction !== null && targetKg !== null && fits && dateOk && !saving
  const longDate = (day: string) => formatDate(day, { day: 'numeric', month: 'short', year: 'numeric' })
  const shortDate = (day: string) => formatDate(day, { day: 'numeric', month: 'short' })

  // The line under the target: where you are now, and how far the target is from it
  function caption() {
    const now = formatWeight(current)
    if (targetKg === null || diff === null) return t('tracker.goal.summary.badTarget')
    const amount = formatWeight(Math.abs(diff))
    if (direction === 'keep') return diff === 0 ? t('tracker.goal.nowOnIt', { weight: now }) : t('tracker.goal.nowAway', { weight: now, amount })
    if (direction === 'gain') {
      return diff > 0
        ? t('tracker.goal.nowToGain', { weight: now, amount })
        : t('tracker.goal.notAbove', { target: formatWeight(targetKg), weight: now })
    }
    if (direction === 'lose') {
      return diff < 0
        ? t('tracker.goal.nowToLose', { weight: now, amount })
        : t('tracker.goal.notBelow', { target: formatWeight(targetKg), weight: now })
    }
    return t('tracker.goal.now', { weight: now })
  }

  // The goal in one or two sentences, or what's still missing. The weekly amount is only your own
  // target and date divided out, never a suggestion.
  function summary() {
    if (direction === null) return t('tracker.goal.summary.pickDirection')
    if (targetKg === null || diff === null) return t('tracker.goal.summary.badTarget')
    if (!fits) return t('tracker.goal.summary.doesNotFit')
    if (!dateOk) return t('tracker.goal.summary.pickDate')
    const weight = formatWeight(targetKg)
    if (direction === 'keep') {
      return days !== null ? t('tracker.goal.summary.keepUntil', { weight, date: longDate(date) }) : t('tracker.goal.summary.keep', { weight })
    }
    const amount = formatWeight(Math.abs(diff))
    if (days === null) return t(direction === 'gain' ? 'tracker.goal.summary.gain' : 'tracker.goal.summary.lose', { amount })
    const pace = (Math.abs(diff) / (days / 7)).toLocaleString(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const weeks = Math.max(1, Math.round(days / 7))
    return t(direction === 'gain' ? 'tracker.goal.summary.gainBy' : 'tracker.goal.summary.loseBy', {
      amount,
      date: longDate(date),
      pace,
      count: weeks,
    })
  }

  // Where the goal starts, which the API decides: a goal you keep the direction of keeps its start;
  // a new goal, or a new direction, starts from your latest weigh-in
  function startNote() {
    if (!latest || direction === null) return null
    if (goal && goal.direction === direction) {
      return t('tracker.goal.startStays', { weight: formatWeight(goal.startKg), date: shortDate(goal.startDate) })
    }
    const from = { weight: formatWeight(latest.weightKg), date: shortDate(latest.date) }
    return goal ? t('tracker.goal.startsAgain', from) : t('tracker.goal.startsFrom', from)
  }

  async function save() {
    if (!canSave || direction === null || targetKg === null) return
    setSaving(true)
    setError(null)
    try {
      await saveGoal({ direction, targetKg, targetDate: dateOn ? date : null })
      navigate('/dashboard/weight')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    setError(null)
    try {
      await deleteGoal()
      navigate('/dashboard/weight')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/weight">{t('tracker.weight.title')}</BackLink>
      <PageHeader title={t('tracker.goal.title')} intro={t('tracker.goal.intro')} />

      {!overview && loadError && (
        <p role="alert" className={formError}>
          {loadError}
        </p>
      )}
      {!overview && !loadError && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.weight.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {overview && !latest && (
        <div className="max-w-2xl space-y-4">
          <p>{t('tracker.goal.needWeighIn')}</p>
          <Link to="/dashboard/weight" className={accentButton}>
            {t('tracker.goal.logFirst')}
          </Link>
        </div>
      )}

      {overview && latest && (
        <div className="max-w-2xl space-y-4">
          <section aria-labelledby="direction-label">
            <h2 id="direction-label" className="font-sans font-medium text-slate-900 dark:text-white">
              {t('tracker.goal.aimingFor')}
            </h2>
            <div role="group" aria-labelledby="direction-label" className="mt-2 grid grid-cols-3 gap-2">
              {GOAL_DIRECTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={direction === option}
                  onClick={() => setDirection(option)}
                  className={`${directionButton} ${direction === option ? directionChosen : directionIdle}`}
                >
                  <svg
                    aria-hidden="true"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={direction === option ? 'text-accent-700 dark:text-accent-400' : 'text-slate-400'}
                  >
                    <path d={DIRECTION_ICONS[option]} />
                  </svg>
                  {t(`tracker.goal.direction.${option}`)}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="target-label" className={`${plainTile} p-5`}>
            <h2 id="target-label" className="font-sans text-sm font-medium text-slate-700 dark:text-slate-300">
              {direction === 'keep' ? t('tracker.goal.keepLabel') : t('tracker.goal.targetLabel')}
            </h2>
            <div className="mt-2">
              <KgStepper
                id="goal-target"
                label={direction === 'keep' ? t('tracker.goal.keepLabel') : t('tracker.goal.targetLabel')}
                value={target}
                step={0.5}
                start={current}
                invalid={targetKg === null}
                describedBy="goal-caption"
                onChange={setTarget}
              />
            </div>
            <p
              id="goal-caption"
              className={`mt-3 text-center text-sm ${fits || direction === null ? 'text-slate-500 dark:text-slate-400' : 'font-medium text-slate-900 dark:text-white'}`}
            >
              {caption()}
            </p>
          </section>

          <section className={plainTile}>
            <div className="flex items-center gap-3 py-3 pr-3 pl-5">
              <div className="min-w-0 flex-1">
                <p id="date-switch-label" className="font-medium text-slate-900 dark:text-white">
                  {t('tracker.goal.targetDate')}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.goal.optional')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={dateOn}
                aria-labelledby="date-switch-label"
                onClick={() => setDateOn(!dateOn)}
                className="inline-flex h-11 w-16 shrink-0 items-center justify-center rounded-full"
              >
                <span className={`relative block h-8 w-13 rounded-full transition ${dateOn ? 'bg-accent-700 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'}`}>
                  <span className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${dateOn ? 'translate-x-5' : ''}`} />
                </span>
              </button>
            </div>
            {dateOn && (
              <div className="border-t border-slate-200 px-5 pt-3 pb-5 dark:border-slate-800">
                <label htmlFor="goal-date" className={fieldLabel}>
                  {t('tracker.goal.reachBy')}
                </label>
                <input
                  id="goal-date"
                  type="date"
                  value={date}
                  min={addDays(todayDate, 1)}
                  max={addDays(todayDate, 3650)}
                  onChange={(event) => setDate(event.target.value)}
                  className={textInput}
                />
              </div>
            )}
          </section>

          <div role="status" className="flex gap-3 rounded-2xl bg-accent-50 px-4 py-3.5 dark:bg-accent-400/10">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-accent-700 dark:text-accent-400">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="6" />
              <circle cx="12" cy="12" r="2" />
            </svg>
            <div>
              <p className="leading-relaxed text-slate-900 dark:text-white">{summary()}</p>
              {canSave && startNote() && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{startNote()}</p>}
            </div>
          </div>

          {error && (
            <p role="alert" className={formError}>
              {error}
            </p>
          )}

          <button type="button" disabled={!canSave} onClick={save} className={`${accentButton} w-full`}>
            {saving ? t('tracker.goal.saving') : t('tracker.goal.save')}
          </button>

          {goal &&
            (confirmRemove ? (
              <div className="rounded-xl bg-red-50 p-4 dark:bg-red-950/40">
                <p className="text-sm text-slate-900 dark:text-white">{t('tracker.goal.removeConfirm')}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" disabled={saving} onClick={remove} className={secondaryButton}>
                    {t('tracker.goal.removeYes')}
                  </button>
                  <button type="button" autoFocus onClick={() => setConfirmRemove(false)} className={secondaryButton}>
                    {t('tracker.goal.removeNo')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400"
              >
                {t('tracker.goal.remove')}
              </button>
            ))}
        </div>
      )}
    </div>
  )
}
