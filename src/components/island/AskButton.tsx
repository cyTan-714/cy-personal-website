import { useTranslation } from 'react-i18next'

// The small ? that opens how the island grows (HowItGrows)
export default function AskButton({ onAsk }: { onAsk: () => void }) {
  const { t } = useTranslation()
  return (
    <button type="button" onClick={onAsk} aria-haspopup="dialog" aria-label={t('tracker.island.how.open')} className="island-ask">
      <span aria-hidden="true">?</span>
    </button>
  )
}
