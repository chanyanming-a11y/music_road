import type { BottleNote, RatingReason } from '../types'
import { SONGS } from './catalog'
import { PASSERSBY } from './crowd'
import { roadOf } from './roads'

const RECOMMEND_NOTES: Record<string, string> = {
  't-1546062805': '副歌一进来，错过的人就站在巷口了。',
  't-1608122095': '鼓和人声都慢半拍，适合把步子放下来。',
  't-997914096': '像从很远的房间飘过来，音量不用开大。',
  't-391725492': '阳光从旧窗进来，这首刚好把房间照亮。',
  't-1169246072': '贝斯走得很稳，城市的热气被按住了。',
  't-818133904': '旅行不是去哪，是这首陪你把路走完。',
  't-1217977755': '夜里两点，房间只剩这一句还能站住。',
  't-617154362': '合成器一亮，夜班电车就有了方向。',
  't-1443346107': '山还在那里，人已经把遗憾唱完了。',
  't-1881381528': '空气里有一点甜，脚步会自己慢下来。',
  't-965771855': '红豆还在，人已经把想念唱得很轻。',
  't-202272624': '梦还没醒，吉他已经把清晨铺开。',
  't-1146195714': '粉和白叠在一起，像没说完的夏天。',
  't-1505498792': '死ぬのがいいわ，但这首歌让人想再走一段。',
  't-1450778317': '鼓点很冲，适合把肩上的夜色抖掉。',
  't-1445055008': '初恋不是故事，是这首把心跳放慢。',
  't-108232756': '碎拍很密，像雨点敲在铁皮屋顶。',
  't-1579903651': '特别的人不用点名，前奏已经说明白。',
  't-1299241645': '贝斯一进来，脚步就跟着慢了。',
  't-1486281115': '给还在恋爱的人，也给刚走散的人。',
  't-6789834619': '卧室灯没关，这首把心事翻了一面。',
  't-1719975688': '教我怎么靠近，却不把话说满。',
  't-1625058461': '不知道为什么，就是想再听一遍。',
  't-1721843001': '武士走过町，鼓点把夜路敲亮。',
  't-1078923526': '羽毛落得很轻，爵士却把人托住。',
  't-1361503704': '爱是第六感，这首把没说出口的补上。',
  't-1078914488': '第三段还在，人已经走到河对岸。',
  't-1538548895': '石家庄的风很硬，这首把日子唱穿了。',
  't-1109715168': '怪鱼游过彩虹，耳机里全是水声。',
  't-604770244': '走得再稳，也藏不住夜里的心跳。',
  't-1207820258': '红得很暗，适合一个人把音量开小。',
  't-1753222327': '夏天傍晚，车窗摇下一半刚好。',
  't-1440838060': '让它发生，鼓点会自己找到出口。',
  't-1441164589': '太阳出来的时候，这首比闹钟更轻。',
  't-1470175677': '星期天慢慢滚，什么都不用赶。',
  't-1767296451': '云烟成雨，耳机里只剩这一句湿的。',
  't-1327772747': '像一部没拍完的电影，配乐先到了。',
  't-1440471037': '浪不大，刚好把傍晚推到岸边。',
  't-1461046348': '小情歌不吵，刚好够两个人走路。',
  't-6804929510': '董小姐还在桥北，风把名字吹远了。',
  't-1541673399': '塑料爱很亮，城市灯一开就想放这首。',
  't-1676736010': '山海都在，人却只想把这首听完。',
  't-1829622911': '水母漂着，鼓点却把南方的热按住。',
  't-1416149931': '爱很简单，难的是把这首听完还不回头。',
  't-1808449224': '南山南，北秋悲，这首适合一个人走完。',
}

const HANG_NOTES = [
  '鼓点咬得很准，走路都想跟着抬脚。',
  '人声贴得很近，像有人在耳边把夜色说完。',
  '贝斯一沉下去，整条街都安静了。',
  '副歌抬起来的时候，我把音量又拧了一格。',
  '这段 groove 太稳，站在路口都不想走。',
  '吉他洗得很干净，雨停之后刚好。',
  '合成器冷，心跳却被它捂热了。',
  '尾奏收得很慢，我舍不得把耳机摘掉。',
]

