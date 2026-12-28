import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '../../hooks/useInView'
import { HILL, MOUNTAIN, alongTrail } from '../../lib/goalTrail'
import GardenPip from '../island/GardenPip'

type Props = {
  share: number // how far along the trail, 0 to 1
  start: string // the three weights, like "71"
  now: string
  target: string
}

const WALK = 1400 // milliseconds for the whole trail; a shorter way takes less

// Pip on the way from where you started to the flag, with a sign at both ends. Pip walks there when the page opens, and
// again when you change the target, always along the path.
export default function GoalWalk({ share, start, now, target }: Props) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const { visible } = useInView(box)
  const [at, setAt] = useState(0)
  const shown = useRef(0) // the same number, for the next walk to start from

  useEffect(() => {
    const from = shown.current
    if (from === share) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const time = still ? 0 : 300 + WALK * Math.abs(share - from)
    let began: number | null = null
    let frame = requestAnimationFrame(function step(ms) {
      began ??= ms
      const part = time === 0 ? 1 : Math.min(1, (ms - began) / time)
      shown.current = from + (share - from) * (part * part * (3 - 2 * part))
      setAt(shown.current)
      if (part < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [share])

  const [x, y, size] = alongTrail(HILL, at)
  const [wideX, wideY, wideSize] = alongTrail(MOUNTAIN, at)
  // Phones have the Goal sign right beside the last stones, so there the Now sign moves over to the left
  const aside = Math.min(1, Math.max(0, (at - 0.5) / 0.25)) * 165
  const places = { '--aside': aside, '--x': x, '--y': y, '--size': size, '--wide-x': wideX, '--wide-y': wideY, '--wide-size': wideSize } as CSSProperties

  return (
    <>
      <p className="goal-tag goal-tag-start">
        <span>{t('tracker.goal.trail.start')}</span> <b>{start} kg</b>
      </p>
      <p className="goal-tag goal-tag-target">
        <span>{t('tracker.goal.trail.goal')}</span> <b>{target} kg</b>
      </p>
      <div ref={box} className="goal-pip" style={places}>
        <GardenPip visible={visible} className="block size-full cursor-pointer" />
      </div>
      {/* under Pip's feet, or over Pip's head while the Start sign is there on phones */}
      <p className={`goal-tag goal-tag-now ${at < 0.34 ? 'goal-tag-over' : ''}`} style={places}>
        <span>{t('tracker.goal.trail.now')}</span> <b>{now} kg</b>
      </p>
    </>
  )
}
