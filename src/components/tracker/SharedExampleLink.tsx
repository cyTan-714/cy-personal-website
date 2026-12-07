import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { accentLink } from './trackerStyles'

type Props = {
  className?: string
}

// Where you have nothing logged yet: the public tracker, as an example of what sharing looks like.
// What you log stays private until you choose otherwise, so this only shows the idea.
export default function SharedExampleLink({ className = '' }: Props) {
  const { t } = useTranslation()
  return (
    <Link to="/tracker" className={`${accentLink} gap-1.5 ${className}`}>
      {t('tracker.sharedExample')}
      <span aria-hidden="true">→</span>
    </Link>
  )
}
