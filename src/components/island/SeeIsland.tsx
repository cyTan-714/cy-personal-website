import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { placeOf } from '../../lib/island/kinds'
import { nextMoment, recordLine, type JustSaved } from '../../lib/island/moments'
import type { Dashboard, SavedSession } from '../../lib/tracker'
import RowArrow from '../finish/RowArrow'

type Props = {
  saved: SavedSession
  dashboard: Dashboard | null // with this session counted; null until it answers
}

// The way from a saved session to the island (Part 137). It opens where something is about to happen, or else at
// the place you trained at, where Pip cheers. What's new is not said yet, only that there is something.
export default function SeeIsland({ saved, dashboard }: Props) {
  const { t } = useTranslation()
  const island = dashboard?.island
  const trainedAt = placeOf(saved.type, saved.sport)
  const next = dashboard && nextMoment(t, dashboard, island?.unseen ?? [], null)
  const place = next?.place ?? trainedAt
  const here = island?.places.find((one) => one.place === trainedAt)
  const nextAt = here?.nextAt ?? null
  const justSaved: JustSaved = { startedAt: saved.startedAt, record: recordLine(t, saved) }

  return (
    <Link to={place === 'home' ? '/dashboard' : `/dashboard?place=${place}`} state={{ justSaved }} className="glowstone-panel glowstone-row">
      <img src="/images/island/v1/little-island.webp" alt="" width={162} height={134} draggable={false} />
      <span>
        <b>{t('tracker.island.see')}</b>
        <small data-new={next ? true : undefined}>
          {next
            ? t('tracker.island.somethingNew')
            : here && nextAt !== null
              ? t('tracker.island.placeGrows', { count: nextAt - here.sessions, place: t(`tracker.island.names.${trainedAt}`) })
              : t(`tracker.island.names.${trainedAt}`)}
        </small>
      </span>
      <RowArrow />
    </Link>
  )
}
