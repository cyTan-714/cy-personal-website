import { LngLatBounds, type GeoJSONSource, type GeoJSONSourceSpecification, type Map as MapLibre } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { RoutePiece, RoutePoint } from '../../lib/tracker'
import MapButtons, { MapBadge } from './MapButtons'
import { HALO, LINE, START, useMapLibre } from './useMapLibre'

type Props = {
  points: readonly RoutePoint[]
  type: 'run' | 'hike'
  // Given: the route as others see it (cut by your privacy zones), with no start dot
  others?: RoutePiece[] | null
  onFail: () => void // the map can't be shown here: no WebGL, or the map's style didn't load
}

type GeoJson = GeoJSONSourceSpecification['data']

// A run's or hike's route on a map. RouteMapCard loads this file lazily, so MapLibre downloads only
// on a page with a route.
export default function RouteMap({ points, type, others = null, onFail }: Props) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  // useMemo keeps the same list between renders while the points stay the same, like caching a value
  const coordinates = useMemo(() => points.map(([lat, lon]) => [lon, lat] as [number, number]), [points]) // GeoJSON is longitude first
  const bounds = useMemo(() => coordinates.reduce((all, point) => all.extend(point), new LngLatBounds(coordinates[0], coordinates[0])), [coordinates])

  const map = useMapLibre(box, {
    view: { bounds, fitBoundsOptions: { padding: 36 } },
    cooperative: true,
    onStyle: (created, dark) => drawRoute(created, shapes(coordinates, others), type, dark),
    onFail,
  })

  // Switched between your route and what others see: the same layers, with new lines in them. Before
  // the map's style is in there's nothing to change: onStyle draws the right lines when it is.
  useEffect(() => {
    const shown = map.current
    const route = shown?.getSource<GeoJSONSource>('route')
    if (!shown || !route) return
    const next = shapes(coordinates, others)
    route.setData(next.line)
    shown.getSource<GeoJSONSource>('route-start')?.setData(next.start)
  }, [map, coordinates, others])

  return (
    <>
      {/* Full size by height and width, not by position: MapLibre's CSS makes the box position: relative */}
      <div ref={box} className="h-full w-full" />
      {others && <MapBadge eye>{t('tracker.foot.route.othersBadge')}</MapBadge>}
      {others && others.length === 0 && (
        <p className="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-xl bg-white/90 px-3 py-2 text-center text-sm font-medium text-slate-900 shadow-sm dark:bg-slate-950/85 dark:text-white">
          {t('tracker.foot.route.othersNone')}
        </p>
      )}
      <MapButtons map={map} onFit={() => map.current?.fitBounds(bounds, { padding: 36 })} />
    </>
  )
}

// The lines to draw: your whole route with its start, or the pieces others see with no start
function shapes(coordinates: [number, number][], others: RoutePiece[] | null): { line: GeoJson; start: GeoJson } {
  if (others) {
    return {
      line: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: others.map((piece) => piece.map(([lat, lon]) => [lon, lat])) } },
      start: { type: 'FeatureCollection', features: [] },
    }
  }
  return {
    line: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } },
    start: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: coordinates[0] } },
  }
}

// The route as a coloured line with a thin outline in the page's colour (so it reads over roads and
// parks), and a green dot where it starts
function drawRoute(map: MapLibre, lines: { line: GeoJson; start: GeoJson }, type: 'run' | 'hike', dark: boolean) {
  if (map.getSource('route')) return
  const mode = dark ? 'dark' : 'light'
  map.addSource('route', { type: 'geojson', data: lines.line })
  map.addSource('route-start', { type: 'geojson', data: lines.start })
  map.addLayer({ id: 'route-halo', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': HALO[mode], 'line-width': 8 } })
  map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': LINE[type][mode], 'line-width': 4 } })
  map.addLayer({
    id: 'route-start',
    type: 'circle',
    source: 'route-start',
    paint: { 'circle-radius': 6, 'circle-color': START[mode], 'circle-stroke-color': HALO[mode], 'circle-stroke-width': 2.5 },
  })
}
