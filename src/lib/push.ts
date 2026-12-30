import { apiFetch, ApiError } from './api'
import { phonePlatform } from './install'
import { isInstalledApp } from './installedApp'

// Push notifications, the site's side. The API keeps a list of the phones that want notifications
// (PUT /api/push/subscription) and sends to them through Apple's or Google's push service; src/sw.ts shows
// what arrives. Like Laravel's notification channels: the API decides who gets what, this file only signs
// the phone up or off. Only the installed app on an iPhone or Android phone does this (CY, 14 Dec):
// computers and browser tabs never ask.

// notes is missing from an API from before Part 161
export type PushSettings = { kudos: boolean; newSignUps: boolean | null; notes?: boolean }

// Where this device stands, for Settings > Notifications
export type DeviceState =
  | 'computer' // not a phone: notifications only come to the app on a phone
  | 'browserTab' // a phone, but in Safari or Chrome, not the installed app
  | 'unsupported' // the installed app on a phone whose system can't do web push (iPhone before iOS 16.4)
  | 'off'
  | 'on'
  | 'blocked' // the member said no to the phone's question, so the app can't ask again

// Remembers that this member turned notifications on here, so the app can quietly sign the phone up
// again if the push service dropped it (it does that now and then)
const WANTED_KEY = 'pushOn'

function remember(on: boolean) {
  try {
    if (on) localStorage.setItem(WANTED_KEY, '1')
    else localStorage.removeItem(WANTED_KEY)
  } catch {
    // Storage blocked: only the quiet sign-up again is lost
  }
}

function wanted() {
  try {
    return localStorage.getItem(WANTED_KEY) === '1'
  } catch {
    return false
  }
}

function wait(ms: number) {
  return new Promise<null>((resolve) => window.setTimeout(() => resolve(null), ms))
}

function canPush() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

// The service worker, once it's running. It never starts on the dev server (lib/appWorker.ts), so this
// gives up after a few seconds instead of waiting forever.
async function worker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  return Promise.race([navigator.serviceWorker.ready, wait(5000)])
}

async function currentSubscription() {
  const registration = await worker()
  return registration ? registration.pushManager.getSubscription() : null
}

export async function deviceState(): Promise<DeviceState> {
  if (phonePlatform() === null) return 'computer'
  if (!isInstalledApp()) return 'browserTab'
  if (!canPush()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  const registration = await worker()
  if (!registration) return 'unsupported'
  const subscription = await registration.pushManager.getSubscription()
  return subscription && Notification.permission === 'granted' ? 'on' : 'off'
}

// The API's key, which proves to the push service that a notification really comes from this site.
// null when the API has no keys yet: then Settings shows nothing about notifications.
export async function getPublicKey() {
  const { publicKey } = await apiFetch<{ publicKey: string | null }>('/api/push/public-key')
  return publicKey
}

export function getPushSettings() {
  return apiFetch<PushSettings>('/api/push/settings')
}

export function savePushSettings(settings: PushSettings) {
  return apiFetch<PushSettings>('/api/push/settings', { method: 'PUT', body: settings })
}

// The key comes as base64url text; the push service wants the bytes
function keyBytes(key: string) {
  const base64 = (key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

// True when the phone signed up with another key (the API's keys were replaced): it has to sign up again
function sameKey(subscription: PushSubscription, key: string) {
  const used = subscription.options.applicationServerKey
  if (!used) return true
  const a = new Uint8Array(used)
  const b = keyBytes(key)
  return a.length === b.length && a.every((value, i) => value === b[i])
}

// Tells the API where to send this phone's notifications: the push service's address for it, and the
// two keys that encrypt them so only this phone can read them
function saveSubscription(subscription: PushSubscription) {
  const { endpoint, keys } = subscription.toJSON()
  return apiFetch<void>('/api/push/subscription', {
    method: 'PUT',
    body: { endpoint, keys: { p256dh: keys?.p256dh, auth: keys?.auth } },
  })
}

// Turn on notifications. Call it straight from the button's click: iPhone only shows its question when
// a tap asked for it, so nothing may be awaited before it.
export async function turnOn(publicKey: string): Promise<DeviceState> {
  const answer = await Notification.requestPermission()
  if (answer === 'denied') return 'blocked'
  if (answer !== 'granted') return 'off' // closed the question without answering
  const registration = await worker()
  if (!registration) return 'unsupported'
  let subscription = await registration.pushManager.getSubscription()
  if (subscription && !sameKey(subscription, publicKey)) {
    await subscription.unsubscribe()
    subscription = null
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) })
  try {
    await saveSubscription(subscription)
  } catch (error) {
    // The API didn't hear about it, so the phone signs off again: Settings never says On when it isn't
    await subscription.unsubscribe().catch(() => {})
    throw error
  }
  remember(true)
  return 'on'
}

// Turn off on this phone only. The account's switches stay as they are for the member's other phones.
export async function turnOff() {
  remember(false)
  const subscription = await currentSubscription()
  if (!subscription) return
  const { endpoint } = subscription
  await subscription.unsubscribe()
  // If the API can't be told now, it finds out at the next send (the push service says the address is
  // gone) and forgets the phone then
  await apiFetch('/api/push/subscription/remove', { method: 'POST', body: { endpoint } }).catch(() => {})
}

// "Send a test": the API sends one to this phone only. If the API has lost track of the phone, it's
// told again first.
export async function sendTest() {
  const subscription = await currentSubscription()
  if (!subscription) throw new Error('No subscription')
  try {
    await apiFetch('/api/push/test', { method: 'POST', body: { endpoint: subscription.endpoint } })
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error
    await saveSubscription(subscription)
    await apiFetch('/api/push/test', { method: 'POST', body: { endpoint: subscription.endpoint } })
  }
}

let synced = false

// Once each time the app opens, signed in: tells the API about this phone again, in case the push
// service gave it a new address, the API's keys changed, or another account was signed in here before.
// Never asks the member anything; if it can't, Settings simply shows Off.
export async function syncPush() {
  if (synced || phonePlatform() === null || !isInstalledApp() || !canPush()) return
  if (Notification.permission !== 'granted') return
  synced = true
  try {
    const publicKey = await getPublicKey()
    if (!publicKey) return
    const registration = await worker()
    if (!registration) return
    let subscription = await registration.pushManager.getSubscription()
    if (subscription && !sameKey(subscription, publicKey)) {
      await subscription.unsubscribe()
      subscription = null
    }
    if (!subscription && wanted()) {
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) })
    }
    if (subscription) await saveSubscription(subscription)
  } catch {
    // Offline, the API asleep, or the phone wants a tap first: the next open tries again
    synced = false
  }
}

// Signing out: this phone stops getting the account's notifications. The API is told first, while
// the member is still signed in. Never holds up signing out for more than a few seconds.
export async function forgetThisPhone() {
  remember(false)
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) return
  const work = (async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    const subscription = await registration?.pushManager?.getSubscription()
    if (!subscription) return
    const { endpoint } = subscription
    await apiFetch('/api/push/subscription/remove', { method: 'POST', body: { endpoint } }).catch(() => {})
    await subscription.unsubscribe()
  })().catch(() => {})
  await Promise.race([work, wait(3000)])
}
