export type ProblemStatus = 'flash' | 'sent' | 'project'

// The icon for how a problem went: a lightning bolt for a flash, a tick for a send, a ring for one
// that's still a project
export default function ProblemStatusIcon({ status }: { status: ProblemStatus }) {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      {status === 'flash' && <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />}
      {status === 'sent' && <path d="M20 6 9 17l-5-5" />}
      {status === 'project' && <circle cx="12" cy="12" r="8" />}
    </svg>
  )
}
