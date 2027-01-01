import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { useInView } from '../../hooks/useInView'
import { usePip3d } from '../../hooks/usePip3d'
import { usePipClock } from '../../hooks/usePipClock'
import { createPace, fitCanvas } from '../../lib/pip/pace'
import { sceneMoves, type SceneMove } from '../../lib/pip/sceneMoves'

// Pip on a painted page, busy with something (lib/pip/sceneMoves). A tap says hello. Only drawn while you can see it, and
// a still picture stands in until the 3D is ready. cheer: something nice happened, which gets the same hello.
type Props = { move: SceneMove; cheer?: boolean; className: string; style?: { left: string; top: string; width: string } }

export default function ScenePip({ move, cheer = false, className, style }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const pip = usePip3d()
  const [pace] = useState(createPace)
  const boxRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { visible } = useInView(boxRef)
  const lastDrawn = useRef(-100)
  const tapped = useRef(false)
  const tappedAt = useRef(-10_000) // on the clock below, in milliseconds
  const { still, pose } = sceneMoves[move]

  useEffect(() => {
    if (cheer) tapped.current = true
  }, [cheer])

  usePipClock((ms) => {
    const canvas = canvasRef.current
    if (!pip || !canvas || !boxRef.current) return
    if (!visible) {
      pace.pause()
      return
    }
    // fast screens (120 Hz and up) get every second or third frame, like the other Pips
    if (ms !== lastDrawn.current && ms - lastDrawn.current < 12) return
    lastDrawn.current = ms
    if (tapped.current) tappedAt.current = ms
    tapped.current = false
    pace.frame(ms)
    fitCanvas(canvas, pace.quality())
    boxRef.current.toggleAttribute('data-ready', pip.draw(canvas, { night: dark, ...pose(ms / 1000, (ms - tappedAt.current) / 1000) }))
  })

  return (
    <button
      ref={boxRef}
      type="button"
      data-move={move}
      style={style}
      aria-label={t('tracker.island.garden.wave')}
      onClick={() => {
        tapped.current = true
      }}
      className={`${className} group`}
    >
      <img src={still} width={320} height={320} alt="" draggable={false} className="block size-full group-data-ready:invisible" />
      <canvas ref={canvasRef} className="invisible absolute inset-0 size-full group-data-ready:visible" />
    </button>
  )
}
