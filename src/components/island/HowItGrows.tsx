import { useTranslation } from 'react-i18next'
import { GROWS_AT } from '../../lib/island/growth'
import type { Island, IslandPlace } from '../../lib/tracker'
import { accentButton } from '../buttonStyles'
import Dialog from '../Dialog'
import PlaceSizes from './PlaceSizes'

type Props = {
  island: Island
  place: IslandPlace | null // null for the whole map
  onClose: () => void
}

// Behind the ? on a place's card (Part 137): the place at its three sizes, with the one it has now, and the rules
// in a few lines. The whole map has only the rules. Hidden places are only hinted at, so finding one stays a surprise.
export default function HowItGrows({ island, place, onClose }: Props) {
  const { t } = useTranslation()
  const sessions = island.places.find((one) => one.place === place)?.sessions ?? 0
  const title = place === null ? t('tracker.island.how.titleMap') : place === 'home' ? t('tracker.island.how.titleHome') : t('tracker.island.how.title')

  return (
    <Dialog
      sheet
      rise
      closeOnBackdrop
      title={title}
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={`${accentButton} min-h-12 w-full`}>
          {t('tracker.island.how.ok')}
        </button>
      }
    >
      {place && <PlaceSizes island={island} place={place} className="mb-4 text-slate-900 dark:text-white" />}
      <ul className="list-disc space-y-1.5 pl-5 leading-relaxed marker:text-accent-500">
        {place ? (
          <li>{t('tracker.dashboard.join.space', { first: t(`tracker.island.how.what.${place}`), second: t('tracker.island.how.soFar', { count: sessions }) })}</li>
        ) : (
          <>
            <li>{t('tracker.island.how.places', GROWS_AT.gym)}</li>
            <li>{t('tracker.island.how.homeAt', GROWS_AT.home)}</li>
          </>
        )}
        <li>{t('tracker.island.how.same')}</li>
        <li>{t('tracker.island.how.keeps')}</li>
        <li>{t('tracker.island.how.find')}</li>
      </ul>
    </Dialog>
  )
}
