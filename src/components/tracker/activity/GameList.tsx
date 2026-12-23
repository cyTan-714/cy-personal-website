import { useTranslation } from 'react-i18next'
import type { GameScore } from '../../../lib/activities'
import { plainTile } from '../../layoutStyles'
import GameResult from './GameResult'

// A saved badminton session's games, one a line: which game, the score, and who won it
export default function GameList({ games }: { games: GameScore[] }) {
  const { t } = useTranslation()
  return (
    <ol aria-label={t('tracker.activity.games')} className={`${plainTile} mt-3 divide-y divide-slate-100 px-4 dark:divide-slate-800`}>
      {games.map((game, index) => (
        <li key={index} className="flex min-h-12 items-center gap-3">
          <span className="w-16 text-sm text-slate-500 dark:text-slate-400">{t('tracker.activity.gameNumber', { number: index + 1 })}</span>
          <span className="font-display text-lg font-semibold text-slate-900 tabular-nums dark:text-white">
            {game.you}–{game.them}
          </span>
          <GameResult game={game} />
        </li>
      ))}
    </ol>
  )
}
