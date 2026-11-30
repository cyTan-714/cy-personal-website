import type { Cover } from '../content/types'

type Props = {
  cover: Cover
}

// The two pill looks used in the pictures, written once
const pill =
  'rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white'
const accentPill =
  'rounded-full bg-accent-500/10 px-3 py-1.5 text-xs font-semibold text-accent-700 ring-1 ring-accent-500/40 ring-inset dark:text-accent-300'

// Stages joined by arrows; the last stage is highlighted
function FlowCover({ steps }: { steps: string[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {steps.map((step, index) => (
        <span key={step} className="flex items-center gap-2">
          {index > 0 && <span className="text-sm text-slate-400 dark:text-slate-500">→</span>}
          <span className={index === steps.length - 1 ? accentPill : pill}>{step}</span>
        </span>
      ))}
    </div>
  )
}

// A small browser window with the frontend joined to the backend
function BrowserCover({ url, frontend, backend }: { url: string; frontend: string; backend: string }) {
  return (
    <div className="@container w-full max-w-90 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-1.5 border-b border-slate-200 px-2.5 py-2 dark:border-slate-700">
        <span className="size-2 rounded-full bg-slate-200 dark:bg-slate-700" />
        <span className="size-2 rounded-full bg-slate-200 dark:bg-slate-700" />
        <span className="size-2 rounded-full bg-slate-200 dark:bg-slate-700" />
        <span className="ml-1.5 flex-1 rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {url}
        </span>
      </div>
      {/* Side by side when the window is at least 20rem wide (@xs:), stacked when it's narrower */}
      <div className="flex flex-col items-center gap-1.5 px-3 py-4 @xs:flex-row @xs:gap-2">
        <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-900 dark:border-slate-700 dark:text-white">
          {frontend}
        </span>
        <span className="h-3 w-0.5 bg-accent-500/40 @xs:h-0.5 @xs:w-auto @xs:min-w-3 @xs:flex-1" />
        <span className="rounded-lg bg-accent-500/10 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-accent-700 ring-1 ring-accent-500/40 ring-inset dark:text-accent-300">
          {backend}
        </span>
      </div>
    </div>
  )
}

// A few labels
function TagsCover({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {items.map((item) => (
        <span key={item} className={pill}>
          {item}
        </span>
      ))}
    </div>
  )
}

// The picture at the top of a project card. cover.kind says which kind to draw,
// and after checking it TypeScript knows which fields exist (steps, url, items…).
// aria-hidden: it's decoration, the card's text already says the same things.
// min-h-42: at least 168px tall, but it can grow if the picture needs more room (on phones).
export default function ProjectCover({ cover }: Props) {
  return (
    <div
      aria-hidden="true"
      className="dot-grid flex min-h-42 items-center justify-center bg-slate-100 p-5 [--dot-size:16px] dark:bg-slate-800/50"
    >
      {cover.kind === 'flow' && <FlowCover steps={cover.steps} />}
      {cover.kind === 'browser' && <BrowserCover url={cover.url} frontend={cover.frontend} backend={cover.backend} />}
      {cover.kind === 'tags' && <TagsCover items={cover.items} />}
    </div>
  )
}
