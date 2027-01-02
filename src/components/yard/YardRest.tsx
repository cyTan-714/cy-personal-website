import { useTranslation } from 'react-i18next'
import { formatClock } from '../../lib/tracker'
import YardRock from './YardRock'

type Props = {
  endsAt: number // when the rest ends, in milliseconds
  length: number // the whole rest in seconds, for the bar under the time
  now: number
  overLabel: string // what it says once the rest is over: "Rest over", or "Rest over · Leg press is next"
  onAdjust: (seconds: number) => void // −15s and +15s
  onClose: () => void // Skip while it runs, Close once it's over
}

// The rest countdown on the rock, with the hourglass. It turns into "Go again" when the rest is over and stays until you
// close it. No sound: the screen is enough.
export default function YardRest({ endsAt, length, now, overLabel, onAdjust, onClose }: Props) {
  const { t } = useTranslation()
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))
  const over = left === 0
  const gone = over || length <= 0 ? 1 : Math.min(1, Math.max(0, (length - left) / length))

  return (
    <YardRock rest>
      <div role="timer" aria-label={t('tracker.log.restTimer')} className="yard-time" data-over={over || undefined}>
        <b>{over ? t('tracker.log.goAgain') : formatClock(left)}</b>
        {over ? <small>{overLabel}</small> : <i aria-hidden="true" style={{ scale: `${1 - gone} 1` }} />}
      </div>
      {!over && (
        <>
          <button type="button" aria-label={t('tracker.log.restLess')} onClick={() => onAdjust(-15)} className="clay-button">
            {t('tracker.log.restLessShort')}
          </button>
          <button type="button" aria-label={t('tracker.log.restMore')} onClick={() => onAdjust(15)} className="clay-button">
            {t('tracker.log.restMoreShort')}
          </button>
        </>
      )}
      <button type="button" onClick={onClose} className="clay-button">
        {over ? t('tracker.log.closeRest') : t('tracker.log.skipRest')}
      </button>
    </YardRock>
  )
}
