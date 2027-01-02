import { useTranslation } from 'react-i18next'

type Props = {
  distance: string // in km, as it's shown
  seconds: number // 0 while it isn't known
  climb: string // in metres, empty while it isn't known
  pace: string | null
}

// Distance, time, climb and pace on the four painted signs. The units are small, so the longest hike still fits.
export default function TrailTotals({ distance, seconds, climb, pace }: Props) {
  const { t } = useTranslation()
  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const rest = [String(minutes % 60), t('tracker.log.min')]
  const signs: { name: string; parts: string[][] }[] = [
    { name: t('tracker.foot.distance'), parts: distance ? [[distance, t('tracker.foot.kmUnit')]] : [] },
    { name: t('tracker.foot.time'), parts: minutes > 0 ? (hours > 0 ? [[String(hours), t('tracker.foot.hoursUnit')], rest] : [rest]) : [] },
    { name: t('tracker.foot.climb'), parts: climb ? [[climb, t('tracker.foot.metresUnit')]] : [] },
    { name: t('tracker.foot.pace'), parts: pace ? [[pace, t('tracker.foot.perKm')]] : [] },
  ]
  return (
    <dl className="foot-totals">
      {signs.map(({ name, parts }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd data-long={parts.join('').length > 9 || undefined}>
            {parts.length === 0
              ? '–'
              : parts.map(([value, unit]) => (
                  <span key={unit}>
                    {value}
                    <small> {unit}</small>{' '}
                  </span>
                ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
