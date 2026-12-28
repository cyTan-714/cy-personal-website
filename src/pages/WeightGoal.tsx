import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { formError } from '../components/formStyles'
import PipLoader from '../components/pip/PipLoader'
import ScaleCard from '../components/pip/ScaleCard'
import KgStepper from '../components/tracker/KgStepper'
import GoalWalk from '../components/weight/GoalWalk'
import { useIsDark } from '../hooks/useIsDark'
import { usePageMeta } from '../hooks/usePageMeta'
import { trailShare } from '../lib/goalTrail'
import { today } from '../lib/pendingSession'
import { scaleMove } from '../lib/pip/scale'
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

// Setting or changing your body-weight goal: gain, lose or keep, a target weight, and a date if you
// like. Nothing is suggested: a new goal's target starts at your current weight, and you move it.
// The page is one painted trail (Part 149): Pip walks from your start to the flag at your target, and the choices are on
// wooden boards. Phones and tablets have a hill with one board under it, computers a mountain with four boards in front.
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
  const pictures = `/images/island/v1/${useIsDark() ? 'night' : 'day'}`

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

  // The sign at the start of the trail: this goal's own start, or your latest weigh-in for a new goal or direction
  const startKg = goal && goal.direction === direction ? goal.startKg : current
  const note = canSave ? startNote() : null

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
    <>
      <meta name="robots" content="noindex" />
      {!overview && (
        <div className="space-y-6 py-6">
          <h1 className="sr-only">{t('tracker.goal.title')}</h1>
          {loadError ? (
            <p role="alert" className={formError}>
              {loadError}
            </p>
          ) : (
            <PipLoader move={scaleMove} title={t('tracker.weight.loadingTitle')}>
              <ScaleCard />
            </PipLoader>
          )}
        </div>
      )}

      {overview && (
        <div className="goal">
          <div className="goal-scene">
            <picture>
              <source media="(width >= 80rem)" srcSet={`${pictures}/goal-wide.webp`} />
              <img src={`${pictures}/goal-phone.webp`} alt="" className="goal-picture" />
            </picture>
            <h1 className="goal-title">{t('tracker.goal.title')}</h1>
            <Link to="/dashboard/weight" className="goal-back">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              <span>{t('tracker.weight.title')}</span>
            </Link>
            {latest && (
              <GoalWalk
                share={trailShare(direction, startKg, targetKg, current, fits)}
                start={formatWeight(startKg)}
                now={formatWeight(current)}
                target={targetKg === null ? '–' : formatWeight(targetKg)}
              />
            )}
          </div>

          {!latest && (
            <div className="goal-board">
              {/* what the painted boards on computers are for */}
              <section className="goal-aim goal-later">
                <h2>{t('tracker.goal.aimingFor')}</h2>
              </section>
              <section className="goal-target goal-later">
                <h2>{t('tracker.goal.targetLabel')}</h2>
              </section>
              <section className="goal-date goal-later">
                <h2>{t('tracker.goal.targetDate')}</h2>
              </section>
              <section className="goal-finish">
                <p className="goal-summary">{t('tracker.goal.needWeighIn')}</p>
                <Link to="/dashboard/weight" className="goal-save">
                  {t('tracker.goal.logFirst')}
                </Link>
              </section>
            </div>
          )}

          {latest && (
            <div className="goal-board">
              <section aria-labelledby="direction-label" className="goal-aim">
                <h2 id="direction-label">{t('tracker.goal.aimingFor')}</h2>
                <div role="group" aria-labelledby="direction-label">
                  {GOAL_DIRECTIONS.map((option) => (
                    <button key={option} type="button" aria-pressed={direction === option} onClick={() => setDirection(option)}>
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d={DIRECTION_ICONS[option]} />
                      </svg>
                      {t(`tracker.goal.direction.${option}`)}
                    </button>
                  ))}
                </div>
              </section>

              <section aria-labelledby="target-label" className="goal-target">
                <h2 id="target-label">{direction === 'keep' ? t('tracker.goal.keepLabel') : t('tracker.goal.targetLabel')}</h2>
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
                <p id="goal-caption" className={fits || direction === null ? '' : 'goal-caption-off'}>
                  {caption()}
                </p>
              </section>

              <section aria-labelledby="date-switch-label" className="goal-date">
                <div>
                  <h2 id="date-switch-label">{t('tracker.goal.targetDate')}</h2>
                  <p>{t('tracker.goal.optional')}</p>
                  <button type="button" role="switch" aria-checked={dateOn} aria-labelledby="date-switch-label" onClick={() => setDateOn(!dateOn)}>
                    <span />
                  </button>
                </div>
                {dateOn && (
                  <input
                    type="date"
                    aria-label={t('tracker.goal.reachBy')}
                    value={date}
                    min={addDays(todayDate, 1)}
                    max={addDays(todayDate, 3650)}
                    onChange={(event) => setDate(event.target.value)}
                  />
                )}
              </section>

              <section className="goal-finish">
                {goal && confirmRemove ? (
                  <>
                    <p className="goal-summary">{t('tracker.goal.removeConfirm')}</p>
                    {error && <p role="alert">{error}</p>}
                    {/* its own key, so it's a new button: the focus only moves to one that has just appeared */}
                    <button key="keep" type="button" autoFocus onClick={() => setConfirmRemove(false)} className="goal-save">
                      {t('tracker.goal.removeNo')}
                    </button>
                    <button type="button" disabled={saving} onClick={remove} className="goal-remove-yes">
                      {t('tracker.goal.removeYes')}
                    </button>
                  </>
                ) : (
                  <>
                    <div role="status">
                      <p className="goal-summary">{summary()}</p>
                      {note && !error && <p>{note}</p>}
                    </div>
                    {error && <p role="alert">{error}</p>}
                    <button type="button" disabled={!canSave} onClick={save} className="goal-save">
                      {saving ? t('tracker.goal.saving') : t('tracker.goal.save')}
                    </button>
                    {goal && (
                      <button type="button" onClick={() => setConfirmRemove(true)} className="goal-remove">
                        {t('tracker.goal.remove')}
                      </button>
                    )}
                  </>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </>
  )
}
