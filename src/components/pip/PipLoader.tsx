import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { usePipClock } from '../../hooks/usePipClock'
import type { PipMove } from '../../lib/pip/move'
import { createPace, fitCanvas } from '../../lib/pip/pace'
import type { Pip3d } from '../../lib/pip/pip3d'

type Props = {
  // What Pip does while the page loads, such as squatting (lib/pip/squat.ts)
  move: PipMove
  // The big 3D line under Pip, such as "Getting your Home ready"
  title: string
  // The small card under the title that goes with what Pip is doing
  children?: ReactNode
}

// The 3D title with three bouncing dots, shared by every Pip screen
export function PipTitle({ title }: { title: string }) {
  return (
    <p className="mt-3 font-display text-2xl font-extrabold tracking-tight">
      <span className="wake-title">{title}</span>
      <span aria-hidden="true" className="wake-accent">
        <span className="wake-dot">.</span>
        <span className="wake-dot [animation-delay:150ms]">.</span>
        <span className="wake-dot [animation-delay:300ms]">.</span>
      </span>
    </p>
  )
}

// A full-page wait with Pip: Pip moving (in 3D, lib/pip/pip3d), the title, the screen's own card and the
// free-server note. A still picture stands in until the 3D is ready, and stays on browsers that can't draw
// it. Members who asked their phone for less motion get a still Pip. It only shows after a moment
// (appear-late), so a quick load is over before it flashes.
export default function PipLoader({ move, title, children }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const [pip, setPip] = useState<Pip3d | null>(null)
  const [pace] = useState(createPace)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lastDrawn = useRef(-100)

  // Starting the 3D is work for the phone, so a quick load, over before Pip shows, never starts it
  useEffect(() => {
    let gone = false
    const timer = setTimeout(() => {
      import('../../lib/pip/pip3d')
        .then((module) => module.loadPip3d())
        .then((ready) => {
          if (!gone) setPip(ready)
        })
        .catch(() => {}) // the still picture stays
    }, 350)
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [])

  usePipClock((ms) => {
    const canvas = canvasRef.current
    if (!pip || !canvas || !boxRef.current) return
    // fast screens (120 Hz and up) get every second or third frame: smooth enough, half the work.
    // The same moment again is a still Pip in new colours, so that one is always drawn.
    if (ms !== lastDrawn.current && ms - lastDrawn.current < 12) return
    lastDrawn.current = ms
    pace.frame(ms)
    fitCanvas(canvas, pace.quality())
    const drawn = pip.draw(canvas, { ...move.pose(ms), night: dark })
    const page = canvas.getContext('2d')
    if (drawn && page) move.extras?.(page, ms, dark, canvas.width)
    // the still picture steps aside once Pip is really drawn, and comes back if the drawing stops
    boxRef.current.toggleAttribute('data-ready', drawn)
  }, move.stillAt)

  return (
    <div aria-live="polite" className="wake-colors appear-late flex flex-col items-center px-4 py-12 text-center">
      <div ref={boxRef} className="group relative -mt-6 size-60 sm:mt-0 sm:size-72" aria-hidden="true">
        <div className="wake-halo absolute inset-x-2 top-5 bottom-8 rounded-full blur-md" />
        <img src={move.still} width={512} height={512} alt="" className="relative block size-full group-data-ready:invisible dark:brightness-90" />
        <canvas ref={canvasRef} className="invisible absolute inset-0 size-full group-data-ready:visible" />
      </div>
      <PipTitle title={title} />
      {children}
      <p className="mt-3 max-w-xs text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>
    </div>
  )
}
