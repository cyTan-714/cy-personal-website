import { useTranslation } from 'react-i18next'

// Under the sign while the session loads, or what went wrong
export default function StopWait({ problem }: { problem: string | null }) {
  const { t } = useTranslation()
  if (problem) {
    return (
      <p role="alert" className="scene-note scene-problem mt-4 max-w-[calc(100%-2rem)]">
        {problem}
      </p>
    )
  }
  return (
    <div aria-live="polite" className="scene-note mt-4 max-w-[calc(100%-2rem)]">
      <p>{t('tracker.session.loading')}</p>
      <p className="mt-1 text-[13px]">{t('auth.wakeNote')}</p>
    </div>
  )
}
