import { useTranslation } from 'react-i18next'
import type { Visibility } from '../../lib/tracker'

type Props = {
  visibility: Visibility
}

const pill = 'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium'

// Public stands out in the accent colour, as the only one everyone sees in full; the others are grey
const grey = `${pill} bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300`
const looks: Record<Visibility, string> = {
  private: grey,
  community: grey,
  summary: grey,
  public: `${pill} bg-accent-50 text-accent-800 dark:bg-accent-400/10 dark:text-accent-300`,
}

// Who can see a session, as a small label with an icon: a lock, two people, an eye or a globe
export default function VisibilityPill({ visibility }: Props) {
  const { t } = useTranslation()
  return (
    <span className={looks[visibility]}>
      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {visibility === 'public' && (
          <>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
            <path d="M2 12h20" />
          </>
        )}
        {visibility === 'community' && (
          <>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </>
        )}
        {visibility === 'summary' && (
          <>
            <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
            <circle cx="12" cy="12" r="3" />
          </>
        )}
        {visibility === 'private' && (
          <>
            <rect width="18" height="11" x="3" y="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </>
        )}
      </svg>
      {t(`tracker.visibility.${visibility}`)}
    </span>
  )
}
