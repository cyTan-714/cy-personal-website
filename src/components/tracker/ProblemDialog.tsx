import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { PendingClimb } from '../../lib/pendingSession'
import { HOLD_COLOURS, gradeLabel, type GradeInfo, type GradeSystem, type HoldColour } from '../../lib/tracker'
import Dialog from '../Dialog'
import { accentButton, choiceChosen, choiceIdle, iconButton } from '../buttonStyles'
import { fieldLabel, textInput } from '../formStyles'
import { holdSwatch } from './holdColours'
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

const MAX_ATTEMPTS = 100

// A grade button: a square that fits "Alien" or "6A+"
const gradeChip =
  'inline-flex h-11 min-w-11 items-center justify-center rounded-xl border px-2.5 font-display text-base font-semibold tabular-nums transition'

const resultButton = 'h-10 rounded-lg text-sm font-semibold transition'
const resultChosen = 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
const resultIdle = 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'

// Logs a boulder problem, or changes one you logged: its grade, how many goes it took, whether
// you sent it, the colour of its holds and a note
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
          <div role="group" aria-labelledby={`${formId}-grade`} className="mt-1.5 flex flex-wrap gap-2">
            {grades.map((info) => (
              <button
                key={info.grade}
                type="button"
                aria-pressed={info.grade === grade}
                aria-label={gradeLabel(t, system, info.grade)}
                onClick={() => setGrade(info.grade)}
                className={`${gradeChip} ${info.grade === grade ? choiceChosen : choiceIdle}`}
              >
                {info.grade}
              </button>
            ))}
          </div>
          {chosen?.approxV && (
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {t('tracker.bouldering.estimate', { grade: label, v: chosen.approxV })}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span id={`${formId}-attempts`} className={fieldLabel}>
            {t('tracker.bouldering.attempts')}
          </span>
          <div role="group" aria-labelledby={`${formId}-attempts`} className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t('tracker.bouldering.fewerAttempts')}
              disabled={attempts <= 1}
              onClick={() => setAttempts((value) => Math.max(1, value - 1))}
              className={`${iconButton} disabled:opacity-40`}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M5 12h14" />
              </svg>
            </button>
            <span aria-live="polite" className="min-w-10 text-center font-display text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {attempts}
            </span>
            <button
              type="button"
              aria-label={t('tracker.bouldering.moreAttempts')}
              disabled={attempts >= MAX_ATTEMPTS}
              onClick={() => setAttempts((value) => Math.min(MAX_ATTEMPTS, value + 1))}
              className={`${iconButton} disabled:opacity-40`}
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
            </button>
          </div>
        </div>

        <div role="group" aria-label={t('tracker.bouldering.result')} className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            aria-pressed={sent}
            onClick={() => setSent(true)}
            className={`${resultButton} ${sent ? resultChosen : resultIdle}`}
          >
            {t('tracker.bouldering.sent')}
          </button>
          <button
            type="button"
            aria-pressed={!sent}
            onClick={() => setSent(false)}
            className={`${resultButton} ${!sent ? resultChosen : resultIdle}`}
          >
            {t('tracker.bouldering.notYetButton')}
          </button>
        </div>

        <div>
          <p id={`${formId}-colour`} className={fieldLabel}>
            {t('tracker.bouldering.holdColour')}{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">{t('tracker.log.optional')}</span>
          </p>
          <div role="group" aria-labelledby={`${formId}-colour`} className="mt-1.5 flex flex-wrap gap-1.5">
            {HOLD_COLOURS.map((colour) => (
              <button
                key={colour}
                type="button"
                aria-pressed={holdColour === colour}
                aria-label={t('tracker.bouldering.holds', { colour: t(`tracker.holdColours.${colour}`) })}
                // Tapping the chosen colour again clears it
                onClick={() => setHoldColour(holdColour === colour ? null : colour)}
                className={`inline-flex size-11 items-center justify-center rounded-full transition ${
                  holdColour === colour
                    ? 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900'
                    : ''
                }`}
              >
                <span aria-hidden="true" className={`size-8 rounded-full ${holdSwatch[colour]}`} />
              </button>
            ))}
          </div>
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
