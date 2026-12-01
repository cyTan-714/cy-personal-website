import { useState } from 'react'

// Set at build time: from .env.development locally,
// and from the Cloudflare build variable in production
const API_URL = import.meta.env.VITE_API_URL

// The JSON that POST /api/pings sends back (see Program.cs in the API repo).
// pingCount is how many pings the API has saved in its database so far.
export type PingResponse = {
  message: string
  serverTime: string
  pingCount: number
}

// Every state a ping can be in. Each state carries only the data it needs:
// `data` exists only after a reply, `reason` only after a failure.
export type PingState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: PingResponse; code: number; seconds: string }
  | { status: 'error'; reason: string }

// Just the state names: 'idle' | 'loading' | 'success' | 'error'
export type PingStatus = PingState['status']

// A custom hook: the ping logic in one place, used by the homepage's Live API
// tile and by the demo on the project page. Each component that calls it gets
// its own separate state, like two `new` instances of the same class.
export function useApiPing() {
  const [ping, setPing] = useState<PingState>({ status: 'idle' })

  // Called on click, not when the page opens, so the free server is only
  // woken up when a visitor actually asks for it
  async function sendPing() {
    setPing({ status: 'loading' })
    const startedAt = performance.now() // a stopwatch, in milliseconds

    try {
      // POST rather than GET, because the API saves each ping in its database
      const response = await fetch(`${API_URL}/api/pings`, {
        method: 'POST',
        headers: { Accept: 'application/json' }, // ask for JSON back
      })
      // fetch only throws when there's no reply at all, so check the status code too
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const data: PingResponse = await response.json()
      const seconds = ((performance.now() - startedAt) / 1000).toFixed(1)
      setPing({ status: 'success', data, code: response.status, seconds })
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      setPing({ status: 'error', reason })
    }
  }

  return { ping, sendPing }
}
