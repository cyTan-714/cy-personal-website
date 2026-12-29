import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useInView } from '../../hooks/useInView'
import { useIsDark } from '../../hooks/useIsDark'
import { pictureUrl } from '../../lib/island/map'
import type { SceneMove } from '../../lib/pip/sceneMoves'
import GardenPip from '../island/GardenPip'
import ScenePip from '../scene/ScenePip'
import ShareIcon from '../tracker/ShareIcon'

type Props = {
  back: string // where the button in the left corner goes
  backText: string
  share?: string // the Share to Stories button's page; no button without it
  picture?: string // the place on the round sign (lib/island/stops); no sign until it's known
  move?: SceneMove // what Pip is busy with; without it Pip stands by the flag and waves when tapped
  sign: ReactNode // what's on the wooden sign: the page's title
  children: ReactNode // the boards under it
}

// The hill one session is shown on: its page and Edit session share it. Like a Blade layout, with the title and the boards
// as its slots.
export default function StopScene({ back, backText, share, picture, move, sign, children }: Props) {
  const { t } = useTranslation()
  const night = useIsDark()
  const pipRef = useRef<HTMLDivElement>(null)
  const { visible } = useInView(pipRef)

  return (
    <div className="stop">
      <meta name="robots" content="noindex" />
      <div aria-hidden="true" className="stop-hill" />
      <Link to={back} className="scene-back stop-corner">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        <span>{backText}</span>
      </Link>
      {share && (
        <Link to={share} className="scene-add stop-corner">
          <ShareIcon />
          <span>{t('tracker.share.button')}</span>
        </Link>
      )}
      {picture && (
        <div className="stop-place">
          <img src={pictureUrl(picture, night)} alt="" draggable={false} />
        </div>
      )}
      <div ref={pipRef} className="stop-pip">
        {move ? <ScenePip move={move} className="size-full" /> : <GardenPip visible={visible} className="relative size-full" />}
      </div>
      <div className="stop-front">
        <header className="wood-board stop-sign">{sign}</header>
      </div>
      {children}
    </div>
  )
}
