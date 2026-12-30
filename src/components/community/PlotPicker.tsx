import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useIsDark } from '../../hooks/useIsDark'
import { choicesFor, type PlotName, type Thing } from '../../lib/community'
import { pictureUrl } from '../../lib/island/map'

type Props = {
  plot: PlotName
  value: Thing | null
  onPick: (thing: Thing | null) => void
}

// What can stand on the place you tapped, as pictures: a row to swipe on phones, a grid on computers. The last one leaves it
// empty.
export default function PlotPicker({ plot, value, onPick }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const choices = choicesFor(plot)
  const row = useRef<HTMLUListElement>(null)

  // What stands there now is in sight, however far along the row it is
  useEffect(() => {
    const picked = row.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (row.current && picked) row.current.scrollLeft = picked.offsetLeft - (row.current.clientWidth - picked.offsetWidth) / 2
  }, [])

  return (
    <ul ref={row} className="build-things" data-few={choices.length < 5 || undefined}>
      {choices.map((thing) => (
        <li key={thing ?? 'empty'}>
          <button type="button" aria-pressed={thing === value} onClick={() => onPick(thing)}>
            {thing ? <img src={pictureUrl(`isle-${thing}`, night)} alt="" draggable={false} /> : <i aria-hidden="true" />}
            <span>{thing ? t(`community.things.${thing}`) : t('community.nothingHere')}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
