import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { PendingClimb } from '../../lib/pendingSession'
import { gradeLabel, type GradeInfo, type GradeSystem, type HoldColour } from '../../lib/tracker'
import Dialog from '../Dialog'
import Attempts from '../boulder/Attempts'
import GradeTiles from '../boulder/GradeTiles'
import HoldColours from '../boulder/HoldColours'
import { accentButton } from '../buttonStyles'
import { fieldLabel, textInput } from '../formStyles'
import { newId } from '../../lib/newId'

type Props = {
  system: GradeSystem
  grades: GradeInfo[] // the session's grade system, easiest first
  climb?: PendingClimb // a problem you logged, to change; left out to log a new one
  defaultGrade: string // where a new problem starts: the grade you logged last
  onSave: (climb: PendingClimb) => void
  onRemove?: () => void
  onClose: () => void
}

// Logs a boulder problem, or changes one you logged: its grade, how many goes it took, whether
// you sent it, the colour of its holds and a note. A cream wooden board, like the other pop-ups of the logging screens.
export default function ProblemDialog({ system, grades, climb, defaultGrade, onSave, onRemove, onClose }: Props) {
  const { t } = useTranslation()
  const formId = useId()
  const [grade, setGrade] = useState(climb?.grade ?? defaultGrade)
  const [attempts, setAttempts] = useState(climb?.attempts ?? 1)
  const [sent, setSent] = useState(climb?.sent ?? true)
  const [holdColour, setHoldColour] = useState<HoldColour | null>(climb?.holdColour ?? null)
  const [note, setNote] = useState(climb?.note ?? '')

  const chosen = grades.find((info) => info.grade === grade)
  const label = gradeLabel(t, system, grade)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // A new problem gets an id here, when it's logged
    onSave({ id: climb?.id ?? newId(), grade, attempts, sent, holdColour, note })
  }

  function saveLabel() {
    if (climb) return t('tracker.bouldering.saveChanges')
    if (sent && attempts === 1) return t('tracker.bouldering.logFlash', { grade: label })
    return sent ? t('tracker.bouldering.logSend', { grade: label }) : t('tracker.bouldering.logAttempt', { grade: label })
  }

  return (
    <Dialog
      board
      sheet
      title={climb ? t('tracker.bouldering.changeProblem') : t('tracker.bouldering.logProblem')}
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-red-700 hover:underline dark:text-red-400"
            >
              {t('tracker.bouldering.removeProblem')}
            </button>
          )}
          <button type="submit" form={formId} disabled={!chosen} className={`${accentButton} flex-1`}>
            {saveLabel()}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-5">
        <div>
          <p id={`${formId}-grade`} className={fieldLabel}>
            {t('tracker.bouldering.gradeIn', { system: t(`tracker.grading.${system}`) })}
          </p>
          <GradeTiles all system={system} grades={grades} value={grade} onChange={setGrade} labelledBy={`${formId}-grade`} />
          {chosen?.approxV && (
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {t('tracker.bouldering.estimate', { grade: label, v: chosen.approxV })}
            </p>
          )}
        </div>

        <Attempts value={attempts} onChange={setAttempts} />

        <div role="group" aria-label={t('tracker.bouldering.result')} className="boulder-result">
          <button type="button" aria-pressed={sent} onClick={() => setSent(true)}>
            {t('tracker.bouldering.sent')}
          </button>
          <button type="button" aria-pressed={!sent} onClick={() => setSent(false)}>
            {t('tracker.bouldering.notYetButton')}
          </button>
        </div>

        <div>
          <p id={`${formId}-colour`} className={fieldLabel}>
            {t('tracker.bouldering.holdColour')}{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
          </p>
          <HoldColours labelledBy={`${formId}-colour`} value={holdColour} onChange={setHoldColour} />
        </div>

        <div>
          <label htmlFor={`${formId}-note`} className={fieldLabel}>
            {t('tracker.log.notes')}{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
          </label>
          <input
            id={`${formId}-note`}
            type="text"
            maxLength={500}
            autoComplete="off"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t('tracker.bouldering.notePlaceholder')}
            className={textInput}
          />
        </div>
      </form>
    </Dialog>
  )
}
