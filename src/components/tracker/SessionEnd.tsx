import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { secondaryButton } from '../buttonStyles'

type Props = {
  onDiscard: () => void
  children?: ReactNode // links that go before Discard, like Change place
}

// The end of a logging screen: a reminder that the session is kept on this device, any other quiet
// links, and Discard session, which asks first
export default function SessionEnd({ onDiscard, children }: Props) {
  const { t } = useTranslation()
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="mt-6 border-t border-slate-200 pt-3 dark:border-slate-800">
      <p className="text-xs text-slate-500 dark:text-slate-400">{t('tracker.log.keptOnDevice')}</p>
      {confirming ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-900 dark:text-white">{t('tracker.log.discardConfirm')}</span>
          <button type="button" onClick={onDiscard} className={secondaryButton}>
            {t('tracker.log.discardYes')}
          </button>
          <button type="button" autoFocus onClick={() => setConfirming(false)} className={secondaryButton}>
            {t('tracker.log.discardNo')}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-5">
          {children}
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex min-h-11 items-center text-sm font-medium text-red-700 hover:underline dark:text-red-400"
          >
            {t('tracker.log.discard')}
          </button>
        </div>
      )}
    </div>
  )
}
