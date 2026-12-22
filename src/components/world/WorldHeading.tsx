import { Link } from 'react-router'

type Props = {
  id: string // for aria-labelledby on the section
  title: string
  sub?: string
  link?: { to: string; label: string } // e.g. All projects, beside the heading from 640px
}

// A Home section's heading in CY's World: an orange dot, the title, one line under it
export default function WorldHeading({ id, title, sub, link }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div>
        <h2 id={id} className="world-h2">
          {title}
        </h2>
        {sub && <p className="world-ink2 mt-1.5">{sub}</p>}
      </div>
      {link && (
        <Link to={link.to} className="world-btn hidden sm:inline-flex">
          {link.label} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  )
}
