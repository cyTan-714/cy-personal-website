// The round tick of a done set or exercise in the yard
export default function YardTick() {
  return (
    <span aria-hidden="true" className="yard-tick">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </span>
  )
}
