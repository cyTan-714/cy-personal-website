import type { MouseEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

type Props = {
  look: 'climb' | 'workshop' | 'gym' | 'kit' | 'yard' | 'yard earlier' | 'boulder' | 'trailmap' | 'park' | 'glowstone' | 'glowstone saved' | 'chest' | 'sea' | 'sea visit' | 'sea visit inside' | 'sea visit build' // the page's utility in index.css: its pictures and where things are on them
  title: string // on the painted sign
  fit?: 'long' | 'longest' // for a name on the sign: smaller words, or two lines
  back?: { to: string; label: string; long?: string; onClick?: (event: MouseEvent) => void; cross?: boolean } | null // the way back, when it isn't More, or null for none; long is read out instead, cross closes the page
  children: ReactNode
}

// A page that is one painted picture with live things on it (Parts 150 to 152, and 162): Places, Settings, Workouts and the Community. The picture
// comes in three pieces, and only the middle one stretches or repeats, so the page is as long as its list.
export default function Scene({ look, title, fit, back, children }: Props) {
  const { t } = useTranslation()
  return (
    <div className={`scene ${look}`}>
      <meta name="robots" content="noindex" />
      <div aria-hidden="true" className="scene-art">
        <i />
        <i />
        <i />
      </div>
      <h1 className="scene-title" data-fit={fit}>
        {fit ? <span>{title}</span> : title}
      </h1>
      {back !== null && (
        <Link to={back?.to ?? '/dashboard/more'} onClick={back?.onClick} aria-label={back?.long} className="scene-back">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d={back?.cross ? 'M18 6 6 18M6 6l12 12' : 'M19 12H5M12 19l-7-7 7-7'} />
          </svg>
          <span>{back?.label ?? t('tracker.tabs.more')}</span>
        </Link>
      )}
      {children}
    </div>
  )
}
