import { useEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import { useTranslation } from 'react-i18next'
import PipLoader from '../components/pip/PipLoader'
import ScaleCard from '../components/pip/ScaleCard'
import { formError } from '../components/formStyles'
import ChartBoard from '../components/weight/ChartBoard'
import DaySheet from '../components/weight/DaySheet'
import GoalSign from '../components/weight/GoalSign'
import RecentWeighIns from '../components/weight/RecentWeighIns'
import WeighPip from '../components/weight/WeighPip'
import WeightSlider from '../components/weight/WeightSlider'
import { useIsDark } from '../hooks/useIsDark'
import { usePageMeta } from '../hooks/usePageMeta'
import { useScreen } from '../hooks/useScreen'
import { today } from '../lib/pendingSession'
import { scaleMove } from '../lib/pip/scale'
import {
  MAX_WEIGHT,
  MIN_WEIGHT,
  dayLabel,
  daysBetween,
  deleteWeighIn,
  formatDate,
  formatKg,
  formatWeight,
  formatWeightChange,
  getWeight,
  readWeight,
  saveWeighIn,
  type WeighIn,
  type WeightOverview,
} from '../lib/tracker'
import { WEIGH_SCENES, place, sceneStyle, weighPicture } from '../lib/weighScene'

// Your body weight as Pip's weigh-in (Part 147): one painted picture, with today's weigh-in (or another day's) on the
// scale, your goal on the sign, the last 12 weeks on the board and your recent weigh-ins under it. One weigh-in a
// day: saving the same day again replaces it. Where everything goes is in lib/weighScene.ts.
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
  const input = useRef<HTMLInputElement>(null)
  const dark = useIsDark()
  const wide = useScreen() === 'desk'
  const scene = WEIGH_SCENES[wide ? 'wide' : 'phone']
  // The picture downloads while your weigh-ins do
  preload(weighPicture(scene, dark), { as: 'image', type: 'image/webp' })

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

  // Closing the days without choosing one goes back to today, so there's always a day to save
  function closeDays() {
    if (day === '') pickDay(today())
    setPickingDay(false)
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
    setOverview(await deleteWeighIn(date))
    if (date === day) {
      setStatus('idle')
      setChange(null)
    }
  }

  // "Today · Dec 3", "Yesterday · Dec 2", or just "Mon, Nov 30"
  const label = day === '' ? '' : dayLabel(day)
  const header = day === '' ? t('tracker.weight.pickDay') : label === formatDate(day) ? label : `${label} · ${formatDate(day, { day: 'numeric', month: 'short' })}`
  const digits = value.replace(/\D/g, '').length
  const savedAlready = overview?.entries.some((entry) => entry.date === day) ?? false
  const latest = overview?.latest ?? null
  const current = readWeight(value) ?? latest?.weightKg ?? null
  // Half a number ("6" on the way to "65") leaves the slider where it is
  const pointed = readWeight(value) ?? (value.trim() === '' ? (latest?.weightKg ?? null) : null)

  function type(next: string) {
    setValue(next)
    setStatus('idle')
    setChange(null)
  }

  // − and +: 0.1 kg down or up
  function bump(by: number) {
    if (current !== null) type(formatWeight(Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, Math.round((current + by) * 10) / 10))))
  }

  // The note hanging under the scale: what went wrong, how it went, or how to give your first number
  function note() {
    if (error) return error
    if (status === 'saving') return t('auth.wakeNote')
    if (status === 'saved') return change
    return !latest && value.trim() === '' ? t('tracker.weight.firstHint') : null
  }

  return (
    <>
      <meta name="robots" content="noindex" />
      {!overview && (
        <div className="space-y-6 py-6">
          <h1 className="sr-only">{t('tracker.weight.title')}</h1>
          {loadError ? (
            <p role="alert" className={formError}>
              {loadError}
            </p>
          ) : (
            // Pip weighing in until your weigh-ins arrive
            <PipLoader move={scaleMove} title={t('tracker.weight.loadingTitle')}>
              <ScaleCard />
            </PipLoader>
          )}
        </div>
      )}

      {overview && (
        <div className="weigh">
          <div className="weigh-scene" style={sceneStyle(scene)}>
            <img src={weighPicture(scene, dark)} alt="" className={`weigh-picture ${wide ? 'weigh-wide' : ''}`} />
            <h1 className="weigh-title" style={place(scene.title)}>
              {t('tracker.weight.sign')}
            </h1>
            <WeighPip scene={scene} />

            <section aria-labelledby="weigh-in-day">
              <div className="weigh-day" style={place(scene.day)}>
                <h2 id="weigh-in-day">{header}</h2>
                <button type="button" aria-haspopup="dialog" onClick={() => setPickingDay(true)}>
                  {t('tracker.weight.changeDay')}
                </button>
              </div>
              <button
                type="button"
                aria-label={t('tracker.weight.down', { value: formatKg(0.1) })}
                disabled={current === null || current <= MIN_WEIGHT}
                onClick={() => bump(-0.1)}
                className="weigh-step"
                style={place(scene.down)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
                  <path d="M5 12h14" />
                </svg>
              </button>
              <div className={`weigh-number ${digits > 3 ? 'weigh-number-long' : ''}`} style={place(scene.number)}>
                <input
                  id="weigh-in"
                  ref={input}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-label={t('tracker.weight.weightOn', { day: header })}
                  aria-invalid={error === t('tracker.weight.badWeight')}
                  aria-describedby="weigh-note"
                  value={value}
                  placeholder="0.0"
                  onChange={(event) => type(event.target.value)}
                  // as wide as its number, so "kg" stays right beside it
                  style={{ width: `${Math.max(3, digits) * 0.57 + 0.24}em` }}
                />
                <span aria-hidden="true">kg</span>
              </div>
              <button
                type="button"
                aria-label={t('tracker.weight.up', { value: formatKg(0.1) })}
                disabled={current === null || current >= MAX_WEIGHT}
                onClick={() => bump(0.1)}
                className="weigh-step"
                style={place(scene.up)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
                  <path d="M5 12h14M12 5v14" />
                </svg>
              </button>
              <WeightSlider value={pointed} onPick={(kg) => type(formatWeight(kg))} style={place(scene.slider)} />
              <button type="button" onClick={save} disabled={status === 'saving' || value.trim() === ''} className="weigh-save" style={place(scene.save)}>
                {status === 'saving'
                  ? t('tracker.weight.saving')
                  : status === 'saved'
                    ? t('tracker.weight.saved')
                    : savedAlready
                      ? t('tracker.weight.update')
                      : t('tracker.weight.save')}
              </button>
              <p id="weigh-note" role={error ? 'alert' : 'status'} className="weigh-note" style={place(scene.note)}>
                {note()}
              </p>
            </section>

            <GoalSign goal={overview.goal} latest={latest} scene={scene} />
            <ChartBoard entries={overview.entries} from={overview.from} to={overview.to} scene={scene} />
          </div>

          {/* Nothing to list before your first weigh-in: the board already says so */}
          {latest && <RecentWeighIns overview={overview} onEdit={editWeighIn} onDelete={remove} />}
        </div>
      )}
      {pickingDay && <DaySheet day={day} onPick={pickDay} onClose={closeDays} />}
    </>
  )
}
