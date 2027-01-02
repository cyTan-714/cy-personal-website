import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { gradeLabel, type GradeInfo, type GradeSystem } from '../../lib/tracker'

type Props = {
  system: GradeSystem
  grades: GradeInfo[] // easiest first
  value: string
  onChange: (grade: string) => void
  labelledBy?: string
  all?: boolean // every grade at once, in a window with room for them; otherwise they slide
}

// The grades as big tiles. They keep their size however many there are (Font has 32), so they slide: sideways on phones,
// up and down on computers. The chosen one comes into the middle.
export default function GradeTiles({ system, grades, value, onChange, labelledBy, all = false }: Props) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const ready = useRef(false)

  // Slides there when you choose one. It's there at once at the start, and when the box changes size (on computers it gets
  // lower while the hold colours are open).
  useEffect(() => {
    const list = box.current
    if (!list) return
    const middle = (behavior: ScrollBehavior) => {
      const tile = list.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!tile) return
      list.scrollTo({
        left: tile.offsetLeft - (list.clientWidth - tile.offsetWidth) / 2,
        top: tile.offsetTop - (list.clientHeight - tile.offsetHeight) / 2,
        behavior,
      })
    }
    middle(ready.current ? 'smooth' : 'instant')
    ready.current = true
    // It always reports the size once at the start, which isn't a change
    let size = `${list.clientWidth} ${list.clientHeight}`
    const sizes = new ResizeObserver(() => {
      const now = `${list.clientWidth} ${list.clientHeight}`
      if (now !== size) middle('instant')
      size = now
    })
    sizes.observe(list)
    return () => sizes.disconnect()
  }, [value])

  return (
    <div
      ref={box}
      role="group"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : t('tracker.bouldering.grade')}
      data-all={all || undefined}
      className="boulder-grades"
    >
      {grades.map((info) => (
        <button
          key={info.grade}
          type="button"
          aria-pressed={info.grade === value}
          aria-label={gradeLabel(t, system, info.grade)}
          onClick={() => onChange(info.grade)}
        >
          {info.grade}
        </button>
      ))}
    </div>
  )
}
