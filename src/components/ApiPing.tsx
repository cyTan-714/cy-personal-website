import { useTranslation } from 'react-i18next'
import { useApiPing } from '../hooks/useApiPing'
import { primaryButton } from './buttonStyles'

// The "Try the API" demo on this website's project page (the page puts it in a tile).
// The fetching itself lives in the useApiPing hook, which the homepage's Live API tile uses too.
export default function ApiPing() {
  const { t } = useTranslation()
  const { ping, sendPing } = useApiPing()

  const isLoading = ping.status === 'loading'

  return (
    <div className="max-w-2xl">
      <p className="leading-relaxed">{t('projects.pingIntro')}</p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{t('projects.pingNote')}</p>

      <button
        type="button"
        onClick={sendPing}
        disabled={isLoading}
        className={`mt-5 ${primaryButton} disabled:cursor-wait disabled:opacity-60`}
      >
        {isLoading ? t('projects.pinging') : t('projects.ping')}
      </button>

      {/* aria-live: screen readers read out whatever appears in here */}
      <div aria-live="polite" className="text-sm">
        {ping.status === 'success' && (
          <div className="mt-4">
            <p className="font-medium text-emerald-700 dark:text-emerald-400">
              {t('projects.pingReply', { seconds: ping.seconds, number: ping.data.pingCount })}
            </p>
            {/* The JSON the API sent back, pretty-printed */}
            <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
              {JSON.stringify(ping.data, null, 2)}
            </pre>
          </div>
        )}
        {ping.status === 'error' && (
          <p className="mt-4 text-red-700 dark:text-red-400">{t('projects.pingError', { reason: ping.reason })}</p>
        )}
      </div>
    </div>
  )
}
