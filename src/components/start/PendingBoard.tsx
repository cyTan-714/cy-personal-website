import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { clearPending, pendingTitle, resumePath, type PendingSession } from '../../lib/pendingSession'
import { formatTime } from '../../lib/tracker'

// A session that's still in progress on this device comes first on the board: continue it, or discard it
export default function PendingBoard({ session }: { session: PendingSession }) {
  const { t } = useTranslation()
  const [sure, setSure] = useState(false)

  function status() {
    if (session.reviewing) return t('tracker.log.readyToSave')
    if (session.mode === 'live' && session.startedAt) return t('tracker.log.startedAt', { time: formatTime(session.startedAt) })
    return t('tracker.log.beingAdded')
  }

  return (
    <>
      <h2 id="kit-title" className="kit-title">
        {t('tracker.log.inProgress')}
      </h2>
      <div className="kit-slip">
        <b>{pendingTitle(session)}</b>
        <p>{status()}</p>
        <p>{t('tracker.log.keptOnDevice')}</p>
      </div>
      {sure ? (
        <>
          <p className="kit-hint">{t('tracker.log.discardConfirm')}</p>
          <div className="kit-buttons">
            {/* clearPending tells usePendingSession, so the page moves on to the choices by itself */}
            <button type="button" onClick={clearPending} className="clay-button">
              {t('tracker.log.discardYes')}
            </button>
            <button type="button" autoFocus onClick={() => setSure(false)} className="clay-button clay-orange">
              {t('tracker.log.discardNo')}
            </button>
          </div>
        </>
      ) : (
        <div className="kit-buttons">
          <Link to={resumePath(session)} className="clay-button clay-orange">
            {t('tracker.log.continue')}
          </Link>
          <button type="button" onClick={() => setSure(true)} className="clay-button">
            {t('tracker.log.discard')}
          </button>
        </div>
      )}
    </>
  )
}
