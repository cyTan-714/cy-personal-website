import { useTranslation } from 'react-i18next'
import { kudosFromText, type KudosGiver } from '../../lib/feed'

type Props = {
  givers: KudosGiver[] // who gave your session kudos, oldest first
}

// On your own session in the feed: who gave it kudos, by name. Nothing until someone has.
export default function KudosFrom({ givers }: Props) {
  const { t } = useTranslation()
  const text = kudosFromText(t, givers)
  if (!text) return null
  return (
    <p className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
        <path d="M7 10v12" />
        <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
      </svg>
      {text}
    </p>
  )
}
