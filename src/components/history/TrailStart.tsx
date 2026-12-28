import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { accentButton } from '../buttonStyles'
import IslandStill from '../island/IslandStill'
import SharedExampleLink from '../tracker/SharedExampleLink'

// History before your first session: the island everybody starts with, and where the trail will begin
export default function TrailStart() {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="trail-start" className="trail mx-auto flex max-w-md flex-col items-center text-center">
      <IslandStill className="-mx-2 aspect-4/3 w-[calc(100%+1rem)]" />
      <h2 id="trail-start" className="trail-sign sign-wood sign-frame mx-0! -mt-3!">
        <b>{t('tracker.sessions.startTitle')}</b>
      </h2>
      <p className="mt-3 max-w-xs leading-relaxed text-slate-600 dark:text-slate-300">{t('tracker.sessions.startLine')}</p>
      <Link to="/dashboard/log" className={`${accentButton} mt-5 min-h-12 px-7`}>
        {t('tracker.logSession')}
      </Link>
      <SharedExampleLink className="mt-2" />
    </section>
  )
}
