import WorldBeyond from '../components/world/WorldBeyond'
import WorldContact from '../components/world/WorldContact'
import WorldFacts from '../components/world/WorldFacts'
import WorldIntro from '../components/world/WorldIntro'
import WorldProjects from '../components/world/WorldProjects'
import WorldRoom from '../components/world/WorldRoom'
import WorldStack from '../components/world/WorldStack'
import { useApiPing } from '../hooks/useApiPing'
import { usePageMeta } from '../hooks/usePageMeta'

// Home is CY's World (Parts 112 and 113): the welcome beside the room with Pip and the pins, four
// small facts, then Selected projects, What I work with beside Beyond coding, and Get in touch
export default function Home() {
  // No title on the homepage: it uses the full site title from profile.meta
  usePageMeta()
  // One ping for the page: the API fact card sends it, and the room shows it on the monitor
  const api = useApiPing()

  return (
    <div className="space-y-16 sm:space-y-20">
      <div className="space-y-6 sm:space-y-8">
        <section className="world-hero">
          <WorldIntro />
          <WorldRoom ping={api.ping} />
        </section>
        <WorldFacts api={api} />
      </div>
      <WorldProjects />
      <div className="world-pair">
        <WorldStack />
        <WorldBeyond />
      </div>
      <WorldContact />
    </div>
  )
}
