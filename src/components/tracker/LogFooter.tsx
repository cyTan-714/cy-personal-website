import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
}

// The main action of a logging screen, like Review or Save session. On a phone it stays at the
// bottom of the screen, where your thumb is (the page leaves room for it); from 640px wide it sits
// under the content like any other button.
export default function LogFooter({ children }: Props) {
  return (
    <div className="phone-bar fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:static sm:mt-6 sm:max-w-2xl sm:border-0 sm:bg-transparent sm:p-0 dark:border-slate-800 dark:bg-slate-900 sm:dark:bg-transparent">
      {children}
    </div>
  )
}
