import type { Screenshot } from '../content/types'
import ThemedImage from './ThemedImage'

type Props = {
  screen: Screenshot
  decorative?: boolean // true when the text around it already says what it shows (no alt text)
  className?: string // the phone's width and where it sits, from the parent
}

// A screenshot inside a phone: a dark bezel with round corners, side buttons, and a status bar
// with the time, the camera "island" and battery. The screenshots start below the status bar,
// so the island never covers the app's own top bar.
// @container makes this wrapper the measuring stick for cqw units: 1cqw is 1% of the phone's width,
// so the bezel, corners and status bar text keep their proportions at any size.
export default function PhoneFrame({ screen, decorative = false, className = '' }: Props) {
  return (
    <div className={`@container ${className}`}>
      <div className="relative rounded-[14cqw] bg-slate-900 p-[2.6cqw] shadow-2xl ring-1 shadow-slate-900/25 ring-slate-900/10 dark:bg-slate-800 dark:shadow-black/60 dark:ring-white/10">
        <span aria-hidden="true" className="absolute top-[18%] -left-[1cqw] h-[7%] w-[1cqw] rounded-l-sm bg-slate-700" />
        <span aria-hidden="true" className="absolute top-[27%] -left-[1cqw] h-[7%] w-[1cqw] rounded-l-sm bg-slate-700" />
        <span aria-hidden="true" className="absolute top-[22%] -right-[1cqw] h-[11%] w-[1cqw] rounded-r-sm bg-slate-700" />

        <div className="relative overflow-hidden rounded-[11.5cqw] bg-slate-50 dark:bg-slate-950">
          <div
            aria-hidden="true"
            className="relative flex h-[10cqw] items-center justify-between px-[8cqw] text-[3.6cqw] font-semibold text-slate-900 dark:text-white"
          >
            <span>9:41</span>
            <span className="absolute top-[2.2cqw] left-1/2 h-[6cqw] w-[27cqw] -translate-x-1/2 rounded-full bg-slate-950 dark:bg-black" />
            <span className="flex items-center gap-[1.2cqw]">
              <svg viewBox="0 0 18 12" className="h-[2.8cqw] w-auto" fill="currentColor">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                <rect x="10" y="3" width="3" height="9" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              <svg viewBox="0 0 27 13" className="h-[3cqw] w-auto">
                <rect x="0.5" y="0.5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.4" />
                <rect x="2.5" y="2.5" width="16" height="8" rx="2" fill="currentColor" />
                <rect x="24.5" y="4.5" width="2" height="4" rx="1" fill="currentColor" fillOpacity="0.4" />
              </svg>
            </span>
          </div>
          <ThemedImage src={screen.src} alt={decorative ? '' : screen.alt} className="h-auto w-full" />
        </div>
      </div>
    </div>
  )
}
