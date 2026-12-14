import { useTranslation } from 'react-i18next'
import { secondaryButton } from './buttonStyles'
import { CloudOffIcon } from './ConnectionBar'

type Props = {
  onRetry: () => void
  // The device seems online, but no reply came back: a weak signal, or the server still waking up
  unreachable?: boolean
}

// What Home, History and Community show instead of their content when it couldn't load because the
// device is offline, and what any member page shows when the app was opened offline (RequireAuth). They load again by themselves once it's back (useRefreshOnReturn), so Try again is
// only for a connection the browser hasn't noticed yet.
export default function OfflineCard({ onRetry, unreachable = false }: Props) {
  const { t } = useTranslation()
  return (
    <section className="max-w-2xl rounded-[20px] border border-dashed border-slate-300 bg-white px-5 py-6 text-center dark:border-slate-700 dark:bg-slate-900">
      <span className="mx-auto flex size-12 items-center justify-center rounded-[14px] bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <CloudOffIcon />
      </span>
      <h2 className="mt-3 text-[17px] font-semibold text-slate-900 dark:text-white">{unreachable ? t('app.unreachableCard.title') : t('app.offlineCard.title')}</h2>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{unreachable ? t('app.unreachableCard.text') : t('app.offlineCard.text')}</p>
      <button type="button" onClick={onRetry} className={`${secondaryButton} mt-4`}>
        {t('app.tryAgain')}
      </button>
    </section>
  )
}
