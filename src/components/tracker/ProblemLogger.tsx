import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PendingClimb } from '../../lib/pendingSession'
import { HOLD_COLOURS, gradeLabel, type GradeInfo, type GradeSystem, type HoldColour } from '../../lib/tracker'
import { choiceChosen, choiceIdle, stepperButton } from '../buttonStyles'
import { textInput } from '../formStyles'
import { plainTile } from '../layoutStyles'
import { holdSwatch } from './holdColours'
import { accentLink } from './trackerStyles'
import { newId } from '../../lib/newId'

type Props = {
  system: GradeSystem
  grades: GradeInfo[] // the session's grade system, easiest first
  defaultGrade: string // where it starts: the grade you logged last
  live: boolean // a live session notes the time of each problem
  onLog: (climb: PendingClimb) => void
}

const MAX_ATTEMPTS = 100

// A grade button: a square that fits "Alien" or "6A+"
const gradeChip =
  'inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border px-2.5 font-display text-base font-semibold tabular-nums transition'

// Logging a boulder problem in two taps, right on the page: the grade, then Not yet or Sent (Flash on
// the first go). Attempts sit in between. The hold colour and a note open under it when you ask for
// them, and fold away again once the problem is logged. Changing a logged problem uses
// ProblemDialog, where every field is needed.
export default function ProblemLogger({ system, grades, defaultGrade, live, onLog }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const chips = useRef<HTMLDivElement>(null)
  const [grade, setGrade] = useState(defaultGrade)
  const [attempts, setAttempts] = useState(1)
  const [extras, setExtras] = useState(false) // the hold colour and note are open
  const [holdColour, setHoldColour] = useState<HoldColour | null>(null)
  const [note, setNote] = useState('')
  const [logged, setLogged] = useState('') // what you just logged, for screen readers and a glance

  // The grades scroll sideways, so the chosen one (your last grade) is brought into view at the start
  useEffect(() => {
    chips.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [])

  const chosen = grades.find((info) => info.grade === grade)
  const label = gradeLabel(t, system, grade)
  const flash = attempts === 1

  function log(sent: boolean) {
    onLog({
      id: newId(),
      grade,
      attempts,
      sent,
      holdColour,
      note: note.trim(),
      ...(live ? { loggedAt: new Date().toISOString() } : {}),
    })
    setLogged(
      !sent
        ? t('tracker.bouldering.loggedNotYet', { grade: label })
        : flash
          ? t('tracker.bouldering.loggedFlash', { grade: label })
          : t('tracker.bouldering.loggedSent', { grade: label, count: attempts }),
    )
    // Ready for the next problem: same grade, first go, nothing extra
    setAttempts(1)
    setExtras(false)
    setHoldColour(null)
    setNote('')
  }

  return (
    <section aria-labelledby={`${id}-title`} className={`${plainTile} mt-3 p-3.5`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          {t('tracker.bouldering.logProblem')}
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">{t(`tracker.grading.${system}`)}</span>
      </div>

      {/* The negative margins let the row scroll to the card's edges */}
      <div ref={chips} role="group" aria-label={t('tracker.bouldering.grade')} className="-mx-3.5 mt-2.5 flex gap-1.5 overflow-x-auto px-3.5 pb-1">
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
        <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
          {t('tracker.bouldering.estimate', { grade: label, v: chosen.approxV })}
        </p>
      )}

      <div className="mt-2.5 flex items-center justify-between gap-3">
        <span id={`${id}-attempts`} className="text-sm font-medium text-slate-900 dark:text-white">
          {t('tracker.bouldering.attempts')}
        </span>
        <div role="group" aria-labelledby={`${id}-attempts`} className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={t('tracker.bouldering.fewerAttempts')}
            disabled={attempts <= 1}
            onClick={() => setAttempts((value) => Math.max(1, value - 1))}
            className={stepperButton}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 12h14" />
            </svg>
          </button>
          <span aria-live="polite" className="min-w-9 text-center font-display text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
            {attempts}
          </span>
          <button
            type="button"
            aria-label={t('tracker.bouldering.moreAttempts')}
            disabled={attempts >= MAX_ATTEMPTS}
            onClick={() => setAttempts((value) => Math.min(MAX_ATTEMPTS, value + 1))}
            className={stepperButton}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
          </button>
        </div>
      </div>

      {extras && (
        <div className="mt-3 space-y-3">
          <div>
            <p id={`${id}-colour`} className="text-sm font-medium text-slate-900 dark:text-white">
              {t('tracker.bouldering.holdColour')}
            </p>
            <div role="group" aria-labelledby={`${id}-colour`} className="mt-1 flex flex-wrap gap-1">
              {HOLD_COLOURS.map((colour) => (
                <button
                  key={colour}
                  type="button"
                  aria-pressed={holdColour === colour}
                  aria-label={t('tracker.bouldering.holds', { colour: t(`tracker.holdColours.${colour}`) })}
                  // Tapping the chosen colour again clears it
                  onClick={() => setHoldColour(holdColour === colour ? null : colour)}
                  className="inline-flex size-11 items-center justify-center rounded-full transition aria-pressed:ring-2 aria-pressed:ring-slate-900 aria-pressed:ring-offset-2 aria-pressed:ring-offset-white dark:aria-pressed:ring-white dark:aria-pressed:ring-offset-slate-900"
                >
                  <span aria-hidden="true" className={`size-8 rounded-full ${holdSwatch[colour]}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-note`} className="text-sm font-medium text-slate-900 dark:text-white">
              {t('tracker.log.notes')}
            </label>
            <input
              id={`${id}-note`}
              type="text"
              maxLength={500}
              autoComplete="off"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('tracker.bouldering.notePlaceholder')}
              className={textInput}
            />
          </div>
        </div>
      )}

      <div className="mt-3 grid grid-cols-[1fr_2fr] gap-2">
        <button
          type="button"
          disabled={!chosen}
          onClick={() => log(false)}
          className="min-h-13 rounded-2xl border border-slate-200 bg-white text-[15px] font-semibold text-slate-900 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
        >
          {t('tracker.bouldering.notYetButton')}
        </button>
        <button
          type="button"
          disabled={!chosen}
          onClick={() => log(true)}
          className={`min-h-13 rounded-2xl px-3 text-[15px] font-semibold transition disabled:opacity-50 ${
            flash
              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              : 'accent-fill bg-accent-700 text-white hover:bg-accent-800 dark:bg-accent-400 dark:text-slate-950 dark:hover:bg-accent-300'
          }`}
        >
          {flash ? t('tracker.bouldering.flashButton', { grade: label }) : t('tracker.bouldering.sentButton', { grade: label })}
        </button>
      </div>
      {!extras && (
        <button type="button" onClick={() => setExtras(true)} className={accentLink}>
          <span aria-hidden="true">+&nbsp;</span>
          {t('tracker.bouldering.addExtras')}
        </button>
      )}
      <p aria-live="polite" className="text-[13px] text-accent-800 dark:text-accent-300">
        {logged}
      </p>
    </section>
  )
}
