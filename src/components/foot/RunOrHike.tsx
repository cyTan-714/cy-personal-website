import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'

type Props = { value: 'run' | 'hike'; hint: string; onChange: (type: 'run' | 'hike') => void }

// What was it? Two big buttons, a shoe for a run and a mountain for a hike, and what it counts toward
export default function RunOrHike({ value, hint, onChange }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const types = [
    { type: 'run', picture: 'map-shoe', label: t('tracker.foot.run') },
    { type: 'hike', picture: 'map-peak', label: t('tracker.foot.hike') },
  ] as const
  return (
    <div data-guide="foot-type" className="foot-type">
      <h2>{t('tracker.foot.whatWasIt')}</h2>
      <div role="group" aria-label={t('tracker.foot.whatWasIt')}>
        {types.map(({ type, picture, label }) => (
          <button key={type} type="button" aria-pressed={value === type} onClick={() => onChange(type)}>
            <img src={pictureUrl(picture, dark)} alt="" draggable={false} />
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite">{hint}</p>
    </div>
  )
}
