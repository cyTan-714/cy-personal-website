import { useTranslation } from 'react-i18next'
import { MAX_SETS, type PendingExercise } from '../../lib/pendingSession'
import type { YardOpen } from '../../hooks/useYardPanel'

type Props = {
  exercise: PendingExercise
  panel: YardOpen['panel']
  onAddSet: () => void
  onPanel: (panel: YardOpen['panel']) => void
}

// Add a set, a note, or remove something. On computers it's at the end of the board, on phones and tablets under the tags.
export default function YardTools({ exercise, panel, onAddSet, onPanel }: Props) {
  const { t } = useTranslation()
  return (
    <div className="yard-tools">
      {exercise.sets.length < MAX_SETS && (
        <button type="button" onClick={onAddSet} className="clay-button">
          {t('tracker.log.addOneSet')}
        </button>
      )}
      {panel !== 'note' && exercise.note === '' && (
        <button type="button" onClick={() => onPanel('note')} className="clay-button">
          {t('tracker.log.addNote')}
        </button>
      )}
      <button type="button" aria-expanded={panel === 'remove' || panel === 'sure'} onClick={() => onPanel(panel === 'remove' || panel === 'sure' ? null : 'remove')} className="clay-button">
        {t('tracker.log.removeShort')}
      </button>
    </div>
  )
}
