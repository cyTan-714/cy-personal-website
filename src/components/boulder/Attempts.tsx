import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_ATTEMPTS } from '../../lib/boulder'

type Props = { value: number; onChange: (value: number) => void }

// How many goes it took: a big number between − and +
export default function Attempts({ value, onChange }: Props) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="boulder-attempts">
      <span id={id}>{t('tracker.bouldering.attempts')}</span>
      <button type="button" aria-label={t('tracker.bouldering.fewerAttempts')} disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
      <b aria-live="polite">{value}</b>
      <button
        type="button"
        aria-label={t('tracker.bouldering.moreAttempts')}
        disabled={value >= MAX_ATTEMPTS}
        onClick={() => onChange(Math.min(MAX_ATTEMPTS, value + 1))}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round">
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
      </button>
    </div>
  )
}
