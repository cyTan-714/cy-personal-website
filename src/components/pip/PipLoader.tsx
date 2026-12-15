import type { ReactNode } from 'react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { usePipClock } from '../../hooks/usePipClock'
import { toSvgNode, type SvgNode } from '../../lib/penguinRig'

type Props = {
  // Draws Pip at a moment of the motion (milliseconds since it started), in light or dark colours
  scene: (ms: number, dark: boolean) => SvgNode[]
  // The moment shown to members who asked for less motion
  stillAt?: number
  // The part of the drawing to show (each scene is drawn around its own middle)
  viewBox?: string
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

// A full-page wait with Pip: Pip moving (drawn in code, once per screen frame), the title, the
// screen's own card and the free-server note. Members who asked their phone for less motion get a
// still Pip. It only shows after a moment (appear-late), so a quick load is over before it flashes.
export default function PipLoader({ scene, stillAt = 0, viewBox = '-46 -60 92 90', title, children }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const sceneRef = useRef<SVGGElement>(null)

  usePipClock((ms) => sceneRef.current?.replaceChildren(...scene(ms, dark).map(toSvgNode)), stillAt)

  return (
    <div aria-live="polite" className="wake-colors appear-late flex flex-col items-center px-4 py-12 text-center">
      <div className="relative size-60 sm:size-64" aria-hidden="true">
        <div className="wake-halo absolute inset-x-2 top-5 bottom-8 rounded-full blur-md" />
        <svg viewBox={viewBox} className="relative size-full overflow-visible">
          <defs>
            <filter id="pip-blur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2" />
            </filter>
          </defs>
          <g ref={sceneRef} />
        </svg>
      </div>
      <PipTitle title={title} />
      {children}
      <p className="mt-3 max-w-xs text-sm text-slate-500 dark:text-slate-400">{t('auth.wakeNote')}</p>
    </div>
  )
}
