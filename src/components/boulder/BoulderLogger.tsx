import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { newId } from '../../lib/newId'
import type { PendingClimb } from '../../lib/pendingSession'
import { gradeLabel, type GradeInfo, type GradeSystem, type HoldColour } from '../../lib/tracker'
import { holdSwatch } from '../tracker/holdColours'
import Attempts from './Attempts'
import GradeTiles from './GradeTiles'
import HoldColours from './HoldColours'

type Props = {
  system: GradeSystem
  grades: GradeInfo[] // the session's grade system, easiest first
  defaultGrade: string // where it starts: the grade you logged last
  place: string | null
  live: boolean // a live session notes the time of each problem
  onLog: (climb: PendingClimb) => void
}

// Logging a boulder problem in two taps, on the big board: the grade, then Not yet or Sent (Flash on the first go).
// Attempts sit in between. The hold colour and a note open under the buttons, so those never move away from your thumb,
// and fold away again once the problem is logged. Changing a logged problem uses ProblemDialog.
export default function BoulderLogger({ system, grades, defaultGrade, place, live, onLog }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const [grade, setGrade] = useState(defaultGrade)
  const [attempts, setAttempts] = useState(1)
  const [extras, setExtras] = useState(false) // the hold colour and note are open
  const [holdColour, setHoldColour] = useState<HoldColour | null>(null)
  const [note, setNote] = useState('')
  const [logged, setLogged] = useState('') // what you just logged, until you start on the next one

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

  const scale = t(`tracker.grading.${system}`)
  const about = chosen?.approxV ? t('tracker.bouldering.estimate', { grade: label, v: chosen.approxV }) : place ? `${scale} · ${place}` : scale

  return (
    <section aria-labelledby={id} className="cream boulder-board" data-extras={extras || undefined}>
      <header>
        <h2 id={id}>{t('tracker.bouldering.logProblem')}</h2>
        <p aria-live="polite" data-logged={logged !== '' || undefined}>
          {logged || about}
        </p>
      </header>
      <GradeTiles
        system={system}
        grades={grades}
        value={grade}
        onChange={(next) => {
          setLogged('')
          setGrade(next)
        }}
      />
      <Attempts
        value={attempts}
        onChange={(next) => {
          setLogged('')
          setAttempts(next)
        }}
      />
      <div className="boulder-log">
        <button type="button" disabled={!chosen} onClick={() => log(false)}>
          {t('tracker.bouldering.notYetButton')}
        </button>
        <button type="button" disabled={!chosen} onClick={() => log(true)} data-flash={flash || undefined}>
          {flash ? t('tracker.bouldering.flashButton', { grade: label }) : t('tracker.bouldering.sentButton', { grade: label })}
        </button>
      </div>
      <button type="button" aria-expanded={extras} aria-controls={`${id}-extras`} onClick={() => setExtras(!extras)} className="clay-button boulder-more">
        {holdColour && <span aria-hidden="true" className={holdSwatch[holdColour]} />}
        {t('tracker.bouldering.addExtras')}
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {extras && (
        <div id={`${id}-extras`} className="boulder-extras">
          <p id={`${id}-colour`} className="sr-only">
            {t('tracker.bouldering.holdColour')}
          </p>
          <HoldColours labelledBy={`${id}-colour`} value={holdColour} onChange={setHoldColour} />
          <input
            type="text"
            aria-label={t('tracker.log.notes')}
            maxLength={500}
            autoComplete="off"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t('tracker.bouldering.notePlaceholder')}
          />
        </div>
      )}
    </section>
  )
}
