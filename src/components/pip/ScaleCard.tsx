import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePipClock } from '../../hooks/usePipClock'
import { scaleReading } from '../../lib/pip/scale'

// The card under Weight's Pip: "Pip's weigh-in", with the scale's reading racing and then settling
// on Pip's weight, with a tick
export default function ScaleCard() {
  const { t } = useTranslation()
  const [reading, setReading] = useState(() => scaleReading(0))
  usePipClock((ms) => {
    const next = scaleReading(ms)
    // only a new number or tick re-renders
    setReading((now) => (now.text === next.text && now.settled === next.settled ? now : next))
  }, 3200)

  return (
    <div aria-hidden="true" className="wake-card mt-3 grid min-w-56 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 rounded-2xl py-2.5 pr-4 pl-2.5 text-left">
      <span className="wake-icon row-span-2 grid size-12 place-items-center rounded-[14px]">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="4" />
          <path d="M8 9.5a5 5 0 0 1 8 0" />
          <path d="M12 12l1.5-2.5" />
        </svg>
      </span>
      <span className="self-end text-[0.65rem] leading-none font-bold tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.weight.pipCard')}</span>
      <span className="flex items-center gap-1.5 self-start font-display text-xl leading-tight font-extrabold text-slate-900 tabular-nums dark:text-white">
        {/* the settled weight pops once */}
        <span key={reading.settled ? 'settled' : 'reading'} className={reading.settled ? 'wake-pop' : undefined}>
          {reading.text}
        </span>
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">kg</span>
        {reading.settled && (
          <span className="wake-segment grid size-4 place-items-center rounded-full">
            <svg viewBox="0 0 24 24" className="size-2.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
        )}
      </span>
    </div>
  )
}
