import { useTranslation } from 'react-i18next'
import type { Push } from '../../hooks/usePushSettings'
import { phonePlatform } from '../../lib/install'
import { primaryButton, secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'

type SwitchRowProps = {
  id: string
  label: string
  hint: string
  on: boolean
  onChange: (on: boolean) => void
  divided?: boolean
}

// One on/off row, the same switch as the rest timer's
function SwitchRow({ id, label, hint, on, onChange, divided = false }: SwitchRowProps) {
  return (
    <li className={`flex items-center gap-4 py-3 ${divided ? 'border-t border-slate-200 dark:border-slate-800' : ''}`}>
      <div className="min-w-0 flex-1">
        <p id={`${id}-label`} className="font-medium text-slate-900 dark:text-white">
          {label}
        </p>
        <p id={`${id}-hint`} className="text-sm text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        onClick={() => onChange(!on)}
        className="inline-flex h-11 w-16 shrink-0 items-center justify-center rounded-full"
      >
        <span className={`relative block h-8 w-13 rounded-full transition ${on ? 'bg-accent-700 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'}`}>
          <span className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
        </span>
      </button>
    </li>
  )
}

const quietButton =
  'inline-flex min-h-11 items-center px-3 text-sm font-medium text-slate-600 transition hover:text-slate-900 disabled:opacity-60 dark:text-slate-300 dark:hover:text-white'

type Props = {
  push: Push // from usePushSettings, which Settings asks for, so the closed drawer can say if they're on
  onInstall: () => void // shows how to install the app
}

// Settings > Notifications. Two parts, like the API: whether THIS phone gets notifications (the box,
// which signs the phone up or off), and which ones the account gets (the switches, the same on every
// phone). Only the installed app on a phone can turn them on (CY, 14 Dec); a computer or a browser tab
// says where to go instead, and can still change the switches.
export default function NotificationSetting({ push, onInstall }: Props) {
  const { t } = useTranslation()
  const { settings, device, busy, tested, error, switchOn, switchOff, test, change } = push
  const os = phonePlatform() === 'ios' ? 'ios' : 'android'
  const title = 'mt-1 font-semibold text-slate-900 dark:text-white'
  const text = 'mt-0.5 text-sm text-slate-500 dark:text-slate-400'

  return (
    <>
      <div aria-live="polite" className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800/60">
        <p className="text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400">
          {t(device === 'computer' ? 'tracker.notifications.thisComputer' : 'tracker.notifications.thisPhone')}
        </p>

        {device === 'computer' && (
          <>
            <p className={title}>{t('tracker.notifications.computerTitle')}</p>
            <p className={text}>{t('tracker.notifications.computerText')}</p>
          </>
        )}

        {device === 'browserTab' && (
          <>
            <p className={title}>{t('tracker.notifications.browserTitle')}</p>
            <p className={text}>{t(`tracker.notifications.browserText.${os}`)}</p>
            <button type="button" onClick={onInstall} className={`${secondaryButton} mt-3`}>
              {t('tracker.notifications.install')}
            </button>
          </>
        )}

        {device === 'unsupported' && (
          <>
            <p className={title}>{t('tracker.notifications.unsupportedTitle')}</p>
            <p className={text}>{t('tracker.notifications.unsupportedText')}</p>
          </>
        )}

        {device === 'off' && (
          <>
            <p className={title}>{t('tracker.notifications.offTitle')}</p>
            <p className={text}>{t('tracker.notifications.offText')}</p>
            <button type="button" disabled={busy} onClick={switchOn} className={`${primaryButton} mt-3 disabled:opacity-60`}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              {t(busy ? 'tracker.notifications.turningOn' : 'tracker.notifications.turnOn')}
            </button>
          </>
        )}

        {device === 'on' && (
          <>
            <p className="mt-1 flex items-center gap-1.5 font-semibold text-accent-700 dark:text-accent-400">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {t('tracker.notifications.onTitle')}
            </p>
            <p className={text}>{t('tracker.notifications.onText')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={test} className={`${secondaryButton} disabled:opacity-60`}>
                {t(tested ? 'tracker.notifications.testSent' : 'tracker.notifications.test')}
              </button>
              <button type="button" disabled={busy} onClick={switchOff} className={quietButton}>
                {t('tracker.notifications.turnOff')}
              </button>
            </div>
          </>
        )}

        {device === 'blocked' && (
          <>
            <p className={title}>{t('tracker.notifications.blockedTitle')}</p>
            <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm leading-snug text-amber-900 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200">
              {t(`tracker.notifications.blockedText.${os}`)}
            </p>
          </>
        )}
      </div>

      <ul className="mt-2">
        <SwitchRow
          id="push-kudos"
          label={t('tracker.notifications.kudos')}
          hint={t('tracker.notifications.kudosHint')}
          on={settings.kudos}
          onChange={(kudos) => change({ ...settings, kudos })}
        />
        {settings.notes !== undefined && (
          <SwitchRow
            id="push-notes"
            label={t('tracker.notifications.notes')}
            hint={t('tracker.notifications.notesHint')}
            on={settings.notes}
            onChange={(notes) => change({ ...settings, notes })}
            divided
          />
        )}
        {/* Only the site's owner approves sign-ups, so only the owner's answer has this (not null) */}
        {settings.newSignUps !== null && (
          <SwitchRow
            id="push-sign-ups"
            label={t('tracker.notifications.signUps')}
            hint={t('tracker.notifications.signUpsHint')}
            on={settings.newSignUps}
            onChange={(newSignUps) => change({ ...settings, newSignUps })}
            divided
          />
        )}
      </ul>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {t('tracker.notifications.accountNote')}
      </p>

      {error && (
        <p role="alert" className={`mt-3 ${formError}`}>
          {error}
        </p>
      )}
    </>
  )
}
