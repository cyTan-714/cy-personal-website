import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { giveKudos, takeKudos, type KudosSummary, type PublicSession } from '../../lib/publicTracker'
import { formError } from '../formStyles'

type Props = {
  session: PublicSession
  canGive: boolean // a member looking at someone else's session; otherwise only the count shows
  onChange: (sessionId: number, kudos: KudosSummary) => void
}

const button = 'inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition disabled:cursor-wait'
const off =
  'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-slate-700 dark:hover:bg-slate-800'
const on = 'border-accent-700 bg-accent-700 text-white hover:bg-accent-800 dark:border-accent-400 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300'

// A thumbs-up, filled once you've given kudos
function ThumbIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </svg>
  )
}

// Kudos on someone else's session: tap to give one, tap again to take it back. The count changes at
// once and goes back if the API says no. Visitors, and you on your own sessions, see only the count,
// and nothing when there are none.
export default function KudosButton({ session, canGive, onChange }: Props) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const count = session.kudosCount ?? 0
  const gave = session.gaveKudos ?? false

  if (!canGive) {
    if (count === 0) return null
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
        <ThumbIcon />
        {t('community.kudosCount', { count })}
      </span>
    )
  }

  async function toggle() {
    const before = { count, gave }
    onChange(session.id, { count: count + (gave ? -1 : 1), gave: !gave })
    setBusy(true)
    setError(null)
    try {
      onChange(session.id, gave ? await takeKudos(session.id) : await giveKudos(session.id))
    } catch (err) {
      onChange(session.id, before)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" aria-pressed={gave} disabled={busy} onClick={toggle} className={`${button} ${gave ? on : off}`}>
        <ThumbIcon filled={gave} />
        {t('community.kudos')}
        <span className="tabular-nums">{count}</span>
      </button>
      {error && (
        <p role="alert" className={`${formError} text-right`}>
          {error}
        </p>
      )}
    </div>
  )
}
