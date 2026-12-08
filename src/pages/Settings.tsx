import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import DisplayNameSetting from '../components/tracker/DisplayNameSetting'
import HandleSetting from '../components/tracker/HandleSetting'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import RestTimerSetting from '../components/tracker/RestTimerSetting'
import StepStepper from '../components/tracker/StepStepper'
import VisibilityChoice from '../components/tracker/VisibilityChoice'
import WeeklyTargetSetting from '../components/tracker/WeeklyTargetSetting'
import { usePageMeta } from '../hooks/usePageMeta'
import { getSettings, saveSettings, type TrackerSettings } from '../lib/tracker'

type StepKey = 'barbellStep' | 'dumbbellStep' | 'machineStep'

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
      <BackLink to="/dashboard/more">{t('tracker.tabs.more')}</BackLink>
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
            <div className="mt-4">
              <WeeklyTargetSetting value={settings.weeklyTarget} onChange={(weeklyTarget) => save({ ...settings, weeklyTarget })} />
            </div>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.duringSession')}</SectionHeading>
            <div className="mt-4">
              <RestTimerSetting
                on={settings.restTimerOn}
                seconds={settings.restSeconds}
                onToggle={(restTimerOn) => save({ ...settings, restTimerOn })}
                onSeconds={(restSeconds) => save({ ...settings, restSeconds })}
              />
            </div>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.sharing')}</SectionHeading>
            <div className="mt-4">
              <DisplayNameSetting />
            </div>
            <div className="mt-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <HandleSetting />
            </div>
            <p id="visibility-label" className="mt-4 border-t border-slate-200 pt-4 font-medium text-slate-900 dark:border-slate-800 dark:text-white">
              {t('tracker.settings.defaultVisibility')}
            </p>
            {/* The same four choices as a session's own page, saved as soon as you pick one */}
            <VisibilityChoice
              labelledBy="visibility-label"
              value={settings.defaultVisibility}
              onChange={(defaultVisibility) => save({ ...settings, defaultVisibility })}
            />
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
