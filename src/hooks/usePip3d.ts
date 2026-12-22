import { useEffect, useState } from 'react'
import type { Pip3d } from '../lib/pip/pip3d'

// The 3D Pip for a waiting screen: null at first, and for good on browsers that can't draw it, so the
// screen shows a still picture then. Starting the 3D is work for the phone, so it waits a moment: a quick
// load, over before Pip shows, never starts it.
export function usePip3d() {
  const [pip, setPip] = useState<Pip3d | null>(null)

  useEffect(() => {
    let gone = false
    const timer = setTimeout(() => {
      import('../lib/pip/pip3d')
        .then((module) => module.loadPip3d())
        .then((ready) => {
          if (!gone) setPip(ready)
        })
        .catch(() => {}) // the still picture stays
    }, 350)
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [])

  return pip
}
