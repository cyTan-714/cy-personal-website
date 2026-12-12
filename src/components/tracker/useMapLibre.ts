import { Map as MapLibre, setWorkerUrl, type MapOptions } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useRef, type RefObject } from 'react'
import { useIsDark } from '../../hooks/useIsDark'

// What the site's maps (RouteMap on a run's page, ZoneMap on Privacy zones) share. Only those two
// import this file, and both are downloads of their own, so only a page with a map pays for MapLibre.
// MapLibre draws the map with WebGL in a canvas; its worker, which cuts the map data up, is a separate
// file that Vite bundles (the "?worker&url" import) and MapLibre is told where.
setWorkerUrl(workerUrl)

// OpenFreeMap: free map tiles from OpenStreetMap, with no key, no account and no limit. Positron is
// a quiet grey map that lets the route stand out; Dark is its dark-mode twin.
const STYLES = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
}
// The same colours as the rest of the site: sky for runs, violet for hikes, green for the start,
// amber for privacy zones
export const LINE = { run: { light: '#0069a8', dark: '#00bcff' }, hike: { light: '#7008e7', dark: '#a684ff' } }
export const HALO = { light: '#ffffff', dark: '#020618' }
export const START = { light: '#007a55', dark: '#00d492' }
export const ZONE = { light: '#bb4d00', dark: '#ffb86a' }
// If the map hasn't drawn by then (no signal, or the tiles are blocked), the page shows something else
const GIVE_UP_MS = 15_000

type Options = {
  // Where the map opens: a box to fit (bounds), or a middle and a zoom
  view: Pick<MapOptions, 'bounds' | 'fitBoundsOptions' | 'center' | 'zoom'>
  // true for a map you look at: one finger scrolls the page and two move the map, and on a computer
  // Ctrl and the wheel zoom it, so the map never traps you halfway down the page. false for a map you
  // pick a place on, where one finger moves it.
  cooperative: boolean
  // Adds the map's own lines and dots. Runs each time a style has loaded, because a new style (dark
  // mode switched) comes without them.
  onStyle: (map: MapLibre, dark: boolean) => void
  onFail: () => void // the map can't be shown here: no WebGL, or the map's style didn't load
  onClick?: (lat: number, lon: number) => void
}

// Makes a MapLibre map in the box, once, and takes it down when the page goes. It follows dark mode,
// and calls onFail when the map can't start. A hook, like a trait both maps use: the map itself comes
// back in a ref, for buttons and effects to move it or change its lines.
export function useMapLibre(box: RefObject<HTMLDivElement | null>, options: Options): RefObject<MapLibre | null> {
  const map = useRef<MapLibre | null>(null)
  const shownStyle = useRef<'light' | 'dark'>('light') // which map style the map has now
  const dark = useIsDark()
  // Read inside the map's own events, which outlive a render, so they always see the newest ones
  const darkNow = useRef(dark)
  const optionsNow = useRef(options)
  useEffect(() => {
    darkNow.current = dark
    optionsNow.current = options
  })

  useEffect(() => {
    if (!box.current) return
    const { view, cooperative } = optionsNow.current
    let created: MapLibre
    shownStyle.current = darkNow.current ? 'dark' : 'light'
    try {
      created = new MapLibre({
        container: box.current,
        style: STYLES[shownStyle.current],
        ...view,
        maxZoom: 18,
        attributionControl: { compact: true },
        cooperativeGestures: cooperative,
        // North stays up: turning and tilting only get in the way of reading a route
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      })
    } catch {
      // No WebGL 2 (an old phone, or it's turned off): MapLibre won't start
      optionsNow.current.onFail()
      return
    }
    created.touchZoomRotate.disableRotation()
    created.keyboard.disableRotation()
    map.current = created

    // Once the map's style is in, the map works: a missing tile later only leaves a blank square
    let styled = false
    const giveUp = window.setTimeout(() => {
      if (!styled) optionsNow.current.onFail()
    }, GIVE_UP_MS)
    created.on('error', () => {
      if (!styled) optionsNow.current.onFail() // the style didn't load: offline, or the tiles are blocked
    })
    created.on('style.load', () => {
      styled = true
      optionsNow.current.onStyle(created, darkNow.current)
    })
    created.on('click', (event) => optionsNow.current.onClick?.(event.lngLat.lat, event.lngLat.lng))

    return () => {
      window.clearTimeout(giveUp)
      created.remove()
      map.current = null
    }
  }, [box])

  // Dark mode switched while the map is open: the matching map style, with the lines drawn again
  useEffect(() => {
    const wanted = dark ? 'dark' : 'light'
    if (!map.current || shownStyle.current === wanted) return
    shownStyle.current = wanted
    // A full reload of the style (not a diff), so 'style.load' fires and onStyle draws them again
    map.current.setStyle(STYLES[wanted], { diff: false })
  }, [dark])

  return map
}
