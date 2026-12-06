import { useTranslation } from 'react-i18next'

// What shows while a page downloads, the first time it's opened. appear-late keeps it invisible for a
// moment, so a quick download doesn't flash it.
export default function PageLoading() {
  const { t } = useTranslation()
  return (
    <p role="status" className="appear-late text-slate-500 dark:text-slate-400">
      {t('app.loading')}
    </p>
  )
}
