import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

type Props = {
  started?: string
  onDiscard: () => void
  children?: ReactNode // more quiet buttons, before Discard session
}

// The quiet end of the yard and the boulder: the session is kept on this device, and Discard session, which asks first
export default function YardEnd({ started, onDiscard, children }: Props) {
  const { t } = useTranslation()
  const [sure, setSure] = useState(false)
  return (
    <div className="yard-end">
      <p>{sure ? t('tracker.log.discardConfirm') : [started, t('tracker.log.keptOnDevice')].filter(Boolean).join(' · ')}</p>
      {sure ? (
        <div>
          <button type="button" onClick={onDiscard}>
            {t('tracker.log.discardYes')}
          </button>
          <button type="button" autoFocus onClick={() => setSure(false)}>
            {t('tracker.log.discardNo')}
          </button>
        </div>
      ) : (
        <div>
          {children}
          <button type="button" onClick={() => setSure(true)}>
            {t('tracker.log.discard')}
          </button>
        </div>
      )}
    </div>
  )
}
