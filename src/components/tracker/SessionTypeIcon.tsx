import type { SessionType } from '../../lib/tracker'

type Props = {
  type: SessionType
  className?: string // its size, like size-10
}

// A session's kind as a small rounded square: a dumbbell in green for the gym, a mountain in amber for
// bouldering. Your own session lists and the public feed share it.
export default function SessionTypeIcon({ type, className = 'size-10' }: Props) {
  const gym = type === 'gym'
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl ${className} ${
        gym
          ? 'bg-accent-50 text-accent-700 dark:bg-accent-400/10 dark:text-accent-400'
          : 'bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300'
      }`}
    >
      {gym ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
        </svg>
      )}
    </span>
  )
}
