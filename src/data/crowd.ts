import type { Passerby } from '../types'
import { CORE_PASSERSBY, SONGS } from './catalog'
import { ensureRoadFromId, ROADS, type Road, type RoadRegion } from './roads'

export const STREET_CROWD_SIZE = 28
const SPRITE_COUNT = 105

interface CrowdSeed {
  name: string
  note: string
  greeting: string
}

const STREET_SEEDS: Record<string, CrowdSeed[]> = {
  'tokyo-shimokita': [
    { name: 'Hana', note: '下北泽的坡道适合把副歌再听一遍。', greeting: '嗨，这首有点亮，听听看？' },
    { name: 'Ken', note: '唱片行塑料袋还在晃。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Yuki', note: '电车门关上之前刚好进到这段。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Mei', note: '巷口的灯把鼓点切得很碎。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Sato', note: '耳机线绕过围巾，刚好走到桥下。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Riku', note: '周末市集散了，这首还没散。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Nao', note: '咖啡凉了，歌还热着。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Emi', note: '橱窗反光里只剩这一句。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Haru', note: '春天的风把前奏吹长了。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Aki', note: '夜巴士靠站时刚好到副歌。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Momo', note: '想把这首留给下一个路口。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Jun', note: '鞋底还带着唱片行的灰。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Saki', note: '便利店门铃响完，这首才开始。', greeting: '嗨，这首有点甜，听听看？' },
    { name: 'Toma', note: '坡顶风大，音量要再抬一点。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Rin', note: '写给还没拆开的那盘磁带。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Yuto', note: '夜色把吉他洗得很薄。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Hina', note: '站台灯一灭，这首就清楚了。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Kaito', note: '从旧货架最底层抽出来的。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Noa', note: '走路比节拍慢半拍刚好。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Asa', note: '清晨第一班车配这首。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Io', note: '坡道尽头刚好听到尾奏。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Nico', note: '夜风把前奏吹得很薄。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Umi', note: '想把这首留给下一个路口。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Ryoji', note: '走路比节拍慢半拍刚好。', greeting: 'Hi! 这首你听过吗？' },
  ],
  'berlin-kreuzberg': [
    { name: 'Lena', note: '夜班电车把低频送得很远。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Otto', note: '桥洞回声刚好接上这段贝斯。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Freya', note: '雨停之后，鼓机还在响。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Klaus', note: '俱乐部散场，耳机才真正开始。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Anja', note: '窗缝漏进来的风配这段刚好。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Felix', note: '自行车灯扫过墙，歌没停。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Nina', note: '像从隔壁房间慢慢渗过来。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Max', note: '末班车晚点，正好听完。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Greta', note: '街灯把合成器照得很冷。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Piet', note: '口袋里还装着今晚的票根。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Elise', note: '运河边适合把音量开小。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Jonte', note: '夜色比鼓点更先到。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Ida', note: '这首像没关严的门。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Lars', note: '鞋跟敲在石板上，刚好合拍。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Thea', note: '留给还没回家的人。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Emil', note: '录音室灯还亮着。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Rosa', note: '夜风把人声吹得很近。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Jan', note: '过马路时副歌刚好进来。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Lotte', note: '这首适合一个人走完这条街。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Ben', note: '天亮前最后一遍循环。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Mila', note: '运河边适合把音量开小。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Oskar', note: '末班车晚点，正好听完。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Lea', note: '夜色比鼓点更先到。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Finn', note: '这首适合一个人走完这条街。', greeting: 'Hi! 这首你听过吗？' },
  ],
  'shanghai-julu': [
    { name: '阿宁', note: '梧桐叶落在耳机线上。', greeting: '嗨，这首你或许会懂。' },
    { name: '小舟', note: '便利店灯还亮着，歌没停。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿树', note: '巨鹿路的风把鼓点滤慢了。', greeting: '你好，这首陪我走过一段路。' },
    { name: '南南', note: '写给一个不太会说话的夜晚。', greeting: '嗨，这首你或许会懂。' },
    { name: '阿秋', note: '有些歌要站在巷口听。', greeting: 'Hi! 这首你听过吗？' },
    { name: '小顾', note: '出租车刚开走，这首才进来。', greeting: '你好，这首很轻，要听吗？' },
    { name: '阿夏', note: '城市灯一亮，我就想放这首。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: '阿冬', note: '围巾还带着夜里的潮气。', greeting: 'Hi! 这首你听过吗？' },
    { name: '小棠', note: '橱窗反光里只剩这一句。', greeting: '你好，这首有点晚，要听吗？' },
    { name: '阿年', note: '走路比副歌慢半拍刚好。', greeting: '嗨，这首有点甜，听听看？' },
    { name: '阿白', note: '唱片店打烊前常放这张。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿青', note: '雨停之后，街还是湿的。', greeting: '你好，这首陪我走过一段路。' },
    { name: '阿石', note: '从旧货架最底层抽出来的。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿月', note: '夜里两点，房间只剩这句。', greeting: '你好，这首有点晚，要听吗？' },
    { name: '阿川', note: '过马路时刚好到副歌。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿茶', note: '咖啡凉了，歌还热着。', greeting: '嗨，这首你或许会懂。' },
    { name: '阿桥', note: '桥下风大，音量要再抬一点。', greeting: '你好，这首很轻，要听吗？' },
    { name: '阿灯', note: '站台灯一灭，这首就清楚了。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿巷', note: '巷子深处适合把音量开小。', greeting: '你好，这首陪我走过一段路。' },
    { name: '阿雨', note: '耳机没摘，人已经走到路口。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿南', note: '梧桐叶落在耳机线上。', greeting: '嗨，这首你或许会懂。' },
    { name: '小北', note: '便利店灯还亮着，歌没停。', greeting: 'Hi! 这首你听过吗？' },
    { name: '阿迟', note: '走路比副歌慢半拍刚好。', greeting: '你好，这首陪我走过一段路。' },
    { name: '阿昼', note: '有些歌要站在巷口听。', greeting: 'Hi! 这首你听过吗？' },
  ],
  'london-soho': [
    { name: 'Ivy', note: 'Soho 的雨把吉他洗得很干净。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Theo', note: '从旧货唱片堆里翻出来的。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Clara', note: '夜班巴士上循环这一首。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Noah', note: '唱片店打烊前常放这张。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Ruby', note: '霓虹把人声照得很暖。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Ellis', note: '过马路时副歌刚好进来。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Paige', note: '这首适合一个人走完这条街。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Arthur', note: '口袋里还装着今晚的票根。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Holly', note: '橱窗反光里只剩这一句。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Nell', note: '末班车晚点，正好听完。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Eliza', note: '雨停之后，鼓还在响。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Miles', note: '鞋底还带着唱片行的灰。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Flora', note: '窗缝漏进来的风配这段刚好。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Oscar', note: '夜色把吉他洗得很薄。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Daisy', note: '想把这首留给下一个路口。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Rupert', note: '走路比节拍慢半拍刚好。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Ada', note: '站台灯一灭，这首就清楚了。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Louis', note: '从旧货架最底层抽出来的。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Pearl', note: '咖啡凉了，歌还热着。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Quinn', note: '天亮前最后一遍循环。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Wren', note: 'Soho 的雨把吉他洗得很干净。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Hugh', note: '从旧货唱片堆里翻出来的。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Bess', note: '夜班巴士上循环这一首。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Colin', note: '唱片店打烊前常放这张。', greeting: 'Hi! 这首你听过吗？' },
  ],
  'nyc-williamsburg': [
    { name: 'Nova', note: '阁楼窗开一条缝，刚好漏出这段。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Ash', note: '桥下风大，鼓点要更硬一点。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Eden', note: '实验现场散场后还在哼。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Blair', note: '适合一个人坐在窗边。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Lane', note: '河风把合成器吹得很薄。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Drew', note: '夜班车把低频送得很远。', greeting: '嗨，要不要听一段城市夜色？' },
    { name: 'Sage', note: '这首像没关严的门。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Avery', note: '鞋跟敲在铁梯上，刚好合拍。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Rowan', note: '留给还没回家的人。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Casey', note: '录音室灯还亮着。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Jamie', note: '过马路时副歌刚好进来。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Reese', note: '这首适合一个人走完这条街。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Parker', note: '口袋里还装着今晚的票根。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Morgan', note: '橱窗反光里只剩这一句。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Hayden', note: '末班车晚点，正好听完。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Finley', note: '雨停之后，鼓机还在响。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Harper', note: '夜色比鼓点更先到。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Sky', note: '窗缝漏进来的风配这段刚好。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Marlow', note: '天亮前最后一遍循环。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Indigo', note: '走路比节拍慢半拍刚好。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Pax', note: '阁楼窗开一条缝，刚好漏出这段。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Vesper', note: '桥下风大，鼓点要更硬一点。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Shiloh', note: '实验现场散场后还在哼。', greeting: '嗨，这首你或许会懂。' },
    { name: 'True', note: '适合一个人坐在窗边。', greeting: 'Hi! 这首你听过吗？' },
  ],
  'kyoto-kiyamachi': [
    { name: 'Yui', note: '木屋町的河风把钢琴吹远了。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Aya', note: '耳机里的爵士，刚好够走路。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Sho', note: '夜路适合慢一点的鼓点。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Mio', note: '旅行时循环过很多次。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Ryo', note: '石板路把脚步放得很轻。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Kiku', note: '灯笼灭了一半，歌还亮着。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Taro', note: '桥下风把人声送得很近。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Yuzu', note: '这首适合慢慢走完这条河。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Hinata', note: '店帘落下之后才开始听。', greeting: '嗨，这首你或许会懂。' },
    { name: 'Kaede', note: '枫叶还没红，歌先到了。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Itsuki', note: '走路比节拍慢半拍刚好。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Amane', note: '夜里的河把钢琴洗得很薄。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Koharu', note: '想把这首留给下一个路口。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Minato', note: '站台灯一灭，这首就清楚了。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Suzu', note: '咖啡凉了，歌还热着。', greeting: '你好，这首有点晚，要听吗？' },
    { name: 'Akari', note: '从旧货架最底层抽出来的。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Fuyu', note: '冬夜适合把音量开小。', greeting: '你好，这首陪我走过一段路。' },
    { name: 'Natsuki', note: '河风把鼓点滤慢了。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Haruka', note: '有些歌要站在桥上听。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Souta', note: '天亮前最后一遍循环。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Hanako', note: '木屋町的河风把钢琴吹远了。', greeting: '你好，这首很轻，要听吗？' },
    { name: 'Renji', note: '耳机里的爵士，刚好够走路。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Meiko', note: '夜路适合慢一点的鼓点。', greeting: 'Hi! 这首你听过吗？' },
    { name: 'Kanata', note: '旅行时循环过很多次。', greeting: '你好，这首陪我走过一段路。' },
  ],
}

const REGION_NAMES: Record<RoadRegion, string[]> = {
  asia: ['Aki', 'Mina', 'Jun', 'Sora', 'Hana', 'Rin', '阿南', '小夏', '阿禾', '予安', 'Haru', 'Nao', 'Kai', 'Yui', 'Ren', 'Mio', '阿树', '小舟', 'Ken', 'Aya', 'Sho', 'Emi', 'Toma', 'Noa', 'Linh', 'Minh', 'Ananya', 'Priya'],
  europe: ['Lena', 'Otto', 'Ivy', 'Theo', 'Clara', 'Noah', 'Camille', 'Luc', 'Mila', 'Jonas', 'Elise', 'Felix', 'Nina', 'Max', 'Ruby', 'Ellis', 'Sofia', 'Mateo', 'Ines', 'Piet', 'Greta', 'Lars', 'Freya', 'Emil', 'Nora', 'Hugo', 'Ada', 'Louis'],
  americas: ['Nova', 'Ash', 'Eden', 'Lane', 'Drew', 'Sage', 'Rio', 'Luz', 'Mateo', 'Camila', 'Diego', 'Valen', 'Quinn', 'Harper', 'Sky', 'Blair', 'Jules', 'Kai', 'Remy', 'Sol', 'Nico', 'Paz', 'Leo', 'Mar', 'Ivy', 'Cruz', 'Ana', 'Thiago'],
  afroceania: ['Amira', 'Zayn', 'Nia', 'Kofi', 'Ayo', 'Lebo', 'Thabo', 'Sef', 'Mia', 'Jett', 'Kai', 'Noa', 'Asha', 'Omar', 'Layla', 'Tariq', 'Zola', 'Imani', 'Soren', 'Elle', 'Marlow', 'Indie', 'Rafi', 'Nuru', 'Samir', 'Lina', 'Bodhi', 'Kiri'],
}

const STREET_NOTES: Record<string, string[]> = {
  'osaka-amerikamura': ['美国村的招牌把副歌照得很亮。', '古着店门口刚好接到这段贝斯。'],
  'beijing-gulou': ['鼓楼的风把民谣吹得很直。', '胡同口适合把音量开小。'],
  'chengdu-yulin': ['玉林路的酒馆灯还没灭。', '这首适合慢慢走完一条巷。'],
  'shenzhen-oct': ['华侨城的夜色配这段电子刚好。', '新城的灯把合成器照得很干净。'],
  'hongkong-central': ['中环的电车铃刚好卡在副歌。', '海风把粤语尾音送得很远。'],
  'taipei-shida': ['师大路的夜市散了，歌还热着。', '巷口适合把这首再听一遍。'],
  'seoul-hongdae': ['弘大的街声把鼓点抬高了一格。', '夜店散场后这首才真正开始。'],
  'singapore-haji': ['哈芝巷的墙绘把节奏染亮了。', '热带夜风把人声吹得很近。'],
  'bangkok-thonglor': ['通罗的车灯把低频送得很远。', '夜市收摊时刚好到尾奏。'],
  'mumbai-bandra': ['班德拉的海风把鼓点滤慢了。', '海链桥的灯刚好配这段。'],
  'istanbul-beyoglu': ['电车拐进贝伊奥卢时副歌进来。', '坡道上的风把人声送得很近。'],
  'paris-marais': ['玛黑区的石板路把脚步放轻了。', '橱窗反光里只剩这一句法语。'],
  'amsterdam-jordaan': ['运河边适合把音量开小。', '自行车铃响完，这首才开始。'],
  'barcelona-born': ['El Born 的广场把吉他洗得很干净。', '巷口的灯把鼓点切得很碎。'],
  'stockholm-sodermalm': ['岛上的风把合成器吹得很薄。', '北欧的夜把人声托得很稳。'],
  'reykjavik-laugavegur': ['Laugavegur 的霓虹配这段刚好。', '冷风把前奏吹得很长。'],
  'cairo-zamalek': ['尼罗河的夜风把爵士送远了。', '岛上的收音机还在响。'],
  'lagos-victoria': ['泻湖边的鼓点咬得很准。', 'Victoria Island 的夜适合这首。'],
  'capetown-long': ['Long Street 的风把贝斯吹硬了。', '港口的灯把尾奏照得很慢。'],
  'la-silverlake': ['Silver Lake 的坡道适合把副歌再听一遍。', '峡谷风把吉他洗得很薄。'],
  'chicago-wicker': ['Wicker Park 的巷子适合这段 house。', '高架车过去时刚好到副歌。'],
  'mexicocity-roma': ['Roma Norte 的院子把节奏捂热了。', '街角咖啡凉了，歌还热着。'],
  'saopaulo-madalena': ['Vila Madalena 的墙把 samba 弹回来。', '坡道尽头刚好听到尾奏。'],
  'buenosaires-palermo': ['Palermo 的夜咖啡馆配探戈刚好。', '人行道把脚步放得很轻。'],
  'sydney-newtown': ['Newtown 的 King Street 适合这首。', '夜风把冲浪吉他吹得很亮。'],
  'melbourne-fitzroy': ['Fitzroy 的巷弄把人声托住了。', '电车铃响完，这首才开始。'],
}

const LIVE_NOTES = [
  '这条坐标上的风把前奏吹长了。',
  '路过这里的人把音量开得很小。',
  '当地时间刚好配这段尾奏。',
  '想把这首留给下一个路口。',
]

const GREETINGS = [
  'Hi! 这首你听过吗？',
  '你好，这首很轻，要听吗？',
  '嗨，这首你或许会懂。',
  '你好，这首陪我走过一段路。',
  '嗨，要不要听一段城市夜色？',
]

function hashRoad(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function generatedSeeds(road: Road): CrowdSeed[] {
  const names = REGION_NAMES[road.region]
  const notes = STREET_NOTES[road.id] ?? (road.kind === 'live' ? LIVE_NOTES : [`${road.street} 适合把这首再听一遍。`, `${road.city} 的夜色把鼓点洗得很薄。`])
  const seed = hashRoad(road.id)
  const next: CrowdSeed[] = []
  const used = new Set<string>()
  for (let i = 0; i < STREET_CROWD_SIZE; i += 1) {
    let name = names[(seed + i * 5) % names.length]
    if (used.has(name)) name = `${name}${i + 1}`
    used.add(name)
    next.push({
      name,
      note: notes[i % notes.length],
      greeting: GREETINGS[(seed + i) % GREETINGS.length],
    })
  }
  return next
}

function seedsFor(road: Road) {
  return STREET_SEEDS[road.id] ?? generatedSeeds(road)
}

function slugName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '')
}

