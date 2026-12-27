import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { GROWS_AT, SIZES } from '../../lib/island/growth'
import { pictureUrl, sizeOf } from '../../lib/island/map'
import type { Island, IslandPlace } from '../../lib/tracker'
import { accentButton } from '../buttonStyles'
import Dialog from '../Dialog'

type Props = {
  island: Island
  place: IslandPlace | null // null for the whole map
  onClose: () => void
}

// Behind the ? on a place's card (Part 137): the place at its three sizes, with the one it has now, and the rules
// in a few lines. The whole map has only the rules. Hidden places are only hinted at, so finding one stays a surprise.
export default function HowItGrows({ island, place, onClose }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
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
      {place && (
        <ol className="mb-4 grid grid-cols-3 gap-2.5 text-center">
          {SIZES.map((size) => {
            const here = sizeOf(island, place) === size
            return (
              <li key={size} aria-current={here ? 'step' : undefined}>
                <img
                  src={pictureUrl(`size-${place}-${size}`, dark)}
                  alt={t(`tracker.island.sizes.${place}.${size}`)}
                  width={264}
                  height={227}
                  className={`h-auto w-full rounded-2xl ${here ? 'outline-3 outline-offset-2 outline-accent-500' : ''}`}
                />
                <p className="mt-2 text-[13px] leading-tight font-semibold text-slate-900 dark:text-white">
                  {size === 'starter' ? t('tracker.island.how.start') : t('tracker.island.sessions', { count: GROWS_AT[place][size] })}
                </p>
                {here && <p className="mt-0.5 text-xs font-semibold text-accent-700 dark:text-accent-400">{t('tracker.island.how.here')}</p>}
              </li>
            )
          })}
        </ol>
      )}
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
