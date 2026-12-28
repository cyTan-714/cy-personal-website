import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { useOnline } from '../../hooks/useOnline'
import { useScreen } from '../../hooks/useScreen'
import { useSessionList } from '../../hooks/useSessionList'
import { phoneMove } from '../../lib/pip/phone'
import { sessionsByMonth } from '../../lib/sessionMonths'
import { monthName, wordsOf } from '../../lib/sessionSearch'
import { accentButton, secondaryButton } from '../buttonStyles'
import { formError } from '../formStyles'
import OfflineCard from '../OfflineCard'
import PhoneCard from '../pip/PhoneCard'
import PipLoader from '../pip/PipLoader'
import KindFilter, { type Filter } from './KindFilter'
import MonthSheet from './MonthSheet'
import SearchBox from './SearchBox'
import SessionBoard from './SessionBoard'
import TrailPath from './TrailPath'
import TrailSign from './TrailSign'
import TrailStart from './TrailStart'
import TrailStop from './TrailStop'

type Props = {
  filters: Filter[]
  filter: Filter
  text: string // what you're searching for
  month: string | null // where the list starts ("2026-12"), or null for the newest session
  open: number | null // on computers, the session you clicked; null for the first one
  onChoose: (filter: Filter) => void
  onSearch: (text: string) => void
  onMonth: (month: string | null) => void
  boardLink: (id: number) => string // the address that opens a session on the board
}

