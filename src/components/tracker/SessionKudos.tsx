import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { KudosGiver } from '../../lib/feed'
import type { Visibility } from '../../lib/tracker'
import { plainTile } from '../layoutStyles'
import MemberAvatar from '../publicTracker/MemberAvatar'

type Props = {
  givers: KudosGiver[] // oldest first
  visibility: Visibility // so an Only me session can say why it has none
}

const sectionTitle = 'font-sans text-xs font-semibold tracking-[0.08em] text-slate-500 uppercase dark:text-slate-400'

// On your own session's page: who gave it kudos, each with their round picture and name, linking to
// their page when they have a handle. Never an email. With none yet, it says so, and an Only me session
// says that no one else can see it, so it can't get any.
export default function SessionKudos({ givers, visibility }: Props) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="kudos-title" className="max-w-2xl">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="kudos-title" className={sectionTitle}>
          {t('community.kudos')}
        </h2>
        {givers.length > 0 && <p className="text-sm text-slate-500 dark:text-slate-400">{t('community.kudosCount', { count: givers.length })}</p>}
      </div>
      {givers.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {visibility === 'private' ? t('community.kudosPrivate') : t('community.noKudos')}
        </p>
      ) : (
        <ul className={`${plainTile} mt-2 divide-y divide-slate-200 px-4 dark:divide-slate-800`}>
          {givers.map((giver, index) => {
            const name = giver.name ?? t('publicTracker.aMember')
            const who = (
              <>
                <MemberAvatar name={giver.name} avatar={giver.avatar} />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-900 group-hover:text-accent-700 dark:text-white dark:group-hover:text-accent-400">{name}</span>
                  {giver.handle && <span className="block truncate text-[13px] text-slate-500 dark:text-slate-400">@{giver.handle}</span>}
                </span>
              </>
            )
            return (
              // Givers have no id here, and the list only changes when the page loads again, so the
              // position is a fine key
              <li key={index}>
                {giver.handle ? (
                  <Link to={`/u/${giver.handle}`} className="group flex min-h-15 items-center gap-3 py-2.5">
                    {who}
                  </Link>
                ) : (
                  <div className="flex min-h-15 items-center gap-3 py-2.5">{who}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
