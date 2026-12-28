import { useTranslation } from 'react-i18next'
import Dialog from '../Dialog'
import { accentButton } from '../buttonStyles'
import PastDayPicker from '../tracker/PastDayPicker'

// "Another day": which day the weigh-in is for, on a wooden sheet, so the painted scale keeps its size
export default function DaySheet({ day, onPick, onClose }: { day: string; onPick: (day: string) => void; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Dialog wood sheet rise closeOnBackdrop title={t('tracker.weight.changeDay')} onClose={onClose}>
      <p className="-mt-3 mb-4 text-sm text-(--sign-ink-2)">{t('tracker.weight.intro')}</p>
      <PastDayPicker value={day} onChange={onPick} />
      <button type="button" disabled={day === ''} onClick={onClose} className={`${accentButton} mt-5 mb-2 w-full`}>
        {t('tracker.weight.dayDone')}
      </button>
    </Dialog>
  )
}
