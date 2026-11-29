import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../components/buttonStyles'

// Shown for any URL that doesn't match a page, and for unknown project slugs
export default function NotFound() {
  const { t } = useTranslation()

  return (
    <section className="py-12 text-center sm:py-20">
      {/* Decoration only: the heading below says the same thing for screen readers */}
      <p aria-hidden="true" className="text-7xl font-bold tracking-tight text-slate-300">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{t('notFound.title')}</h1>
      <p className="mt-3 text-slate-600">{t('notFound.message')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className={primaryButton}>
          {t('notFound.backHome')}
        </Link>
        <Link to="/projects" className={secondaryButton}>
          {t('notFound.viewProjects')}
        </Link>
      </div>
    </section>
  )
}
