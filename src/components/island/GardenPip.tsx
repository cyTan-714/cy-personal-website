import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { usePip3d } from '../../hooks/usePip3d'
import { usePipClock } from '../../hooks/usePipClock'
import { islanderPose } from '../../lib/pip/islander'
import { createPace, fitCanvas } from '../../lib/pip/pace'

const WAVES = 2800 // milliseconds
const ABOVE = 0.14 // the stall is painted from the front, so Pip is seen from lower than on the island

// Pip on the flat rock beside the garden stall, at the start of History's trail and beside Weight's scale. Pip waves when that comes into view and when you tap, and is
// only drawn while you can see it. A still picture stands in until the 3D is ready.
export default function GardenPip({ visible, className = 'stall-pip' }: { visible: boolean; className?: string }) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const pip = usePip3d()
  const [pace] = useState(createPace)
  const boxRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const lastDrawn = useRef(-100)
  const wasVisible = useRef(false)
  const wavesFrom = useRef(-WAVES) // on the clock below
  const tapped = useRef(false)

  usePipClock((ms) => {
    const canvas = canvasRef.current
    if (!pip || !canvas || !boxRef.current) return
    if (!visible) {
      wasVisible.current = false
      pace.pause()
      return
    }
    // fast screens (120 Hz and up) get every second or third frame, like the other Pips
    if (ms !== lastDrawn.current && ms - lastDrawn.current < 12) return
    lastDrawn.current = ms
    if (!wasVisible.current || tapped.current) wavesFrom.current = ms
    wasVisible.current = true
    tapped.current = false
    pace.frame(ms)
    fitCanvas(canvas, pace.quality())
    const since = ms - wavesFrom.current
    const doing = since < WAVES ? 'wave' : 'stand'
    const pose = islanderPose({ clock: ms / 1000, since: since / 1000, doing, heading: 0.35, night: dark })
    boxRef.current.toggleAttribute('data-ready', pip.draw(canvas, { ...pose, above: ABOVE }))
  }, 1000)

  return (
    <button
      ref={boxRef}
      type="button"
      aria-label={t('tracker.island.garden.wave')}
      onClick={() => {
        tapped.current = true
      }}
      className={`${className} group`}
    >
      <img src="/images/world/pip-still.webp" width={320} height={320} alt="" draggable={false} className="block size-full group-data-ready:invisible" />
      <canvas ref={canvasRef} className="invisible absolute inset-0 size-full group-data-ready:visible" />
    </button>
  )
}
