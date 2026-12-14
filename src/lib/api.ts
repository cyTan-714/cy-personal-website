import i18n from '../i18n'
import { localizeProblem } from './apiErrors'

// Where the API lives: http://localhost:5016 on your computer (from .env.development)
// and https://api.tancheeyang.com on the live site (from the Cloudflare build variable).
// One exception, while developing only: opened from a phone on your Wi-Fi
// (`npm run dev:phone`), calls go to /api on the dev server itself, which passes them
// on to the API (the proxy in vite.config.ts). import.meta.env.DEV is false in a
// build, so the live site never takes this path.
export const API_URL = import.meta.env.DEV && isOtherDevice() ? '' : import.meta.env.VITE_API_URL

// Whether the page was opened from another device: anything but localhost
function isOtherDevice() {
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host !== 'localhost' && host !== '127.0.0.1' && host !== '[::1]'
}

// The JSON the API sends with an error ("problem details"). ASP.NET Core writes
// { "detail": "Wrong email or password." }, or for invalid input
// { "errors": { "name": ["Give the workout a name of up to 60 characters."] } }.
// Some errors add fields of their own, like exerciseId when an exercise's name is taken.
export type Problem = {
  detail?: string
  errors?: Record<string, string[]>
  [field: string]: unknown
}

// An error from the API: the HTTP status (401, 403, 429…), a message to show, and the
// problem details when there were any. The status is 0 when no reply came back at all.
export class ApiError extends Error {
  status: number
  problem: Problem | null

  constructor(status: number, message: string, problem: Problem | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

type ApiOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown // sent as JSON
  file?: Blob // sent as it is, with its own type (a photo), instead of a JSON body
}

// Calls the API and returns its JSON reply: one shared HTTP client, a bit like
// Laravel's Http facade. credentials: 'include' sends the login cookie along,
// so the API knows who is calling.
export async function apiFetch<T>(path: string, { method = 'GET', body, file }: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (file) {
    headers['Content-Type'] = file.type
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: file ?? (body === undefined ? undefined : JSON.stringify(body)),
    })
  } catch {
    // fetch only throws when no reply came back: offline, or the server can't be reached. With no
    // connection at all, say so, rather than blaming the server.
    throw new ApiError(0, i18n.t(navigator.onLine ? 'errors.unreachable' : 'errors.offline'))
  }

  if (!response.ok) {
    // The API's messages in the reader's language, from the codes next to them (lib/apiErrors)
    const problem = localizeProblem(await readProblem(response))
    throw new ApiError(response.status, errorMessage(response.status, problem), problem)
  }

  // 204 No Content (signing in or out, deleting, reordering) and 202 Accepted (a test notification, sent
  // a moment later) have no body to read
  if (response.status === 204 || response.status === 202) {
    return undefined as T
  }
  return (await response.json()) as T
}

// The problem details in an error reply, or null when there's no JSON in it.
// The rate limiter's 429, for one, has an empty body.
async function readProblem(response: Response): Promise<Problem | null> {
  try {
    return (await response.json()) as Problem
  } catch {
    return null
  }
}

// True when no reply came back (status 0) or the host answered for the API (502, 503, 504).
// On the free plan that usually means the server is asleep and still waking up, so trying
// again in a few seconds is the right move. Not when the device itself is offline: then waiting for the
// server would only hide the real reason.
export function isWakingUp(error: unknown) {
  return error instanceof ApiError && [0, 502, 503, 504].includes(error.status) && navigator.onLine
}

// True when no reply came back because the device has no connection
export function isOffline(error: unknown) {
  return error instanceof ApiError && error.status === 0 && !navigator.onLine
}

// Picks out a message people can read
function errorMessage(status: number, problem: Problem | null): string {
  if (problem?.errors) {
    // A space between sentences, but none after a Chinese full stop (。), like Chinese writing
    return Object.values(problem.errors)
      .flat()
      .reduce((text, message) => (text === '' || /[。！？]$/.test(text) ? text + message : `${text} ${message}`), '')
  }
  if (problem?.detail) {
    return problem.detail
  }
  if (status === 429) {
    return i18n.t('errors.tooManyAttempts')
  }
  return i18n.t('errors.http', { status })
}
