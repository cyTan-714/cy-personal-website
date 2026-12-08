import { initialsOf } from '../../lib/publicTracker'

type Props = {
  name: string | null
  size?: 'md' | 'lg' // 40px in lists, 80px at the top of a member's page
}

// A member's round picture: the first letters of their display name, or a plain person for "A member".
// There are no uploaded photos; it's only there to tell people apart at a glance, so screen readers skip it.
export default function MemberAvatar({ name, size = 'md' }: Props) {
  const initials = initialsOf(name)
  const box = size === 'lg' ? 'size-20 text-3xl' : 'size-10 text-sm'
  if (!initials) {
    return (
      <span aria-hidden="true" className={`${box} inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400`}>
        <svg width="50%" height="50%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`${box} inline-flex shrink-0 items-center justify-center rounded-full bg-accent-50 font-display font-semibold text-accent-800 dark:bg-accent-400/10 dark:text-accent-300`}
    >
      {initials}
    </span>
  )
}
