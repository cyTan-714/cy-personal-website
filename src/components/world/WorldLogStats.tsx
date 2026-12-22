import { useLogStats, type LogStat } from '../../hooks/useLogStats'
import type { PublicTracker } from '../../lib/publicTracker'

type Props = {
  page: PublicTracker
}

// The tracker's four numbers as clay cards (CY's World, Part 119), each with a little orange picture
export default function WorldLogStats({ page }: Props) {
  const stats = useLogStats(page)

  return (
    <dl className="world-log-stats">
      {stats.map((stat) => (
        <div key={stat.key} className="world-card world-log-stat">
          <StatIcon name={stat.key} />
          <div className="min-w-0">
            <dt className="world-ink2 text-sm leading-snug font-medium">{stat.label}</dt>
            <dd className="mt-0.5">
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="world-log-number">{stat.value}</span>
                {stat.unit && <span className="world-ink2 text-sm">{stat.unit}</span>}
              </span>
              {stat.note && <span className="world-ink2 block text-xs">{stat.note}</span>}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  )
}

// A calendar, a flame, a mountain and a dumbbell
function StatIcon({ name }: { name: LogStat['key'] }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="world-log-icon">
      {name === 'sessions' && (
        <>
          <rect x="4" y="6" width="24" height="22" rx="5" fill="var(--w-accent)" />
          <path d="M11 3.5v5M21 3.5v5" stroke="var(--w-accent-deep)" strokeWidth="3" strokeLinecap="round" />
          <rect x="7.5" y="12.5" width="17" height="12" rx="2.5" fill="#ffe9d2" />
          <path d="M12 16.6h.01M16 16.6h.01M20 16.6h.01M12 20.8h.01M16 20.8h.01" stroke="var(--w-accent-deep)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {name === 'streak' && (
        <>
          <path d="M16.5 2.5c1 5 8.5 7.5 8.5 16a9 9 0 0 1-18 .3c0-4 2-6.3 3.6-8.3.6 1.7 1.4 2.7 2.6 3.2-.3-4.4.8-8.4 3.3-11.2z" fill="var(--w-accent)" />
          <path d="M16.2 15.5c.6 2.6 3.8 3.8 3.8 7.3a4 4 0 0 1-8 0c0-2 .9-3.1 1.8-4.1.4.8.8 1.2 1.4 1.4 0-1.8.2-3.3 1-4.6z" fill="#ffd27a" />
        </>
      )}
      {name === 'send' && (
        <>
          <path d="M12.2 8.2a2.2 2.2 0 0 1 3.8 0L27.5 25a2.2 2.2 0 0 1-1.9 3.3H4.2A2.2 2.2 0 0 1 2.3 25z" fill="var(--w-accent)" />
          <path d="M20.5 14.7a1.9 1.9 0 0 1 3.2 0l6.2 10.2a2.2 2.2 0 0 1-1.9 3.4h-9z" fill="var(--w-accent-deep)" />
          <path d="M14.1 7.1c.8 0 1.5.4 1.9 1.1l2.6 3.9-2.3 2.3-2.2-2-2.3 2-2.1-2.3 2.5-3.9c.4-.7 1.1-1.1 1.9-1.1z" fill="#ffe9d2" />
        </>
      )}
      {name === 'lift' && (
        <>
          <path d="M9 16h14" stroke="#c9a58a" strokeWidth="4" />
          <rect x="5.5" y="7" width="6" height="18" rx="2.6" fill="var(--w-accent)" />
          <rect x="20.5" y="7" width="6" height="18" rx="2.6" fill="var(--w-accent)" />
          <rect x="1.5" y="11" width="4.5" height="10" rx="2" fill="var(--w-accent-deep)" />
          <rect x="26" y="11" width="4.5" height="10" rx="2" fill="var(--w-accent-deep)" />
        </>
      )}
    </svg>
  )
}