function nextSprite(used: Set<number>, cursor: { value: number }) {
  for (let step = 0; step < SPRITE_COUNT; step += 1) {
    const sprite = (cursor.value + step) % SPRITE_COUNT
    if (!used.has(sprite)) {
      used.add(sprite)
      cursor.value = (sprite + 7) % SPRITE_COUNT
      return sprite
    }
  }
  const fallback = cursor.value % SPRITE_COUNT
  cursor.value = (cursor.value + 11) % SPRITE_COUNT
  return fallback
}

function fillRoadCrowd(people: Passerby[], road: Road) {
  const onRoad = people.filter((person) => person.roadId === road.id)
  if (onRoad.length >= STREET_CROWD_SIZE) return
  const usedSprites = new Set(onRoad.map((person) => person.sprite))
  const usedSongs = new Set(onRoad.map((person) => person.songId))
  const usedNames = new Set(onRoad.map((person) => person.name))
  const spriteCursor = { value: (road.id.length * 13) % SPRITE_COUNT }
  const seeds = seedsFor(road)
  let extraIndex = 0
  while (onRoad.length < STREET_CROWD_SIZE && extraIndex < Math.max(seeds.length, STREET_CROWD_SIZE * 2)) {
    const seed = seeds[extraIndex % Math.max(1, seeds.length)] ?? {
      name: `路过${extraIndex + 1}`,
      note: `${road.street} 适合把这首再听一遍。`,
      greeting: 'Hi! 这首你听过吗？',
    }
    extraIndex += 1
    const uniqueName = usedNames.has(seed.name) ? `${seed.name}${extraIndex}` : seed.name
    if (usedNames.has(uniqueName)) continue
    const named = { ...seed, name: uniqueName }
    const song = SONGS.find((item) => !usedSongs.has(item.id)) ?? SONGS[extraIndex % SONGS.length]
    const person: Passerby = {
      id: `p-${road.id}-${slugName(named.name) || extraIndex}`,
      name: named.name,
      note: named.note,
      greeting: named.greeting,
      sprite: nextSprite(usedSprites, spriteCursor),
      songId: song.id,
      hang: 14 + ((extraIndex * 7 + road.street.length) % 36),
      la: 1 + ((extraIndex * 3 + road.city.length) % 8),
      roadId: road.id,
    }
    usedSongs.add(song.id)
    usedNames.add(person.name)
    people.push(person)
    onRoad.push(person)
  }
}

function buildCrowd(): Passerby[] {
  const people: Passerby[] = CORE_PASSERSBY.map((person) => ({ ...person }))
  for (const road of ROADS) fillRoadCrowd(people, road)
  return people
}

export const PASSERSBY: Passerby[] = buildCrowd()

export function ensureCrowdForRoad(road: Road) {
  fillRoadCrowd(PASSERSBY, road)
  return PASSERSBY.filter((person) => person.roadId === road.id)
}

export function restoreCrowdForRoadId(id: string | null | undefined) {
  const road = ensureRoadFromId(id)
  if (road) ensureCrowdForRoad(road)
  return road
}

export function passerbyById(id: string) {
  return PASSERSBY.find((person) => person.id === id) ?? null
}
