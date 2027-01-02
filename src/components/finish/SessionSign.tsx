import { keepTogether } from '../../lib/keepTogether'

export type SignStat = { label: string; value: string | number; gold?: boolean }

type Props = {
  title: string
  when: string // the place, the day, the times and how long
  stats: SignStat[] // three of them
  line?: string // what doesn't fit a number, like "Doubles · Hard"
}

// The session you're about to save, on the wide wooden sign: its name, when it was and its totals, for every kind.
// A new record or a flash stands on gold.
export default function SessionSign({ title, when, stats, line }: Props) {
  return (
    <section aria-labelledby="finish-summary" data-full={title.length + when.length > 100 || undefined} className="cream glowstone-sign">
      <h2 id="finish-summary" data-long={title.length > 24 || undefined}>
        {title}
      </h2>
      <p>{keepTogether(when)}</p>
      {stats.length > 0 && (
        <dl>
          {stats.map(({ label, value, gold }) => (
            <div key={label} data-gold={gold || undefined}>
              <dt>{label}</dt>
              <dd data-long={String(value).length > 6 || undefined}>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {line && <p>{keepTogether(line)}</p>}
    </section>
  )
}
