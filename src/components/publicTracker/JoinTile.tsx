import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAuth } from '../../auth/authContext'
import SectionHeading from '../SectionHeading'
import { secondaryButton } from '../buttonStyles'

const textLink = 'inline-flex min-h-11 items-center text-sm font-medium text-accent-700 hover:underline dark:text-accent-400'

// The quiet way in for visitors: sign-up isn't in the navbar, so people who come for the training log
// find it here, at the end of the side column. Signed in, there's nothing to show.
export default function JoinTile() {
  const { t } = useTranslation()
  const { auth } = useAuth()
  if (auth.status !== 'signedOut') return null

  return (
    <section className="rounded-2xl bg-slate-100 p-6 dark:bg-slate-900/60">
      <SectionHeading>{t('publicTracker.joinTitle')}</SectionHeading>
      <p className="mt-3 text-sm leading-relaxed">{t('publicTracker.joinText')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to="/sign-up" className={secondaryButton}>
          {t('publicTracker.joinSignUp')}
        </Link>
        <Link to="/sign-in" className={textLink}>
          {t('publicTracker.joinSignIn')}
        </Link>
      </div>
    </section>
  )
}
