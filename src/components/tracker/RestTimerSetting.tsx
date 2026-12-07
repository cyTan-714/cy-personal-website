import { useTranslation } from 'react-i18next'
import { REST_OPTIONS, formatRest } from '../../lib/tracker'
import { choiceButton, choiceChosen, choiceIdle } from '../buttonStyles'

type Props = {
  on: boolean
  seconds: number
  onToggle: (on: boolean) => void
  onSeconds: (seconds: number) => void
}

// The rest timer switch and, while it's on, how long to rest. Settings and the first-time setup share it.
export default function RestTimerSetting({ on, seconds, onToggle, onSeconds }: Props) {
  const { t } = useTranslation()
  return (
    <>
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p id="rest-timer-label" className="font-medium text-slate-900 dark:text-white">
            {t('tracker.settings.restTimer')}
          </p>
          <p id="rest-timer-hint" className="text-sm text-slate-500 dark:text-slate-400">
            {t('tracker.settings.restTimerHint')}
          </p>
        </div>
        {/* role="switch" tells screen readers this is an on/off switch, and aria-checked says which */}
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="rest-timer-label"
          aria-describedby="rest-timer-hint"
          onClick={() => onToggle(!on)}
          className="inline-flex h-11 w-16 shrink-0 items-center justify-center rounded-full"
        >
          <span className={`relative block h-8 w-13 rounded-full transition ${on ? 'bg-accent-700 dark:bg-accent-400' : 'bg-slate-300 dark:bg-slate-700'}`}>
            <span className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
          </span>
        </button>
      </div>

      {on && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span id="rest-length-label" className="text-sm font-medium text-slate-900 dark:text-white">
            {t('tracker.settings.restLength')}
          </span>
          <div role="group" aria-labelledby="rest-length-label" className="flex flex-wrap gap-2">
            {REST_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={seconds === option}
                aria-label={t('tracker.settings.seconds', { count: option })}
                onClick={() => onSeconds(option)}
                className={`${choiceButton} font-display tabular-nums ${seconds === option ? choiceChosen : choiceIdle}`}
              >
                {formatRest(option)}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
