import { useRef, useState, type KeyboardEvent, type ReactNode, type TouchEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useInView } from '../../hooks/useInView'
import { useIsDark } from '../../hooks/useIsDark'
import type { FeedItem } from '../../lib/feed'
import { pictureUrl } from '../../lib/island/map'
import { allRecords, type Dashboard } from '../../lib/tracker'
import { Community, Pyramid, Records, Trophy } from './GardenBoards'
import GardenPip from './GardenPip'
import YearInBloom from './YearInBloom'

type Props = {
  dashboard: Dashboard
  community: FeedItem[] | null // null when it couldn't load
}

const TABS = ['year', 'grades', 'records', 'community'] as const
type Tab = (typeof TABS)[number]

const SWIPE = 45 // pixels a finger goes sideways before it's a swipe

// The board you last looked at, so coming back from a session or the feed shows it again. Reloading starts over.
let lastTab: Tab = 'year'

// Pip's garden on phones (Part 142): the stall of GardenStall, narrow, with one board at a time. Tap a tab or swipe
// the board for the next. All four boards lie in the same place, so the stall is always as tall as the tallest, and
// nothing jumps when you change. The roof and the base are pictures; the wood between them is CSS, so it can grow.
export default function GardenTabs({ dashboard, community }: Props) {
  const { t } = useTranslation()
  const dark = useIsDark()
  const ref = useRef<HTMLElement>(null)
  const { visible, seen } = useInView(ref)
  const [tab, setTab] = useState<Tab>(lastTab)
  const tabs = useRef<HTMLDivElement>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  const at = TABS.indexOf(tab)

  function show(index: number) {
    const next = TABS[index]
    if (!next) return
    lastTab = next
    setTab(next)
  }

  function startSwipe(event: TouchEvent) {
    const finger = event.touches[0]
    from.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null
  }

  function endSwipe(event: TouchEvent) {
    if (!from.current) return
    const x = event.changedTouches[0].clientX - from.current.x
    const y = event.changedTouches[0].clientY - from.current.y
    from.current = null
    if (Math.abs(x) > SWIPE && Math.abs(x) > Math.abs(y) * 1.5) show(at + (x < 0 ? 1 : -1))
  }

  // Like every row of tabs: the arrow keys go through them, and Tab goes on to the board
  function handleKey(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (at + step + TABS.length) % TABS.length
    show(next)
    tabs.current?.querySelectorAll('button')[next].focus()
  }

  const boards: Record<Tab, ReactNode> = {
    year: <YearInBloom activity={dashboard.activity} today={dashboard.today} beds={2} />,
    grades: <Pyramid pyramid={dashboard.pyramid} />,
    records: <Records records={allRecords(dashboard)} />,
    community: <Community items={community} />,
  }

  return (
    <section ref={ref} aria-labelledby="garden" data-seen={seen ? '' : undefined} className="garden sign-wood">
      <img src={pictureUrl('garden-roof', dark)} width={1460} height={382} alt="" loading="lazy" decoding="async" draggable={false} className="garden-roof" />
      <div className="garden-sign sign-frame">
        <h2 id="garden">{t('tracker.island.garden.label')}</h2>
        <p>{t('tracker.island.garden.count', { count: dashboard.activity.sessions })}</p>
      </div>
      <div className="garden-wood">
        <div className="garden-boards" onTouchStart={startSwipe} onTouchEnd={endSwipe}>
          {TABS.map((name, index) => (
            <div
              key={name}
              role="tabpanel"
              id={`garden-board-${name}`}
              aria-labelledby={`garden-tab-${name}`}
              data-board={name}
              data-side={index < at ? 'before' : index > at ? 'after' : undefined}
              className="garden-board"
            >
              {boards[name]}
            </div>
          ))}
        </div>
        <div ref={tabs} role="tablist" aria-labelledby="garden" onKeyDown={handleKey} className="garden-tabs">
          {TABS.map((name, index) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`garden-tab-${name}`}
              aria-controls={`garden-board-${name}`}
              aria-selected={name === tab}
              tabIndex={name === tab ? 0 : -1}
              onClick={() => show(index)}
            >
              <TabIcon name={name} />
              {t(`tracker.island.garden.tabs.${name}`)}
            </button>
          ))}
        </div>
      </div>
      <div className="garden-base">
        <img src={pictureUrl('garden-base', dark)} width={1420} height={452} alt="" loading="lazy" decoding="async" draggable={false} />
        <GardenPip visible={visible} />
      </div>
    </section>
  )
}

// A flower, climbing holds, a trophy and two people
function TabIcon({ name }: { name: Tab }) {
  if (name === 'year') {
    return (
      <svg aria-hidden="true" viewBox="-11 -11 22 22" fill="#f2668f">
        {[0, 1, 2, 3, 4].map((petal) => (
          <circle key={petal} cx={Math.sin(petal * 1.2566) * 6.1} cy={-Math.cos(petal * 1.2566) * 6.1} r="4" />
        ))}
        <circle r="3.2" fill="#fff3bf" />
      </svg>
    )
  }
  if (name === 'grades') {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <rect x="7" y="2" width="6" height="4.5" rx="2" fill="#8c6bdc" />
        <path d="M5.5 8h2a2 2 0 0 1 2 2v.5a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zm7 0h2a2 2 0 0 1 2 2v.5a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" fill="#46a457" />
        <rect y="14" width="6" height="4.5" rx="2" fill="#f8742f" />
        <rect x="7" y="14" width="6" height="4.5" rx="2" fill="#f8742f" />
        <rect x="14" y="14" width="6" height="4.5" rx="2" fill="#f8742f" />
      </svg>
    )
  }
  if (name === 'records') return <Trophy />
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="#fff" stroke="#2c7fbd" strokeWidth="2" strokeLinejoin="round">
      <circle cx="17" cy="9" r="2.8" />
      <path d="M14.5 13.9c3.8-1.400 7.5.9 7.5 5.100h-5" />
      <circle cx="8.5" cy="8" r="3.6" />
      <path d="M2 20c0-4 3-6.5 6.5-6.5S15 16 15 20z" />
    </svg>
  )
}
