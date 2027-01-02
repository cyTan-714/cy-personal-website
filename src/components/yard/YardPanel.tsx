import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { YardOpen } from '../../hooks/useYardPanel'
import { exerciseName } from '../../lib/builtInNames'
import type { PendingExercise } from '../../lib/pendingSession'

type Props = {
  exercise: PendingExercise
  panel: YardOpen['panel']
  setLabel: string | null // the set that can be removed by itself, like "Remove this set", or null for none
  onPanel: (panel: YardOpen['panel']) => void
  onNote: (note: string) => void
  onRemoveSet: () => void
  onRemove: () => void
}

// What the board's small buttons open: the exercise's note, and removing a set or the whole exercise
export default function YardPanel({ exercise, panel, setLabel, onPanel, onNote, onRemoveSet, onRemove }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const name = exerciseName(exercise.exerciseId, exercise.name)

  return (
    <>
      {panel === 'remove' && setLabel && (
        <div className="yard-slip">
          <p>{t('tracker.log.removeWhat')}</p>
          <div>
            <button type="button" onClick={onRemoveSet} className="clay-button">
              {setLabel}
            </button>
            <button type="button" onClick={() => onPanel('sure')} className="clay-button">
              {t('tracker.log.removeExerciseShort')}
            </button>
            <button type="button" autoFocus onClick={() => onPanel(null)} className="clay-button">
              {t('tracker.log.cancel')}
            </button>
          </div>
        </div>
      )}
      {(panel === 'sure' || (panel === 'remove' && !setLabel)) && (
        <div className="yard-slip">
          <p>{t('tracker.log.removeConfirm', { name })}</p>
          <div>
            <button type="button" onClick={onRemove} className="clay-button">
              {t('tracker.log.removeYes')}
            </button>
            <button type="button" autoFocus onClick={() => onPanel(null)} className="clay-button clay-orange">
              {t('tracker.log.removeNo')}
            </button>
          </div>
        </div>
      )}
      {(panel === 'note' || exercise.note !== '') && (
        <div className="yard-note">
          <label htmlFor={id}>{t('tracker.log.notes')}</label>
          <input
            id={id}
            type="text"
            maxLength={500}
            autoComplete="off"
            autoFocus={panel === 'note' && exercise.note === ''}
            value={exercise.note}
            // it stays open when you clear it
            onChange={(event) => {
              onPanel('note')
              onNote(event.target.value)
            }}
            placeholder={t('tracker.log.notesPlaceholder')}
          />
        </div>
      )}
    </>
  )
}
