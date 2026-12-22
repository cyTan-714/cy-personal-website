import type { CSSProperties } from 'react'
import type { Cover } from '../../content/types'
import ProjectCover from '../ProjectCover'
import FlowIcon from './FlowIcon'

type Props = {
  cover: Cover
  // big: the wide banner at the top of a project's page (bigger tiles, the last one with a little burst)
  big?: boolean
}

// A project's picture in CY's World (Parts 115 and 116). Work flows with icons are drawn here as icon
// tiles with their names; every other picture reuses the site's project covers.
// aria-hidden: decoration only, the words beside it say the same things.
export default function WorldProjectPicture({ cover, big = false }: Props) {
  if (cover.kind === 'flow' && cover.icons) {
    const icons = cover.icons
    const last = cover.steps.length - 1
    return (
      <ol aria-hidden="true" className={`world-flow ${big ? 'world-flow-big' : ''}`} style={{ '--steps': cover.steps.length } as CSSProperties}>
        {cover.steps.map((step, index) => (
          <li key={step} className="world-flow-step">
            <span className={`world-flow-icon ${index === last ? 'world-flow-icon-last' : ''}`}>
              {icons[index] && <FlowIcon name={icons[index]} />}
              {big && index === last && <Burst />}
            </span>
            <span className="world-flow-label">{step}</span>
          </li>
        ))}
      </ol>
    )
  }
  return <ProjectCover cover={cover} size={big ? 'banner' : 'card'} />
}

// Three short strokes above the last step, like the "!" lines around Pip
function Burst() {
  return (
    <svg viewBox="0 0 40 40" className="world-burst" fill="none" stroke="#fbbf24" strokeWidth={5} strokeLinecap="round">
      <path d="M8 22 13 8" />
      <path d="M19 26 27 13" />
      <path d="M27 33 37 26" />
    </svg>
  )
}
