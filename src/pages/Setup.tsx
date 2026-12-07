import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { formError } from '../components/formStyles'
import { tile } from '../components/layoutStyles'
import RestTimerSetting from '../components/tracker/RestTimerSetting'
import VisibilityChoice from '../components/tracker/VisibilityChoice'
import WeeklyTargetSetting from '../components/tracker/WeeklyTargetSetting'
import { bigAccentButton } from '../components/tracker/trackerStyles'
import { usePageMeta } from '../hooks/usePageMeta'
import { getSettings, saveSettings, type TrackerSettings } from '../lib/tracker'

// The first-time setup the welcome card on Home opens: sessions a week, who sees new sessions, and the
// rest timer. Unlike Settings, nothing is saved until Save, so you can try the choices first. Save also
// tells the API you've set up (setUp: true), which ticks the step on the welcome card, then goes Home.
export default function Setup() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  usePageMeta({ title: t('tracker.setup.title') })
  // Your settings as they'll be saved: a new account's defaults to begin with (3 a week, only me, 2 minutes)
  const [settings, setSettings] = useState<TrackerSettings | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getSettings()
      .then((loaded) => {
        if (!cancelled) setSettings(loaded)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function save(current: TrackerSettings) {
    setSaving(true)
    setError(null)
    try {
      await saveSettings({ ...current, setUp: true })
      navigate('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard">{t('tracker.tabs.home')}</BackLink>
      <PageHeader title={t('tracker.setup.title')} intro={t('tracker.setup.intro')} />

      {!settings && loadError && (
        <p role="alert" className={formError}>
          {loadError}
        </p>
      )}
      {!settings && !loadError && (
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
              <WeeklyTargetSetting value={settings.weeklyTarget} onChange={(weeklyTarget) => setSettings({ ...settings, weeklyTarget })} />
            </div>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.sharing')}</SectionHeading>
            <p id="setup-visibility-label" className="mt-4 font-medium text-slate-900 dark:text-white">
              {t('tracker.setup.whoSees')}
            </p>
            <VisibilityChoice
              labelledBy="setup-visibility-label"
              value={settings.defaultVisibility}
              onChange={(defaultVisibility) => setSettings({ ...settings, defaultVisibility })}
            />
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('tracker.setup.perSession')}</p>
          </section>

          <section className={`${tile} p-6`}>
            <SectionHeading>{t('tracker.settings.duringSession')}</SectionHeading>
            <div className="mt-4">
              <RestTimerSetting
                on={settings.restTimerOn}
                seconds={settings.restSeconds}
                onToggle={(restTimerOn) => setSettings({ ...settings, restTimerOn })}
                onSeconds={(restSeconds) => setSettings({ ...settings, restSeconds })}
              />
            </div>
          </section>

          <div>
            <button type="button" disabled={saving} onClick={() => save(settings)} className={bigAccentButton}>
              {saving ? t('tracker.settings.saving') : t('tracker.setup.save')}
            </button>
            {saving && <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>}
            {error && (
              <p role="alert" className={`mt-3 ${formError}`}>
                {error}
              </p>
            )}
            <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('tracker.setup.stepsNote')}{' '}
              <Link to="/dashboard/settings" className="font-medium text-accent-700 hover:underline dark:text-accent-400">
                {t('tracker.setup.openSettings')}
              </Link>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
