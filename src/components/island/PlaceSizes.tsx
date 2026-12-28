import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { GROWS_AT, SIZES } from '../../lib/island/growth'
import { pictureUrl, sizeOf } from '../../lib/island/map'
import type { Island, IslandPlace } from '../../lib/tracker'

type Props = {
  island: Island
  place: IslandPlace
  className?: string // the colours of its text: on a sign (island-sizes in index.css) or in a pop-up
}

// A place at its three sizes, with the one it has now marked: behind the ? (HowItGrows), and beside the place
// itself on tablets and computers (PlaceCard)
export default function PlaceSizes({ island, place, className = '' }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  return (
    <ol className={`grid grid-cols-3 gap-2.5 text-center ${className}`}>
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
            <p className="mt-2 text-[13px] leading-tight font-semibold">
              {size === 'starter' ? t('tracker.island.how.start') : t('tracker.island.sessions', { count: GROWS_AT[place][size] })}
            </p>
            {here && <p className="island-here mt-0.5 text-xs font-semibold">{t('tracker.island.how.here')}</p>}
          </li>
        )
      })}
    </ol>
  )
}