// History (Parts 145 and 146): Pip's trail through every session you've saved, newest first, with a wooden sign for
// each month. You can search it, and go straight to a month. A session opens its own page, and on computers a wooden
// board beside the trail.
export default function HistoryTrail({ filters, filter, text, month, open, onChoose, onSearch, onMonth, boardLink }: Props) {
  const { t } = useTranslation()
  const kind = filter === 'all' ? null : filter
  const { sessions, hasMore, months, stale, error, loadingMore, loadMore, reload } = useSessionList({ kind, text, month })
  const [picking, setPicking] = useState(false)
  const online = useOnline()
  const desk = useScreen() === 'desk'
  const { search } = useLocation()
  const title = <h1 className="font-world text-4xl leading-tight font-extrabold tracking-tight text-slate-900 md:text-5xl dark:text-white">{t('tracker.sessions.title')}</h1>

  if (sessions?.length === 0 && !stale && !kind && !text && !month) {
    return (
      <div className="space-y-2">
        {title}
        <TrailStart />
      </div>
    )
  }

  const words = wordsOf(text)
  const opened = desk ? (open ?? sessions?.at(0)?.id ?? null) : null
  const shown = sessions && sessions.length > 0
  const boardProps = (id: number) => (desk ? { boardLink: boardLink(id), open: id === opened } : {})
  // How many sessions the search found, from the month the list starts at
  const found = months ? months.reduce((sum, one) => (month && one.month > month ? sum : sum + one.count), 0) : hasMore ? null : (sessions?.length ?? null)
  const foundText = found === null ? null : t('tracker.sessions.monthCount', { count: found })
  const withText = t('tracker.sessions.with', { text })

  return (
    <div className="trail-beside">
      <div className="min-w-0 space-y-5">
        {title}
        <div className="flex gap-2.5">
          <SearchBox text={text} onSearch={onSearch} />
          <button
            type="button"
            aria-label={t('tracker.sessions.goToMonth')}
            aria-haspopup="dialog"
            disabled={!months || months.length === 0}
            onClick={() => setPicking(true)}
            className="wood-button sign-wood sign-frame"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="4" y="5.5" width="16" height="14.5" rx="3" />
              <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
            </svg>
            <span className="max-sm:hidden">{t('tracker.sessions.goToMonth')}</span>
          </button>
        </div>
        <KindFilter filters={filters} chosen={filter} onChoose={onChoose} />
        {month && (
          <button type="button" onClick={() => onMonth(null)} className={secondaryButton}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20V5M6 11l6-6 6 6" />
            </svg>
            {t('tracker.sessions.backToNewest')}
          </button>
        )}

        {/* Screen readers hear what a search found without leaving the box */}
        <p role="status" className="sr-only">
          {text && !stale && sessions && t('tracker.dashboard.join.space', { first: shown ? foundText : t('tracker.sessions.noneFound'), second: withText })}
        </p>

        {/* Pip scrolling a phone until the first sessions arrive */}
        {!sessions && !error && (
          <PipLoader move={phoneMove} title={t('tracker.sessions.loadingTitle')}>
            <PhoneCard />
          </PipLoader>
        )}

        {sessions && (
          // While a new answer is on its way, the old one fades a little
          <div className={`trail transition-opacity ${stale && !error ? 'opacity-50' : ''}`} aria-busy={stale}>
            {!shown ? (
              <Nothing filter={filter} text={text} month={month} onChoose={onChoose} onSearch={onSearch} />
            ) : text ? (
              <section aria-labelledby="found">
                <TrailSign id="found" start title={foundText ?? withText} note={foundText ? withText : undefined} />
                <ul>
                  {sessions.map((session, index) => (
                    <TrailStop key={session.id} session={session} index={index} words={words} {...boardProps(session.id)} />
                  ))}
                </ul>
              </section>
            ) : (
              sessionsByMonth(sessions).map(({ key, sessions: stops }, index) => {
                const count = months?.find((one) => one.month === key)?.count
                return (
                  <section key={key} aria-labelledby={`month-${key}`}>
                    <TrailSign
                      id={`month-${key}`}
                      start={index === 0}
                      title={monthName(key)}
                      note={count === undefined ? undefined : t('tracker.sessions.monthCount', { count })}
                    />
                    <ul>
                      {stops.map((session, i) => (
                        <TrailStop key={session.id} session={session} index={i} words={words} {...boardProps(session.id)} />
                      ))}
                    </ul>
                  </section>
                )
              })
            )}
            {shown && (
              <div className="trail-row min-h-16">
                <TrailPath to={hasMore ? 100 : 40} />
                {hasMore ? (
                  <button type="button" disabled={loadingMore || stale} onClick={loadMore} className={`${secondaryButton} trail-aside disabled:cursor-wait disabled:opacity-60`}>
                    {loadingMore ? t('tracker.sessions.loadingMore') : t('tracker.sessions.loadMore')}
                  </button>
                ) : (
                  !text && !kind && <p className="trail-aside text-sm text-slate-500 dark:text-slate-400">{t('tracker.sessions.trailEnd')}</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Nothing shown yet and no connection: say so, and it loads again once the connection is back */}
        {error && !sessions && !online && <OfflineCard onRetry={reload} />}
        {error && (sessions || online) && (
          <p role="alert" className={formError}>
            {error}
          </p>
        )}
      </div>

      {shown && opened !== null && <SessionBoard id={opened} item={sessions.find((one) => one.id === opened) ?? null} history={search} />}

      {picking && months && months.length > 0 && (
        <MonthSheet
          months={months}
          current={month ?? months[0].month}
          text={text}
          onClose={() => setPicking(false)}
          onPick={(picked) => {
            setPicking(false)
            onMonth(picked === months[0].month ? null : picked)
          }}
        />
      )}
    </div>
  )
}

// A search that found nothing, a kind you haven't logged, or a month from an old link: Pip and the sign stay, with a
// way on
function Nothing({ filter, text, month, onChoose, onSearch }: Pick<Props, 'filter' | 'text' | 'month' | 'onChoose' | 'onSearch'>) {
  const { t } = useTranslation()
  const kind = filter === 'all' ? null : filter
  return (
    <section aria-labelledby="nothing">
      <TrailSign
        id="nothing"
        start
        title={text || month ? t('tracker.sessions.noneFound') : t(kind ? `tracker.sessions.emptyType.${kind}` : 'tracker.sessions.empty')}
        note={text ? t('tracker.sessions.with', { text }) : undefined}
      />
      <div className="trail-row">
        <TrailPath to={70} />
        <div className="trail-aside space-y-3 pb-6">
          <p className="leading-relaxed text-slate-600 dark:text-slate-300">{t(text ? 'tracker.sessions.noneFoundLine' : 'tracker.sessions.emptyLine')}</p>
          {text ? (
            <div className="flex flex-wrap gap-2">
              {kind && (
                <button type="button" onClick={() => onChoose('all')} className={accentButton}>
                  {t('tracker.sessions.searchAll')}
                </button>
              )}
              <button type="button" onClick={() => onSearch('')} className={secondaryButton}>
                {t('tracker.sessions.clearSearch')}
              </button>
            </div>
          ) : (
            <Link to="/dashboard/log" className={accentButton}>
              {t('tracker.logSession')}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
