import i18n from '../i18n'

// Where the API lives: http://localhost:5016 on your computer (from .env.development)
// and https://api.tancheeyang.com on the live site (from the Cloudflare build variable)
export const API_URL = import.meta.env.VITE_API_URL

// An error from the API: the HTTP status (401, 403, 429…) and a message to show.
// The status is 0 when no reply came back at all.
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ApiOptions = {
  method?: 'GET' | 'POST'
  body?: unknown // sent as JSON
}

// Calls the API and returns its JSON reply: one shared HTTP client, a bit like
// Laravel's Http facade. credentials: 'include' sends the login cookie along,
// so the API knows who is calling.
export async function apiFetch<T>(path: string, { method = 'GET', body }: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // fetch only throws when no reply came back: offline, or the server can't be reached
    throw new ApiError(0, i18n.t('errors.unreachable'))
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response))
  }

  // 204 No Content (sign-in, sign-out) has no body to read
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

// ASP.NET Core describes errors as "problem details" JSON, for example
// { "detail": "Wrong email or password." }, or for invalid input
// { "errors": { "PasswordTooShort": ["Passwords must be at least 10 characters."] } }.
// This picks out a message people can read.
async function readErrorMessage(response: Response): Promise<string> {
  try {
    const problem = await response.json()
    if (problem.errors) {
      return Object.values(problem.errors).flat().join(' ')
    }
    if (problem.detail) {
      return problem.detail
    }
  } catch {
    // No JSON in the reply. The rate limiter's 429, for one, has an empty body.
  }
  if (response.status === 429) {
    return i18n.t('errors.tooManyAttempts')
  }
  return i18n.t('errors.http', { status: response.status })
}
