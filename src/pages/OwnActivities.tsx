import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ChestPip from '../components/chest/ChestPip'
import ChestRow from '../components/chest/ChestRow'
import Scene from '../components/scene/Scene'
import OwnActivityDialog from '../components/tracker/activity/OwnActivityDialog'
import { usePageMeta } from '../hooks/usePageMeta'
import { getOwnActivities, removeOwnActivity, type OwnActivity } from '../lib/activities'
import { ApiError } from '../lib/api'

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

const byName = (a: OwnActivity, b: OwnActivity) => a.name.localeCompare(b.name)

// The activities you added yourself, to rename or take off your list. Adding one happens on the form,
// when you log it (Other on the Log page). The page is Pip's chest (Part 184): a tile for each activity, and the list on a
// wooden board, which gets longer with it on phones and slides on computers.
export default function OwnActivities() {
  const { t } = useTranslation()
  usePageMeta({ title: t('tracker.activity.manage.title') })
  const [activities, setActivities] = useState<OwnActivity[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editing, setEditing] = useState<OwnActivity | null>(null)
  const [confirming, setConfirming] = useState<number | null>(null) // Remove was tapped: it asks first
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getOwnActivities()
      .then((list) => {
        if (!cancelled) setActivities(list)
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(messageOf(err))
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function remove(activity: OwnActivity) {
    setRemoving(true)
    setRemoveError(null)
    try {
      await removeOwnActivity(activity.id)
    } catch (err) {
      // Already gone (removed on another device) is the same as removed here
      if (!(err instanceof ApiError && err.status === 404)) {
        setRemoveError(messageOf(err))
        setRemoving(false)
        return
      }
    }
    setActivities((current) => current?.filter((other) => other.id !== activity.id) ?? null)
    setConfirming(null)
    setRemoving(false)
  }

  function saved(changed: OwnActivity) {
    setActivities((current) => current?.map((other) => (other.id === changed.id ? changed : other)).sort(byName) ?? null)
    setEditing(null)
  }

  // Pip holds the tile of the one you're busy with, or else of the first on the list
  const busy = editing ?? activities?.find((activity) => activity.id === confirming) ?? activities?.[0]

  return (
    <>
      <Scene look="chest" title={t('tracker.activity.manage.title')} back={{ to: '/dashboard/log', label: t('tracker.logSession'), long: t('tracker.logSession') }}>
        <ChestPip icon={busy?.icon ?? 'star'} />

        <div className="cream chest-board">
          <p className="chest-intro">{t('tracker.activity.manage.intro')}</p>
          {loadError && (
            <p role="alert" className="scene-note scene-problem">
              {loadError}
            </p>
          )}
          {!activities && !loadError && (
            <div aria-live="polite" className="scene-note">
              <p>{t('tracker.activity.manage.loading')}</p>
              <p>{t('auth.wakeNote')}</p>
            </div>
          )}
          {activities?.length === 0 && <p className="scene-note">{t('tracker.activity.manage.none')}</p>}
          {activities && activities.length > 0 && (
            <ul>
              {activities.map((activity) => (
                <ChestRow
                  key={activity.id}
                  activity={activity}
                  asking={confirming === activity.id}
                  removing={removing}
                  error={removeError}
                  onEdit={() => setEditing(activity)}
                  onAsk={() => {
                    setConfirming(activity.id)
                    setRemoveError(null)
                  }}
                  onRemove={() => remove(activity)}
                  onKeep={() => setConfirming(null)}
                />
              ))}
            </ul>
          )}
        </div>
      </Scene>

      {editing && <OwnActivityDialog activity={editing} onSaved={saved} onClose={() => setEditing(null)} />}
    </>
  )
}
