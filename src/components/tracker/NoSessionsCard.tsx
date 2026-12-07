import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { SessionType } from '../../lib/tracker'
import { accentButton } from '../buttonStyles'
import { plainTile } from '../layoutStyles'
import SharedExampleLink from './SharedExampleLink'

type Props = {
  type: SessionType | null // the History filter: gym, bouldering, or null for every session
}

// History with nothing to list: one line and a way to log a session. With no filter you have no
// sessions at all, so it also shows what a shared tracker looks like.
export default function NoSessionsCard({ type }: Props) {
  const { t } = useTranslation()
  const title = type === 'gym' ? 'tracker.sessions.emptyGym' : type === 'bouldering' ? 'tracker.sessions.emptyBouldering' : 'tracker.sessions.empty'
  return (
    <section aria-labelledby="no-sessions" className={`${plainTile} max-w-2xl px-4 pt-5 pb-2 text-center`}>
      <span
        aria-hidden="true"
        className="mx-auto flex size-12 items-center justify-center rounded-[14px] bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l4 2" />
        </svg>
      </span>
      <h2 id="no-sessions" className="mt-2.5 font-sans font-semibold text-slate-900 dark:text-white">
        {t(title)}
      </h2>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{t('tracker.sessions.emptyLine')}</p>
      <Link to="/dashboard/log" className={`${accentButton} mt-3.5 w-full`}>
        {t('tracker.logSession')}
      </Link>
      {type === null ? <SharedExampleLink className="mt-1 w-full justify-center" /> : <div className="h-3" />}
    </section>
  )
}
