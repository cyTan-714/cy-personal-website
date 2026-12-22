import type { ReactNode } from 'react'

export type RibbonIconName = 'quest' | 'equip' | 'bag' | 'mail' | 'calendar' | 'dumbbell' | 'trophy' | 'bars' | 'info' | 'runner'

type Props = {
  id: string
  icon: RibbonIconName
  children: ReactNode
  // The plain heading a printed resume shows instead, e.g. "Experience" for "Quest log"
  print?: string
}

// A card's heading as a leather tab on its top edge (CY's World, Resume, Contact and Tracker), like the
// labels on a game's character screen. The card needs `relative` and room at the top (pt-10).
export default function WorldRibbon({ id, icon, children, print }: Props) {
  return (
    <h2 id={id} className="world-ribbon">
      <span aria-hidden="true" className="world-ribbon-icon print:hidden">
        <RibbonIcon icon={icon} />
      </span>
      {print ? (
        <>
          <span className="print:hidden">{children}</span>
          <span className="hidden print:inline">{print}</span>
        </>
      ) : (
        children
      )}
    </h2>
  )
}

// The two little leather straps that hold a card up, on its top edge. Decoration only.
export function CardStraps() {
  return (
    <>
      <span aria-hidden="true" className="world-strap left-[42%] max-sm:hidden" />
      <span aria-hidden="true" className="world-strap right-10" />
    </>
  )
}

function RibbonIcon({ icon }: { icon: RibbonIconName }) {
  return (
    <svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {icon === 'quest' && (
        <>
          <path d="M5 4h11a3 3 0 0 1 3 3v12a2 2 0 0 1-2 2H8a3 3 0 0 1-3-3z" />
          <path d="M9 9h6M9 13h6M9 17h3" />
        </>
      )}
      {icon === 'equip' && <path d="M13 3L5 13.5h6L10 21l8-10.5h-6z" />}
      {icon === 'bag' && (
        <>
          <path d="M6 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" />
          <path d="M9.5 6V5a2.5 2.5 0 0 1 5 0v1M9 14h6v3H9z" />
        </>
      )}
      {icon === 'mail' && (
        <>
          <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
          <path d="M4 7l8 6 8-6" />
        </>
      )}
      {icon === 'calendar' && (
        <>
          <rect x="4" y="5" width="16" height="15" rx="3" />
          <path d="M4 10h16M8.5 3v4M15.5 3v4" />
        </>
      )}
      {icon === 'dumbbell' && <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />}
      {icon === 'trophy' && (
        <>
          <path d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v5M8.5 20h7" />
          <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
        </>
      )}
      {icon === 'bars' && <path d="M5 20v-7M12 20V4M19 20v-11" strokeWidth="3.6" />}
      {icon === 'info' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11.5v5M12 7.6h.01" />
        </>
      )}
      {icon === 'runner' && (
        <>
          <circle cx="15" cy="4.5" r="1.8" />
          <path d="M7 9.5l4-2 3 2.5-2.5 4 3.5 2.5V21M11.5 14l-2 3.5H5M14 10l2 2h3" />
        </>
      )}
    </svg>
  )
}
