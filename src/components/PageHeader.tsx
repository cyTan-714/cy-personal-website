import type { ReactNode } from 'react'

type Props = {
  title: string
  eyebrow?: ReactNode // something small above the title, e.g. a project's badges
  intro?: ReactNode // a line or two under the title
  children?: ReactNode // buttons under the intro
}

// The top of each page, so every page has the same heading size and spacing
export default function PageHeader({ title, eyebrow, intro, children }: Props) {
  return (
    <header className="max-w-2xl">
      {eyebrow && <div className="mb-4">{eyebrow}</div>}
      <h1 className="text-4xl leading-tight font-semibold tracking-tight text-slate-900 md:text-5xl dark:text-white">
        {title}
      </h1>
      {intro && <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">{intro}</p>}
      {children && <div className="mt-6">{children}</div>}
    </header>
  )
}
