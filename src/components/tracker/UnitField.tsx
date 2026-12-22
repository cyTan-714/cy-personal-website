import type { ReactNode } from 'react'

export const smallLabel = 'block text-[13px] font-medium text-slate-900 dark:text-white'
export const smallField =
  'mt-1 h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white pl-3 text-[15px] text-slate-900 tabular-nums disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:disabled:bg-slate-900'
// Room on the right for the unit
export const unitInput = `${smallField} pr-10`

type Props = {
  id: string
  text: ReactNode
  unit: string
  children: ReactNode // the input itself, with unitInput
}

// A field with its unit inside it, on the right: "5.00 km". It sits at the bottom of its cell, so the
// fields in a row line up even when one label wraps ("Climb (optional)" on a narrow phone).
export default function UnitField({ id, text, unit, children }: Props) {
  return (
    <div className="flex min-w-0 flex-col justify-end">
      <label htmlFor={id} className={smallLabel}>
        {text}
      </label>
      <div className="relative">
        {children}
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 mt-0.5 -translate-y-1/2 text-sm text-slate-500 dark:text-slate-400">
          {unit}
        </span>
      </div>
    </div>
  )
}
