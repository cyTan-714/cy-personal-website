// Pip's drawing as plain [tag, attributes, children] lists, so the files that make them (lib/pip/rig.ts,
// home.ts) have no DOM in them; toSvgNode turns one into a real SVG element. Only the sign-in screen,
// Pip's home, is still drawn this way.
export type SvgNode = [tag: string, attrs: Record<string, string | number>, kids?: SvgNode[]]

const SVG_NS = 'http://www.w3.org/2000/svg'

export function toSvgNode([tag, attrs, kids]: SvgNode): SVGElement {
  const element = document.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value))
  for (const kid of kids ?? []) element.appendChild(toSvgNode(kid))
  return element
}
