import { LOOK_AT, TILT, VIEW } from './camera'
import { PIP_FRAGMENT, PIP_VERTEX } from './pipShader'

// Pip in real-time 3D, matching the clay Pip of CY's generated pictures. No library: one shader (pipShader)
// drawn with plain WebGL. Everything here is in Pip's own units: Pip stands at (0, 0, 0), is about 2 tall,
// +z is where the belly points, and +x is Pip's left flipper (on the right of the screen when Pip faces us).

export type Vec3 = [number, number, number]

// What Pip holds or stands on. The numbers are the shader's uProp.
const PROPS = { none: 0, dumbbell: 1, barbell: 2, page: 3, phone: 4, scale: 5, cup: 6, paper: 7, can: 8, racket: 9, map: 10, gloves: 11, shoe: 12, dumbbells: 13 }
// What's on the floor (uMat)
const MATS = { none: 0, platform: 1, rug: 2, tile: 3 }

export type Pip3dPose = {
  at?: Vec3 // where Pip stands, seen from the middle of the mat
  heading?: number // which way Pip faces, in radians: 0 is towards us, positive turns to the right
  roll?: number // rock sideways
  lean?: number // lean forwards
  bob?: number // lifted off the floor
  squash?: number // 1 is standing, less is crouching
  nod?: number // the head alone, down (or up, below 0)
  turn?: number // the head alone, left and right
  tilt?: number // the head alone, to one side
  leftHand?: Vec3 // where each flipper reaches; the elbow follows
  rightHand?: Vec3
  leftOut?: Vec3 // which way that elbow points
  rightOut?: Vec3
  leftFoot?: Vec3 // lifted, forward, pitch
  rightFoot?: Vec3
  closed?: boolean // eyes
  happy?: boolean
  look?: [number, number]
  blush?: number
  backpack?: boolean
  prop?: keyof typeof PROPS
  lit?: number // 0 to 1: how bright the scale's display is, how far the paper's page has turned, how far the can tips, or how high the shuttlecock is
  mat?: keyof typeof MATS
  view?: number // half the height of the picture; more is seen from further away
  above?: number // how far above Pip we look from, in radians
  night?: boolean // a soft light around the edge, so navy Pip stays clear of a dark page
  floating?: boolean // nothing to stand on (on the climbing wall), so no shadow on a floor
}

export type Pip3d = {
  // Draws one frame into a square canvas, at the canvas's own size. False if the graphics card gave up.
  draw: (target: HTMLCanvasElement, pose: Pip3dPose) => boolean
}

const COLOURS = {
  cNavy: '#363f50',
  cCream: '#fff3e6',
  cGreen: '#4fd862',
  cAmber: '#ffb417',
  cPack: '#ffb218',
  cOrange: '#ff7420',
  cGrey: '#c9c2bd',
  cInk: '#1a1f2b',
  cBlush: '#ffb59d',
  cPaper: '#fffaf2',
  cWood: '#d99a5b',
  cRubber: '#5b6272',
  cRug: '#8fdcb4',
  cTile: '#cfd8e3',
  cSky: '#57b6ea',
}

const ARM = 0.29 // half a flipper, shoulder to elbow

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (a: Vec3): Vec3 => {
  const n = Math.hypot(...a) || 1
  return [a[0] / n, a[1] / n, a[2] / n]
}
// Colours are mixed as light, not as screen values, so the shader gets them without the screen's curve
const linear = (hex: string): Vec3 => {
  const n = parseInt(hex.slice(1), 16)
  const part = (v: number) => (v / 255) ** 2.2
  return [part(n >> 16), part((n >> 8) & 255), part(n & 255)]
}

// Bends a flipper so it reaches from the shoulder to the hand, with the elbow pushed outwards
function bend(shoulder: Vec3, hand: Vec3, out: Vec3): [Vec3, Vec3] {
  const d = add(hand, shoulder, -1)
  const length = Math.min(Math.hypot(...d), ARM * 2)
  const u = unit(d)
  const side = unit(add(out, u, -dot(out, u)))
  const bulge = Math.sqrt(Math.max(0, ARM * ARM - (length * length) / 4))
  return [add(add(shoulder, u, length / 2), side, bulge), add(shoulder, u, length)]
}

// Prepares the shader. Browsers that can compile it in the background do, so the page never freezes.
async function prepare(gl: WebGLRenderingContext): Promise<WebGLProgram | null> {
  const background = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, PIP_VERTEX],
    [gl.FRAGMENT_SHADER, PIP_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  if (background) {
    // a lost context never completes, so stop waiting then
    while (!gl.isContextLost() && !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR)) {
      await new Promise((done) => setTimeout(done, 30))
    }
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null

  gl.useProgram(program)
  // one big triangle that covers the whole picture
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  return program
}

