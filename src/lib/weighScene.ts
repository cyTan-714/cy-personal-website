import type { CSSProperties } from 'react'

// Where everything goes on the painted weigh-in picture (Part 147), in the picture's own pixels: left, top, width,
// height. The page draws the picture as wide as the scene and works out --p, one picture pixel, from that.
export type Box = readonly [left: number, top: number, width: number, height: number]

export const WEIGH_SCENES = {
  // Phones and tablets: the scale, the goal and the chart under each other
  phone: {
    picture: 'weigh-phone',
    size: [862, 1825],
    scale: 1,
    title: [181, 150, 498, 124],
    day: [293, 425, 452, 54],
    down: [262, 516, 90, 88],
    number: [352, 505, 318, 110],
    up: [670, 516, 92, 88],
    slider: [278, 610, 468, 142],
    save: [271, 786, 487, 90],
    note: [250, 938, 530, 0],
    goal: [64, 1066, 404, 112],
    chartTitle: [100, 1296, 690, 66],
    chart: [152, 1390, 617, 215],
    pip: [-56, 636, 362, 362],
  },
  // Computers: the scale on the left, the goal and the chart on the right. Its picture goes on to both sides
  // (weigh-wide in index.css), and these are counted from where the scene starts.
  wide: {
    picture: 'weigh-wide',
    size: [1586, 992],
    scale: 0.77, // how big the words are on this picture, next to the phone's
    title: [233, 178, 391, 94],
    day: [322, 403, 352, 44],
    down: [302, 474, 70, 68],
    number: [372, 465, 244, 86],
    up: [616, 474, 71, 68],
    slider: [315, 554, 360, 110],
    save: [309, 690, 375, 70],
    note: [285, 836, 420, 0],
    goal: [856, 232, 352, 96],
    chartTitle: [870, 446, 590, 56],
    chart: [922, 522, 545, 178],
    pip: [30, 594, 285, 285],
  },
} as const satisfies Record<string, { picture: string; size: readonly [number, number]; scale: number } & Record<string, unknown>>

export type WeighScene = (typeof WEIGH_SCENES)[keyof typeof WEIGH_SCENES]

// The size the scene gives its picture's pixels (--p) and its words (--u) comes from these
export function sceneStyle({ size, scale }: WeighScene) {
  return { '--w': size[0], '--ratio': `${size[0]} / ${size[1]}`, '--scale': scale } as CSSProperties
}

// The style that puts something in its box. A box without a height is as tall as its words.
export function place([left, top, width, height]: Box): CSSProperties {
  const px = (value: number) => `calc(var(--p) * ${value})`
  return { left: px(left), top: px(top), width: px(width), ...(height > 0 && { height: px(height) }) }
}

export const weighPicture = ({ picture }: WeighScene, dark: boolean) => `/images/island/v1/${dark ? 'night' : 'day'}/${picture}.webp`
