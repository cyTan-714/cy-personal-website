import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../auth/authContext'
import MemberAvatar from '../components/publicTracker/MemberAvatar'
import Scene from '../components/scene/Scene'
import ScenePip from '../components/scene/ScenePip'
import AvatarSheet from '../components/tracker/AvatarSheet'
import DisplayNameSetting from '../components/tracker/DisplayNameSetting'
import HandleSetting from '../components/tracker/HandleSetting'
import InstallSheet from '../components/tracker/InstallSheet'
import NotificationSetting from '../components/tracker/NotificationSetting'
import CoachNoteSetting from '../components/tracker/CoachNoteSetting'
import { choiceButton, choiceChosen, choiceIdle } from '../components/buttonStyles'
import RestTimerSetting from '../components/tracker/RestTimerSetting'
import SettingDrawer from '../components/tracker/SettingDrawer'
import StepStepper from '../components/tracker/StepStepper'
import Switch from '../components/tracker/Switch'
import VisibilityChoice from '../components/tracker/VisibilityChoice'
import WeeklyTargetSetting from '../components/tracker/WeeklyTargetSetting'
import { useMedia } from '../hooks/useMedia'
import { usePageMeta } from '../hooks/usePageMeta'
import { usePushSettings, type Push } from '../hooks/usePushSettings'
import { phonePlatform } from '../lib/install'
import { CHINESE_READY, LANGUAGES, LANGUAGE_NAMES, htmlLang, switchLanguage } from '../lib/language'
import { formatKg, formatRest, getSettings, saveSettings, type TrackerSettings } from '../lib/tracker'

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

