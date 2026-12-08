import { useTranslation } from 'react-i18next'
import type { Review } from '../../lib/tracker'
import { tile } from '../layoutStyles'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  review: Review
  mine: boolean // it's yours, so it says so
}

const STARS = [1, 2, 3, 4, 5]

// One review on a place's page: who wrote it and when, their stars and what they said. The name is the
// writer's display name, never their email.
export default function ReviewCard({ review, mine }: Props) {
  const { t, i18n } = useTranslation()
  const name = review.authorName ?? t('publicTracker.aMember')
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(review.updatedAt),
  )

  return (
    <article className={`${tile} p-6`}>
      <div className="flex items-center gap-3">
        <MemberAvatar name={review.authorName} avatar={review.authorAvatar} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900 dark:text-white">{name}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <time dateTime={review.updatedAt}>{date}</time>
          </p>
        </div>
        {mine && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {t('placePage.yourReview')}
          </span>
        )}
      </div>
      <p className="mt-3 flex items-center gap-0.5">
        {STARS.map((value) => (
          <svg
            key={value}
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={value <= review.stars ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            className={value <= review.stars ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}
          >
            <path d="M12 2.8l2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 17.29l-5.68 2.98 1.09-6.32-4.6-4.48 6.35-.92z" />
          </svg>
        ))}
        <span className="sr-only">{t('placePage.rated', { stars: review.stars })}</span>
      </p>
      {review.text && <p className="mt-2 leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">{review.text}</p>}
    </article>
  )
}
