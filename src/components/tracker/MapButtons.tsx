import type { Map as MapLibre } from 'maplibre-gl'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'

type Props = {
  map: RefObject<MapLibre | null>
  onFit?: () => void // shows "Show the whole route" when given
}

const button =
  'flex size-11 items-center justify-center text-slate-900 transition hover:bg-slate-100 disabled:opacity-40 dark:text-white dark:hover:bg-slate-800'

// Zoom in, zoom out and (on a route) show the whole route, in the map's top right corner. Our own
// buttons rather than MapLibre's, so they're 44 px and match the site in light and dark.
export default function MapButtons({ map, onFit }: Props) {
  const { t } = useTranslation()
  return (
    <div className="absolute top-2.5 right-2.5 flex flex-col overflow-hidden rounded-xl bg-white/90 shadow-sm ring-1 ring-slate-900/10 dark:bg-slate-950/85 dark:ring-white/10">
      <button type="button" aria-label={t('tracker.foot.route.zoomIn')} onClick={() => map.current?.zoomIn()} className={button}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 12h14M12 5v14" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={t('tracker.foot.route.zoomOut')}
        onClick={() => map.current?.zoomOut()}
        className={`${button} border-t border-slate-200 dark:border-slate-800`}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </button>
      {onFit && (
        <button type="button" aria-label={t('tracker.foot.route.fit')} onClick={onFit} className={`${button} border-t border-slate-200 dark:border-slate-800`}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3" />
          </svg>
        </button>
      )}
    </div>
  )
}

// The pill in the map's top left corner: "What others see", or what to do on the map
export function MapBadge({ children, eye = false }: { children: string; eye?: boolean }) {
  return (
    <p className="pointer-events-none absolute top-2.5 left-2.5 inline-flex max-w-[calc(100%-5rem)] items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[13px] font-semibold text-slate-900 shadow-sm ring-1 ring-slate-900/10 dark:bg-slate-950/85 dark:text-white dark:ring-white/10">
      {eye && (
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
      {children}
    </p>
  )
}
