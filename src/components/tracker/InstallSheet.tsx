import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { accentButton, secondaryButton } from '../buttonStyles'
import Dialog from '../Dialog'
import { canPromptInstall, limits, onInstallPromptChange, promptInstall, type PhonePlatform } from '../../lib/install'

type Props = {
  platform: PhonePlatform
  onClose: () => void
}

type View = 'list' | 'steps' | 'installing'

const ink = 'font-semibold text-slate-900 dark:text-white'

// A small grey key with an icon, like the buttons the steps tell you to tap
function Key({ children }: { children: ReactNode }) {
  return (
    <span className="mx-0.5 inline-flex size-6 items-center justify-center rounded-md bg-slate-100 align-[-6px] text-slate-900 dark:bg-slate-800 dark:text-white">
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  )
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-100 text-sm font-bold text-accent-800 dark:bg-accent-400/15 dark:text-accent-300">
        {n}
      </span>
      <span className="min-w-0 pt-0.5 text-sm leading-relaxed">{children}</span>
    </li>
  )
}

// More > Install the app. First "Before you install": what the app can and can't do on this phone, so
// nobody is surprised later. "Got it, show me how" leads to the steps: Share, then Add to Home Screen on
// iPhone, or Chrome's own Install question on Android (the menu steps when Chrome has none to offer).
export default function InstallSheet({ platform, onClose }: Props) {
  const { t } = useTranslation()
  const [view, setView] = useState<View>('list')
  const canPrompt = useSyncExternalStore(onInstallPromptChange, canPromptInstall, () => false)
  const ios = platform === 'ios'

  // iPhone names the Home Screen icon after the page title, and the steps send you to Share while this is
  // open, so the title says Tracker until it closes
  useEffect(() => {
    if (!ios) return
    const before = document.title
    document.title = t('install.appName')
    return () => {
      document.title = before
    }
  }, [ios, t])

  async function install() {
    if (await promptInstall()) setView('installing')
  }

  const title = view === 'list' ? t('install.beforeTitle') : t('install.stepsTitle')

  return (
    <Dialog
      title={title}
      onClose={onClose}
      sheet
      footer={
        view === 'list' ? (
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <button type="button" onClick={onClose} className={`${secondaryButton} justify-center`}>
              {t('install.notNow')}
            </button>
            <button type="button" onClick={() => setView('steps')} className={accentButton}>
              {t('install.showMe')}
            </button>
          </div>
        ) : (
          <button type="button" onClick={onClose} className={`${secondaryButton} w-full justify-center`}>
            {t('install.done')}
          </button>
        )
      }
    >
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-accent-700 text-white dark:bg-accent-400 dark:text-slate-950">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
          </svg>
        </span>
        <p className="text-sm leading-snug text-slate-500 dark:text-slate-400">
          {view === 'list' ? t(ios ? 'install.beforeIntroIos' : 'install.beforeIntroAndroid') : t(ios ? 'install.stepsIntroIos' : 'install.stepsIntroAndroid')}
        </p>
      </div>

      {view === 'list' && (
        <ul className="mt-4 space-y-3">
          {limits[platform].map(({ key, good }) => (
            <li key={key} className="flex items-start gap-3">
              <span
                className={`mt-px flex size-6.5 shrink-0 items-center justify-center rounded-full ${
                  good ? 'bg-accent-100 text-accent-800 dark:bg-accent-400/15 dark:text-accent-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <svg role="img" aria-label={good ? t('install.good') : t('install.limit')} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d={good ? 'M20 6 9 17l-5-5' : 'M5 12h14'} />
                </svg>
              </span>
              <span className="min-w-0">
                <span className={`block text-sm ${ink}`}>{t(`install.limits.${key}.title`)}</span>
                <span className="block text-[13px] leading-snug text-slate-500 dark:text-slate-400">{t(`install.limits.${key}.text`)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {view === 'steps' && (
        <>
          <button type="button" onClick={() => setView('list')} className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent-700 hover:underline dark:text-accent-400">
            <span aria-hidden="true">←</span> {t('install.beforeTitle')}
          </button>
          {ios ? (
            <>
              <ol className="mt-2 space-y-3.5">
                <Step n={1}>
                  {t('install.ios.share')}{' '}
                  <Key>
                    <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
                  </Key>
                  <span className="mt-0.5 block text-[13px] text-slate-500 dark:text-slate-400">
                    {t('install.ios.shareMore')}{' '}
                    <Key>
                      <path d="M6 12h.01M12 12h.01M18 12h.01" />
                    </Key>
                  </span>
                </Step>
                <Step n={2}>
                  {t('install.ios.addBefore')} <span className={ink}>{t('install.ios.addToHome')}</span>{' '}
                  <Key>
                    <path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8v8M8 12h8" />
                  </Key>
                </Step>
                <Step n={3}>{t('install.ios.add')}</Step>
              </ol>
              <p className="mt-2.5 ml-10 text-[13px] leading-snug text-slate-500 dark:text-slate-400">{t('install.ios.otherBrowser')}</p>
            </>
          ) : (
            <div className="mt-2 space-y-2.5">
              {canPrompt && (
                <button type="button" onClick={install} className={`${accentButton} w-full`}>
                  {t('install.android.install')}
                </button>
              )}
              <p className="text-[13px] leading-snug text-slate-500 dark:text-slate-400">
                {t(canPrompt ? 'install.android.noButton' : 'install.android.menu')}{' '}
                <Key>
                  <path d="M12 6h.01M12 12h.01M12 18h.01" />
                </Key>{' '}
                {t('install.android.menuThen')}
              </p>
            </div>
          )}
          <p className="mt-4 rounded-xl bg-slate-100 px-3.5 py-3 text-[13px] leading-snug dark:bg-slate-800">
            {t(ios ? 'install.afterIos' : 'install.afterAndroid')}
          </p>
        </>
      )}

      {view === 'installing' && (
        <p role="status" className="mt-4 rounded-xl bg-accent-50 px-3.5 py-3 text-sm leading-snug text-accent-900 dark:bg-accent-400/10 dark:text-accent-200">
          {t('install.android.installing')}
        </p>
      )}
    </Dialog>
  )
}
