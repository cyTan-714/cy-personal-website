import { useTranslation } from 'react-i18next'
import { formatClock } from '../../lib/tracker'

type Props = {
  endsAt: number // when the rest ends, in milliseconds
  length: number // the whole rest in seconds, for the bar along the top
  now: number
  overLabel: string // what it says once the rest is over: "Rest over", or "Rest over · Leg press is next"
  onAdjust: (seconds: number) => void // −15s and +15s
  onClose: () => void // Skip while it runs, Close once it's over
}

// The rest countdown, floating at the bottom of the screen where your thumb is. It turns into
// "Go again" when the rest is over and stays until you close it. No sound: the screen is enough.
// Dark on a light page and light on a dark one, so it stands out from the cards in both.
export default function RestBar({ endsAt, length, now, overLabel, onAdjust, onClose }: Props) {
  const { t } = useTranslation()
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))
  const over = left === 0
  const gone = over || length <= 0 ? 1 : Math.min(1, Math.max(0, (length - left) / length))
  const adjustButton =
    'h-11 min-w-13 shrink-0 rounded-xl bg-slate-800 px-2 text-sm font-semibold text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200'

  return (
    <div
      role="timer"
      aria-label={t('tracker.log.restTimer')}
      className="fixed inset-x-3 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 overflow-hidden rounded-2xl bg-slate-900 text-white shadow-lg shadow-slate-900/30 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[26rem] dark:bg-white dark:text-slate-950 dark:shadow-black/50"
    >
      <span aria-hidden="true" className="block h-[3px] bg-accent-400 dark:bg-accent-600" style={{ width: `${gone * 100}%` }} />
      <div className="flex items-center gap-2 py-2 pr-2 pl-4">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs text-slate-300 dark:text-slate-600">{over ? overLabel : t('tracker.log.rest')}</span>
          <span className="block font-display text-[26px] leading-tight font-semibold tabular-nums">
            {over ? t('tracker.log.goAgain') : formatClock(left)}
          </span>
        </span>
        {!over && (
          <>
            <button type="button" aria-label={t('tracker.log.restLess')} onClick={() => onAdjust(-15)} className={adjustButton}>
              {t('tracker.log.restLessShort')}
            </button>
            <button type="button" aria-label={t('tracker.log.restMore')} onClick={() => onAdjust(15)} className={adjustButton}>
              {t('tracker.log.restMoreShort')}
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onClose}
          className="h-11 min-w-15 shrink-0 rounded-xl bg-accent-400 px-3 text-sm font-semibold text-slate-950 transition hover:bg-accent-300 dark:bg-accent-700 dark:text-white dark:hover:bg-accent-800"
        >
          {over ? t('tracker.log.closeRest') : t('tracker.log.skipRest')}
        </button>
      </div>
    </div>
  )
}
