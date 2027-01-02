import { useEffect, useRef, type CSSProperties } from 'react'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import { LOG_THINGS, thingName, type LogThing } from '../../lib/logThings'

// Where the plaza's ten stones are, in the painted picture's own pixels (log-wide.webp, from the picture's middle)
const STONES: Record<LogThing, [number, number]> = {
  gym: [-315, 467],
  bouldering: [-139, 485],
  run: [-31, 582],
  hike: [-38, 724],
  badminton: [-140, 826],
  swimming: [-315, 852],
  muayThai: [-503, 832],
  cycling: [-593, 724],
  yoga: [-597, 582],
  other: [-488, 485],
}

type Props = {
  picked: LogThing | null // null while none of them is on the board
  only: LogThing | null // the rest can't be picked: a session is in progress, or you're adding details to one
  onPick: (thing: LogThing) => void
}

// The ten things: on computers each on its stone around the bowl, which shows the one you picked. On phones and tablets
// they hang from the kit room's shelf, which slides sideways where it's too narrow for all ten.
export default function LogThings({ picked, only, onPick }: Props) {
  const night = useIsDark()
  const shelf = useRef<HTMLUListElement>(null)

  // Something from further along the shelf can be picked already: when you add details, or a session is in progress
  useEffect(() => {
    const list = shelf.current
    const one = list?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (list && one) list.scrollLeft = one.offsetLeft - (list.clientWidth - one.offsetWidth) / 2
  }, [])

  return (
    <>
      <ul ref={shelf} className="kit-things">
        {LOG_THINGS.map((thing) => {
          const [x, y] = STONES[thing]
          return (
            <li key={thing} style={{ '--x': x, '--y': y } as CSSProperties}>
              <button type="button" aria-pressed={thing === picked} disabled={only !== null && only !== thing} onClick={() => onPick(thing)}>
                <img src={pictureUrl(`log-${thing}`, night)} alt="" draggable={false} decoding="async" />
                <span>{thingName(thing)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {picked && <img key={picked} src={pictureUrl(`log-${picked}`, night)} alt="" draggable={false} className="kit-bowl" />}
    </>
  )
}
