import type { ReactNode } from 'react'

// Pip at the gym's check-in desk (CY's World, Part 118), drawn by CY's image generator and cut out
const IMG = '/images/world/auth'

type Props = {
  title: string
  intro?: ReactNode
  children: ReactNode // what goes in the card: the form, or a message
  footer?: ReactNode // under the card, e.g. "No account yet? Create one"
}

// The frame for signing in, signing up and the account pages they link to (CY's World, Part 118):
// "Pip's gym check-in", because the member area is the exercise tracker. A bit like a Blade layout
// (@extends('layouts.auth')) the five pages share, with the card's content as its @yield.
// From 1024px:  | title, intro | card   |
//               | Pip's desk   | footer |
// Phones: title, card, footer, then Pip's desk.
export default function WorldAuth({ title, intro, children, footer }: Props) {
  return (
    <div className="world-auth">
      <div className="[grid-area:head]">
        <h1 className="world-title world-dot-title world-auth-title">{title}</h1>
        {intro && <p className="world-ink2 mt-4 max-w-lg text-lg leading-relaxed">{intro}</p>}
      </div>

      <img
        src={`${IMG}/pip-desk-420.webp`}
        srcSet={`${IMG}/pip-desk-420.webp 420w, ${IMG}/pip-desk-840.webp 840w`}
        sizes="(min-width: 1024px) 36rem, 90vw"
        width={420}
        height={375}
        alt=""
        className="world-art mx-auto w-full max-w-72 [grid-area:art] lg:mx-0 lg:max-w-xl"
      />

      <div className="[grid-area:main]">
        <div className="world-card relative p-5 pt-12 sm:p-8 sm:pt-14">
          <span aria-hidden="true" className="world-strap left-8 sm:left-12" />
          <span aria-hidden="true" className="world-strap right-8 sm:right-12" />
          <span aria-hidden="true" className="world-auth-tab">
            <DumbbellIcon />
          </span>
          {children}
        </div>
        {footer && <div className="world-ink2 mt-5 flex flex-wrap items-center justify-center gap-x-1.5">{footer}</div>}
      </div>
    </div>
  )
}

function DumbbellIcon() {
  return (
    <svg viewBox="0 0 32 16" width="2.4rem" height="1.2rem" fill="#ffe2b3">
      <rect x="1" y="4" width="4" height="8" rx="1.6" />
      <rect x="6" y="1" width="5" height="14" rx="2" />
      <rect x="10" y="6" width="12" height="4" rx="1.5" />
      <rect x="21" y="1" width="5" height="14" rx="2" />
      <rect x="27" y="4" width="4" height="8" rx="1.6" />
    </svg>
  )
}
