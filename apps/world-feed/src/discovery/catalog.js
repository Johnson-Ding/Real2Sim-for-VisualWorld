import worlds from "../routes.json";
import { imageUrl } from "../data";

// IDs correspond to the two 3x3 original poster sheets, in reading order.
export const stops = [
  [
    "天目里",
    "从古墩路站附近开始，先看庭院的开口，再绕到檐下看池面倒影。想喝咖啡就把休息安排在这里。",
    "OōEli 古墩路 建筑 艺术 咖啡",
  ],
  [
    "中国湿地博物馆",
    "从古墩路站乘地铁 3 号线往西一站到东岳，循湿地博物馆标识走。先看湿地的水系和植物，闭馆便跳过室内。",
    "东岳 博物馆 雨天 亲子",
  ],
  [
    "西溪湿地",
    "以西溪天堂一带为起点，只挑一条开放的临水步道，留一半时间原路折返。这里不安排乘船或跨园穿行。",
    "西溪天堂 芦苇 自然 观鸟",
  ],
  [
    "断桥",
    "从北山街一端上桥，先在桥头看里外两片水面。桥上人多时把拍摄点移到堤边，留出通行空间。",
    "断桥残雪 北山街",
  ],
  [
    "白堤",
    "沿堤向西，留意两侧水面的颜色。经锦带桥时回头看断桥方向，把柳枝放在画面上方。",
    "锦带桥 桃花 柳树",
  ],
  [
    "平湖秋月",
    "到白堤西端接孤山，在临湖平台找开阔视野。还有时间再沿孤山路向西散步，折返不必绕湖。",
    "孤山 孤山路 湖景",
  ],
  [
    "博罗市场",
    "从伦敦桥车站往市场走，先穿一遍摊位，再挑一样小食。把市场当起点，休息后往教堂方向走。",
    "Borough Market 波罗市场 伦敦桥 美食 市集 咖啡",
  ],
  [
    "南华克大教堂",
    "从市场往河边走到教堂。找一处能把市场铁架和石塔收入视野的地方，室内如有活动就留在外面。",
    "Southwark Cathedral 萨瑟克 座堂",
  ],
  [
    "金鹿号",
    "朝 St Mary Overie Dock 走，先找桅杆，再从码头边看复原船的船身。沿岸接 Bankside，遇围挡依现场绕行。",
    "Golden Hinde 金雌鹿号 帆船",
  ],
  [
    "莎士比亚环球剧场",
    "沿泰晤士河南岸往西找圆形木构剧场。沿外墙走一小段，看看白墙和深色梁柱是怎样分格的。",
    "Shakespeare Globe 环球剧院",
  ],
  [
    "泰特现代美术馆",
    "继续向西到长砖墙与高烟囱。想进馆就只选一组展厅，回到河边再找步行桥。",
    "Tate Modern 艺术 看展 雨天",
  ],
  [
    "千禧桥",
    "从美术馆回到南端桥头，朝北看圣保罗大教堂的穹顶。用桥栏引向远处，走到桥中再决定是否过河。",
    "Millennium Bridge 圣保罗",
  ],
  [
    "卢浮宫",
    "从拿破仑庭院的玻璃金字塔附近起步，沿边缘看新旧材质的交界。半日路线只看外观，入馆另留时间。",
    "Louvre 金字塔 拍照",
  ],
  [
    "杜乐丽花园",
    "向西经卡鲁塞尔花园接入主轴，先走树荫下的侧道，再回到水池边。把最长的一次休息留给这里。",
    "Tuileries 杜伊勒里花园 杜乐里 绿椅 公园",
  ],
  [
    "协和广场",
    "沿花园主轴走到西端，以方尖碑作方向参照。在花园一侧回望来路，若交通繁忙便在这里收尾。",
    "Concorde 方尖碑",
  ],
  [
    "雷门",
    "从浅草站往雷门走。在门侧看大灯笼和两侧塑像，避开门洞正中。穿门后沿参道向北。",
    "Kaminarimon 大灯笼",
  ],
  [
    "仲见世商店街",
    "沿约 250 米的参道慢逛，先挑一侧看小店。选好点心后依照店铺提示用餐，再往宝藏门走。",
    "仲見世 仲见世通 Nakamise 美食 购物",
  ],
  [
    "浅草寺",
    "穿过宝藏门往本堂，在参道一侧看五重塔与屋檐的层次。参拜和拍摄以现场指示为准，回程可选平行街道。",
    "Sensoji 宝藏门 五重塔 寺庙",
  ],
].map(([name, body, keywords], id) => ({ id, name, body, keywords }));
export const photo = (id) => imageUrl("note" + id);
const sets = [
  ["lake", "杭州 · 西湖", 3],
  ["bankside", "伦敦 · 南岸", 9],
  ["paris", "巴黎 · 右岸", 12],
  ["asakusa", "东京 · 浅草", 15],
];
export const feed = [
  ...worlds,
  ...sets.map(([id, name, base]) => ({
    id,
    name,
    illustrated: true,
    tracks: stops
      .slice(base, base + 3)
      .map((s) => ({ steps: [{ label: s.name }], poster: s.id })),
  })),
];
export function locate(id) {
  if (id === 0 || id === 6) return [id === 0 ? 0 : 1, 0];
  const index = sets.findIndex(([, , base]) => id >= base && id < base + 3);
  return index < 0 ? null : [index + worlds.length, id % 3];
}
const refs = {
  west: [
    [
      "杭州地铁站位批复",
      "https://hznews.hangzhou.com.cn/xinzheng/swwj/content/2021-12/10/content_8115343.htm",
    ],
    ["古墩路站周边", "https://zh.wikipedia.org/wiki/古墩路站"],
    ["东岳站周边", "https://zh.wikipedia.org/wiki/东岳站"],
    [
      "西溪湿地入口",
      "https://china-atlas.com/zh-cn/entries/xixi-national-wetland-park/",
    ],
  ],
  lake: [
    ["生态中国网 · 白堤走向", "https://www.eco.gov.cn/news_info/40315.html"],
    [
      "杭州网 · 孤山",
      "https://hznews.hangzhou.com.cn/wghz/content/2022-06/15/content_8281105.htm",
    ],
  ],
  so: [
    ["London Bridge · 市场至河岸", "https://londonbridge.org.uk/walks/"],
    ["Bankside 河岸", "https://londonbridge.org.uk/bankside/"],
    [
      "伦敦交通局 · 步行地图",
      "https://content.tfl.gov.uk/city-of-london-walking-map.pdf",
    ],
  ],
  fr: [
    [
      "巴黎旅游局 · 从卢浮宫向西",
      "https://parisjetaime.com/eng/article/mythical-paris-a894",
    ],
    [
      "杜乐丽河岸",
      "https://parisjetaime.com/eng/transport/quai-des-tuileries-p1963",
    ],
  ],
  jp: [
    [
      "东京旅游官网 · 浅草",
      "https://www.gotokyo.org/en/destinations/eastern-tokyo/asakusa/index.html",
    ],
    ["仲见世参道", "https://www.gotokyo.org/en/spot/73/index.html"],
  ],
};
const cities = {
  west: ["杭州", "城西", "Hangzhou 西湖区"],
  lake: ["杭州", "西湖", "Hangzhou 西湖区 北线"],
  so: ["伦敦", "南岸", "London Bankside 泰晤士河岸 南华克"],
  fr: ["巴黎", "右岸", "Paris 塞纳河 一区"],
  jp: ["东京", "浅草", "Tokyo 台东区 Asakusa"],
};
// Minutes are suggested budgets including connections, never measured travel times.
export const notes = [
  [
    "west",
    "从天目里的水镜，到西溪的芦苇",
    2,
    [0, 1, 2],
    [50, 70, 60],
    "建筑 · 自然",
    "先看庭院里的一池水，再到湿地找它的另一种样子。中间用一站地铁连接，最后一段留给散步。",
  ],
  [
    "west",
    "天目里一小时，找三种倒影",
    0,
    [0],
    [60],
    "咖啡 · 摄影",
    "给庭院、檐下、窗边各二十分钟。先拍全景，再只留池面的树影，最后在玻璃上找一层街景。下雨就缩到廊下。",
  ],
  [
    "lake",
    "从断桥走到孤山，沿白堤慢慢向西",
    4,
    [3, 4, 5],
    [30, 60, 90],
    "湖景 · 散步",
    "这一段白堤约一公里。把脚步放慢，把湖面、堤上的树、孤山边的平台各当一幅画。插画并列了不同季节。",
  ],
  [
    "so",
    "从博罗市场吃到河边，再去看泰特",
    6,
    [6, 7, 8, 9, 10, 11],
    [45, 20, 25, 35, 85, 30],
    "市集 · 艺术",
    "从伦敦桥南侧起步，过教堂后沿南岸一路向西。剧场看外观，进馆时间留给泰特。时间紧就从剧场开始。",
  ],
  [
    "so",
    "砖墙、木梁和一座步行桥",
    11,
    [9, 10, 11],
    [25, 65, 30],
    "建筑 · 摄影",
    "用两小时对比三种建筑材料。先看剧场外墙，沿河去泰特，再从桥头看北岸。想拍蓝调时刻可以把桥留到黄昏。",
  ],
  [
    "fr",
    "卢浮宫向西，把午后留给花园",
    12,
    [12, 13, 14],
    [45, 90, 45],
    "艺术 · 散步",
    "顺着同一条城市轴线走，先看庭院几何，再在树下休息，最后看广场。适合不打算排队进馆的半日。",
  ],
  [
    "jp",
    "过雷门，跟着灯笼逛浅草",
    15,
    [15, 16, 17],
    [25, 85, 70],
    "街巷 · 美食",
    "短短一段参道，给逛店和参拜各留一大段时间。先把雷门认作集合点，人多时在外侧等同伴。",
  ],
  [
    "lake",
    "平湖秋月，留给傍晚的半小时",
    5,
    [5],
    [30],
    "湖景 · 摄影",
    "从孤山一侧抵达就不必再走一遍白堤。先看十分钟水面，再用十分钟找前景，最后收起手机坐一会儿。",
  ],
  [
    "west",
    "东岳下车，带孩子认识湿地",
    1,
    [1, 2],
    [60, 60],
    "亲子 · 自然",
    "从博物馆选一株想认识的水生植物，到步道边试着找一找。只观察不采摘，走到预算一半就回头。",
  ],
  [
    "jp",
    "参道一小时，挑一份小点心",
    16,
    [15, 16],
    [15, 45],
    "美食 · 购物",
    "不赶着走到本堂。穿过大灯笼，从街口挑几家店看点心模具和包装，给回程挑伴手礼留一点时间。",
  ],
  [
    "fr",
    "水池边的绿椅，走到协和广场",
    13,
    [13, 14],
    [60, 30],
    "花园 · 摄影",
    "从花园中段开始。先拍水面上的倒影，再沿主轴向西，比较树列与方尖碑在取景框里的高度。",
  ],
  [
    "so",
    "伦敦桥边，找一艘藏在街角的船",
    8,
    [6, 7, 8],
    [30, 15, 15],
    "市集 · 亲子",
    "一小时只看伦敦桥南侧。让孩子在市场找铁架，在教堂找石塔，最后抬头找帆船的桅杆。",
  ],
  [
    "west",
    "只走一小段西溪，听芦苇的声音",
    2,
    [2],
    [45],
    "观鸟 · 散步",
    "从西溪天堂一带选临水步道，先用十五分钟慢走。停下听一会儿鸟声，试着分辨风吹芦叶和水面起波的声音。最后十五分钟原路返回。",
  ],
  [
    "so",
    "从教堂到码头，沿着桅杆找船",
    7,
    [7, 8],
    [25, 20],
    "街巷 · 历史",
    "从南华克大教堂外侧出发，先退几步看石塔，再转向码头。让塔尖与桅杆分别占据两张照片的同一个位置，试试把它们拼在一起。",
  ],
].map(([key, title, cover, ids, times, tags, lead], id) => {
  const [city, area, aliases] = cities[key],
    mins = times.reduce((a, b) => a + b);
  const duration = mins % 60 ? mins + "分钟" : mins / 60 + "小时";
  const half = mins >= 180;
  const labels = ids.map((i) => stops[i]);
  const index = [
    city,
    area,
    aliases,
    title,
    lead,
    tags,
    duration,
    mins + "分钟",
    mins / 60 + "小时",
    half ? "半天 半日" : "",
    mins === 30 ? "半小时" : "",
    "步行 散步 citywalk 攻略 路线",
    ...labels.flatMap((s) => [s.name, s.keywords]),
  ]
    .join(" ")
    .toLowerCase();
  return {
    key,
    id,
    city,
    area,
    title,
    cover,
    labels,
    times,
    tags,
    lead,
    half,
    duration,
    index,
    refs: refs[key],
  };
});
export function search(q, index, angle) {
  const terms = q
    .toLowerCase()
    .replace(
      /[一二两三四](?=小时|分钟)/g,
      (x) => ({ 一: 1, 两: 2, 二: 2, 三: 3, 四: 4 })[x],
    )
    .replace(/(\d+)\s*h\b/g, "$1小时")
    .replace(
      /(半日|半天|半小时|\d+(?:\.\d+)?(?:小时|分钟)|杭州|伦敦|巴黎|东京|天目里|西溪|西湖|浅草|南岸|右岸|攻略|路线|散步|亲子|摄影|美食|艺术|建筑|咖啡|步行)/g,
      " $1 ",
    )
    .split(/[\s，、]+/)
    .filter(Boolean);
  const target = feed[index].tracks[angle].poster ?? [0, 6, 10][index];
  const group = notes.find((n) => n.labels.some((s) => s.id === target))?.key;
  const rank = (n) =>
    n.labels.some((s) => s.id === target)
      ? 0
      : n.key === group
        ? 0.5
        : n.city === feed[index].name.split(" · ")[0]
          ? 1
          : 2;
  return notes
    .filter((n) =>
      terms.every((t) =>
        /^\d/.test(t) ? n.index.split(" ").includes(t) : n.index.includes(t),
      ),
    )
    .sort((a, b) => rank(a) - rank(b));
}
