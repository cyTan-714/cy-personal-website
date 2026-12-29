import { useId, type ReactNode } from 'react'

type Props = {
  title?: string
  titleId?: string
  side?: ReactNode // small words across from the title
  bare?: boolean // what's on it brings its own heading and box, which the board replaces
  children: ReactNode
}

// A wooden board of the session pages, with its cards in cream
export default function Board({ title, titleId, side, bare = false, children }: Props) {
  const ownId = useId()
  const id = titleId ?? ownId
  const look = `wood-board stop-board cream ${bare ? 'stop-bare' : ''}`
  if (!title) return <div className={look}>{children}</div>
  return (
    <section aria-labelledby={id} className={look}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 id={id}>{title}</h2>
        {side && <span className="shrink-0 font-sans text-[13px] font-medium text-slate-500">{side}</span>}
      </div>
      {children}
    </section>
  )
}
