import type { ReactNode } from 'react'
import { coverFocus, coverImage, isWorkoutCover } from '../../lib/workoutCovers'

type Props = {
  cover: string | null | undefined
  className?: string // size and corners
  children?: ReactNode // drawn over the picture (a label, a tick)
}

// A workout's cover filling a navy box: the anatomy picture, or a faded dumbbell when there's none
// (or the key is one this site doesn't know). lighten drops the picture's near-black background into
// the navy, the same way as on the cards (WorkoutCard). Used by the cover picker and the edit form.
export default function CoverArt({ cover, className = '', children }: Props) {
  const known = isWorkoutCover(cover) ? cover : null
  return (
    <span className={`relative isolate block overflow-hidden bg-blue-950 ${className}`}>
      {known ? (
        <img
          src={coverImage(known)}
          alt=""
          loading="lazy"
          decoding="async"
          className={`cover-tint pointer-events-none absolute inset-0 size-full object-cover mix-blend-lighten ${coverFocus[known]}`}
        />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="pointer-events-none absolute top-1/2 left-1/2 size-3/4 -translate-1/2 -rotate-12 text-white/12">
          <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
        </svg>
      )}
      {children}
    </span>
  )
}
