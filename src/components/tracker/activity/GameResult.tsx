import { useTranslation } from 'react-i18next'
import type { GameScore } from '../../../lib/activities'

// Won, Lost or Tied, worked out from a game's score, at the end of its line
export default function GameResult({ game }: { game: GameScore }) {
  const { t } = useTranslation()
  const gap = game.you - game.them
  return (
    <span
      data-won={gap > 0 || undefined}
      className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${
        gap > 0 ? 'bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      {t(gap > 0 ? 'tracker.activity.won' : gap < 0 ? 'tracker.activity.lost' : 'tracker.activity.tied')}
    </span>
  )
}