const LA_NOTES = [
  '鼓拖了一点，走到一半就想切歌。',
  '人声太满，巷子里听着有点闷。',
  '前奏铺太长，副歌来的时候劲已经散了。',
  '低频糊成一团，桥洞里听着更沉。',
  '节奏没咬住脚步，越听越想加快。',
  '情绪推得太满，夜里听着有点累。',
]

const FALLBACK_RECOMMEND = '这首适合把音量开小，留给下一个路口。'

function hashId(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function pick<T>(list: T[], seed: number) {
  return list[seed % list.length]
}

function clockAt(seed: number) {
  const hour = 10 + (seed % 13)
  const minute = (seed * 7) % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function streetOf(roadId: string) {
  return roadOf(roadId)?.street ?? '这条街'
}

function note(
  id: string,
  type: BottleNote['type'],
  author: string,
  street: string,
  localTime: string,
  text: string,
): BottleNote {
  return { id, type, author, street, localTime, text, sketchDataUrl: null }
}

function firstCarrier(songId: string) {
  return PASSERSBY.find((person) => person.songId === songId) ?? null
}

function otherListeners(songId: string, excludeId: string | undefined) {
  return PASSERSBY.filter((person) => person.id !== excludeId && person.songId !== songId)
}

export function seedBottleNotes(): Record<string, BottleNote[]> {
  const next: Record<string, BottleNote[]> = {}
  for (const song of SONGS) {
    const seed = hashId(song.id)
    const carrier = firstCarrier(song.id)
    const street = carrier ? streetOf(carrier.roadId) : '这条街'
    const chain: BottleNote[] = [
      note(
        `${song.id}-rec`,
        'recommend',
        carrier?.name ?? '路过的人',
        street,
        clockAt(seed),
        RECOMMEND_NOTES[song.id] ?? carrier?.note ?? FALLBACK_RECOMMEND,
      ),
    ]
    const extras = 1 + (seed % 2)
    const listeners = otherListeners(song.id, carrier?.id)
    for (let i = 0; i < extras; i += 1) {
      const listener = listeners[(seed + i * 11) % Math.max(1, listeners.length)]
      if (!listener) continue
      const hang = ((seed >> (i + 2)) & 1) === 0
      chain.push(
        note(
          `${song.id}-p${i + 1}`,
          hang ? 'hang' : 'la',
          listener.name,
          streetOf(listener.roadId),
          clockAt(seed + i * 19 + 5),
          hang ? pick(HANG_NOTES, seed + i * 3) : pick(LA_NOTES, seed + i * 5),
        ),
      )
    }
    next[song.id] = chain
  }
  for (const [songId, reason] of Object.entries(SEED_RATING_REASONS)) {
    const chain = next[songId] ?? []
    const verdict = songId === 't-1207820258' || songId === 't-108232756' ? 'la' : 'hang'
    next[songId] = [
      ...chain,
      note(`${songId}-me`, verdict, '我', reason.street, reason.localTime, reason.text),
    ]
  }
  return next
}

export const SEED_RATING_REASONS: Record<string, RatingReason> = {
  't-965771855': { text: '红豆还温着，我想把这句再留一夜。', sketch: null, street: '下北泽', localTime: '21:15' },
  't-1441164589': { text: '太阳出来得刚好，这首比闹钟更轻。', sketch: null, street: 'Soho', localTime: '08:42' },
  't-1416149931': { text: '爱很简单，难的是听完还不想回头。', sketch: null, street: '巨鹿路', localTime: '19:06' },
  't-1207820258': { text: '红得太暗，鼓也拖着，夜里听着发闷。', sketch: null, street: 'Kreuzberg', localTime: '16:04' },
  't-108232756': { text: '碎拍太密，走到一半就想把耳机摘了。', sketch: null, street: 'Williamsburg', localTime: '23:18' },
}

export const SEED_BOTTLE_NOTES = seedBottleNotes()

export function bottleTypeLabel(type: BottleNote['type']) {
  if (type === 'recommend') return '推荐'
  return type === 'hang' ? '夯' : '拉'
}
