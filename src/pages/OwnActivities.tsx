import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import BackLink from '../components/BackLink'
import PageHeader from '../components/PageHeader'
import { formError } from '../components/formStyles'
import { plainTile } from '../components/layoutStyles'
import LineIcon from '../components/tracker/LineIcon'
import OwnActivityDialog from '../components/tracker/activity/OwnActivityDialog'
import { SPORT_COLOURS } from '../components/tracker/sportColours'
import { usePageMeta } from '../hooks/usePageMeta'
import { getOwnActivities, removeOwnActivity, type OwnActivity } from '../lib/activities'
import { ApiError } from '../lib/api'
import { OWN_ICONS } from '../lib/sportIcons'

const rowButton =
  'min-h-11 shrink-0 rounded-xl px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

const byName = (a: OwnActivity, b: OwnActivity) => a.name.localeCompare(b.name)

// The activities you added yourself, to rename or take off your list. Adding one happens on the form,
// when you log it (Other on the start sheet).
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

  return (
    <div className="space-y-6">
      <meta name="robots" content="noindex" />
      <BackLink to="/dashboard/log">{t('tracker.logSession')}</BackLink>
      <PageHeader title={t('tracker.activity.manage.title')} intro={t('tracker.activity.manage.intro')} />

      {loadError && (
        <p role="alert" className={formError}>
          {loadError}
        </p>
      )}
      {!activities && !loadError && (
        <div aria-live="polite" className="text-slate-500 dark:text-slate-400">
          <p>{t('tracker.activity.manage.loading')}</p>
          <p className="mt-2 text-sm">{t('auth.wakeNote')}</p>
        </div>
      )}

      {activities?.length === 0 && <p className="max-w-2xl">{t('tracker.activity.manage.none')}</p>}

      {activities && activities.length > 0 && (
        <ul className={`${plainTile} max-w-2xl divide-y divide-slate-100 px-4 dark:divide-slate-800`}>
          {activities.map((activity) => (
            <li key={activity.id} className="py-2">
              <div className="flex min-h-12 items-center gap-3">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${SPORT_COLOURS.other}`}>
                  <LineIcon path={OWN_ICONS[activity.icon]} size={22} />
                </span>
                <span className="min-w-0 flex-1 leading-snug font-medium break-words text-slate-900 dark:text-white">{activity.name}</span>
                {confirming !== activity.id && (
                  <span className="-mr-2 flex shrink-0">
                    <button type="button" aria-label={t('tracker.activity.manage.editLabel', { name: activity.name })} onClick={() => setEditing(activity)} className={rowButton}>
                      {t('tracker.activity.manage.edit')}
                    </button>
                    <button
                      type="button"
                      aria-label={t('tracker.activity.manage.removeLabel', { name: activity.name })}
                      onClick={() => {
                        setConfirming(activity.id)
                        setRemoveError(null)
                      }}
                      className={rowButton}
                    >
                      {t('tracker.activity.manage.remove')}
                    </button>
                  </span>
                )}
              </div>
              {confirming === activity.id && (
                <div role="group" aria-label={t('tracker.activity.manage.removeLabel', { name: activity.name })} className="my-1 rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
                  <p className="text-sm text-slate-700 dark:text-slate-300">{t('tracker.activity.manage.confirm')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={removing}
                      onClick={() => remove(activity)}
                      className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-50 dark:bg-red-500 dark:text-slate-950 dark:hover:bg-red-400"
                    >
                      {removing ? t('tracker.activity.manage.removing') : t('tracker.activity.manage.remove')}
                    </button>
                    <button
                      type="button"
                      autoFocus
                      onClick={() => setConfirming(null)}
                      className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      {t('tracker.activity.manage.keep')}
                    </button>
                  </div>
                  {removeError && (
                    <p role="alert" className={`${formError} mt-2`}>
                      {removeError}
                    </p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && <OwnActivityDialog activity={editing} onSaved={saved} onClose={() => setEditing(null)} />}
    </div>
  )
}
