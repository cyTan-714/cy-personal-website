import type { Spot } from '../../lib/pip/guide'

// The small picture on each of the room's pins: a monitor, a dumbbell, a person and a page
export default function PinIcon({ name }: { name: Exclude<Spot, 'home'> }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {name === 'projects' && (
        <>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </>
      )}
      {name === 'tracker' && <path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" />}
      {name === 'about' && (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </>
      )}
      {name === 'resume' && <path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5" />}
    </svg>
  )
}
