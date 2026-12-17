import type { Screenshot } from '../content/types'
import { DESKTOP_HEIGHT, DESKTOP_WIDTH } from '../lib/screenshots'
import ThemedImage from './ThemedImage'

type Props = {
  screen: Screenshot
  decorative?: boolean // true when the text around it already says what it shows (no alt text)
  className?: string // the window's width and where it sits, from the parent
}

// A desktop screenshot in a browser window: a dark frame with round corners and a title bar with the
// three window dots and an address pill, the partner of PhoneFrame for the gallery's wide card.
// Like PhoneFrame, cqw units keep the proportions at any width.
export default function DesktopFrame({ screen, decorative = false, className = '' }: Props) {
  return (
    <div className={`@container ${className}`}>
      <div className="overflow-hidden rounded-[2.2cqw] bg-slate-900 shadow-2xl ring-1 shadow-slate-900/25 ring-slate-900/10 dark:bg-slate-800 dark:shadow-black/60 dark:ring-white/10">
        <div aria-hidden="true" className="flex h-[4.4cqw] items-center gap-[1.1cqw] px-[2cqw]">
          <span className="size-[1.3cqw] rounded-full bg-red-400" />
          <span className="size-[1.3cqw] rounded-full bg-amber-400" />
          <span className="size-[1.3cqw] rounded-full bg-emerald-400" />
          <span className="mx-auto h-[2.3cqw] w-[34cqw] rounded-full bg-white/10" />
        </div>
        <ThemedImage src={screen.src} alt={decorative ? '' : screen.alt} width={DESKTOP_WIDTH} height={DESKTOP_HEIGHT} className="h-auto w-full" />
      </div>
    </div>
  )
}
