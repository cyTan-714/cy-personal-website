import ScenePip from '../scene/ScenePip'

// ready: a soft glow · waiting: it pulses while the session is on its way · saved: it shines
type Props = { mood: 'ready' | 'waiting' | 'saved' }

// The glowing stone in its arch, and Pip beside it (Part 183). The stone itself is in the painted picture; this is only its
// light. Saving the session makes it shine, and Pip jumps for joy.
export default function GlowStone({ mood }: Props) {
  const move = mood === 'saved' ? 'jump' : 'show'
  return (
    <div className="glowstone-light" data-mood={mood}>
      <i aria-hidden="true" />
      <svg aria-hidden="true" viewBox="0 0 120 50" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round">
        <path d="m9 16 9 25M59 7v28M111 16l-10 25" />
      </svg>
      <ScenePip key={move} move={move} className="glowstone-pip" />
    </div>
  )
}
