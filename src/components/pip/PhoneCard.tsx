import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePipClock } from '../../hooks/usePipClock'
import { phonePage } from '../../lib/pip/phone'

// The card under History's Pip: "Flicking through your log · Page 3", a page for each swipe
export default function PhoneCard() {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  // setPage with the same number does nothing, so this only re-renders on a new page
  usePipClock((ms) => setPage(phonePage(ms)))

  return (
    <div aria-hidden="true" className="wake-card mt-3 grid min-w-56 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 rounded-2xl py-2.5 pr-4 pl-2.5 text-left">
      <span className="wake-icon row-span-2 grid size-12 place-items-center rounded-[14px]">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
          <path d="M9.5 7h5M9.5 10.5h5M9.5 14h3" />
        </svg>
      </span>
      <span className="self-end text-[0.65rem] leading-none font-bold tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">{t('tracker.sessions.pipCard')}</span>
      {/* a new key each page, so the number pops again */}
      <span key={page} className="wake-pop self-start font-display text-xl leading-tight font-extrabold tabular-nums">
        {t('tracker.sessions.pipPage', { page })}
      </span>
    </div>
  )
}
