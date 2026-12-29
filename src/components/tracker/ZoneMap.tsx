import { LngLatBounds, type GeoJSONSource, type GeoJSONSourceSpecification, type Map as MapLibre } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { PrivacyZone, RoutePiece, RoutePoint } from '../../lib/tracker'
import MapButtons, { MapBadge } from './MapButtons'
import { HALO, LINE, ZONE, useMapLibre } from './useMapLibre'

export type Spot = { lat: number; lon: number }

type Props = {
  route: { points: readonly RoutePoint[]; type: 'run' | 'hike' } | null // your last run or hike, to place zones along
  others: RoutePiece[] | null // given: that route as others see it, and no zones
  zones: readonly PrivacyZone[] // the zones you've saved
  spot: Spot | null // the middle of the zone you're adding
  radiusM: number
  onPick?: (spot: Spot) => void // left out when there's no room for another zone: the map is only for looking then
  onFail: () => void
}

type GeoJson = GeoJSONSourceSpecification['data']

// The Privacy zones map: tap it (or move it and use "Middle of the map") to put the zone you're
// adding there. Your saved zones show dashed, the new one solid with a dot in the middle, over your
// last route. A download of its own, like the route map, loaded only on Privacy zones.
export default function ZoneMap({ route, others, zones, spot, radiusM, onPick, onFail }: Props) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const coordinates = useMemo(() => (route ? route.points.map(([lat, lon]) => [lon, lat] as [number, number]) : []), [route])
  const type = route?.type ?? 'run'

  // Where the map opens: your last route, or else your zones, or else the whole world to zoom in on
  const view = useMemo(() => {
    const around = [...coordinates, ...zones.map((zone) => [zone.lon, zone.lat] as [number, number])]
    if (around.length === 0) return { center: [0, 20] as [number, number], zoom: 1 }
    const bounds = around.reduce((all, point) => all.extend(point), new LngLatBounds(around[0], around[0]))
    return { bounds, fitBoundsOptions: { padding: 36, maxZoom: 15 } }
    // Only the first render's view is used: the map is made once
  }, [coordinates, zones])

  const lines = () => shapes(coordinates, others, zones, spot, radiusM)
  const map = useMapLibre(box, {
    view,
    cooperative: false, // one finger moves this map: it's for finding a place, not reading a route
    onStyle: (created, dark) => draw(created, lines(), type, dark, others !== null),
    onFail,
    onClick: others ? undefined : (lat, lon) => onPick?.({ lat, lon }),
  })

  // A zone moved, resized, saved or removed, or "See what others see" switched: new lines in the same
  // layers. Before the style is in there's nothing to change: onStyle draws the newest ones when it is.
  useEffect(() => {
    const shown = map.current
    if (!shown?.getSource('zones')) return
    const next = shapes(coordinates, others, zones, spot, radiusM)
    shown.getSource<GeoJSONSource>('route')?.setData(next.route)
    shown.getSource<GeoJSONSource>('zones')?.setData(next.zones)
    shown.getSource<GeoJSONSource>('spot')?.setData(next.spot)
    showZones(shown, others === null)
  }, [map, coordinates, others, zones, spot, radiusM])

  function pickMiddle() {
    const middle = map.current?.getCenter()
    if (middle) onPick?.({ lat: middle.lat, lon: middle.lng })
  }

  return (
    <>
      <div ref={box} className={`h-full w-full ${others || !onPick ? '' : '[&_canvas]:cursor-crosshair'}`} />
      {(others || onPick) && (
        <MapBadge eye={others !== null}>
          {others ? t('tracker.foot.route.othersBadge') : t(spot ? 'tracker.zones.tapToMove' : 'tracker.zones.tapToPlace')}
        </MapBadge>
      )}
      <MapButtons map={map} />
      {!others && onPick && (
        <button
          type="button"
          aria-label={t('tracker.zones.middleLabel')}
          onClick={pickMiddle}
          className="absolute bottom-2.5 left-2.5 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/90 px-3 text-[13px] font-semibold text-slate-900 shadow-sm ring-1 ring-slate-900/10 transition hover:bg-white dark:bg-slate-950/85 dark:text-white dark:ring-white/10 dark:hover:bg-slate-950"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="7" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
          {t('tracker.zones.middle')}
        </button>
      )}
    </>
  )
}

