import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { choiceButton, choiceChosen, choiceIdle, stepperButton } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import StepStepper from '../components/tracker/StepStepper'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  REST_OPTIONS,
  VISIBILITIES,
  formatRest,
  getSettings,
  saveSettings,
  type TrackerSettings,
} from '../lib/tracker'

type StepKey = 'barbellStep' | 'dumbbellStep' | 'machineStep'

// The weekly target the API takes: 1 to 14 sessions a week
const MIN_TARGET = 1
const MAX_TARGET = 14

// The three weight steps: which setting, its name, and a hint about what uses it
const STEP_ROWS = [
  { key: 'barbellStep', label: 'tracker.equipment.barbell', hint: 'tracker.settings.barbellExamples' },
  { key: 'dumbbellStep', label: 'tracker.equipment.dumbbell', hint: 'tracker.settings.dumbbellExamples' },
  { key: 'machineStep', label: 'tracker.settings.machineAndCable', hint: 'tracker.settings.machineExamples' },
] as const

// A copy of the settings with one weight step changed
function withStep(settings: TrackerSettings, key: StepKey, value: number): TrackerSettings {
  const next = { ...settings }
  next[key] = value
  return next
}

// Your tracker settings. Each change is saved straight away, like most settings screens on a phone.
export default function Settings() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.settings.title') })
  const [settings, setSettings] = useState<TrackerSettings | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [error, setError] = useState<string | null>(null)
  // useRef keeps a value between renders without causing one, like a property on an object.
  // saved: the settings the server last confirmed, to go back to if a save fails.
  // latestSave: counts the saves, so only the answer to the newest one changes the status.
  const saved = useRef<TrackerSettings | null>(null)
  const latestSave = useRef(0)

  useEffect(() => {
    let cancelled = false
    getSettings()
      .then((loaded) => {
        if (cancelled) return
        saved.current = loaded
        setSettings(loaded)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Shows the change straight away, then saves all the settings in the background
  function save(next: TrackerSettings) {
    setSettings(next)
    setStatus('saving')
    setError(null)
    latestSave.current += 1
    const thisSave = latestSave.current
    saveSettings(next)
      .then((confirmed) => {
        if (thisSave !== latestSave.current) return
        saved.current = confirmed
        setStatus('saved')
      })
      .catch((err: unknown) => {
        if (thisSave !== latestSave.current) return
        setSettings(saved.current)
        setStatus('failed')
        setError(err instanceof Error ? err.message : String(err))
      })
  }

  return (
    <div className="space-y-8">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard">{t('nav.dashboard')}</BackLink>
      <PageHeader title={t('tracker.settings.title')} intro={t('tracker.settings.intro')} />

      {/* The save status, read out by screen readers as it changes */}
      <p aria-live="polite" className="min-h-6 text-sm">
        {status === 'saving' && <span className="text-slate-500 dark:text-slate-400">{t('tracker.settings.saving')}</span>}
        {status === 'saved' && <span className="text-accent-700 dark:text-accent-400">{t('tracker.settings.saved')}</span>}
        {status === 'failed' && error && (
          <span className={formError}>{t('tracker.settings.notSaved', { message: error })}</span>
        )}
      </p>

      {!settings && error && status === 'idle' && (
        <p role="alert" className={formError}>
          {error}
        </p>
      )}

      {!settings && !error && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.settings.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {settings && (
        <div className="max-w-2xl space-y-4">
          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.weeklyTargetTitle')}</SectionHeading>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p id="weekly-target-label" className="font-medium text-slate-900 dark:text-white">
                  {t('tracker.settings.weeklyTarget')}
                </p>
                <p id="weekly-target-hint" className="text-sm text-slate-500 dark:text-slate-400">
                  {t('tracker.settings.weeklyTargetHint')}
                </p>
              </div>
              <div
                role="group"
                aria-labelledby="weekly-target-label"
                aria-describedby="weekly-target-hint"
                className="flex shrink-0 items-center gap-1"
              >
                <button
                  type="button"
                  aria-label={t('tracker.settings.fewerSessions')}
                  disabled={settings.weeklyTarget <= MIN_TARGET}
                  onClick={() => save({ ...settings, weeklyTarget: settings.weeklyTarget - 1 })}
                  className={stepperButton}
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M5 12h14" />
                  </svg>
                </button>
                <span aria-live="polite" className="min-w-24 text-center font-display text-base font-semibold text-slate-900 tabular-nums dark:text-white">
                  {t('tracker.settings.sessionsAWeek', { count: settings.weeklyTarget })}
                </span>
                <button
                  type="button"
                  aria-label={t('tracker.settings.moreSessions')}
                  disabled={settings.weeklyTarget >= MAX_TARGET}
                  onClick={() => save({ ...settings, weeklyTarget: settings.weeklyTarget + 1 })}
                  className={stepperButton}
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                </button>
              </div>
            </div>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.duringSession')}</SectionHeading>
            <div className="mt-4 flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p id="rest-timer-label" className="font-medium text-slate-900 dark:text-white">
                  {t('tracker.settings.restTimer')}
                </p>
                <p id="rest-timer-hint" className="text-sm text-slate-500 dark:text-slate-400">
                  {t('tracker.settings.restTimerHint')}
                </p>
              </div>
              {/* role="switch" tells screen readers this is an on/off switch, and aria-checked says which */}
              <button
                type="button"
                role="switch"
                aria-checked={settings.restTimerOn}
                aria-labelledby="rest-timer-label"
                aria-describedby="rest-timer-hint"
                onClick={() => save({ ...settings, restTimerOn: !settings.restTimerOn })}
                className="inline-flex h-11 w-16 shrink-0 items-center justify-center rounded-full"
              >
                <span
                  className={`relative block h-8 w-13 rounded-full transition ${
                    settings.restTimerOn ? 'bg-accent-700 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${
                      settings.restTimerOn ? 'translate-x-5' : ''
                    }`}
                  />
                </span>
              </button>
            </div>

            {settings.restTimerOn && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span id="rest-length-label" className="text-sm font-medium text-slate-900 dark:text-white">
                  {t('tracker.settings.restLength')}
                </span>
                <div role="group" aria-labelledby="rest-length-label" className="flex flex-wrap gap-2">
                  {REST_OPTIONS.map((seconds) => (
                    <button
                      key={seconds}
                      type="button"
                      aria-pressed={settings.restSeconds === seconds}
                      aria-label={t('tracker.settings.seconds', { count: seconds })}
                      onClick={() => save({ ...settings, restSeconds: seconds })}
                      className={`${choiceButton} font-display tabular-nums ${
                        settings.restSeconds === seconds ? choiceChosen : choiceIdle
                      }`}
                    >
                      {formatRest(seconds)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.sharing')}</SectionHeading>
            <p id="visibility-label" className="mt-4 font-medium text-slate-900 dark:text-white">
              {t('tracker.settings.defaultVisibility')}
            </p>
            <div
              role="group"
              aria-labelledby="visibility-label"
              className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-950"
            >
              {VISIBILITIES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={settings.defaultVisibility === value}
                  onClick={() => save({ ...settings, defaultVisibility: value })}
                  className={`min-h-11 rounded-lg text-sm font-semibold transition ${
                    settings.defaultVisibility === value
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t(`tracker.visibility.${value}`)}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {t(`tracker.visibilityHint.${settings.defaultVisibility}`)}
            </p>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.weightSteps')}</SectionHeading>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.settings.weightStepsHint')}</p>
            <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
              {STEP_ROWS.map((row) => (
                <li key={row.key} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white">{t(row.label)}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{t(row.hint)}</p>
                  </div>
                  <StepStepper
                    label={t(row.label)}
                    value={settings[row.key]}
                    onChange={(value) => save(withStep(settings, row.key, value))}
                  />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.settings.ownStepNote')}</p>
          </section>
        </div>
      )}
    </div>
  )
}
