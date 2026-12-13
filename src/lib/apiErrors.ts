import i18n from '../i18n'
import en from '../locales/en.json'

// Since Part 75, every error from the API carries a code next to its English text (Endpoints/ErrorCodes.cs
// in the API), and values that were filled into it in args, such as an exercise's name. The site shows
// the message in the reader's language from apiErrors in en.json and zh.json. In English, and for a
// message without a code (or an API from before Part 75), the API's own English is shown.
export type ApiErrorCode = { code: string; args?: Record<string, string> | null }

type Code = keyof typeof en.apiErrors

const isCode = (code: string): code is Code => code in en.apiErrors

function isErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === 'object' && value !== null && typeof (value as ApiErrorCode).code === 'string'
}

// One message in the reader's language, or the English it came with
export function errorText(code: unknown, english: string): string {
  if (i18n.language === 'en' || !isErrorCode(code) || !isCode(code.code)) return english
  // The values differ by message, which i18next's typed keys can't follow, so this call is untyped
  const translate = i18n.t.bind(i18n) as unknown as (key: string, options: Record<string, string>) => string
  return translate(`apiErrors.${code.code}`, { ...(code.args ?? {}) })
}

// The problem details with detail and each errors message in the reader's language. "code" and "args"
// go with detail; "codes" has the same shape as "errors", one code (or null) per message.
export function localizeProblem<P extends { detail?: string; errors?: Record<string, string[]>; [field: string]: unknown }>(problem: P | null): P | null {
  if (!problem || i18n.language === 'en') return problem
  const out: P = { ...problem }
  if (typeof problem.detail === 'string' && typeof problem.code === 'string') {
    out.detail = errorText({ code: problem.code, args: problem.args as ApiErrorCode['args'] }, problem.detail)
  }
  const codes = problem.codes as Record<string, unknown[]> | undefined
  if (problem.errors && codes && typeof codes === 'object') {
    out.errors = Object.fromEntries(
      Object.entries(problem.errors).map(([field, messages]) => [
        field,
        messages.map((message, index) => errorText(codes[field]?.[index], message)),
      ]),
    )
  }
  return out
}
