import { useTranslation } from 'react-i18next'
import type { PlaceSessions } from '../../lib/publicTracker'
import type { PlaceDetail } from '../../lib/tracker'
import StatTile from '../publicTracker/StatTile'

type Props = {
  place: PlaceDetail
  shared: PlaceSessions // the first page of the sessions shared here, newest first, and how many in all
}

// A time from the API as a short date in your own time zone: "Dec 2", with the year when it's not this year
function shortDate(isoDateTime: string, language: string) {
  const date = new Date(isoDateTime)
  const thisYear = date.getFullYear() === new Date().getFullYear()
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: thisYear ? undefined : 'numeric' }).format(date)
}

// The four tiles at the top of a place's page: how it's graded, its rating, how many sessions the
// viewer can see there, and the latest of them. The values are words as well as numbers, so they use
// the smaller size to fit two tiles side by side on a phone.
export default function PlaceStats({ place, shared }: Props) {
  const { t, i18n } = useTranslation()
  const average = place.averageStars
  const latest = shared.sessions[0]?.session

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile
        compact
        label={t('placePage.grading')}
        value={t(`tracker.grading.${place.gradeSystem}`)}
        note={t(`placePage.gradingRange.${place.gradeSystem}`)}
      />
      <StatTile
        compact
        label={t('placePage.rating')}
        value={average !== null ? average.toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–'}
        unit={average !== null ? t('placePage.outOfFive') : undefined}
        note={average !== null ? t('placePage.fromReviews', { count: place.reviewCount }) : t('placePage.noReviewsYet')}
      />
      <StatTile
        compact
        label={t('placePage.sessionsShared')}
        value={shared.count.toLocaleString(i18n.language)}
        note={t('placePage.privateNever')}
      />
      <StatTile
        compact
        label={t('placePage.lastSession')}
        value={latest ? shortDate(latest.startedAt, i18n.language) : '–'}
        note={latest ? (latest.type === 'bouldering' ? t('placePage.sends', { count: latest.sends }) : latest.title) : t('placePage.noneYet')}
      />
    </dl>
  )
}