async function start(): Promise<Pip3d | null> {
  const canvas = document.createElement('canvas')
  // preserveDrawingBuffer: the frame is copied onto the page's own canvas right after it's drawn
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, preserveDrawingBuffer: true })
  if (!gl) return null
  let program = await prepare(gl)
  if (!program) return null

  let places: Record<string, WebGLUniformLocation | null> = {}
  const place = (name: string) => (places[name] ??= program && gl.getUniformLocation(program, name))
  const set = (name: string, value: number) => gl.uniform1f(place(name), value)
  const set3 = (name: string, value: Vec3) => gl.uniform3f(place(name), ...value)
  const set4 = (name: string, a: number, b: number, c: number, d: number) => gl.uniform4f(place(name), a, b, c, d)
  const setColours = () => Object.entries(COLOURS).forEach(([name, hex]) => set3(name, linear(hex)))
  setColours()

  // A phone can take the graphics card back while the page is in the background, then return it
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    program = null
  })
  canvas.addEventListener('webglcontextrestored', async () => {
    places = {}
    program = await prepare(gl)
    if (program) setColours()
  })

  function draw(target: HTMLCanvasElement, pose: Pip3dPose) {
    const page = target.getContext('2d')
    if (!gl || !program || gl.isContextLost() || !page) return false
    const size = target.width
    if (canvas.width !== size) {
      canvas.width = size
      canvas.height = size
    }
    gl.viewport(0, 0, size, size)

    // turning Pip is the same as turning the camera and the light the other way
    const heading = pose.heading ?? 0
    const c = Math.cos(heading)
    const s = Math.sin(heading)
    const turned = ([x, y, z]: Vec3): Vec3 => [x * c - z * s, y, x * s + z * c]
    const above = pose.above ?? TILT
    const up = Math.cos(above)
    const down = Math.sin(above)
    set3('uR', turned([1, 0, 0]))
    set3('uU', turned([0, up, -down]))
    set3('uF', turned([0, -down, -up]))
    set3('uL', turned(unit([-0.5, 0.95, 0.75])))
    const view = pose.view ?? VIEW
    set('uView', view)
    set('uLook', LOOK_AT)
    set('uPx', (2 * view) / size)

    set3('uAt', turned(pose.at ?? [0, 0, 0]))
    set('uMat', MATS[pose.mat ?? 'none'])
    set('uLit', pose.lit ?? 0)

    const squash = pose.squash ?? 1
    set4('uBody', pose.roll ?? 0, -(pose.lean ?? 0), pose.bob ?? 0, squash)
    set3('uHead', [-(pose.nod ?? 0), pose.turn ?? 0, pose.tilt ?? 0])
    const shoulder = 0.93 * squash
    const [leftElbow, leftHand] = bend([0.44, shoulder, -0.02], pose.leftHand ?? [0.66, 0.43, 0.14], pose.leftOut ?? [1, 0, -0.2])
    const [rightElbow, rightHand] = bend([-0.44, shoulder, -0.02], pose.rightHand ?? [-0.66, 0.43, 0.14], pose.rightOut ?? [-1, 0, -0.2])
    set3('uEl', leftElbow)
    set3('uHl', leftHand)
    set3('uEr', rightElbow)
    set3('uHr', rightHand)
    const foot = (x: number, [lift, forward, pitch]: Vec3 = [0, 0, 0]) => [x, 0.085 + lift, 0.22 + forward, pitch] as const
    set4('uFl', ...foot(0.235, pose.leftFoot))
    set4('uFr', ...foot(-0.235, pose.rightFoot))
    set4('uEye', pose.closed ? 1 : 0, pose.happy ? 1 : 0, ...(pose.look ?? [0, 0]))
    set('uPack', pose.backpack ? 1 : 0)
    set('uProp', PROPS[pose.prop ?? 'none'])
    set('uBlush', pose.blush ?? 0.6)
    set('uShade', pose.floating ? 0 : pose.night ? 0.45 : 0.25)
    set('uNight', pose.night ? 1 : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    page.clearRect(0, 0, size, size)
    page.drawImage(canvas, 0, 0)
    return true
  }
  return { draw }
}

// One Pip artist for the whole site, started the first time a page asks for it. Null means this browser
// can't draw 3D, and the page keeps its still picture.
let pip: Promise<Pip3d | null> | undefined
export const loadPip3d = () => (pip ??= start().catch(() => null))
