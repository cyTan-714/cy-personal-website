import { useTranslation } from 'react-i18next'
import { useApiPing, type PingStatus } from '../../hooks/useApiPing'
import SectionHeading from '../SectionHeading'
import { secondaryButton } from '../buttonStyles'
import { tile } from '../layoutStyles'

type Props = {
  className?: string
}

// Colours for each state, written out in full so Tailwind can find them.
// Record<PingStatus, …> means TypeScript complains if a state is missing.
const statusStyles: Record<PingStatus, { dot: string; text: string }> = {
  idle: { dot: 'bg-slate-400 dark:bg-slate-500', text: 'text-slate-500 dark:text-slate-400' },
  loading: { dot: 'bg-amber-500 motion-safe:animate-pulse', text: 'text-amber-700 dark:text-amber-300' },
  success: { dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-400' },
  error: { dot: 'bg-red-500', text: 'text-red-700 dark:text-red-400' },
}

// A live call to the .NET API on Render, which saves each ping in its Postgres database.
// It uses the same hook as the project page's demo.
export default function ApiTile({ className = '' }: Props) {
  const { t } = useTranslation()
  const { ping, sendPing } = useApiPing()

  const statusLabels: Record<PingStatus, string> = {
    idle: t('home.apiNotChecked'),
    loading: t('home.apiChecking'),
    success: t('home.apiOnline'),
    error: t('home.apiNoReply'),
  }
  const style = statusStyles[ping.status]

  return (
    <section className={`${tile} flex flex-col gap-3.5 p-6 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <SectionHeading>{t('home.liveApi')}</SectionHeading>
        <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${style.text}`}>
          <span className={`size-2 rounded-full ${style.dot}`} />
          {statusLabels[ping.status]}
        </span>
      </div>

      {/* A tiny terminal: the request, then what came back. aria-live reads out each change. */}
      <div
        aria-live="polite"
        className="rounded-xl bg-slate-100 px-3.5 py-3 font-mono text-[13px] leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300"
      >
        <p>
          <span className="font-semibold text-accent-700 dark:text-accent-300">POST</span> /api/pings
        </p>
        {ping.status === 'idle' && <p>{t('home.apiIdleLine')}</p>}
        {ping.status === 'loading' && <p>{t('projects.pinging')}</p>}
        {ping.status === 'success' && (
          <>
            <p>{t('home.apiReplyLine', { code: ping.code, seconds: ping.seconds })}</p>
            {/* The running total, counted by the API in its database */}
            <p>{t('home.apiCountLine', { number: ping.data.pingCount })}</p>
          </>
        )}
        {ping.status === 'error' && (
          <p className="text-red-700 dark:text-red-400">{t('home.apiErrorLine', { reason: ping.reason })}</p>
        )}
      </div>

      {/* mt-auto: when the grid stretches this tile taller, the button and note move to the bottom */}
      <button
        type="button"
        onClick={sendPing}
        disabled={ping.status === 'loading'}
        className={`${secondaryButton} mt-auto justify-center disabled:cursor-wait disabled:opacity-60`}
      >
        {t('home.pingApi')}
      </button>
      <p className="text-[13px] leading-snug text-slate-500 dark:text-slate-400">{t('home.pingNote')}</p>
    </section>
  )
}
