import { skillIcon, type Glyph } from '../../lib/skillIcons'

type Props = {
  name: string
  // The Resume's "Equipped" row: an orange edge, for what I'm building with right now
  equipped?: boolean
}

// One skill as a little game "inventory slot" (CY's World, Resume): its logo, with the name under it.
// The name is real text, so the skill still reads (and prints) as a plain word.
export default function SkillSlot({ name, equipped = false }: Props) {
  const icon = skillIcon(name)

  return (
    <span className={`world-slot ${equipped ? 'world-slot-on' : ''}`}>
      <span aria-hidden="true" className="world-slot-icon">
        {'glyph' in icon ? (
          <GlyphIcon glyph={icon.glyph} />
        ) : icon.logo.path ? (
          <svg viewBox="0 0 24 24" width="80%" height="80%" fill={icon.logo.colour}>
            <path d={icon.logo.path} />
          </svg>
        ) : (
          // No logo to copy (C#): its name in its colour, like the About toolbox
          <span className="font-world text-[0.95rem] font-extrabold" style={{ color: icon.logo.colour }}>
            {icon.logo.name}
          </span>
        )}
      </span>
      {name}
    </span>
  )
}

// Simple line drawings for skills that have no logo of their own
function GlyphIcon({ glyph }: { glyph: Glyph }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="72%"
      height="72%"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="world-accent-text"
    >
      {glyph === 'database' && (
        <>
          <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" />
          <path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13" />
          <path d="M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8" />
        </>
      )}
      {glyph === 'api' && (
        <>
          <path d="M8 4c-2 0-3 1-3 3v2.2c0 1.3-.8 2.3-2 2.8 1.2.5 2 1.5 2 2.8V17c0 2 1 3 3 3" />
          <path d="M16 4c2 0 3 1 3 3v2.2c0 1.3.8 2.3 2 2.8-1.2.5-2 1.5-2 2.8V17c0 2-1 3-3 3" />
          <path d="M10 12h4" />
        </>
      )}
      {glyph === 'queue' && (
        <>
          <rect x="3" y="4" width="18" height="4.5" rx="1.5" />
          <rect x="3" y="10.5" width="18" height="4.5" rx="1.5" />
          <rect x="3" y="17" width="11" height="4" rx="1.5" />
        </>
      )}
      {glyph === 'cloud' && <path d="M7 19h10.5a4.5 4.5 0 0 0 .4-9A6.5 6.5 0 0 0 5.6 11 4 4 0 0 0 7 19z" />}
      {glyph === 'shield' && (
        <>
          <path d="M12 3l8 3v6c0 4.6-3.4 8.2-8 9-4.6-.8-8-4.4-8-9V6z" />
          <path d="M8.8 12.2l2.2 2.2 4.2-4.4" />
        </>
      )}
      {glyph === 'layers' && (
        <>
          <path d="M12 3l9 4.8-9 4.8-9-4.8z" />
          <path d="M3 12.2l9 4.8 9-4.8" />
          <path d="M3 16.6l9 4.8 9-4.8" />
        </>
      )}
      {glyph === 'spark' && <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />}
    </svg>
  )
}
