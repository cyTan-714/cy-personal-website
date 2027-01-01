import type { UpdateWords } from '../types'

// The Chinese words of each entry in ../en/whatsNew.ts, by its date. An entry that's missing here shows
// in English.
export const whatsNew: Record<string, UpdateWords> = {
  '2027-01-01': {
    title: '走进健身房',
    intro: '岛上的健身房现在可以进去了。',
    points: [
      { title: '进去看看', text: '点一下岛上的健身房。最近分享的训练写在板子上，较早的变成墙上的杠铃片。' },
      { title: '布置自己的健身房', text: '在自己的健身房里点“布置这个房间”，选墙的颜色和要放的东西。还没有健身房？去“布置你的小岛”加一个。' },
      { title: '到处点一点', text: '打开收音机，推一推沙袋，或者看看画架上的留言。' },
    ],
    button: '去岛上看看',
  },
  '2026-12-30': {
    title: '认识你的邻居',
    intro: '社区现在是一片满是小岛的海湾。',
    points: [
      { title: '去邻居的岛上看看', text: '点一座小岛，看看那位成员分享的训练，顺便点个赞。' },
      { title: '建造自己的小岛', text: '选一间房子，再选周围放什么。还没动手之前，它会按你分享的运动自动布置。' },
      { title: '留言', text: '能看到某次训练的成员现在可以在上面留言。不想收到留言，可以在设置的“分享”里关闭。' },
    ],
    button: '去海湾看看',
  },
  '2026-12-28': {
    title: '来看看你的小岛',
    intro: '首页现在是一座会随着训练变大的小岛。',
    points: [
      { title: '五个会变大的地方', text: '健身、攀爬、游泳和跑步各有自己的地方，每次训练也都会让 Pip 的家变大。' },
      { title: '等你发现的隐藏地方', text: '试试新的运动，或者坚持回来训练，也许就会出现一个。' },
      { title: '过去的训练也算', text: '你之前记录的训练已经帮你建好了一部分，而且什么都不会变小。' },
    ],
    button: '看看你的小岛',
  },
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