// Each drawer's tile: its colour and its drawing
const TILES = {
  language: { tone: '#1f9ae0', icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2c5 5.5 5 14.5 0 20-5-5.5-5-14.5 0-20' },
  notifications: { tone: '#e5408f', icon: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0' },
  coach: { tone: '#0f9f70', icon: 'M21 12a8 8 0 0 1-11.6 7.2L4 21l1.8-5A8 8 0 1 1 21 12' },
  week: { tone: '#ef6a13', icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 11.5v1' },
  rest: { tone: '#0c93cf', icon: 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 9v4l2.5 2M9 2h6' },
  profile: { tone: '#8155ee', icon: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8' },
  sharing: { tone: '#d4553a', icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8' },
  steps: { tone: '#5f7086', icon: 'M4 20h4v-5h4v-5h4V5h4' },
} as const

type DrawerKey = keyof typeof TILES

// Your tracker settings. Each change is saved straight away, like most settings screens on a phone. The page is Pip's
// workshop (Part 151): a chest with a drawer for each kind of setting, which says what it's set to now.
export default function Settings() {
  const { t, i18n } = useTranslation()
  const { auth } = useAuth()
  const user = auth.status === 'signedIn' ? auth.user : null
  const push = usePushSettings()
  // Beside the chest there's always something on the board; on phones all the drawers can be closed
  const beside = useMedia('(width >= 40rem)')
  const [picked, setPicked] = useState<DrawerKey | 'none'>()
  const open = picked === undefined || (picked === 'none' && beside) ? (beside ? 'profile' : 'none') : picked
  const [choosingAvatar, setChoosingAvatar] = useState(false)
  const [installing, setInstalling] = useState(false)
  const platform = phonePlatform()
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

  // The coach's note saves on its own endpoint, so it goes past save(), but a later save must not put the old one back
  function setCoachNote(coachNoteOn: boolean) {
    if (saved.current) saved.current = { ...saved.current, coachNoteOn }
    setSettings((now) => now && { ...now, coachNoteOn })
  }

  // On a phone the app is on, whether it's on; anywhere else, what the account gets on the phones that have it
  function notificationsValue({ device, settings: { kudos, notes } }: Push) {
    if (device === 'on') return t('tracker.settings.drawer.on')
    if (device === 'computer') return t(`tracker.settings.drawer.${kudos && notes ? 'bothOn' : kudos ? 'kudosOn' : notes ? 'notesOn' : 'off'}`)
    return t('tracker.settings.drawer.off')
  }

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

  const languages = CHINESE_READY || i18n.language === 'zh'
  // How many drawers there are, for the chest beside the board to share its height between them
  const drawers = 5 + Number(languages) + Number(push !== null) + Number(settings?.coachNoteOn !== undefined)

  // Everything a drawer needs but what's in it
  function drawer(key: DrawerKey, title: string, value: string) {
    return { ...TILES[key], title, value, open: open === key, beside, onToggle: () => setPicked(open === key ? 'none' : key) }
  }

  return (
    <>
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

      <Scene look="workshop" title={t('tracker.settings.title')}>
        <div className="workshop-face">
          {!settings && error && status === 'idle' && (
            <p role="alert" className="scene-note scene-problem">
              {error}
            </p>
          )}

          {!settings && !error && (
            <div aria-live="polite" className="scene-note">
              <p>{t('tracker.settings.loading')}</p>
              <p>{t('auth.wakeNote')}</p>
            </div>
          )}

          {settings && (
            <ul className="drawers" style={{ '--drawers': drawers } as CSSProperties}>
              {/* First, because someone looking for it may not be able to read the rest. It only changes
                  this device for now (no API call), so it's saved straight away like the bar's button. */}
              {languages && (
                <SettingDrawer {...drawer('language', t('tracker.settings.language'), LANGUAGE_NAMES[i18n.language === 'zh' ? 'zh' : 'en'])}>
                  <div role="group" aria-label={t('tracker.settings.language')} aria-describedby="language-hint" className="flex flex-wrap gap-2">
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
                </SettingDrawer>
              )}

              {/* This phone's notifications and the account's switches; not there until the API has its keys */}
              {push && (
                <SettingDrawer {...drawer('notifications', t('tracker.notifications.title'), notificationsValue(push))}>
                  <NotificationSetting push={push} onInstall={() => setInstalling(true)} />
                </SettingDrawer>
              )}

              {/* The weekly coach's note on Home (Part 110), when the API knows about it */}
              {settings.coachNoteOn !== undefined && (
                <SettingDrawer {...drawer('coach', t('tracker.coach.settingTitle'), t(settings.coachNoteOn ? 'tracker.settings.drawer.coachOn' : 'tracker.settings.drawer.off'))}>
                  <CoachNoteSetting on={settings.coachNoteOn} onChange={setCoachNote} />
                </SettingDrawer>
              )}

              <SettingDrawer {...drawer('week', t('tracker.settings.weeklyTargetTitle'), t('tracker.settings.drawer.week', { count: settings.weeklyTarget }))}>
                <WeeklyTargetSetting value={settings.weeklyTarget} onChange={(weeklyTarget) => save({ ...settings, weeklyTarget })} />
              </SettingDrawer>

              <SettingDrawer
                {...drawer(
                  'rest',
                  t('tracker.settings.restTimer'),
                  settings.restTimerOn ? t('tracker.settings.drawer.rest', { time: formatRest(settings.restSeconds) }) : t('tracker.settings.drawer.off'),
                )}
              >
                <RestTimerSetting
                  on={settings.restTimerOn}
                  seconds={settings.restSeconds}
                  onToggle={(restTimerOn) => save({ ...settings, restTimerOn })}
                  onSeconds={(restSeconds) => save({ ...settings, restSeconds })}
                />
              </SettingDrawer>

              <SettingDrawer {...drawer('profile', t('tracker.settings.drawer.profile'), user?.displayName || t('tracker.settings.drawer.noName'))}>
                <div className="drawer-who">
                  {/* Your picture as everyone else sees it. The choices are in the same sheet as on More. */}
                  <button type="button" onClick={() => setChoosingAvatar(true)} className="drawer-avatar">
                    <MemberAvatar name={user?.displayName ?? null} avatar={user?.avatar} size="lg" />
                    <span>{t('avatar.change')}</span>
                  </button>
                  <DisplayNameSetting />
                  <HandleSetting />
                </div>
              </SettingDrawer>

              <SettingDrawer {...drawer('sharing', t('tracker.settings.sharing'), t(`tracker.visibility.${settings.defaultVisibility}`))}>
                <p id="visibility-label" className="font-medium text-slate-900 dark:text-white">
                  {t('tracker.settings.defaultVisibility')}
                </p>
                {/* The same four choices as a session's own page, saved as soon as you pick one */}
                <VisibilityChoice
                  labelledBy="visibility-label"
                  value={settings.defaultVisibility}
                  onChange={(defaultVisibility) => save({ ...settings, defaultVisibility })}
                />
                {settings.notesOn !== undefined && (
                  <div className="mt-4 flex items-center gap-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <div className="min-w-0 flex-1">
                      <p id="notes-on-label" className="font-medium text-slate-900 dark:text-white">
                        {t('tracker.settings.notesOn')}
                      </p>
                      <p id="notes-on-hint" className="text-sm text-slate-500 dark:text-slate-400">
                        {t('tracker.settings.notesOnHint')}
                      </p>
                    </div>
                    <Switch on={settings.notesOn} onChange={(notesOn) => save({ ...settings, notesOn })} labelledBy="notes-on-label" describedBy="notes-on-hint" />
                  </div>
                )}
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
              </SettingDrawer>

              <SettingDrawer
                {...drawer(
                  'steps',
                  t('tracker.settings.weightSteps'),
                  t('tracker.settings.drawer.steps', { steps: STEP_ROWS.map((row) => formatKg(settings[row.key])).join(' · ') }),
                )}
              >
                <p className="text-sm text-slate-500 dark:text-slate-400">{t('tracker.settings.weightStepsHint')}</p>
                {/* On a phone each stepper sits under its name, so the three rows line up whatever the
                    hint's length; from sm up they sit side by side */}
                <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
                  {STEP_ROWS.map((row) => (
                    <li key={row.key} className="flex flex-col items-start gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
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
              </SettingDrawer>
            </ul>
          )}
        </div>
        <ScenePip move="list" className="workshop-pip" />
      </Scene>

      {choosingAvatar && <AvatarSheet onClose={() => setChoosingAvatar(false)} />}
      {installing && platform && <InstallSheet platform={platform} onClose={() => setInstalling(false)} />}
    </>
  )
}
