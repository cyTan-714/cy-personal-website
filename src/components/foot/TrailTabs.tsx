import { useTranslation } from 'react-i18next'
import type { PendingFoot } from '../../lib/pendingSession'

type Props = { value: PendingFoot['how']; onChange: (how: PendingFoot['how']) => void }

// From a file or By hand, on two wooden tabs: over the map on phones, on the board on computers
export default function TrailTabs({ value, onChange }: Props) {
  const { t } = useTranslation()
  const tabs = [
    { how: 'file', label: t('tracker.foot.fromFile') },
    { how: 'hand', label: t('tracker.foot.byHandShort') },
  ] as const
  return (
    <div role="group" aria-label={t('tracker.foot.how')} data-guide="foot-how" className="foot-tabs">
      {tabs.map(({ how, label }) => (
        <button key={how} type="button" aria-pressed={value === how} onClick={() => onChange(how)}>
          {label}
        </button>
      ))}
    </div>
  )
}
