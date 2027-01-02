import { useTranslation } from 'react-i18next'
import { builtInName } from '../../lib/builtInNames'
import type { WorkoutListItem } from '../../lib/tracker'
import { workoutLine } from '../../lib/upNext'
import Dialog from '../Dialog'
import KitRow from '../start/KitRow'
import CoverArt from './CoverArt'

type Props = {
  mode: 'live' | 'past'
  workouts: WorkoutListItem[] // in startOrder: the one that's up next comes first
  startingId: number | null // the workout being started, while last time's sets load
  error: string | null // why starting didn't work, shown here because the dialog covers the page
  onPick: (workout: WorkoutListItem) => void
  onClose: () => void
}

// Asks which workout to log: to start now, or to add a session you've already done. Workouts can share a name, so each
// one shows its cover and what's in it.
export default function WorkoutChooser({ mode, workouts, startingId, error, onPick, onClose }: Props) {
  const { t } = useTranslation()

  return (
    <Dialog board sheet rise closeOnBackdrop title={mode === 'live' ? t('tracker.log.chooseLive') : t('tracker.log.choosePast')} onClose={onClose}>
      <p className="board-hint">{mode === 'live' ? t('tracker.log.chooseLiveHint') : t('tracker.log.choosePastHint')}</p>
      {error && (
        <p role="alert" className="kit-slip scene-problem">
          {error}
        </p>
      )}
      <ul className="board-rows">
        {workouts.map((workout, index) => (
          <KitRow
            key={workout.id}
            picture={<CoverArt cover={workout.cover} className="kit-cover" />}
            title={workout.name}
            badge={index === 0 && workouts.length > 1 ? t('tracker.start.upNext') : undefined}
            line={startingId === workout.id ? t('tracker.log.starting') : workoutLine(t, workout)}
            extra={workout.exerciseNames.map(builtInName).join(', ')}
            icon={mode === 'live' ? 'play' : 'clock'}
            main={index === 0}
            disabled={startingId !== null}
            onClick={() => onPick(workout)}
          />
        ))}
      </ul>
    </Dialog>
  )
}
