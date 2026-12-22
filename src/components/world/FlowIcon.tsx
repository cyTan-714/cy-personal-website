import type { FlowIconName } from '../../content/types'

// Small line icons for the work projects' flow pictures (Part 115), drawn for this site.
// Each is a 24 x 24 outline in the current text colour.
const paths: Record<FlowIconName, string[]> = {
  car: ['M5 16V11l2-5h10l2 5v5', 'M3 16h18v2H3z', 'M5 11h14', 'M7.5 14h.01', 'M16.5 14h.01'],
  document: ['M8 4h8l3 3v13H5V4h3', 'M9 3h6v3H9z', 'M8.5 11h7', 'M8.5 14.5h7', 'M8.5 18h4'],
  truck: ['M2 7h11v9H2z', 'M13 10h4l4 3v3h-8', 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', 'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
  gavel: ['M13.5 4.5l6 6', 'M11 7l6 6', 'M12.25 5.75l-4.5 4.5 3 3 4.5-4.5', 'M9.25 11.75L3 18l1.5 1.5 6.25-6.25', 'M14 20h7'],
  coins: ['M9 9a5 2.5 0 1 0 0-5 5 2.5 0 0 0 0 5Z', 'M4 6.5v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4', 'M10 15.5c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4c0-1.4-2.2-2.5-5-2.5', 'M10 15.5v3c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-3'],
  layers: ['M12 3l9 5-9 5-9-5 9-5Z', 'M3 12.5l9 5 9-5', 'M3 16.5l9 5 9-5'],
  chart: ['M4 20h16', 'M7 20v-6', 'M12 20V8', 'M17 20v-9'],
}

export default function FlowIcon({ name }: { name: FlowIconName }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-[55%]">
      {paths[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
