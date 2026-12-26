import type { UpdateWords } from '../types'

// The Chinese words of each entry in ../en/whatsNew.ts, by its date. An entry that's missing here shows
// in English.
export const whatsNew: Record<string, UpdateWords> = {
  '2026-12-23': {
    title: '更多训练方式',
    intro: '新增五种运动，还能一键记录当天。',
    points: [
      { title: '五种新运动', text: '羽毛球、游泳、泰拳、骑行和瑜伽，各有自己的详情。' },
      { title: '添加自己的活动', text: '做了别的运动？取个名字，下次点一下就能选。' },
      { title: '我今天练过了', text: '没时间填写详情？选一下做了什么，也会算进这周的目标。' },
    ],
    button: '记录训练',
  },
}
