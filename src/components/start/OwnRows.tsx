import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { getOwnActivities, type OwnActivity } from '../../lib/activities'
import { activityIcon } from '../../lib/sportIcons'
import LineIcon from '../tracker/LineIcon'
import { SPORT_COLOURS } from '../tracker/sportColours'
import KitRow from './KitRow'

// How many of your own activities show at first; the rest are a tap away
const OWN_SHOWN = 4

type Props = {
  disabled: boolean
  startingId: number | null | undefined // the one being started: null is a new one, undefined none of them
  onStart: (own: OwnActivity | null) => void
}

// What's behind Other: the activities you added yourself, and a way to add one. Yours load by themselves: until then,
// or if they don't, you can still add one.
export default function OwnRows({ disabled, startingId, onStart }: Props) {
  const { t } = useTranslation()
  const [own, setOwn] = useState<OwnActivity[]>([])
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let cancelled = false
    getOwnActivities()
      .then((list) => {
        if (!cancelled) setOwn(list)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  // One more than fits shows anyway: a button to show one row would take as much room as the row
  const shown = showAll || own.length <= OWN_SHOWN + 1 ? own : own.slice(0, OWN_SHOWN)
  const hidden = own.length - shown.length

  return (
    <>
      <ul className="kit-rows">
        {shown.map((activity) => (
          <KitRow
            key={activity.id}
            picture={
              <span className={`kit-icon ${SPORT_COLOURS.other}`}>
                <LineIcon path={activityIcon('other', activity)} size={22} />
              </span>
            }
            title={activity.name}
            line={startingId === activity.id ? t('tracker.log.starting') : t('tracker.activity.ownLine')}
            icon="hand"
            disabled={disabled}
            onClick={() => onStart(activity)}
          />
        ))}
        {hidden > 0 && <KitRow title={t('tracker.activity.showAll', { count: hidden })} icon="more" onClick={() => setShowAll(true)} />}
        <KitRow
          title={t('tracker.start.board.newOwn')}
          line={startingId === null ? t('tracker.log.starting') : t('tracker.start.board.newOwnLine')}
          icon="plus"
          main={own.length === 0}
          disabled={disabled}
          onClick={() => onStart(null)}
        />
      </ul>
      {own.length > 0 && (
        <Link to="/dashboard/log/activities" className="kit-link">
          {t('tracker.activity.manage.link')}
        </Link>
      )}
    </>
  )
}
