import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { isThisWeek, nextMoment, readJustSaved, type Moment, type Trained } from '../lib/island/moments'
import { PLACES } from '../lib/island/map'
import { markIslandSeen, type Dashboard, type IslandPlace, type IslandUnlock } from '../lib/tracker'

const BEAT = 700 // ms you see the island as it was, before anything happens
const NEAR = 250 // ms from there until it changes, when the island already shows the right place
const FAR = 1500 // the same, when it has to glide there first
const SHOWN = 4000 // how long it stays

export type Playing = Moment & { far: boolean; showing: boolean }

// How many sessions you had when Pip last cheered: more of them means you just logged one
function countsOf({ island, thisWeek }: Dashboard) {
  const places = Object.fromEntries((island?.places ?? []).map((one) => [one.place, one.sessions])) as Partial<Record<IslandPlace, number>>
  return { places, week: thisWeek.sessions }
}

type Options = {
  dashboard: Dashboard
  place: IslandPlace // the one the island shows
  whole: boolean // it shows the whole island instead (wider screens, before you choose a place)
  inSight: boolean // the island and all its pictures are there, and you're looking at it
  onGo: (place: IslandPlace | null) => void // null for the whole island
}

// Plays what opened or grew on the island, one after the other, or Pip's cheer for a session you just saved
// (Part 137). What's still waiting isn't on the island yet, so it can appear in front of you.
export function useIslandMoments({ dashboard, place, whole, inSight, onGo }: Options) {
  const { t } = useTranslation()
  const justSaved = readJustSaved(useLocation().state)
  const [shown, setShown] = useState<IslandUnlock[]>([]) // on this visit; the API remembers it for the next one
  const [playing, setPlaying] = useState<Playing | null>(null)
  const counts = countsOf(dashboard)
  const [cheered, setCheered] = useState(counts)

  const sessions = counts.places.home ?? 0
  const sessionsCheered = cheered.places.home ?? 0
  // Undo after "I trained today": the next one counts as new again (adjusting state while rendering, see
  // "You might not need an effect" in React's docs)
  if (sessions < sessionsCheered) setCheered(counts)

  const waiting = (dashboard.island?.unseen ?? []).filter((unlock) => !shown.includes(unlock))
  let trained: Trained | null = null
  if (justSaved) {
    trained = { place, record: justSaved.record, thisWeek: isThisWeek(justSaved.startedAt, dashboard) }
  } else if (sessions > sessionsCheered) {
    // "I trained today" over Home: the place whose number went up
    const where = PLACES.find((one) => one !== 'home' && (counts.places[one] ?? 0) > (cheered.places[one] ?? 0))
    trained = { place: where ?? place, record: null, thisWeek: counts.week > cheered.week }
  }
  const next = playing ? null : nextMoment(t, dashboard, waiting, trained)

  const begin = useEffectEvent(() => {
    if (!next) return
    setCheered(counts)
    setPlaying({ ...next, far: whole ? next.place !== null : next.place !== place, showing: false })
    // Also when it's the same place: it takes what the saved screen sent out of the address, so reloading the
    // page doesn't cheer again
    onGo(next.place)
  })

  function show(unlocks: IslandUnlock[]) {
    if (unlocks.length === 0) return
    setShown((before) => [...before, ...unlocks])
    // If this fails, Pip shows it once more on your next visit
    markIslandSeen(unlocks).catch(() => {})
  }

  // Not while something lies over the island: the start sheet, the tour, What's new and the coach's note are
  // all a <dialog>. Going to another place starts the wait again, so it never pulls you away mid-swipe.
  const nextKey = next?.key
  useEffect(() => {
    if (!nextKey || !inSight) return
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !document.querySelector('dialog[open]')) begin()
    }, BEAT)
    return () => clearInterval(timer)
  }, [nextKey, inSight, place, whole])

  const step = useEffectEvent((now: Playing) => {
    if (now.showing) return setPlaying(null)
    show(now.unlocks)
    setPlaying({ ...now, showing: true })
  })
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => step(playing), playing.showing ? SHOWN : playing.far ? FAR : NEAR)
    return () => clearTimeout(timer)
  }, [playing])

  return {
    waiting,
    playing,
    // Something is about to happen, so Pip doesn't say hello first
    expecting: next !== null || playing !== null,
    // A tap: on to the next one
    skip() {
      if (playing && !playing.showing) show(playing.unlocks)
      setPlaying(null)
    },
    // You go somewhere yourself: whatever is left is simply there
    stop() {
      if (!playing) return
      show(waiting)
      setPlaying(null)
    },
  }
}

export type IslandMoments = ReturnType<typeof useIslandMoments>
