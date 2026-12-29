import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../lib/api'
import { deviceState, getPublicKey, getPushSettings, savePushSettings, sendTest, turnOff, turnOn, type DeviceState, type PushSettings } from '../lib/push'

export type Push = NonNullable<ReturnType<typeof usePushSettings>>

// Notifications in Settings: whether this phone gets them and which ones the account gets, with what the drawer's buttons do.
// Null until it has loaded, and for good when the API has no keys for it, so the drawer isn't there then.
export function usePushSettings() {
  const { t } = useTranslation()
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [settings, setSettings] = useState<PushSettings | null>(null)
  const [device, setDevice] = useState<DeviceState | null>(null)
  const [busy, setBusy] = useState(false)
  const [tested, setTested] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Counts the switch saves, so only the answer to the newest one counts (like Settings' own saves)
  const latestSave = useRef(0)
  const testedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(testedTimer.current), [])

  useEffect(() => {
    let cancelled = false
    Promise.all([getPublicKey(), getPushSettings(), deviceState()])
      .then(([key, loaded, state]) => {
        if (cancelled) return
        setPublicKey(key)
        setSettings(loaded)
        setDevice(state)
      })
      .catch(() => {
        // The section stays hidden; the rest of Settings says if the API can't be reached
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Back from the phone's own Settings (after allowing notifications there, say): look again
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === 'visible') void deviceState().then(setDevice)
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])

  // An API message as it is; anything else came from the phone's push service
  const problem = (err: unknown) => (err instanceof ApiError ? err.message : t('tracker.notifications.phoneFailed'))

  function switchOn() {
    if (!publicKey) return
    setBusy(true)
    setError(null)
    // Straight from the tap, so iPhone shows its question (see lib/push.ts)
    turnOn(publicKey)
      .then(setDevice)
      .catch((err: unknown) => setError(problem(err)))
      .finally(() => setBusy(false))
  }

  function switchOff() {
    setBusy(true)
    setError(null)
    turnOff()
      .then(() => {
        setDevice('off')
        setTested(false)
      })
      .catch((err: unknown) => setError(problem(err)))
      .finally(() => setBusy(false))
  }

  function test() {
    setBusy(true)
    setError(null)
    sendTest()
      .then(() => {
        setTested(true)
        clearTimeout(testedTimer.current)
        testedTimer.current = setTimeout(() => setTested(false), 6000)
      })
      .catch((err: unknown) => setError(problem(err)))
      .finally(() => setBusy(false))
  }

  // Shows the change at once and saves it; a failed save puts the switch back
  function change(next: PushSettings) {
    const before = settings
    setSettings(next)
    setError(null)
    latestSave.current += 1
    const thisSave = latestSave.current
    savePushSettings(next)
      .then((confirmed) => {
        if (thisSave === latestSave.current) setSettings(confirmed)
      })
      .catch((err: unknown) => {
        if (thisSave !== latestSave.current) return
        setSettings(before)
        setError(t('tracker.notifications.notSaved', { message: problem(err) }))
      })
  }

  if (!publicKey || !settings || !device) return null
  return { settings, device, busy, tested, error, switchOn, switchOff, test, change }
}