// A circle on the map as a ring of points. Over a kilometre the Earth is flat enough: a degree of
// latitude is about 111 km everywhere, and a degree of longitude shrinks with how far north it is.
function circle(spot: Spot, radiusM: number): [number, number][] {
  const steps = 64
  const metresPerDegree = 111_320
  const ring: [number, number][] = []
  for (let step = 0; step <= steps; step++) {
    const angle = (step / steps) * 2 * Math.PI
    const north = (radiusM * Math.sin(angle)) / metresPerDegree
    const east = (radiusM * Math.cos(angle)) / (metresPerDegree * Math.cos((spot.lat * Math.PI) / 180))
    ring.push([spot.lon + east, spot.lat + north])
  }
  return ring
}

function shapes(coordinates: [number, number][], others: RoutePiece[] | null, zones: readonly PrivacyZone[], spot: Spot | null, radiusM: number) {
  const route: GeoJson = others
    ? { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: others.map((piece) => piece.map(([lat, lon]) => [lon, lat])) } }
    : coordinates.length > 1
      ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }
      : { type: 'FeatureCollection', features: [] } // no run or hike with a route yet
  const rings = zones.map((zone) => ({ ring: circle(zone, zone.radiusM), isNew: false }))
  if (spot) rings.push({ ring: circle(spot, radiusM), isNew: true })
  const zoneShapes: GeoJson = {
    type: 'FeatureCollection',
    features: rings.map(({ ring, isNew }) => ({ type: 'Feature', properties: { isNew }, geometry: { type: 'Polygon', coordinates: [ring] } })),
  }
  const spotShape: GeoJson = {
    type: 'FeatureCollection',
    features: spot ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [spot.lon, spot.lat] } }] : [],
  }
  return { route, zones: zoneShapes, spot: spotShape }
}

const ZONE_LAYERS = ['zones-fill', 'zones-saved', 'zones-new', 'spot']

function showZones(map: MapLibre, show: boolean) {
  for (const id of ZONE_LAYERS) map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none')
}

// The route under the zones (so the zones' shading sits over it), then the zones: saved ones dashed,
// the one you're adding solid, with a dot in its middle
function draw(map: MapLibre, lines: ReturnType<typeof shapes>, type: 'run' | 'hike', dark: boolean, othersView: boolean) {
  if (map.getSource('zones')) return
  const mode = dark ? 'dark' : 'light'
  map.addSource('route', { type: 'geojson', data: lines.route })
  map.addSource('zones', { type: 'geojson', data: lines.zones })
  map.addSource('spot', { type: 'geojson', data: lines.spot })
  map.addLayer({ id: 'route-halo', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': HALO[mode], 'line-width': 8 } })
  map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': LINE[type][mode], 'line-width': 4 } })
  map.addLayer({ id: 'zones-fill', type: 'fill', source: 'zones', paint: { 'fill-color': ZONE[mode], 'fill-opacity': dark ? 0.16 : 0.12 } })
  map.addLayer({
    id: 'zones-saved',
    type: 'line',
    source: 'zones',
    filter: ['!', ['get', 'isNew']],
    paint: { 'line-color': ZONE[mode], 'line-width': 2, 'line-dasharray': [3, 2.5] },
  })
  map.addLayer({ id: 'zones-new', type: 'line', source: 'zones', filter: ['get', 'isNew'], paint: { 'line-color': ZONE[mode], 'line-width': 2.5 } })
  map.addLayer({
    id: 'spot',
    type: 'circle',
    source: 'spot',
    paint: { 'circle-radius': 7, 'circle-color': ZONE[mode], 'circle-stroke-color': HALO[mode], 'circle-stroke-width': 2.5 },
  })
  showZones(map, !othersView)
}
