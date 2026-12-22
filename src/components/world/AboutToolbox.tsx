import { TOOLBOX } from '../../lib/techLogos'

const IMG = '/images/world/about/toolbox.webp'

// The toolbox (CY's World, About): the wooden crate picture with tech logo tiles standing in it.
// The crate is drawn twice: behind the tiles, and again on top cut to its front board (clip-path),
// so the front row looks tucked inside. Decorative: the same tools are listed as text under it.
export default function AboutToolbox() {
  const back = TOOLBOX.slice(0, 4)
  const front = TOOLBOX.slice(4, 8)
  return (
    <div aria-hidden="true" className="world-toolbox mx-auto mt-4">
      <img src={IMG} alt="" width={421} height={221} className="world-art absolute inset-0 h-full w-full" />
      <div className="world-toolbox-row" style={{ top: '24%', left: '25%' }}>
        {back.map((logo) => (
          <Tile key={logo.name} {...logo} />
        ))}
      </div>
      <div className="world-toolbox-row" style={{ top: '46%', left: '19%' }}>
        {front.map((logo) => (
          <Tile key={logo.name} {...logo} />
        ))}
      </div>
      <img src={IMG} alt="" width={421} height={221} className="world-art world-toolbox-front absolute inset-0 h-full w-full" />
    </div>
  )
}

function Tile({ name, colour, path }: { name: string; colour: string; path?: string }) {
  return (
    <span className="world-logo" title={name}>
      {path ? (
        <svg viewBox="0 0 24 24" width="58%" height="58%" fill={colour}>
          <path d={path} />
        </svg>
      ) : (
        <span className="font-world text-[1.1em] font-extrabold" style={{ color: colour }}>
          {name}
        </span>
      )}
    </span>
  )
}
