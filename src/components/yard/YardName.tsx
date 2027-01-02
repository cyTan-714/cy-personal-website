import { useEffect, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { exerciseName } from '../../lib/builtInNames'
import type { PendingExercise } from '../../lib/pendingSession'
import { describeExercise } from '../../lib/tracker'

type Props = {
  id: string
  exercise: PendingExercise
  focusOnOpen: boolean // move the keyboard focus to its name when it opens (you jumped to it)
  children?: ReactNode // a pill under the name, like last time's sets
  detail?: ReactNode // after the muscle and equipment, or instead of them
}

// The exercise's name at the top of the board, with what it's for
export default function YardName({ id, exercise, focusOnOpen, children, detail }: Props) {
  const { t } = useTranslation()
  const ref = useRef<HTMLHeadingElement>(null)

  // The tag you tapped stays where it is, so the keyboard focus goes to the name, which also brings it into view
  useEffect(() => {
    if (focusOnOpen) ref.current?.focus()
  }, [focusOnOpen])

  return (
    <header className="yard-name">
      <h2 id={id} ref={ref} tabIndex={-1}>
        {exerciseName(exercise.exerciseId, exercise.name)}
      </h2>
      {children}
      <p className="yard-detail">{detail ?? describeExercise(t, exercise)}</p>
    </header>
  )
}
