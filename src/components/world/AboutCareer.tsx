import { useTranslation } from 'react-i18next'
import { useContent } from '../../content'

// The career path (CY's World, About): my titles as signposts along a winding path that ends at a
// hill with a flag. The path is a picture; the steps are text on top. The latest step stands out.
export default function AboutCareer() {
  const { t } = useTranslation()
  const { experience } = useContent()
  const steps = experience.find((job) => job.progression)?.progression ?? []
  if (steps.length === 0) return null

  return (
    <section aria-labelledby="about-career" className="world-card relative overflow-hidden px-5 pt-5 sm:px-6 sm:pt-6">
      <h2 id="about-career" className="world-h3">
        {t('world.aboutPage.career')}
      </h2>
      <ol className="world-steps relative z-1 mt-4">
        {steps.map((step, index) => {
          const latest = index === steps.length - 1
          return (
            // each step a little higher up the path than the one before
            <li key={step.title} className={`world-step ${latest ? 'world-step-on' : ''}`} style={{ marginTop: `${(steps.length - 1 - index) * 0.9}rem` }}>
              <span aria-hidden="true" className="world-accent-icon shrink-0">
                <StepIcon index={index} latest={latest} />
              </span>
              <span className="min-w-0">
                <span className="world-ink block font-world text-lg leading-tight font-extrabold sm:text-xl">{step.title}</span>
                <span className="world-ink2 block text-sm">{step.date}</span>
              </span>
            </li>
          )
        })}
      </ol>
      <img src="/images/world/about/path.webp" alt="" width={1278} height={175} className="world-art world-path relative" />
    </section>
  )
}

const svg = { 'aria-hidden': true, width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

// a backpack to start, rising bars, and a crown for the latest
function StepIcon({ index, latest }: { index: number; latest: boolean }) {
  if (latest) return <svg {...svg}><path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z" fill="currentColor" fillOpacity=".25" /></svg>
  if (index === 0)
    return (
      <svg {...svg}>
        <path d="M6 9a6 6 0 0 1 12 0v11H6z" />
        <path d="M9 4.5V3h6v1.5M9 14h6" />
      </svg>
    )
  return <svg {...svg}><path d="M5 20v-5M10 20v-9M15 20V7M20 20V4" /></svg>
}
