// History's loading screen: Pip on a mat, scrolling a phone. Each swipe sends a little session card
// floating up, and every fourth one is a record (a gold star) that makes Pip happy.
import type { SvgNode } from '../penguinRig'
import { add, blinking, cross, dot, drawPip, ease, fmt, lerpV, mul, norm, project, PipScene, sub, V, type PipPose } from './rig'

// One swipe takes this long; the card's page number goes up with each one
export const PHONE_SWIPE_MS = 950
export const phonePage = (ms: number) => Math.floor(ms / PHONE_SWIPE_MS) + 1

export function phoneScene(ms: number, dark: boolean): SvgNode[] {
  const scene = new PipScene(dark)
  scene.disc(V(0, 0, 0), 24, dark ? '#134e4a' : '#a7f3d0', 3000, { stroke: dark ? '#0f766e' : '#6ee7b7', 'stroke-width': 1.2 })
  scene.disc(V(0, 0.05, 0), 17, 'none', 2999, { stroke: dark ? '#0f766e' : '#34d399', 'stroke-width': 0.6, 'stroke-dasharray': '2 1.5' })
  const n = Math.floor(ms / PHONE_SWIPE_MS)
  const u = (ms % PHONE_SWIPE_MS) / PHONE_SWIPE_MS
  const star = n % 4 === 3
  // the swiping flipper goes up over the screen, then back down
  const swipe = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.4)
  const pose: PipPose = {
    pos: V(0, 0, 0), h: 0.25, t: ms, eyes: blinking(ms, 3900) ? 'closed' : 'open', nod: 0.32, look: [0.4, 0.9], blush: 0.55,
    bob: Math.sin(ms / 600) * 0.25,
    arms: { 1: norm(V(1, -0.3, -0.45)), [-1]: norm(lerpV(V(1, -0.45, -0.3), V(1, -0.05, -0.4), swipe)) },
  }
  if (star && u > 0.45) {
    pose.eyes = 'happy'
    pose.blush = 0.9
    pose.nod = 0.2
    pose.bob = (pose.bob ?? 0) + Math.sin(Math.min((u - 0.45) / 0.3, 1) * Math.PI) * 2
  }
  const rig = drawPip(scene, pose)
  // the phone, in the right flipper, its screen turned towards Pip
  const phone = add(rig.hands[1].p, mul(rig.fwd, 1), mul(rig.up, 2.5), mul(rig.side, -3))
  const screenOut = norm(add(mul(rig.fwd, -1), mul(rig.up, 0.35)))
  const phoneUp = norm(sub(rig.up, mul(screenOut, dot(rig.up, screenOut))))
  const phoneSide = cross(screenOut, phoneUp)
  scene.box(phone, phoneSide, phoneUp, screenOut, [3.2, 5.6, 0.45], '#0f172a', -30, 'rgba(148,163,184,.5)')
  // the screen's glow on Pip's face
  const [fx, fy] = project(add(rig.headC, mul(rig.hf, 9.5), mul(rig.hup, -2)))
  scene.push(-500, ['ellipse', { cx: fmt(fx), cy: fmt(fy), rx: 6, ry: 4, fill: '#67e8f9', opacity: dark ? 0.25 : 0.15, filter: 'url(#pip-blur)' }])

  // the last few session cards float up and fade, drawn on top of everything
  const nodes = scene.nodes()
  const [px, py] = project(add(phone, mul(phoneUp, 5)))
  for (let k = 0; k < 3; k++) {
    const age = (ms - (n - k) * PHONE_SWIPE_MS - PHONE_SWIPE_MS * 0.45) / (PHONE_SWIPE_MS * 2.4)
    if (age < 0 || age > 1) continue
    const x = px + 14 + Math.sin((n - k) * 1.7) * 3
    const y = py - 2 - age * 22
    const opacity = age < 0.15 ? age / 0.15 : 1 - (age - 0.15) / 0.85
    const isStar = (n - k) % 4 === 3
    nodes.push(['g', { transform: `translate(${fmt(x)} ${fmt(y)})`, opacity: fmt(opacity) }, [
      ['rect', { x: -6.5, y: -4, width: 13, height: 8, rx: 2, fill: dark ? '#1e293b' : '#fff', stroke: isStar ? '#f59e0b' : dark ? '#334155' : '#cbd5e1', 'stroke-width': 0.5 }],
      ['rect', { x: -5, y: -2.4, width: 2.6, height: 2.6, rx: 0.7, fill: '#10b981' }],
      ['rect', { x: -1.6, y: -2.3, width: 6, height: 1, rx: 0.5, fill: dark ? '#64748b' : '#94a3b8' }],
      ['rect', { x: -1.6, y: -0.4, width: 4, height: 1, rx: 0.5, fill: dark ? '#475569' : '#cbd5e1' }],
      ...(isStar ? [['path', { d: 'M4.5 -6.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z', fill: '#f59e0b' }] as SvgNode] : []),
    ]])
  }
  return nodes
}
