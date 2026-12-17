import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import AvatarSetting from '../components/tracker/AvatarSetting'
import DisplayNameSetting from '../components/tracker/DisplayNameSetting'
import HandleSetting from '../components/tracker/HandleSetting'
import NotificationSetting from '../components/tracker/NotificationSetting'
import CoachNoteSetting from '../components/tracker/CoachNoteSetting'
import { choiceButton, choiceChosen, choiceIdle } from '../components/buttonStyles'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import RestTimerSetting from '../components/tracker/RestTimerSetting'
import StepStepper from '../components/tracker/StepStepper'
import VisibilityChoice from '../components/tracker/VisibilityChoice'
import WeeklyTargetSetting from '../components/tracker/WeeklyTargetSetting'
import { usePageMeta } from '../hooks/usePageMeta'
import { CHINESE_READY, LANGUAGES, LANGUAGE_NAMES, htmlLang, switchLanguage } from '../lib/language'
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
  const { t, i18n } = useTranslation()
  usePageMeta({ title: t('tracker.settings.title') })
  const [settings, setSettings] = useState<TrackerSettings | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [error, setError] = useState<string | null>(null)
  // useRef keeps a value between renders without causing one, like a property on an object.
  // saved: the settings the server last confirmed, to go back to if a save fails.
  // latestSave: counts the saves, so only the answer to the newest one changes the status.
  const saved = useRef<TrackerSettings | null>(null)
  const latestSave = useRef(0)
  // The "Saved" message at the top fades out after a moment; a failed save stays until the next change
  const [toastHidden, setToastHidden] = useState(false)
  const hideToast = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(hideToast.current), [])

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
    clearTimeout(hideToast.current)
    setToastHidden(false)
    latestSave.current += 1
    const thisSave = latestSave.current
    saveSettings(next)
      .then((confirmed) => {
        if (thisSave !== latestSave.current) return
        saved.current = confirmed
        setStatus('saved')
        hideToast.current = setTimeout(() => setToastHidden(true), 2000)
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

      {/* The save status floats at the top centre, just under the site's bar, so nothing on the page
          moves. The box is always there (empty until the first change) so screen readers read it out
          as it changes. */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
        {status !== 'idle' && (
          <p
            aria-hidden={toastHidden}
            className={`flex max-w-sm items-center gap-2 border px-4 py-2 text-sm font-medium shadow-lg shadow-slate-900/10 motion-safe:transition motion-safe:duration-300 motion-safe:starting:-translate-y-2 motion-safe:starting:opacity-0 dark:shadow-black/40 ${
              toastHidden ? '-translate-y-2 opacity-0' : ''
            } ${
              status === 'failed'
                ? 'pointer-events-auto rounded-2xl border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200'
                : 'rounded-full border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {status === 'saved' && (
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-accent-700 dark:text-accent-400">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            )}
            {status === 'saving' && t('tracker.settings.saving')}
            {status === 'saved' && t('tracker.settings.saved')}
            {status === 'failed' && t('tracker.settings.notSaved', { message: error ?? '' })}
          </p>
        )}
      </div>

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
          {/* First, because someone looking for it may not be able to read the rest. It only changes
              this device for now (no API call), so it's saved straight away like the bar's button. */}
          {(CHINESE_READY || i18n.language === 'zh') && (
            <section className={`${tile} p-6`}>
              <SectionHeading>{t('tracker.settings.language')}</SectionHeading>
              <div role="group" aria-label={t('tracker.settings.language')} aria-describedby="language-hint" className="mt-4 flex flex-wrap gap-2">
                {LANGUAGES.map((language) => (
                  <button
                    key={language}
                    type="button"
                    lang={htmlLang(language)}
                    aria-pressed={i18n.language === language}
                    onClick={() => switchLanguage(language)}
                    className={`${choiceButton} ${i18n.language === language ? choiceChosen : choiceIdle}`}
                  >
                    {LANGUAGE_NAMES[language]}
                  </button>
                ))}
              </div>
              <p id="language-hint" className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {t('tracker.settings.languageHint')}
              </p>
            </section>
          )}

          {/* Second, after Language: this phone's notifications and the account's switches. It loads
              its own data and stays hidden until the API has its keys. */}
          <NotificationSetting />

          {/* The weekly coach's note on Home (Part 110), when the API knows about it */}
          {settings.coachNoteOn !== undefined && <CoachNoteSetting initialOn={settings.coachNoteOn} />}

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
              <AvatarSetting />
            </div>
            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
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
            {/* Privacy zones have a page of their own: a map to place them on, and a list */}
            <Link
              to="/dashboard/settings/privacy-zones"
              className="group mt-4 flex min-h-12 items-center gap-3 border-t border-slate-200 pt-4 dark:border-slate-800"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">
                  {t('tracker.zones.title')}
                </span>
                <span className="block text-sm text-slate-500 dark:text-slate-400">{t('tracker.zones.settingsLine')}</span>
              </span>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-400 dark:text-slate-500">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </Link>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.weightSteps')}</SectionHeading>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('tracker.settings.weightStepsHint')}</p>
            {/* On a phone each stepper sits under its name, so the three rows line up whatever the
                hint's length; from sm up they sit side by side */}
            <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
              {STEP_ROWS.map((row) => (
                <li key={row.key} className="flex flex-col items-start gap-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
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
