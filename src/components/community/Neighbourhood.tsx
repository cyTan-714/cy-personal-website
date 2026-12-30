import { useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useInView } from '../../hooks/useInView'
import { useIsDark } from '../../hooks/useIsDark'
import { useScreen } from '../../hooks/useScreen'
import { hasNews, markVisited, readVisits, type Neighbour } from '../../lib/community'
import { pictureUrl } from '../../lib/island/map'
import { authorPage } from '../../lib/publicTracker'
import { sessionKind } from '../../lib/tracker'
import GardenPip from '../island/GardenPip'
import TypeGlyph from '../tracker/TypeGlyph'
import Isle from './Isle'
import IsleSign from './IsleSign'

type Props = {
  you: Neighbour
  neighbours: Neighbour[] // the ones loaded so far
  count: number // all of them
  search: string // what the neighbours were searched for
  onMore: () => void // the next ones are needed soon
  onHidden: () => void // you tapped your island, but nobody can visit it yet
}

// Where the islands lie on computers, in the pixels of CY's picture: left, top and width. Islands further away are smaller.
type Spot = [x: number, y: number, width: number]
const FAR_LEFT: Spot = [48, 176, 330]
const FAR: Spot = [408, 168, 290]
const FAR_RIGHT: Spot = [742, 196, 315]
const LEFT: Spot = [30, 408, 345]
const RIGHT: Spot = [722, 424, 335]
const IN_BAY = 5
// by how many there are, so two neighbours don't leave a hole between them
const SPOTS: Spot[][] = [
  [],
  [FAR],
  [FAR_LEFT, FAR_RIGHT],
  [FAR_LEFT, FAR, FAR_RIGHT],
  [FAR_LEFT, FAR_RIGHT, LEFT, RIGHT],
  [FAR_LEFT, FAR, FAR_RIGHT, LEFT, RIGHT],
]
const DOTS = 6 // more pages than this say "3 / 12" instead

// The bay with everyone's islands (Part 162): yours in front, with Pip on it, and your neighbours' behind it. Computers show
// five at a time, with arrows; phones and tablets have them in a row to swipe through. They never get smaller.
export default function Neighbourhood({ you, neighbours, count, search, onMore, onHidden }: Props) {
  const { t } = useTranslation()
  const desk = useScreen() === 'desk'
  const night = useIsDark()
  const mine = useRef<HTMLDivElement>(null)
  const { visible } = useInView(mine)
  const [turn, setTurn] = useState(0)
  // The flags are worked out once: they don't go down while you look
  const [{ visits, now }] = useState(() => ({ visits: readVisits(), now: Date.now() }))

  const turns = Math.max(1, Math.ceil(count / IN_BAY))
  const at = Math.min(turn, turns - 1)
  const inBay = desk ? neighbours.slice(at * IN_BAY, (at + 1) * IN_BAY) : neighbours
  const page = authorPage(you.member)
  const open = page !== null && you.sharedSessions > 0

  function go(next: number) {
    setTurn(next)
    // the ones after these, so they're there when you get to them
    if (neighbours.length < (next + 2) * IN_BAY) onMore()
  }

  return (
    <>
      <section aria-label={t('community.neighbours')}>
        {count === 0 && (
          <p role="status" className="scene-note sea-quiet">
            <img src={pictureUrl('isle-boat', night)} width={116} height={50} alt="" />
            {search ? t('community.noNeighbour', { name: search }) : t('community.quiet')}
          </p>
        )}
        <ul
          className="sea-isles"
          onScroll={(event) => {
            const row = event.currentTarget
            if (row.scrollLeft + row.clientWidth * 3 > row.scrollWidth) onMore()
          }}
        >
          {inBay.map((neighbour, index) => {
            const [x, y, width] = desk ? SPOTS[inBay.length][index] : FAR
            const { member, newest } = neighbour
            const name = member.name ?? (member.handle ? `@${member.handle}` : t('publicTracker.aMember'))
            const news = hasNews(neighbour, visits, now)
            return (
              <li key={member.handle} style={desk ? ({ '--x': x, '--y': y, '--w': width } as CSSProperties) : undefined}>
                <Link to={authorPage(member) ?? '/dashboard/feed'} onClick={() => markVisited(neighbour)} className="isle-link">
                  <Isle island={neighbour.island}>
                    {news && newest && (
                      <span className="isle-flag">
                        <img src={pictureUrl('isle-flag', night)} alt="" draggable={false} />
                        <TypeGlyph type={sessionKind(newest)} sport={newest.sport} ownActivity={null} size={14} />
                      </span>
                    )}
                  </Isle>
                  <IsleSign name={name} member={member} />
                  {news && <span className="sr-only">, {t('community.somethingNew')}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
        {desk && turns > 1 && (
          <div className="sea-turns">
            <TurnButton label={t('community.before')} path="m15 6-6 6 6 6" disabled={at === 0} onClick={() => go(at - 1)} />
            <p aria-live="polite">
              <span className="sr-only">{t('community.turn', { number: at + 1, count: turns })}</span>
              {turns > DOTS ? (
                <span aria-hidden="true">
                  {at + 1} / {turns}
                </span>
              ) : (
                Array.from({ length: turns }, (_, index) => <i key={index} aria-hidden="true" data-on={index === at || undefined} />)
              )}
            </p>
            <TurnButton label={t('community.after')} path="m9 6 6 6-6 6" disabled={at === turns - 1} onClick={() => go(at + 1)} />
          </div>
        )}
      </section>

      <div ref={mine} className="sea-mine">
        {open ? (
          <Link to={page} className="isle-link">
            <Isle island={you.island} />
            <IsleSign name={t('community.you')} member={you.member} />
          </Link>
        ) : (
          <button type="button" onClick={onHidden} className="isle-link">
            <Isle island={you.island} />
            <IsleSign name={t('community.you')} member={you.member} />
          </button>
        )}
        <GardenPip visible={visible} className="isle-pip" />
      </div>
    </>
  )
}

function TurnButton({ label, path, disabled, onClick }: { label: string; path: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </button>
  )
}
