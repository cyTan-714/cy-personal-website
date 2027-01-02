import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../lib/api'
import {
  EQUIPMENT,
  MUSCLES,
  createExercise,
  describeExercise,
  formatKg,
  setExerciseStep,
  updateExercise,
  type Equipment,
  type Exercise,
  type Muscle,
} from '../../lib/tracker'
import Dialog from '../Dialog'
import { accentButton, secondaryButton } from '../buttonStyles'
import { fieldHint, fieldLabel, formError, textInput } from '../formStyles'
import StepStepper from './StepStepper'

type Props = {
  // The exercise to show. Without one, the dialog adds a new exercise of your own.
  exercise?: Exercise
  initialName?: string // the name a new exercise starts with
  onSaved: (exercise: Exercise) => void
  // Adding a new one, but an exercise with that name exists already: here's its id
  onExisting?: (exerciseId: number) => void
  board?: boolean // a wooden board, on the painted pages and over another board
  onClose: () => void
}

// An exercise's details. Your own exercises can change their name, muscle group and
// equipment; any exercise can have its own weight step. Also adds new exercises of your own.
export default function ExerciseDialog({ exercise, initialName = '', onSaved, onExisting, board, onClose }: Props) {
  const { t } = useTranslation()
  const formId = useId()
  const [name, setName] = useState(exercise?.name ?? initialName)
  const [muscle, setMuscle] = useState<Muscle | null>(exercise?.muscle ?? null)
  const [equipment, setEquipment] = useState<Equipment>(exercise?.equipment ?? 'other')
  // The exercise's own step, or null for the default of its equipment
  const [ownStep, setOwnStep] = useState<number | null>(exercise?.hasOwnStep ? exercise.weightStep : null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The default step is only known while the exercise uses it and keeps its equipment
  const knownDefault =
    exercise && !exercise.hasOwnStep && equipment === exercise.equipment ? exercise.weightStep : null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSaving(true)
    const details = { name: name.trim(), muscle, equipment }
    try {
      if (exercise === undefined) {
        onSaved(await createExercise(details))
        return
      }

      // Only what changed is sent: the details (your own exercises only), then the step
      let saved = exercise
      const detailsChanged =
        exercise.isOwn &&
        (details.name !== exercise.name || muscle !== exercise.muscle || equipment !== exercise.equipment)
      if (detailsChanged) {
        saved = await updateExercise(exercise.id, details)
      }
      if (ownStep !== (exercise.hasOwnStep ? exercise.weightStep : null)) {
        saved = await setExerciseStep(exercise.id, ownStep)
      }
      onSaved(saved)
    } catch (err) {
      // The name is taken: the API answers 409 and says which exercise has it
      const existingId = err instanceof ApiError && err.status === 409 ? err.problem?.exerciseId : undefined
      if (exercise === undefined && onExisting && typeof existingId === 'number') {
        onExisting(existingId)
        return
      }
      setError(err instanceof Error ? err.message : String(err))
      setSaving(false)
    }
  }

  return (
    <Dialog
      board={board}
      sheet={board}
      title={exercise?.name ?? t('tracker.exercise.newTitle')}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className={secondaryButton}>
            {t('tracker.exercise.cancel')}
          </button>
          {/* form={formId}: this button sits outside the form, in the dialog's footer */}
          <button type="submit" form={formId} disabled={saving || name.trim() === ''} className={accentButton}>
            {saving
              ? t('tracker.exercise.saving')
              : exercise
                ? t('tracker.exercise.save')
                : t('tracker.exercise.create')}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        {exercise && !exercise.isOwn ? (
          <div>
            <p className="font-medium text-slate-900 dark:text-white">{describeExercise(t, exercise)}</p>
            <p className={fieldHint}>{t('tracker.exercise.builtIn')}</p>
          </div>
        ) : (
          <>
            <div>
              <label htmlFor={`${formId}-name`} className={fieldLabel}>
                {t('tracker.exercise.name')}
              </label>
              <input
                id={`${formId}-name`}
                type="text"
                required
                maxLength={60}
                autoComplete="off"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className={textInput}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${formId}-muscle`} className={fieldLabel}>
                  {t('tracker.exercise.muscle')}
                </label>
                <select
                  id={`${formId}-muscle`}
                  value={muscle ?? ''}
                  onChange={(event) => setMuscle(event.target.value === '' ? null : (event.target.value as Muscle))}
                  className={textInput}
                >
                  <option value="">{t('tracker.exercise.noMuscle')}</option>
                  {MUSCLES.map((value) => (
                    <option key={value} value={value}>
                      {t(`tracker.muscles.${value}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${formId}-equipment`} className={fieldLabel}>
                  {t('tracker.exercise.equipment')}
                </label>
                <select
                  id={`${formId}-equipment`}
                  value={equipment}
                  onChange={(event) => setEquipment(event.target.value as Equipment)}
                  className={textInput}
                >
                  {EQUIPMENT.map((value) => (
                    <option key={value} value={value}>
                      {t(`tracker.equipment.${value}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className={fieldHint}>{t('tracker.exercise.equipmentHint')}</p>
          </>
        )}

        {exercise && (
          <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className={fieldLabel}>{t('tracker.exercise.step')}</p>
            <p className={fieldHint}>{t('tracker.exercise.stepHint')}</p>
            {ownStep === null ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-900 dark:text-white">
                  {knownDefault === null
                    ? t('tracker.exercise.defaultStepFromSettings')
                    : t('tracker.exercise.defaultStep', { value: formatKg(knownDefault) })}
                </p>
                <button type="button" onClick={() => setOwnStep(exercise.weightStep)} className={secondaryButton}>
                  {t('tracker.exercise.setOwn')}
                </button>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <StepStepper label={t('tracker.exercise.step')} value={ownStep} onChange={setOwnStep} />
                <button type="button" onClick={() => setOwnStep(null)} className={secondaryButton}>
                  {t('tracker.exercise.useDefault')}
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className={formError}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}
