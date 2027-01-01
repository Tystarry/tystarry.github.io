'use strict';
const Atlas=(()=>{
const cats=['全部','电影','动画电影','游戏','油画','插画','摄影','习作'];
const inLatest=a=>!!a.archive?.cinemaBatch;
const roles=['灯光','原画','概念设计','镜头叙事'];
const prompts=['比较面部受光与背景的明度差，再看暗部有没有冷色反光。','对照剪影、五官附近的细节密度和材质边缘。','先看大色块与地平线，再看道具如何暗示世界观与尺度。','遮住画面边缘，观察人物视线、动作方向与留白如何改变下一拍的预期。'];
const pairs=[['恋与制作人','代号：神不言'],['光与夜之恋','恋与制作人'],['闪耀暖暖','以闪亮之名']];
const cfg=()=>new URLSearchParams(location.hash.split('?')[1]||'');
const url=o=>{const p=new URLSearchParams(Object.entries(o).filter(([k,v])=>v!==''&&v!=null));return '#atlas'+(p.size?'?'+p:'')};
const go=(o,child=false,replace=false)=>Trail.go(url(o),child,replace);
const patches=()=>read('sourceEdits',{});
const games={
 "恋与制作人": {
  "category": "女性向",
  "studio": "叠纸游戏",
  "alias": "Mr Love Queen’s Choice",
  "search": "Mr Love Queen’s Choice",
  "study": "从手与目光的交点看卡面叙事。比较暖色肤色和冷色环境，找出背景中暗示两人关系的道具。",
  "official": "https://evol.papegames.cn/",
  "entry": "游戏官网"
 },
 "代号：神不言": {
  "category": "女性向",
  "alias": "神不言 代号神不言",
  "study": "比较脸侧光、衣料反射和银白发丝。看留白较少的特写怎样用微弱亮暗差把人物从背景中分出来。",
  "search": "Silent Whispers",
  "official": "https://www.taptap.cn/app/849146",
  "entry": "TapTap"
 },
 "光与夜之恋": {
  "category": "女性向",
  "studio": "腾讯游戏",
  "study": "对比双人卡面的视线落点与遮挡，留意手势、发丝和薄纱如何把焦点从前景引向眼睛。",
  "search": "Light and Night",
  "official": "https://love.qq.com/",
  "entry": "游戏官网"
 },
 "闪耀暖暖": {
  "category": "女性向",
  "studio": "叠纸游戏",
  "series": "暖暖",
  "study": "把金属、蕾丝与薄纱分开观察。看轮廓光分配给哪一层布料，再比较散景和发光饰品的亮度。",
  "search": "Shining Nikki",
  "official": "https://nikki4.papegames.cn/",
  "entry": "游戏官网"
 },
 "以闪亮之名": {
  "category": "女性向",
  "alias": "以闪亮之名 以闪耀之名 Life Makeover",
  "studio": "祖龙娱乐",
  "study": "留意裙摆体积、透明材质和首饰点光。用相近色系的套装与《闪耀暖暖》比较高光面积和肩颈肤色。",
  "search": "Life Makeover",
  "official": "https://space.bilibili.com/676200579",
  "entry": "B站官方主页"
 },
 "明日方舟": {
  "category": "二游",
  "studio": "鹰角网络",
  "series": "明日方舟",
  "alias": "Arknights 音律联觉 罗德岛 平面设计 画面构成 角色立绘 UI 界面",
  "search": "Arknights",
  "classic": true,
  "study": "看主界面里斜切的功能区，再看干员立绘和活动标题怎样共用同一条斜线。可在「所有画面」里切换界面 UI、平面设计和角色立绘。",
  "official": "https://ak.hypergryph.com/",
  "entry": "游戏官网"
 },
 "明日方舟：终末地": {
  "category": "二游",
  "studio": "鹰角网络",
  "alias": "Arknights Endfield 终末地 工业设计",
  "tags": [
   "开放世界"
  ],
  "series": "明日方舟",
  "search": "Arknights Endfield",
  "study": "先看基地建筑的大轮廓和警戒黄，再看服装上的扣件、界面边框如何重复同一套工业造型。",
  "official": "https://endfield.hypergryph.com/",
  "entry": "游戏官网"
 },
 "重返未来：1999": {
  "category": "二游",
  "studio": "深蓝互动",
  "search": "Reverse 1999",
  "study": "观察复古排版和低饱和用色。比较插画纹理与界面文字的层级，看哪些物件在暗示人物年代。",
  "official": "https://re.bluepoch.com/",
  "entry": "游戏官网"
 },
 "阴阳师": {
  "category": "二游",
  "studio": "网易游戏",
  "search": "Onmyoji",
  "official": "https://yys.163.com/",
  "entry": "游戏官网"
 },
 "Stray": {
  "category": "独立佳作",
  "studio": "BlueTwelve Studio",
  "display": "迷失 Stray",
  "alias": "Stray 流浪 迷失 猫咪模拟器 猫 赛博朋克",
  "classic": true,
  "study": "先看猫眼旁的霓虹，再找暖灯下的工作台。把视点降到猫的高度，门槛、管线和招牌怎样改变街巷的尺度？",
  "search": "Stray",
  "official": "https://stray.game/",
  "entry": "游戏官网"
 },
 "鸣潮": {
  "category": "二游",
  "studio": "库洛游戏",
  "alias": "Wuthering Waves",
  "tags": [
   "开放世界"
  ],
  "study": "远景用低对比的冷色分出地形，近景把最亮的细线留给武器与发丝。比较日景和技能爆发时的角色剪影。",
  "search": "Wuthering Waves",
  "official": "https://mc.kurogames.com/",
  "entry": "游戏官网"
 },
 "泡姆泡姆": {
  "category": "二游",
  "studio": "鹰角网络",
  "alias": "POPUCOM",
  "study": "在鲜艳的协作关卡里找出两名玩家，比较平台、障碍和提示色如何引导视线跨过分屏。",
  "search": "POPUCOM",
  "official": "https://popucom.gryphline.com/",
  "entry": "游戏官网"
 },
 "崩坏3": {
  "category": "二游",
  "studio": "米哈游",
  "alias": "Honkai Impact 3rd",
  "series": "崩坏",
  "study": "对照战斗与剧情画面的色光，留意发光武器如何切开暗部，冷暖轮廓怎样分出动作先后。",
  "search": "Honkai Impact 3rd",
  "official": "https://bh3.mihoyo.com/",
  "entry": "游戏官网"
 },
 "碧蓝幻想 Relink": {
  "category": "二游",
  "studio": "Cygames, Inc.",
  "alias": "Granblue Fantasy: Relink",
  "search": "Granblue Fantasy: Relink",
  "official": "https://relink.granbluefantasy.jp/",
  "entry": "游戏官网"
 },
 "女神异闻录 5 皇家版": {
  "category": "二游",
  "studio": "ATLUS",
  "alias": "Persona 5 Royal",
  "classic": true,
  "search": "Persona 5 Royal",
  "official": "https://www.atlus.com/p5r",
  "entry": "游戏官网",
  "study": "比较红、黑、白三个色块在对话框和战斗镜头中的比例，留意字体方向怎样延续人物动作。"
 },
 "暗喻幻想": {
  "category": "二游",
  "studio": "ATLUS",
  "alias": "Metaphor: ReFantazio",
  "classic": true,
  "search": "Metaphor: ReFantazio",
  "official": "https://metaphor.atlus.com/",
  "entry": "游戏官网"
 },
 "无限暖暖": {
  "category": "女性向",
  "studio": "叠纸游戏",
  "alias": "Infinity Nikki",
  "tags": [
   "开放世界"
  ],
  "series": "暖暖",
  "search": "Infinity Nikki",
  "study": "先看花树和城堡的冷暖层次，再看衣裙在日光、夜景和舞台光中的透明度。可切换到玩家截图看取景差异。",
  "official": "https://infinitynikki.nuanpaper.com/home",
  "entry": "游戏官网"
 },
 "艾尔登法环": {
  "category": "动作冒险",
  "studio": "FromSoftware",
  "alias": "Elden Ring 埃尔登法环 艾尔登法环 老头环",
  "tags": [
   "开放世界"
  ],
  "series": "艾尔登法环",
  "classic": true,
  "study": "先看黄金树与城堡如何建立尺度，再切到玩家截图。留意近景暗部和层层薄雾怎样放大建筑的压迫感。",
  "search": "Elden Ring",
  "official": "https://www.eldenring.jp/",
  "entry": "游戏官网"
 },
 "艾尔登法环 黑夜君临": {
  "category": "动作冒险",
  "studio": "FromSoftware",
  "alias": "ELDEN RING NIGHTREIGN",
  "series": "艾尔登法环",
  "study": "留意冷蓝夜色如何吞没远处地形，再找风暴边界、敌人剪影和施法亮部之间的辨识差。",
  "search": "ELDEN RING NIGHTREIGN",
  "official": "https://nightreign.eldenring.jp/",
  "entry": "游戏官网"
 },
 "只狼：影逝二度": {
  "category": "动作冒险",
  "studio": "FromSoftware",
  "alias": "Sekiro™: Shadows Die Twice - GOTY Edition",
  "classic": true,
  "search": "Sekiro: Shadows Die Twice",
  "official": "https://www.sekirothegame.com/",
  "entry": "游戏官网"
 },
 "黑暗之魂 3": {
  "category": "动作冒险",
  "studio": "FromSoftware",
  "alias": "DARK SOULS™ III",
  "series": "黑暗之魂",
  "classic": true,
  "search": "DARK SOULS III",
  "official": "https://en.bandainamcoent.eu/dark-souls/dark-souls-iii",
  "entry": "游戏官网"
 },
 "黑暗之魂 重制版": {
  "category": "动作冒险",
  "studio": "FromSoftware",
  "alias": "DARK SOULS™: REMASTERED",
  "series": "黑暗之魂",
  "search": "DARK SOULS: REMASTERED",
  "official": "https://www.darksouls.jp/remastered/",
  "entry": "游戏官网"
 },
 "战神": {
  "category": "动作冒险",
  "studio": "Santa Monica Studio",
  "alias": "God of War",
  "series": "战神",
  "search": "God of War",
  "official": "https://www.playstation.com/en-us/games/god-of-war/",
  "entry": "游戏官网"
 },
 "战神 诸神黄昏": {
  "category": "动作冒险",
  "studio": "Santa Monica Studio",
  "alias": "God of War Ragnarök",
  "series": "战神",
  "search": "God of War Ragnarök",
  "official": "https://www.playstation.com/games/god-of-war-ragnarok/pc/",
  "entry": "游戏官网"
 },
 "对马岛之魂": {
  "category": "动作冒险",
  "studio": "Sucker Punch",
  "alias": "Ghost of Tsushima DIRECTOR'S CUT",
  "classic": true,
  "search": "Ghost of Tsushima",
  "official": "https://www.playstation.com/en-us/games/ghost-of-tsushima/pc/",
  "entry": "游戏官网",
  "study": "观察白色芒草之间的黑色人物轮廓，再看红叶与夕照怎样把视线引向刀锋。"
 },
 "地平线 零之曙光": {
  "category": "动作冒险",
  "studio": "Guerrilla",
  "alias": "Horizon Zero Dawn™ Remastered",
  "series": "地平线",
  "search": "Horizon Zero Dawn Remastered",
  "official": "https://www.playstation.com/en-us/games/horizon-zero-dawn-remastered/",
  "entry": "游戏官网"
 },
 "死亡搁浅": {
  "category": "动作冒险",
  "studio": "小岛工作室",
  "alias": "DEATH STRANDING DIRECTOR'S CUT",
  "series": "死亡搁浅",
  "classic": true,
  "search": "DEATH STRANDING",
  "official": "https://www.playstation.com/en-us/games/death-stranding-directors-cut/",
  "entry": "游戏官网"
 },
 "控制": {
  "category": "动作冒险",
  "studio": "Remedy Entertainment",
  "alias": "CONTROL Ultimate Edition",
  "classic": true,
  "study": "以混凝土大体块为起点，观察局部红光如何切开几何空间。对比地图、字体和建筑重复的直角秩序。",
  "search": "CONTROL",
  "official": "https://www.remedygames.com/games/control",
  "entry": "游戏官网"
 },
 "古墓丽影：暗影": {
  "category": "动作冒险",
  "studio": "Eidos-Montréal / Crystal Dynamics / Nixxes / Feral Interactive (Mac) / Feral interactive (Linux)",
  "alias": "Shadow of the Tomb Raider: Definitive Edition",
  "search": "Shadow of the Tomb Raider",
  "official": "https://store.steampowered.com/app/750920/",
  "entry": "官方商店"
 },
 "神秘海域：盗贼传奇合辑": {
  "category": "动作冒险",
  "studio": "Naughty Dog",
  "alias": "UNCHARTED™: Legacy of Thieves Collection",
  "classic": true,
  "search": "UNCHARTED: Legacy of Thieves Collection",
  "official": "https://www.playstation.com/games/uncharted-legacy-of-thieves-collection/pc/",
  "entry": "游戏官网"
 },
 "最后生还者 第一部": {
  "category": "动作冒险",
  "studio": "Naughty Dog",
  "alias": "The Last of Us™ Part I",
  "series": "最后生还者",
  "search": "The Last of Us Part I",
  "official": "https://www.playstation.com/games/the-last-of-us-part-i/pc/",
  "entry": "游戏官网"
 },
 "最后生还者 第二部": {
  "category": "动作冒险",
  "studio": "Naughty Dog",
  "alias": "The Last of Us™ Part II Remastered",
  "series": "最后生还者",
  "search": "The Last of Us Part II Remastered",
  "official": "https://www.playstation.com/games/the-last-of-us-part-ii-remastered/the-last-of-us-part-ii-remastered-pc/",
  "entry": "游戏官网",
  "study": "从林间的逆光看到脸上的阴影。比较人物在大远景和特写中分别靠什么从暗部显现出来。"
 },
 "刺客信条：奥德赛": {
  "category": "动作冒险",
  "studio": "Ubisoft Quebec / Ubisoft Montreal / Ubisoft Bucharest / Ubisoft Singapore / Ubisoft Montpellier / Ubisoft Kiev / Ubisoft Shanghai",
  "alias": "Assassin's Creed® Odyssey",
  "series": "刺客信条",
  "search": "Assassin's Creed Odyssey",
  "official": "https://www.ubisoft.com/en-us/game/assassins-creed/odyssey",
  "entry": "游戏官网"
 },
 "刺客信条：大革命": {
  "category": "动作冒险",
  "studio": "Ubisoft",
  "alias": "Assassin's Creed® Unity",
  "series": "刺客信条",
  "search": "Assassin's Creed Unity",
  "official": "https://www.ubisoft.com/en-us/game/assassins-creed/unity",
  "entry": "游戏官网"
 },
 "刺客信条：英灵殿": {
  "category": "动作冒险",
  "studio": "Ubisoft",
  "alias": "Assassin’s Creed Valhalla",
  "series": "刺客信条",
  "search": "Assassin's Creed Valhalla 末日曙光 Dawn of Ragnarök"
 },
 "刺客信条：幻景": {
  "category": "动作冒险",
  "studio": "Ubisoft",
  "alias": "Assassin’s Creed Mirage",
  "series": "刺客信条",
  "search": "Assassin's Creed Mirage"
 },
 "刺客信条：影": {
  "category": "动作冒险",
  "studio": "Ubisoft Quebec / Ubisoft Belgrade / Ubisoft Bordeaux / Ubisoft Bucharest & Craiova / Ubisoft Chengdu / Ubisoft Montpellier / Ubisoft Montreal / Ubisoft Osaka / Ubisoft Philippines / Ubisoft Shanghai / Ubisoft Singapore / Ubisoft Sofia / Ubisoft Ukraine",
  "alias": "Assassin’s Creed Shadows",
  "series": "刺客信条",
  "search": "Assassin’s Creed Shadows",
  "official": "https://www.ubisoft.com/en-us/game/assassins-creed/shadows",
  "entry": "游戏官网"
 },
 "漫威蜘蛛侠 重制版": {
  "category": "动作冒险",
  "studio": "Insomniac Games",
  "alias": "Marvel’s Spider-Man Remastered",
  "series": "漫威蜘蛛侠",
  "search": "Marvel’s Spider-Man Remastered",
  "official": "https://www.playstation.com/games/marvels-spider-man-remastered/pc/",
  "entry": "游戏官网"
 },
 "漫威蜘蛛侠 2": {
  "category": "动作冒险",
  "studio": "Insomniac Games",
  "alias": "Marvel's Spider-Man 2",
  "series": "漫威蜘蛛侠",
  "search": "Marvel's Spider-Man 2",
  "official": "https://www.playstation.com/games/marvels-spider-man-2/marvels-spider-man-2-pc/",
  "entry": "游戏官网"
 },
 "怪物猎人：世界": {
  "category": "动作冒险",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Monster Hunter: World",
  "series": "怪物猎人",
  "search": "Monster Hunter: World",
  "official": "https://www.monsterhunter.com/world/",
  "entry": "游戏官网"
 },
 "怪物猎人：荒野": {
  "category": "动作冒险",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Monster Hunter Wilds",
  "series": "怪物猎人",
  "search": "Monster Hunter Wilds",
  "official": "https://www.monsterhunter.com/wilds/",
  "entry": "游戏官网"
 },
 "鬼泣 5": {
  "category": "动作冒险",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Devil May Cry 5",
  "search": "Devil May Cry 5",
  "official": "https://www.capcom.co.jp/devil5/",
  "entry": "游戏官网"
 },
 "匹诺曹的谎言": {
  "category": "动作冒险",
  "studio": "NEOWIZ",
  "alias": "Lies of P",
  "search": "Lies of P",
  "official": "https://liesofp.com/",
  "entry": "游戏官网"
 },
 "剑星": {
  "category": "动作冒险",
  "studio": "SHIFT UP Corporation",
  "alias": "Stellar Blade™",
  "search": "Stellar Blade",
  "official": "https://www.playstation.com/games/stellar-blade/pc/",
  "entry": "游戏官网"
 },
 "尼尔：机械纪元": {
  "category": "动作冒险",
  "studio": "Square Enix / PlatinumGames Inc.",
  "alias": "NieR:Automata™",
  "search": "NieR:Automata",
  "official": "https://www.jp.square-enix.com/nierautomata/",
  "entry": "游戏官网"
 },
 "龙腾世纪：审判": {
  "category": "角色扮演",
  "studio": "BioWare",
  "alias": "Dragon Age™ Inquisition",
  "search": "Dragon Age Inquisition",
  "official": "https://www.ea.com/games/dragon-age/dragon-age-inquisition",
  "entry": "游戏官网"
 },
 "博德之门 3": {
  "category": "角色扮演",
  "studio": "Larian Studios",
  "alias": "Baldur's Gate 3",
  "search": "Baldur's Gate 3",
  "official": "https://baldursgate3.game",
  "entry": "游戏官网"
 },
 "巫师 3：狂猎": {
  "category": "角色扮演",
  "studio": "CD PROJEKT RED",
  "alias": "The Witcher 3: Wild Hunt — Remastered",
  "series": "巫师",
  "classic": true,
  "search": "The Witcher 3: Wild Hunt",
  "official": "https://www.thewitcher.com/witcher3",
  "entry": "游戏官网"
 },
 "上古卷轴 5：天际": {
  "category": "角色扮演",
  "studio": "Bethesda Game Studios",
  "alias": "The Elder Scrolls V: Skyrim Special Edition",
  "classic": true,
  "search": "The Elder Scrolls V: Skyrim",
  "official": "https://elderscrolls.bethesda.net/en/skyrim",
  "entry": "游戏官网"
 },
 "暗黑破坏神 4": {
  "category": "角色扮演",
  "studio": "暴雪娱乐",
  "alias": "Diablo® IV",
  "search": "Diablo IV",
  "official": "https://diablo4.blizzard.com/",
  "entry": "游戏官网"
 },
 "神界：原罪 2": {
  "category": "角色扮演",
  "studio": "Larian Studios",
  "alias": "Divinity: Original Sin 2 - Definitive Edition",
  "classic": true,
  "search": "Divinity: Original Sin 2",
  "official": "https://divinity.com/original-sin-ii",
  "entry": "游戏官网"
 },
 "天国：拯救 2": {
  "category": "角色扮演",
  "studio": "Warhorse Studios",
  "alias": "Kingdom Come: Deliverance II",
  "search": "Kingdom Come: Deliverance II",
  "official": "https://www.kingdomcomerpg.com/",
  "entry": "游戏官网"
 },
 "八方旅人": {
  "category": "角色扮演",
  "studio": "Square Enix / ACQUIRE Corp.",
  "alias": "OCTOPATH TRAVELER™",
  "series": "八方旅人",
  "classic": true,
  "search": "OCTOPATH TRAVELER",
  "official": "https://www.jp.square-enix.com/octopathtraveler/",
  "entry": "游戏官网"
 },
 "八方旅人 2": {
  "category": "角色扮演",
  "studio": "Square Enix / ACQUIRE Corp.",
  "alias": "OCTOPATH TRAVELER II",
  "series": "八方旅人",
  "search": "OCTOPATH TRAVELER II",
  "official": "https://www.jp.square-enix.com/octopathtraveler2/",
  "entry": "游戏官网"
 },
 "最终幻想 像素复刻版": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY Final Fantasy FF像素复刻版",
  "series": "最终幻想",
  "search": "Final Fantasy Pixel Remaster",
  "official": "https://ffpixelremaster.com/",
  "entry": "系列官网"
 },
 "最终幻想 6": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY VI Final Fantasy FF6",
  "series": "最终幻想",
  "classic": true,
  "search": "FINAL FANTASY VI",
  "official": "https://ffpixelremaster.com/",
  "entry": "系列官网"
 },
 "最终幻想 7": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY VII Final Fantasy FF7",
  "series": "最终幻想",
  "classic": true,
  "search": "FINAL FANTASY VII",
  "official": "https://www.square-enix-games.com/en_US/games/final-fantasy-vii",
  "entry": "游戏官网"
 },
 "最终幻想 8 重制版": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY VIII - REMASTERED Final Fantasy FF8",
  "series": "最终幻想",
  "search": "FINAL FANTASY VIII",
  "official": "https://www.jp.square-enix.com/ffviii/",
  "entry": "游戏官网"
 },
 "最终幻想 9": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY IX Final Fantasy FF9",
  "series": "最终幻想",
  "classic": true,
  "search": "FINAL FANTASY IX",
  "official": "https://www.jp.square-enix.com/ff9/",
  "entry": "游戏官网"
 },
 "最终幻想 10 / 10-2": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY X/X-2 HD Remaster Final Fantasy FF10",
  "series": "最终幻想",
  "classic": true,
  "search": "FINAL FANTASY X/X-2 HD Remaster",
  "official": "https://www.jp.square-enix.com/ffx_x-2HD/",
  "entry": "游戏官网"
 },
 "最终幻想 12 黄道年代": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY XII THE ZODIAC AGE Final Fantasy FF12",
  "series": "最终幻想",
  "search": "FINAL FANTASY XII THE ZODIAC AGE",
  "official": "https://www.jp.square-enix.com/ff12_tza/",
  "entry": "游戏官网"
 },
 "最终幻想 13": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY® XIII Final Fantasy FF13",
  "series": "最终幻想",
  "search": "FINAL FANTASY XIII",
  "official": "https://www.square-enix-games.com/en_US/games/final-fantasy-xiii",
  "entry": "游戏官网"
 },
 "最终幻想 14": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY XIV Online Final Fantasy FF14",
  "series": "最终幻想",
  "search": "FINAL FANTASY XIV Online",
  "official": "https://www.finalfantasyxiv.com/",
  "entry": "游戏官网"
 },
 "最终幻想 15": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY XV WINDOWS EDITION Final Fantasy FF15",
  "series": "最终幻想",
  "search": "FINAL FANTASY XV",
  "official": "https://www.jp.square-enix.com/ff15/",
  "entry": "游戏官网"
 },
 "最终幻想 16": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY XVI Final Fantasy FF16",
  "series": "最终幻想",
  "classic": true,
  "study": "观察召唤兽的发光边缘如何照亮烟尘。对比战场的强烈反差与角色近景的柔和肤色。",
  "search": "FINAL FANTASY XVI",
  "official": "https://www.finalfantasyxvi.com/",
  "entry": "游戏官网"
 },
 "最终幻想 7 重制版": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY VII REMAKE INTERGRADE Final Fantasy FF7",
  "series": "最终幻想",
  "study": "比较米德加的工业冷光与街边暖灯。用低机位和钢架结构观察城市压迫感如何传到人物表情上。",
  "search": "FINAL FANTASY VII REMAKE INTERGRADE",
  "official": "https://ffvii-remake-intergrade.square-enix-games.com/en-us/",
  "entry": "游戏官网"
 },
 "最终幻想 7 重生": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY VII REBIRTH Final Fantasy FF7",
  "series": "最终幻想",
  "classic": true,
  "study": "对照宽阔地貌与人物近景，留意开阔天光中的皮肤、头发和金属怎样保持各自质感。",
  "search": "FINAL FANTASY VII REBIRTH",
  "official": "https://ffvii.square-enix-games.com/games/rebirth",
  "entry": "游戏官网"
 },
 "最终幻想 7 核心危机": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "CRISIS CORE –FINAL FANTASY VII– REUNION Final Fantasy FF7",
  "series": "最终幻想",
  "search": "CRISIS CORE –FINAL FANTASY VII– REUNION",
  "official": "https://CrisisCoreFF7R.com",
  "entry": "游戏官网"
 },
 "最终幻想战略版": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY TACTICS - The Ivalice Chronicles Final Fantasy FF战略版",
  "series": "最终幻想",
  "search": "Final Fantasy Tactics",
  "official": "https://finalfantasytactics.com/",
  "entry": "游戏官网"
 },
 "荒野大镖客：救赎 2": {
  "category": "开放世界",
  "studio": "Rockstar Games",
  "alias": "Red Dead Redemption 2",
  "classic": true,
  "search": "Red Dead Redemption 2",
  "official": "https://www.rockstargames.com/reddeadredemption2/",
  "entry": "游戏官网"
 },
 "侠盗猎车手 5": {
  "category": "开放世界",
  "studio": "Rockstar Games",
  "alias": "Grand Theft Auto V Enhanced",
  "series": "侠盗猎车手",
  "search": "Grand Theft Auto V Enhanced",
  "official": "https://www.rockstargames.com/V/",
  "entry": "游戏官网"
 },
 "燕云十六声": {
  "category": "国风 · 仙侠",
  "studio": "网易游戏",
  "alias": "Where Winds Meet 国风 仙侠 武侠 东方美学",
  "tags": [
   "开放世界"
  ],
  "search": "Where Winds Meet",
  "study": "看写实村镇、夜间灯火与水墨式留白怎样切换。再比较玩家取景和宣传图对天空、地面和人物的取舍。",
  "official": "https://www.yysls.cn/",
  "entry": "游戏官网"
 },
 "无人深空": {
  "category": "开放世界",
  "studio": "Hello Games",
  "alias": "No Man's Sky",
  "search": "No Man's Sky",
  "official": "https://www.nomanssky.com/",
  "entry": "游戏官网"
 },
 "深海迷航": {
  "category": "开放世界",
  "studio": "Unknown Worlds",
  "alias": "Subnautica",
  "series": "深海迷航",
  "search": "Subnautica",
  "official": "https://store.steampowered.com/app/264710/",
  "entry": "官方商店"
 },
 "霍格沃茨之遗": {
  "category": "开放世界",
  "studio": "Avalanche Software",
  "alias": "Hogwarts Legacy",
  "search": "Hogwarts Legacy",
  "official": "https://www.hogwartslegacy.com/",
  "entry": "游戏官网"
 },
 "幻兽帕鲁": {
  "category": "开放世界",
  "studio": "Pocketpair",
  "alias": "Palworld",
  "search": "Palworld",
  "official": "https://www.pocketpair.jp/palworld",
  "entry": "游戏官网"
 },
 "光·遇": {
  "category": "开放世界",
  "studio": "thatgamecompany",
  "alias": "Sky: Children of the Light",
  "search": "Sky: Children of the Light",
  "official": "https://sky.163.com/",
  "entry": "游戏官网"
 },
 "星空": {
  "category": "开放世界",
  "studio": "Bethesda Game Studios",
  "alias": "Starfield",
  "search": "Starfield",
  "official": "https://bethesda.net/en/game/starfield",
  "entry": "游戏官网"
 },
 "DOTA 2": {
  "category": "MOBA",
  "studio": "Valve",
  "alias": "Dota 2",
  "study": "对比上下两方的地貌、材质和色温。缩小画面，观察俯视角下单位和技能范围能否从地面读出来。",
  "search": "Dota 2",
  "official": "https://www.dota2.com/",
  "entry": "游戏官网"
 },
 "Deadlock": {
  "category": "MOBA",
  "studio": "Valve",
  "search": "Deadlock",
  "official": "https://playdeadlock.com/",
  "entry": "游戏官网"
 },
 "神之浩劫 2": {
  "category": "MOBA",
  "studio": "Titan Forge Games",
  "alias": "SMITE 2",
  "search": "SMITE 2",
  "official": "https://www.smitegame.com",
  "entry": "游戏官网"
 },
 "永恒轮回": {
  "category": "MOBA",
  "studio": "Nimble Neuron",
  "alias": "Eternal Return",
  "search": "Eternal Return",
  "official": "https://playeternalreturn.com/",
  "entry": "游戏官网"
 },
 "守望先锋": {
  "category": "射击竞技",
  "studio": "暴雪娱乐",
  "alias": "Overwatch®",
  "search": "Overwatch",
  "official": "https://overwatch.blizzard.com/",
  "entry": "游戏官网"
 },
 "反恐精英 2": {
  "category": "射击竞技",
  "studio": "Valve",
  "alias": "Counter-Strike 2",
  "search": "Counter-Strike 2",
  "official": "https://counter-strike.net/",
  "entry": "游戏官网"
 },
 "Apex 英雄": {
  "category": "射击竞技",
  "studio": "Respawn",
  "alias": "Apex Legends™",
  "search": "Apex Legends",
  "official": "https://www.ea.com/games/apex-legends",
  "entry": "游戏官网"
 },
 "绝地求生": {
  "category": "射击竞技",
  "studio": "PUBG Corporation",
  "alias": "PUBG: BATTLEGROUNDS",
  "search": "PUBG: BATTLEGROUNDS",
  "official": "https://www.pubg.com",
  "entry": "游戏官网"
 },
 "漫威争锋": {
  "category": "射击竞技",
  "studio": "网易游戏",
  "alias": "Marvel Rivals",
  "search": "Marvel Rivals",
  "official": "https://www.marvelrivals.com",
  "entry": "游戏官网"
 },
 "三角洲行动": {
  "category": "射击竞技",
  "studio": "腾讯游戏",
  "alias": "Delta Force",
  "search": "Delta Force",
  "official": "https://df.qq.com/",
  "entry": "游戏官网"
 },
 "命运 2": {
  "category": "射击竞技",
  "studio": "Bungie",
  "alias": "Destiny 2",
  "search": "Destiny 2",
  "official": "https://www.playstation.com/en-us/games/destiny-2/",
  "entry": "游戏官网"
 },
 "泰坦陨落 2": {
  "category": "射击竞技",
  "studio": "Respawn Entertainment",
  "alias": "Titanfall® 2",
  "search": "Titanfall 2",
  "official": "https://www.ea.com/games/titanfall/titanfall-2",
  "entry": "游戏官网"
 },
 "半衰期 2": {
  "category": "射击竞技",
  "studio": "Valve",
  "alias": "Half-Life 2",
  "series": "半衰期",
  "classic": true,
  "search": "Half-Life 2",
  "official": "https://www.half-life.com/halflife2",
  "entry": "游戏官网"
 },
 "半衰期：爱莉克斯": {
  "category": "射击竞技",
  "studio": "Valve",
  "alias": "Half-Life: Alyx",
  "series": "半衰期",
  "search": "Half-Life: Alyx",
  "official": "https://www.half-life.com/alyx/",
  "entry": "游戏官网"
 },
 "生化奇兵：无限": {
  "category": "射击竞技",
  "studio": "Irrational Games / Virtual Programming (Linux)",
  "alias": "BioShock Infinite: Legacy Edition",
  "classic": true,
  "search": "BioShock Infinite",
  "official": "https://2k.com/en-US/game/bioshock-infinite/",
  "entry": "系列官网"
 },
 "毁灭战士：永恒": {
  "category": "射击竞技",
  "studio": "id Software",
  "alias": "DOOM Eternal",
  "search": "DOOM Eternal",
  "official": "https://www.playstation.com/en-us/games/doom-eternal/",
  "entry": "游戏官网"
 },
 "战地 1": {
  "category": "射击竞技",
  "studio": "DICE",
  "alias": "Battlefield™ 1",
  "search": "Battlefield 1",
  "official": "https://www.ea.com/games/battlefield/battlefield-1",
  "entry": "游戏官网"
 },
 "战场女武神 4": {
  "category": "射击竞技",
  "studio": "SEGA",
  "alias": "Valkyria Chronicles 4 Complete Edition",
  "search": "Valkyria Chronicles 4",
  "official": "https://store.steampowered.com/app/790820/",
  "entry": "官方商店"
 },
 "潜龙谍影 5：幻痛": {
  "category": "射击竞技",
  "studio": "KONAMI",
  "alias": "METAL GEAR SOLID V: THE PHANTOM PAIN",
  "classic": true,
  "search": "METAL GEAR SOLID V: THE PHANTOM PAIN",
  "official": "https://www.konami.com/mg/mgs5/",
  "entry": "游戏官网"
 },
 "茶杯头": {
  "category": "独立佳作",
  "studio": "Studio MDHR Entertainment Inc.",
  "alias": "Cuphead",
  "classic": true,
  "search": "Cuphead",
  "official": "https://www.cupheadgame.com",
  "entry": "游戏官网"
 },
 "奥日与黑暗森林": {
  "category": "独立佳作",
  "studio": "Moon Studios",
  "alias": "Ori and the Blind Forest: Definitive Edition",
  "series": "奥日",
  "classic": true,
  "search": "Ori and the Blind Forest",
  "official": "https://www.xbox.com/en-US/games/store/ori-and-the-blind-forest-definitive-edition/9NBLGGH1Z6FB",
  "entry": "官方商店"
 },
 "空洞骑士": {
  "category": "独立佳作",
  "studio": "Team Cherry",
  "alias": "Hollow Knight",
  "series": "空洞骑士",
  "classic": true,
  "search": "Hollow Knight",
  "official": "https://hollowknight.com",
  "entry": "游戏官网",
  "study": "在蓝黑色的大空间里先找主角。比较前景枝叶、发光平台和远处建筑的边缘清晰度。"
 },
 "空洞骑士：丝之歌": {
  "category": "独立佳作",
  "studio": "Team Cherry",
  "alias": "Hollow Knight: Silksong",
  "series": "空洞骑士",
  "classic": true,
  "search": "Hollow Knight: Silksong",
  "official": "https://hollowknightsilksong.com/",
  "entry": "游戏官网"
 },
 "蔚蓝": {
  "category": "独立佳作",
  "studio": "Maddy Makes Games Inc. / Extremely OK Games, Ltd.",
  "alias": "Celeste",
  "search": "Celeste",
  "official": "https://www.celestegame.com",
  "entry": "游戏官网"
 },
 "INSIDE": {
  "category": "独立佳作",
  "studio": "Playdead",
  "alias": "Inside 囚禁",
  "classic": true,
  "search": "Inside",
  "official": "https://playdead.com/games/inside/",
  "entry": "游戏官网",
  "study": "试着遮住画面里最亮的那一小块，观察主角剪影与运动方向是否仍然清楚。"
 },
 "地狱边境": {
  "category": "独立佳作",
  "studio": "Playdead",
  "alias": "LIMBO",
  "classic": true,
  "search": "LIMBO",
  "official": "https://playdead.com/games/limbo/",
  "entry": "游戏官网"
 },
 "小小梦魇 3": {
  "category": "独立佳作",
  "studio": "Supermassive Games",
  "alias": "Little Nightmares III",
  "series": "小小梦魇",
  "search": "Little Nightmares III",
  "official": "https://en.bandainamcoent.eu/little-nightmares/little-nightmares-iii",
  "entry": "游戏官网"
 },
 "奥伯拉丁的回归": {
  "category": "独立佳作",
  "studio": "Lucas Pope",
  "alias": "Return of the Obra Dinn",
  "classic": true,
  "search": "Return of the Obra Dinn",
  "official": "https://obradinn.com",
  "entry": "游戏官网"
 },
 "星际拓荒": {
  "category": "独立佳作",
  "studio": "Mobius Digital",
  "alias": "Outer Wilds",
  "search": "Outer Wilds",
  "official": "https://www.mobiusdigitalgames.com/outer-wilds.html",
  "entry": "游戏官网"
 },
 "看火人": {
  "category": "独立佳作",
  "studio": "Campo Santo",
  "alias": "Firewatch",
  "classic": true,
  "search": "Firewatch",
  "official": "https://www.firewatchgame.com",
  "entry": "游戏官网"
 },
 "深海迷航：冰点之下": {
  "category": "独立佳作",
  "studio": "Unknown Worlds",
  "alias": "Subnautica: Below Zero",
  "series": "深海迷航",
  "search": "Subnautica: Below Zero",
  "official": "https://store.steampowered.com/app/848450/",
  "entry": "官方商店"
 },
 "ABZÛ": {
  "category": "独立佳作",
  "studio": "Giant Squid",
  "alias": "ABZU 深海之旅",
  "search": "ABZU",
  "official": "https://www.abzugame.com",
  "entry": "游戏官网"
 },
 "肯塔基零号公路": {
  "category": "独立佳作",
  "studio": "Cardboard Computer",
  "alias": "Kentucky Route Zero: PC Edition",
  "search": "Kentucky Route Zero",
  "official": "https://kentuckyroutezero.com",
  "entry": "游戏官网"
 },
 "Neva": {
  "category": "独立佳作",
  "studio": "Nomada Studio",
  "search": "Neva",
  "official": "https://www.neva.game",
  "entry": "游戏官网"
 },
 "风来之国": {
  "category": "独立佳作",
  "studio": "Pixpil",
  "alias": "Eastward",
  "search": "Eastward",
  "official": "https://eastwardgame.com/",
  "entry": "游戏官网"
 },
 "小丑牌": {
  "category": "独立佳作",
  "studio": "LocalThunk",
  "alias": "Balatro",
  "search": "Balatro",
  "official": "https://www.playbalatro.com/",
  "entry": "游戏官网"
 },
 "杀戮尖塔": {
  "category": "独立佳作",
  "studio": "Mega Crit",
  "alias": "Slay the Spire",
  "series": "杀戮尖塔",
  "search": "Slay the Spire",
  "official": "https://store.steampowered.com/app/646570/",
  "entry": "官方商店"
 },
 "死亡细胞": {
  "category": "独立佳作",
  "studio": "Motion Twin",
  "alias": "Dead Cells",
  "search": "Dead Cells",
  "official": "https://dead-cells.com/",
  "entry": "游戏官网"
 },
 "死亡之门": {
  "category": "独立佳作",
  "studio": "Acid Nerve",
  "alias": "Death's Door",
  "search": "Death's Door",
  "official": "https://playdeathsdoor.com",
  "entry": "游戏官网"
 },
 "双点校园": {
  "category": "独立佳作",
  "studio": "Two Point Studios",
  "alias": "Two Point Campus",
  "series": "双点",
  "search": "Two Point Campus",
  "official": "https://www.twopointstudios.com/en/games/two-point-campus",
  "entry": "游戏官网"
 },
 "TUNIC": {
  "category": "独立佳作",
  "studio": "TUNIC Team",
  "search": "TUNIC",
  "official": "https://www.tunicgame.com/",
  "entry": "游戏官网"
 },
 "史丹利的寓言": {
  "category": "独立佳作",
  "studio": "Galactic Cafe",
  "alias": "The Stanley Parable",
  "search": "The Stanley Parable",
  "official": "https://stanleyparable.com",
  "entry": "游戏官网"
 },
 "艾迪芬奇的记忆": {
  "category": "独立佳作",
  "studio": "Giant Sparrow",
  "alias": "What Remains of Edith Finch",
  "search": "What Remains of Edith Finch",
  "official": "https://annapurnainteractive.com/en/games/what-remains-of-edith-finch",
  "entry": "游戏官网"
 },
 "极圈以南": {
  "category": "独立佳作",
  "studio": "State of Play",
  "alias": "South of the Circle",
  "search": "South of the Circle",
  "official": "https://store.steampowered.com/app/1811040/",
  "entry": "官方商店"
 },
 "动物井": {
  "category": "独立佳作",
  "studio": "Billy Basso",
  "alias": "ANIMAL WELL",
  "search": "ANIMAL WELL",
  "official": "https://www.animalwell.net",
  "entry": "游戏官网"
 },
 "GRIME": {
  "category": "独立佳作",
  "studio": "Clover Bite",
  "search": "GRIME",
  "official": "https://store.steampowered.com/app/1123050/",
  "entry": "官方商店"
 },
 "九日": {
  "category": "独立佳作",
  "studio": "RedCandleGames",
  "alias": "Nine Sols",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "Nine Sols",
  "official": "https://shop.redcandlegames.com/app/nine-sols",
  "entry": "游戏官网"
 },
 "山河旅探": {
  "category": "国风 · 仙侠",
  "studio": "OMEGAMES STUDIO",
  "alias": "Murders on the Yangtze River 国风 仙侠 武侠 东方美学",
  "tags": [
   "独立佳作"
  ],
  "search": "Murders on the Yangtze River",
  "official": "https://resource.itaotuo.com/website/shanhelvtan/index.html",
  "entry": "游戏官网"
 },
 "渔帆暗涌": {
  "category": "独立佳作",
  "studio": "Black Salt Games",
  "alias": "DREDGE",
  "search": "DREDGE",
  "official": "https://www.dredge.game/",
  "entry": "游戏官网"
 },
 "潜水员戴夫": {
  "category": "独立佳作",
  "studio": "MINTROCKET",
  "alias": "DAVE THE DIVER",
  "search": "DAVE THE DIVER",
  "official": "https://www.playstation.com/en-us/games/dave-the-diver/",
  "entry": "游戏官网"
 },
 "灵魂摆渡人": {
  "category": "独立佳作",
  "studio": "Thunder Lotus",
  "alias": "Spiritfarer®: Farewell Edition",
  "search": "Spiritfarer",
  "official": "https://thunderlotusgames.com/spiritfarer",
  "entry": "游戏官网"
 },
 "画中世界": {
  "category": "独立佳作",
  "studio": "Buried Signal",
  "alias": "Gorogoa",
  "search": "Gorogoa",
  "official": "https://annapurnainteractive.com/games/gorogoa",
  "entry": "游戏官网"
 },
 "传送门 2": {
  "category": "独立佳作",
  "studio": "Valve",
  "alias": "Portal 2",
  "search": "Portal 2",
  "official": "https://www.thinkwithportals.com/",
  "entry": "游戏官网"
 },
 "见证者": {
  "category": "独立佳作",
  "studio": "Thekla, Inc.",
  "alias": "The Witness",
  "search": "The Witness",
  "official": "https://the-witness.net/",
  "entry": "游戏官网"
 },
 "机械迷城": {
  "category": "独立佳作",
  "studio": "Amanita Design",
  "alias": "Machinarium",
  "search": "Machinarium",
  "official": "https://amanita-design.net/games/machinarium.html",
  "entry": "游戏官网"
 },
 "Braid 时空幻境": {
  "category": "独立佳作",
  "studio": "Number None",
  "alias": "Braid",
  "search": "Braid",
  "official": "https://braid-game.com",
  "entry": "游戏官网"
 },
 "文明 6": {
  "category": "策略模拟",
  "studio": "Firaxis Games / Aspyr (Mac) / Aspyr (Linux)",
  "alias": "Sid Meier’s Civilization® VI",
  "search": "Sid Meier’s Civilization VI",
  "official": "https://store.steampowered.com/app/289070/",
  "entry": "官方商店"
 },
 "冰汽时代": {
  "category": "策略模拟",
  "studio": "11 bit studios",
  "alias": "Frostpunk",
  "series": "冰汽时代",
  "search": "Frostpunk",
  "official": "https://store.steampowered.com/app/323190/",
  "entry": "官方商店"
 },
 "冰汽时代 2": {
  "category": "策略模拟",
  "studio": "11 bit studios",
  "alias": "Frostpunk 2",
  "series": "冰汽时代",
  "search": "Frostpunk 2",
  "official": "https://store.steampowered.com/app/1601580/",
  "entry": "官方商店"
 },
 "全面战争：三国": {
  "category": "策略模拟",
  "studio": "CREATIVE ASSEMBLY / Feral Interactive (Mac) / Feral Interactive (Linux)",
  "alias": "Total War: THREE KINGDOMS",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "Total War: THREE KINGDOMS",
  "official": "https://store.steampowered.com/app/779340/",
  "entry": "官方商店"
 },
 "星露谷物语": {
  "category": "策略模拟",
  "studio": "ConcernedApe",
  "alias": "Stardew Valley",
  "search": "Stardew Valley",
  "official": "https://www.stardewvalley.net",
  "entry": "游戏官网"
 },
 "城市：天际线": {
  "category": "策略模拟",
  "studio": "Colossal Order",
  "alias": "Cities: Skylines",
  "search": "Cities: Skylines",
  "official": "https://www.paradoxinteractive.com/games/cities-skylines/about",
  "entry": "游戏官网"
 },
 "动物园之星": {
  "category": "策略模拟",
  "studio": "Frontier Developments",
  "alias": "Planet Zoo",
  "search": "Planet Zoo",
  "official": "https://store.steampowered.com/app/703080/",
  "entry": "官方商店"
 },
 "双点博物馆": {
  "category": "策略模拟",
  "studio": "Two Point Studios",
  "alias": "Two Point Museum",
  "series": "双点",
  "search": "Two Point Museum",
  "official": "https://www.twopointstudios.com/en/games/two-point-museum",
  "entry": "游戏官网"
 },
 "泰拉瑞亚": {
  "category": "策略模拟",
  "studio": "Re-Logic",
  "alias": "Terraria",
  "search": "Terraria",
  "official": "https://www.terraria.org/",
  "entry": "游戏官网"
 },
 "戴森球计划": {
  "category": "策略模拟",
  "studio": "Youthcat Studio",
  "alias": "Dyson Sphere Program",
  "search": "Dyson Sphere Program",
  "official": "https://store.steampowered.com/app/1366540/",
  "entry": "官方商店"
 },
 "杀戮尖塔 2": {
  "category": "策略模拟",
  "studio": "Mega Crit",
  "alias": "Slay the Spire 2",
  "series": "杀戮尖塔",
  "search": "Slay the Spire 2",
  "official": "https://store.steampowered.com/app/2868840/",
  "entry": "官方商店"
 },
 "生化危机 2 重制版": {
  "category": "恐怖悬疑",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Resident Evil 2",
  "series": "生化危机",
  "search": "Resident Evil 2",
  "official": "https://www.playstation.com/en-us/games/resident-evil-2/",
  "entry": "游戏官网"
 },
 "生化危机 4 重制版": {
  "category": "恐怖悬疑",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Resident Evil 4",
  "series": "生化危机",
  "search": "Resident Evil 4",
  "official": "https://www.residentevil.com/re4/",
  "entry": "游戏官网"
 },
 "生化危机 8：村庄": {
  "category": "恐怖悬疑",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Resident Evil Village",
  "series": "生化危机",
  "search": "Resident Evil Village",
  "official": "https://www.residentevil.com/village/",
  "entry": "游戏官网"
 },
 "生化危机 9：安魂曲": {
  "category": "恐怖悬疑",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Resident Evil Requiem",
  "series": "生化危机",
  "search": "Resident Evil Requiem",
  "official": "https://www.residentevil.com/requiem",
  "entry": "游戏官网"
 },
 "寂静岭 2 重制版": {
  "category": "恐怖悬疑",
  "studio": "Bloober Team SA",
  "alias": "SILENT HILL 2",
  "series": "寂静岭",
  "search": "SILENT HILL 2",
  "official": "https://www.konami.com/games/silenthill/2r/",
  "entry": "游戏官网"
 },
 "寂静岭 f": {
  "category": "恐怖悬疑",
  "studio": "NeoBards Entertainment Ltd.",
  "alias": "SILENT HILL f",
  "series": "寂静岭",
  "search": "SILENT HILL f",
  "official": "https://www.konami.com/games/silenthill/f/",
  "entry": "游戏官网"
 },
 "死亡空间 重制版": {
  "category": "恐怖悬疑",
  "studio": "Motive",
  "alias": "Dead Space",
  "search": "Dead Space",
  "official": "https://www.ea.com/games/dead-space/dead-space",
  "entry": "游戏官网"
 },
 "瘟疫传说：安魂曲": {
  "category": "恐怖悬疑",
  "studio": "Asobo Studio",
  "alias": "A Plague Tale: Requiem",
  "search": "A Plague Tale: Requiem",
  "official": "https://www.focus-entmt.com/games/a-plague-tale-requiem",
  "entry": "游戏官网"
 },
 "心灵杀手": {
  "category": "恐怖悬疑",
  "studio": "Remedy Entertainment",
  "alias": "Alan Wake",
  "series": "心灵杀手",
  "search": "Alan Wake",
  "official": "https://www.remedygames.com/games/alan-wake",
  "entry": "游戏官网"
 },
 "街头霸王 6": {
  "category": "格斗竞速",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Street Fighter™ 6",
  "search": "Street Fighter 6",
  "official": "https://www.streetfighter.com/6/en-us/",
  "entry": "游戏官网"
 },
 "罪恶装备 奋战": {
  "category": "格斗竞速",
  "studio": "Arc System Works",
  "alias": "GUILTY GEAR -STRIVE-",
  "search": "GUILTY GEAR -STRIVE-",
  "official": "https://www.guiltygear.com/ggst/jp/",
  "entry": "游戏官网"
 },
 "铁拳 8": {
  "category": "格斗竞速",
  "studio": "Bandai Namco Studios Inc.",
  "alias": "TEKKEN 8",
  "search": "TEKKEN 8",
  "official": "https://tk8.tekken-official.jp/",
  "entry": "游戏官网"
 },
 "极限竞速：地平线 5": {
  "category": "格斗竞速",
  "studio": "Playground Games",
  "alias": "Forza Horizon 5",
  "series": "极限竞速",
  "search": "Forza Horizon 5",
  "official": "https://forza.net/horizon5",
  "entry": "游戏官网"
 },
 "极限竞速：地平线 4": {
  "category": "格斗竞速",
  "studio": "Playground Games",
  "alias": "Forza Horizon 4",
  "series": "极限竞速",
  "search": "Forza Horizon 4",
  "official": "https://forza.net/horizon4",
  "entry": "游戏官网"
 },
 "极品飞车：不羁": {
  "category": "格斗竞速",
  "studio": "Criterion Games",
  "alias": "Need for Speed™ Unbound",
  "search": "Need for Speed Unbound",
  "official": "https://www.ea.com/games/need-for-speed/need-for-speed-unbound/",
  "entry": "游戏官网"
 },
 "永劫无间": {
  "category": "国风 · 仙侠",
  "studio": "网易游戏",
  "alias": "NARAKA: BLADEPOINT 国风 仙侠 武侠 东方美学",
  "tags": [
   "格斗竞速",
   "动作冒险"
  ],
  "series": "永劫无间",
  "search": "Naraka Bladepoint",
  "study": "看墨迹的方向怎样接上武器的动势，再比较实机场景里的角色剪影与天空留白。",
  "official": "https://www.yjwujian.cn/",
  "entry": "游戏官网"
 },
 "恋与深空": {
  "category": "女性向",
  "studio": "叠纸游戏",
  "alias": "Love and Deepspace",
  "search": "Love and Deepspace",
  "study": "把同一角色的冷暖光近景并排，注意眼窝、鼻梁与下颌的亮暗过渡。看肩颈前景和浅景深怎样拉近观看距离。",
  "official": "https://deepspace.papegames.com/",
  "entry": "游戏官网"
 },
 "世界之外": {
  "category": "女性向",
  "studio": "网易游戏",
  "study": "同样是靠近窗户的人物，比较暖色纱帘、雨伞、夜窗和斜阳怎么改变面部的受光范围。",
  "search": "世界之外",
  "official": "https://world.163.com/",
  "entry": "游戏官网"
 },
 "时空中的绘旅人": {
  "category": "女性向",
  "studio": "网易游戏",
  "study": "把相近主题的卡面并排，比较花叶、衣摆和建筑线条怎样围合人物并延伸画外空间。",
  "search": "Lovebrush Chronicles",
  "official": "https://hlr.163.com",
  "entry": "游戏官网"
 },
 "未定事件簿": {
  "category": "女性向",
  "studio": "米哈游",
  "tags": [
   "二游"
  ],
  "study": "观察叙事插图如何安排手部与近处物件，找出环境线索，再比较角色面部的亮度与文字留白。",
  "search": "Tears of Themis",
  "official": "https://wd.mihoyo.com/",
  "entry": "游戏官网"
 },
 "如鸢": {
  "category": "女性向",
  "studio": "灵犀互娱",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "如鸢",
  "official": "https://yuan.lingxigames.com",
  "entry": "游戏官网"
 },
 "花亦山心之月": {
  "category": "女性向",
  "studio": "朝夕光年",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "花亦山心之月",
  "official": "https://flower.nvsgames.cn/",
  "entry": "游戏官网"
 },
 "遇见逆水寒": {
  "category": "女性向",
  "studio": "网易游戏",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "遇见逆水寒",
  "official": "https://yujian.163.com/",
  "entry": "游戏官网"
 },
 "奇迹暖暖": {
  "category": "女性向",
  "studio": "叠纸游戏",
  "series": "暖暖",
  "study": "把注意力放在二维服装的外轮廓，比较发饰、肩线和裙摆上的细节如何按视觉重量分配。",
  "search": "Miracle Nikki",
  "official": "https://qjnn.qq.com/",
  "entry": "游戏官网"
 },
 "暖暖环游世界": {
  "category": "女性向",
  "studio": "叠纸游戏",
  "alias": "暖暖环游世界-遇见才是开始",
  "series": "暖暖",
  "study": "比较简单背景中的衣饰轮廓与留白，观察穿搭界面的图标和分类怎样围绕人物布置。",
  "search": "暖暖环游世界",
  "official": "https://apps.apple.com/cn/app/id1179688896",
  "entry": "官方商店"
 },
 "食物语": {
  "category": "女性向",
  "studio": "广州天梯网络科技有限公司",
  "alias": "食物语-陪伴版",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "The Tale of Food",
  "official": "https://apps.apple.com/cn/app/id1388867723",
  "entry": "官方商店"
 },
 "螺旋圆舞曲": {
  "category": "女性向",
  "studio": "杭州十字星",
  "search": "Helix Waltz",
  "official": "https://www.taptap.cn/app/71617",
  "entry": "TapTap"
 },
 "绝对演绎": {
  "category": "女性向",
  "studio": "网易游戏",
  "search": "绝对演绎",
  "official": "https://apps.apple.com/cn/app/id1527690704",
  "entry": "官方商店"
 },
 "原神": {
  "category": "二游",
  "studio": "米哈游",
  "alias": "Genshin Impact",
  "tags": [
   "开放世界"
  ],
  "search": "Genshin Impact",
  "study": "从蒙德的红屋顶看到雪山冷雾。找出每张远景里最先被看见的地标，比较道路、山脊和天空怎样指向它。",
  "official": "https://ys.mihoyo.com/",
  "entry": "游戏官网"
 },
 "崩坏学园2": {
  "category": "二游",
  "studio": "米哈游",
  "series": "崩坏",
  "study": "比较小比例人物和关卡背景的明暗，观察轮廓与描边如何在密集特效中维持辨识度。",
  "search": "Guns GirlZ",
  "official": "https://www.benghuai.com/",
  "entry": "游戏官网"
 },
 "崩坏：星穹铁道": {
  "category": "二游",
  "studio": "米哈游",
  "alias": "Honkai Star Rail 崩铁 星铁",
  "series": "崩坏",
  "search": "Honkai Star Rail",
  "study": "沿车厢、站台或街道的透视找角色站位。看人物立绘的斜线、特效和界面上的强调色怎样互相呼应。",
  "official": "https://sr.mihoyo.com/",
  "entry": "游戏官网"
 },
 "绝区零": {
  "category": "二游",
  "studio": "米哈游",
  "alias": "Zenless Zone Zero ZZZ",
  "search": "Zenless Zone Zero",
  "study": "把大色块的角色海报与街头实景对照。观察粗字体、符号和人物剪影怎样错开，给视线留出落点。",
  "official": "https://zzz.mihoyo.com/main",
  "entry": "游戏官网"
 },
 "星布谷地": {
  "category": "二游",
  "studio": "米哈游",
  "study": "圆润的小比例角色与高彩度道具共用画面，比较暖色信号和大片低对比地面如何让视线停住。",
  "search": "星布谷地",
  "official": "https://planet.mihoyo.com/home",
  "entry": "游戏官网"
 },
 "崩坏：因缘精灵": {
  "category": "二游",
  "studio": "米哈游",
  "series": "崩坏",
  "study": "比较精灵的轮廓、头身比例和配色。遮住表情后，再看姿态和色块能否传达角色性格。",
  "search": "Honkai Nexus Anima",
  "official": "https://yyjl.mihoyo.com/",
  "entry": "游戏官网"
 },
 "来自星尘": {
  "category": "二游",
  "studio": "鹰角网络",
  "study": "观察异星地貌和服饰中的几何结构。比较冷蓝夜景里的亮色材质与远处轮廓如何建立层次。",
  "search": "Ex Astris",
  "official": "https://exa.hypergryph.com/",
  "entry": "游戏官网"
 },
 "战双帕弥什": {
  "category": "二游",
  "studio": "库洛游戏",
  "alias": "Punishing Gray Raven 战双",
  "search": "Punishing Gray Raven",
  "study": "看机械关节怎样顺着人体动作排列，再比较战损材质、红色警戒光和灰白背景之间的明度关系。",
  "official": "https://pns.kurogame.com/",
  "entry": "游戏官网"
 },
 "碧蓝航线": {
  "category": "二游",
  "studio": "哔哩哔哩游戏",
  "search": "Azur Lane",
  "official": "https://game.bilibili.com/blhx/",
  "entry": "游戏官网"
 },
 "蔚蓝档案": {
  "category": "二游",
  "studio": "上海星啸",
  "search": "Blue Archive",
  "official": "https://bluearchive-cn.com/",
  "entry": "游戏官网"
 },
 "少女前线2：追放": {
  "category": "二游",
  "studio": "散爆网络",
  "search": "Girls Frontline 2 Exilium",
  "official": "https://gf2.sunborngame.com",
  "entry": "游戏官网"
 },
 "初音未来：缤纷舞台": {
  "category": "二游",
  "search": "Project Sekai",
  "official": "https://pjsk.nvsgames.cn/",
  "entry": "游戏官网"
 },
 "胜利女神：新的希望": {
  "category": "二游",
  "search": "Goddess of Victory Nikke",
  "official": "https://nikke.qq.com/",
  "entry": "游戏官网"
 },
 "命运-冠位指定": {
  "category": "二游",
  "studio": "哔哩哔哩游戏",
  "alias": "命运-冠位指定（Fate/Grand Order）",
  "search": "Fate Grand Order",
  "official": "https://game.bilibili.com/fgo/",
  "entry": "游戏官网"
 },
 "深空之眼": {
  "category": "二游",
  "studio": "Xiamen YongShi Technology Co.,Ltd.",
  "search": "Aether Gazer",
  "official": "https://skzy.ys4fun.com/",
  "entry": "游戏官网"
 },
 "交错战线": {
  "category": "二游",
  "studio": "Guangzhou Megagame Technology Co.,Ltd.",
  "search": "Cross Core",
  "official": "https://www.megagamelog.com/",
  "entry": "游戏官网"
 },
 "尘白禁区": {
  "category": "二游",
  "studio": "西山居",
  "search": "Snowbreak Containment Zone",
  "official": "https://www.cbjq.com/",
  "entry": "游戏官网"
 },
 "无期迷途": {
  "category": "二游",
  "studio": "AISNO Games",
  "alias": "无期迷途-MBCC特别庆典",
  "search": "Path to Nowhere",
  "official": "https://wqmt.aisnogames.com/home",
  "entry": "游戏官网"
 },
 "异环": {
  "category": "二游",
  "studio": "完美世界游戏",
  "search": "Neverness to Everness",
  "official": "https://yh.wanmei.com/",
  "entry": "游戏官网"
 },
 "公主连结": {
  "category": "二游",
  "studio": "哔哩哔哩游戏",
  "alias": "公主连结Re:Dive",
  "search": "Princess Connect Re Dive",
  "official": "https://game.bilibili.com/pcr/",
  "entry": "游戏官网"
 },
 "闪耀！优俊少女": {
  "category": "二游",
  "studio": "哔哩哔哩游戏",
  "search": "Uma Musume",
  "official": "https://umamusume.jp/",
  "entry": "游戏官网"
 },
 "物华弥新": {
  "category": "二游",
  "studio": "哔哩哔哩游戏",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "物华弥新",
  "official": "https://wh.cipaishe.com/",
  "entry": "游戏官网"
 },
 "白荆回廊": {
  "category": "二游",
  "alias": "白荆回廊——古剑奇谭",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "Ash Echoes",
  "official": "https://seed.qq.com/",
  "entry": "游戏官网"
 },
 "王者荣耀": {
  "category": "MOBA",
  "studio": "腾讯游戏",
  "study": "从红衣角色的明暗轮廓看到峡谷的石刻和河道，比较特写与俯视镜头里各自需要保留的细节。",
  "search": "Honor of Kings",
  "official": "https://pvp.qq.com/",
  "entry": "游戏官网"
 },
 "英雄联盟手游": {
  "category": "MOBA",
  "studio": "拳头游戏",
  "series": "英雄联盟",
  "search": "League of Legends Wild Rift",
  "official": "https://lolm.qq.com/",
  "entry": "游戏官网"
 },
 "决战！平安京": {
  "category": "MOBA",
  "studio": "网易游戏",
  "search": "Onmyoji Arena",
  "official": "https://moba.163.com/",
  "entry": "游戏官网"
 },
 "曙光英雄": {
  "category": "MOBA",
  "studio": "JJWorld(Beijing) Network Technology Company Limited",
  "alias": "曙光英雄-张角重做归来",
  "search": "曙光英雄",
  "official": "https://www.vs.cn/",
  "entry": "游戏官网"
 },
 "英魂之刃": {
  "category": "MOBA",
  "studio": "福建省天晴互动娱乐",
  "alias": "英魂之刃-5V5公平竞技MOBA手游",
  "search": "Heroes Evolved",
  "official": "https://yhkd.99.com",
  "entry": "游戏官网"
 },
 "决胜巅峰": {
  "category": "MOBA",
  "studio": "YILIN GAMES",
  "alias": "Mobile Legends Bang Bang MLBB",
  "search": "Mobile Legends Bang Bang",
  "official": "https://df.moonton.com/home",
  "entry": "游戏官网"
 },
 "荒野乱斗": {
  "category": "多人竞技",
  "studio": "Supercell",
  "search": "Brawl Stars",
  "official": "https://bs.qq.com/",
  "entry": "游戏官网"
 },
 "第五人格": {
  "category": "多人竞技",
  "studio": "网易游戏",
  "search": "Identity V",
  "official": "https://id5.163.com/",
  "entry": "游戏官网"
 },
 "蛋仔派对": {
  "category": "多人竞技",
  "studio": "网易游戏",
  "search": "Eggy Party",
  "official": "https://party.163.com/",
  "entry": "游戏官网"
 },
 "和平精英": {
  "category": "射击竞技",
  "studio": "腾讯游戏",
  "search": "Game for Peace",
  "official": "https://gp.qq.com/",
  "entry": "游戏官网"
 },
 "无畏契约：源能行动": {
  "category": "射击竞技",
  "studio": "腾讯游戏",
  "search": "Valorant Mobile",
  "official": "https://valm.qq.com/",
  "entry": "游戏官网"
 },
 "我的世界": {
  "category": "开放世界",
  "studio": "Mojang Studios",
  "alias": "我的世界：移动版",
  "search": "Minecraft",
  "official": "https://mc.163.com/",
  "entry": "游戏官网"
 },
 "明日之后": {
  "category": "开放世界",
  "studio": "网易游戏",
  "search": "LifeAfter",
  "official": "https://mrzh.163.com/",
  "entry": "游戏官网"
 },
 "逆水寒": {
  "category": "国风 · 仙侠",
  "studio": "网易游戏",
  "tags": [
   "开放世界"
  ],
  "alias": "Justice Online Sword of Justice 逆水寒手游",
  "study": "从粉色山谷到雪景，比较人物相对山体的大小。注意远处建筑如何靠逐层变浅的轮廓融进雾气。",
  "search": "Sword of Justice",
  "official": "https://h.163.com/",
  "entry": "游戏官网"
 },
 "剑网3无界": {
  "category": "国风 · 仙侠",
  "studio": "西山居",
  "tags": [
   "开放世界"
  ],
  "alias": "国风 仙侠 武侠 东方美学",
  "search": "JX3",
  "official": "https://jx3.xoyo.com/",
  "entry": "游戏官网"
 },
 "天涯明月刀": {
  "category": "国风 · 仙侠",
  "studio": "腾讯游戏",
  "alias": "天涯明月刀·世界 国风 仙侠 武侠 东方美学",
  "tags": [
   "开放世界"
  ],
  "search": "Moonlight Blade",
  "official": "https://ty.qq.com/",
  "entry": "游戏官网"
 },
 "梦幻西游": {
  "category": "国风 · 仙侠",
  "studio": "网易游戏",
  "tags": [
   "角色扮演"
  ],
  "alias": "国风 仙侠 武侠 东方美学",
  "search": "Fantasy Westward Journey",
  "official": "https://xyq.163.com/",
  "entry": "游戏官网",
  "study": "看云气、灯笼和飞羽如何在人群中连出一条线，再比较金色亮部在白天和夜晚的面积。"
 },
 "森之国度": {
  "category": "角色扮演",
  "search": "森之国度",
  "official": "https://apps.apple.com/cn/app/id6450349915",
  "entry": "官方商店"
 },
 "金铲铲之战": {
  "category": "策略模拟",
  "studio": "腾讯游戏",
  "search": "金铲铲之战",
  "official": "https://jcc.qq.com/",
  "entry": "游戏官网"
 },
 "炉石传说": {
  "category": "策略模拟",
  "studio": "暴雪娱乐",
  "alias": "炉石传说：魔兽英雄传",
  "search": "Hearthstone",
  "official": "https://hs.blizzard.cn/",
  "entry": "游戏官网"
 },
 "部落冲突": {
  "category": "策略模拟",
  "studio": "Supercell",
  "alias": "部落冲突（Clash of Clans）",
  "search": "Clash of Clans",
  "official": "https://supercell.com/en/games/clashofclans/",
  "entry": "游戏官网"
 },
 "皇室战争": {
  "category": "策略模拟",
  "studio": "Supercell",
  "alias": "部落冲突：皇室战争（CR）",
  "search": "Clash Royale",
  "official": "https://supercell.com/en/games/clashroyale/",
  "entry": "游戏官网"
 },
 "三国志·战略版": {
  "category": "策略模拟",
  "studio": "灵犀互娱",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "三国志·战略版",
  "official": "https://sgz.ejoy.com",
  "entry": "游戏官网"
 },
 "星绘友晴天": {
  "category": "策略模拟",
  "studio": "网易游戏",
  "search": "Planet Party Time",
  "official": "https://store.steampowered.com/app/3384570/",
  "entry": "官方商店"
 },
 "墨境": {
  "category": "国风 · 仙侠",
  "studio": "Leap Studio",
  "alias": "Realm of Ink 国风 仙侠 武侠 东方美学",
  "search": "Realm of Ink",
  "official": "https://store.steampowered.com/app/2597080/",
  "entry": "官方商店"
 },
 "逸剑风云决": {
  "category": "国风 · 仙侠",
  "studio": "The Swordman Studio",
  "alias": "Wandering Sword 国风 仙侠 武侠 东方美学",
  "search": "Wandering Sword",
  "official": "https://store.steampowered.com/app/1876890/",
  "entry": "官方商店"
 },
 "古剑奇谭三": {
  "category": "国风 · 仙侠",
  "studio": "上海烛龙信息科技有限公司 / Aurogon Shanghai",
  "alias": "Gujian3(古剑奇谭三) 国风 仙侠 武侠 东方美学",
  "series": "古剑奇谭",
  "search": "Gujian 3",
  "official": "https://gjqt3.wangyuan.com/",
  "entry": "游戏官网"
 },
 "古剑奇谭": {
  "category": "国风 · 仙侠",
  "studio": "上海烛龙信息科技有限公司 / Aurogon Shanghai",
  "alias": "古剑奇谭(GuJian) 国风 仙侠 武侠 东方美学",
  "series": "古剑奇谭",
  "search": "GuJian",
  "official": "https://gjqt.wangyuan.com/index.shtml",
  "entry": "游戏官网"
 },
 "古剑奇谭二": {
  "category": "国风 · 仙侠",
  "studio": "上海烛龙信息科技有限公司 / Aurogon Shanghai",
  "alias": "古剑奇谭二(GuJian2) 国风 仙侠 武侠 东方美学",
  "series": "古剑奇谭",
  "search": "GuJian 2",
  "official": "https://gjqt.wangyuan.com/gj2/index.shtml",
  "entry": "游戏官网"
 },
 "仙剑奇侠传七": {
  "category": "国风 · 仙侠",
  "studio": "软星科技(SoftStarlight)",
  "alias": "Sword and Fairy 7 国风 仙侠 武侠 东方美学",
  "series": "仙剑奇侠传",
  "search": "Sword and Fairy 7",
  "official": "https://store.steampowered.com/app/1543030/",
  "entry": "官方商店"
 },
 "轩辕剑柒": {
  "category": "国风 · 仙侠",
  "studio": "SOFTSTAR / DOMO Studio",
  "alias": "Xuan-Yuan Sword VII 国风 仙侠 武侠 东方美学",
  "search": "Xuan-Yuan Sword VII",
  "official": "https://store.steampowered.com/app/1249800/",
  "entry": "官方商店"
 },
 "神舞幻想": {
  "category": "国风 · 仙侠",
  "studio": "北京九鳳信息科技有限公司",
  "alias": "神舞幻想 Faith of Danschant 国风 仙侠 武侠 东方美学",
  "search": "Faith of Danschant",
  "official": "https://swhx.wangyuan.com",
  "entry": "游戏官网"
 },
 "山海旅人": {
  "category": "国风 · 仙侠",
  "studio": "MistyMountainStudio",
  "alias": "The Rewinder 国风 仙侠 武侠 东方美学",
  "series": "山海旅人",
  "search": "The Rewinder",
  "official": "https://store.steampowered.com/app/1161170/",
  "entry": "官方商店"
 },
 "暖雪": {
  "category": "国风 · 仙侠",
  "studio": "BadMudStudio",
  "alias": "暖雪 Warm Snow 国风 仙侠 武侠 东方美学",
  "search": "Warm Snow",
  "official": "https://game.bilibili.com/warmsnow",
  "entry": "游戏官网"
 },
 "鬼谷八荒": {
  "category": "国风 · 仙侠",
  "studio": "鬼谷工作室",
  "alias": "鬼谷八荒 Tale of Immortal 国风 仙侠 武侠 东方美学",
  "search": "Tale of Immortal",
  "official": "https://store.steampowered.com/app/1468810/",
  "entry": "官方商店"
 },
 "了不起的修仙模拟器": {
  "category": "国风 · 仙侠",
  "studio": "GSQ Games",
  "alias": "Amazing Cultivation Simulator 国风 仙侠 武侠 东方美学",
  "search": "Amazing Cultivation Simulator",
  "official": "https://store.steampowered.com/app/955900/",
  "entry": "官方商店"
 },
 "活侠传": {
  "category": "国风 · 仙侠",
  "studio": "Obb Studio Inc.",
  "alias": "Legend of Mortal 国风 仙侠 武侠 东方美学",
  "search": "Legend of Mortal",
  "official": "https://store.steampowered.com/app/1859910/",
  "entry": "官方商店"
 },
 "大侠立志传": {
  "category": "国风 · 仙侠",
  "studio": "半瓶醋工作室（Half Amateur Studio）",
  "alias": "Hero's Adventure: Road to Passion 国风 仙侠 武侠 东方美学",
  "search": "Hero's Adventure: Road to Passion",
  "official": "https://store.steampowered.com/app/1948980/",
  "entry": "官方商店"
 },
 "太吾绘卷": {
  "category": "国风 · 仙侠",
  "studio": "ConchShip Games",
  "alias": "The Scroll of Taiwu 国风 仙侠",
  "search": "The Scroll of Taiwu",
  "official": "https://www.conchship.com.cn/",
  "entry": "游戏官网"
 },
 "天命奇御二": {
  "category": "国风 · 仙侠",
  "studio": "JSL Entertainment",
  "alias": "Fate Seeker II 国风 仙侠 武侠 东方美学",
  "search": "Fate Seeker II",
  "official": "https://tm2.jslgame.com/",
  "entry": "游戏官网"
 },
 "影之刃零": {
  "category": "国风 · 仙侠",
  "studio": "灵游坊",
  "alias": "Phantom Blade Zero 国风 仙侠 武侠 东方美学",
  "tags": [
   "动作冒险"
  ],
  "search": "Phantom Blade Zero",
  "study": "留意雨雾中兵器交错的瞬间，火光和冷灰地面怎样拉开招式方向，建筑如何框住交战区。",
  "official": "https://pbz.s-game.com/",
  "entry": "游戏官网"
 },
 "仙剑奇侠传四：重制版": {
  "category": "国风 · 仙侠",
  "studio": "UP SOFTWARE",
  "alias": "Sword & Fairy: The Twin Blades 国风 仙侠 武侠 东方美学",
  "series": "仙剑奇侠传",
  "search": "Sword & Fairy: The Twin Blades",
  "official": "https://pal4r.cubejoy.com/",
  "entry": "游戏官网"
 },
 "蜀山：初章": {
  "category": "国风 · 仙侠",
  "studio": "重楼工作室",
  "alias": "《蜀山：初章》买断版 国风 仙侠 武侠 东方美学",
  "search": "蜀山：初章",
  "official": "https://store.steampowered.com/app/1461810/",
  "entry": "官方商店"
 },
 "紫塞秋风": {
  "category": "国风 · 仙侠",
  "studio": "甘肃嘉元数字科技有限公司",
  "alias": "The Wind Road 国风 仙侠 武侠 东方美学",
  "search": "The Wind Road",
  "official": "https://zsqf.fhyx.hk/",
  "entry": "游戏官网"
 },
 "河洛群侠传": {
  "category": "国风 · 仙侠",
  "studio": "香港商河洛互動娛樂股份有限公司",
  "alias": "河洛群俠傳 (Ho Tu Lo Shu ： The Books of Dragon) 国风 仙侠 武侠 东方美学",
  "search": "Ho Tu Lo Shu The Books of Dragon",
  "official": "https://hl.cubejoy.com/",
  "entry": "游戏官网"
 },
 "侠之道": {
  "category": "国风 · 仙侠",
  "studio": "香港商河洛互動娛樂股份有限公司",
  "alias": "Path Of Wuxia 国风 仙侠 武侠 东方美学",
  "search": "Path Of Wuxia",
  "official": "https://store.steampowered.com/app/1189630/",
  "entry": "官方商店"
 },
 "绝世好武功": {
  "category": "国风 · 仙侠",
  "studio": "HuanMos Game",
  "alias": "The Matchless Kungfu 国风 仙侠 武侠 东方美学",
  "search": "The Matchless Kungfu",
  "official": "https://game.bilibili.com/kungfu/",
  "entry": "游戏官网"
 },
 "明末：渊虚之羽": {
  "category": "国风 · 仙侠",
  "studio": "Leenzee",
  "alias": "WUCHANG: Fallen Feathers 国风 仙侠 武侠 东方美学",
  "search": "WUCHANG: Fallen Feathers",
  "official": "https://www.wuchanggame.com/",
  "entry": "游戏官网"
 },
 "师父": {
  "category": "国风 · 仙侠",
  "studio": "Sloclap",
  "alias": "Sifu 国风 仙侠 武侠 东方美学",
  "tags": [
   "动作冒险"
  ],
  "search": "Sifu",
  "official": "https://www.sifugame.com/",
  "entry": "游戏官网",
  "study": "看暖色块怎样托住出拳和闪避的剪影，再比较走廊、红色舞台与人群里的动作可读性。"
 },
 "饿殍：明末千里行": {
  "category": "国风 · 仙侠",
  "studio": "零创游戏(ZerocreationGame)",
  "alias": "The Hungry Lamb: Traveling in the Late Ming Dynasty 国风 仙侠 武侠 东方美学",
  "search": "The Hungry Lamb: Traveling in the Late Ming Dynasty",
  "official": "https://store.steampowered.com/app/2593370/",
  "entry": "官方商店"
 },
 "东方：平野孤鸿": {
  "category": "国风 · 仙侠",
  "studio": "珠海金山数字网络科技有限公司",
  "alias": "Ballads of Hongye: REBORN 国风 仙侠 武侠 东方美学",
  "search": "Ballads of Hongye: REBORN",
  "official": "https://store.steampowered.com/app/2656540/",
  "entry": "官方商店"
 },
 "山海旅人2": {
  "category": "国风 · 仙侠",
  "studio": "MistyMountainStudio",
  "alias": "The Rewinder 2 国风 仙侠 武侠 东方美学",
  "series": "山海旅人",
  "search": "The Rewinder 2",
  "official": "https://store.steampowered.com/app/2915490/",
  "entry": "官方商店"
 },
 "最终幻想 2": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY II Final Fantasy FF2",
  "series": "最终幻想",
  "search": "FINAL FANTASY II",
  "official": "https://ffpixelremaster.com/",
  "entry": "系列官网"
 },
 "最终幻想 3": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY III Final Fantasy FF3",
  "series": "最终幻想",
  "search": "FINAL FANTASY III",
  "official": "https://ffpixelremaster.com/",
  "entry": "系列官网"
 },
 "最终幻想 4": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY IV Final Fantasy FF4",
  "series": "最终幻想",
  "search": "FINAL FANTASY IV",
  "official": "https://ffpixelremaster.com/",
  "entry": "系列官网"
 },
 "最终幻想 5": {
  "category": "角色扮演",
  "studio": "史克威尔艾尼克斯",
  "alias": "FINAL FANTASY V Final Fantasy FF5",
  "series": "最终幻想",
  "search": "FINAL FANTASY V",
  "official": "https://ffpixelremaster.com/",
  "entry": "系列官网"
 },
 "星之海": {
  "category": "角色扮演",
  "studio": "Sabotage Studio",
  "alias": "Sea of Stars: Sunset Edition",
  "search": "Sea of Stars",
  "official": "https://seaofstarsgame.co",
  "entry": "游戏官网"
 },
 "纸嫁衣": {
  "category": "独立佳作",
  "studio": "HeartBeat Plus",
  "alias": "Paper Bride",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "Paper Bride",
  "official": "https://store.steampowered.com/app/1735950/",
  "entry": "官方商店"
 },
 "猫与众生": {
  "category": "独立佳作",
  "studio": "Cultic Games",
  "alias": "Cats and the Other Lives",
  "search": "Cats and the Other Lives",
  "official": "https://store.steampowered.com/app/1360390/",
  "entry": "官方商店"
 },
 "笼中窥梦": {
  "category": "独立佳作",
  "studio": "Optillusion",
  "alias": "Moncage",
  "search": "Moncage",
  "official": "https://store.steampowered.com/app/1195290/",
  "entry": "官方商店"
 },
 "三伏": {
  "category": "独立佳作",
  "studio": "Shiying Studio",
  "alias": "Sanfu",
  "search": "Sanfu",
  "official": "https://store.steampowered.com/app/1880330/",
  "entry": "官方商店"
 },
 "纪念碑谷 2": {
  "category": "独立佳作",
  "studio": "ustwo games",
  "alias": "Monument Valley 2",
  "series": "纪念碑谷",
  "search": "Monument Valley 2",
  "official": "https://www.monumentvalleygame.com/mv2",
  "entry": "游戏官网"
 },
 "小小梦魇": {
  "category": "独立佳作",
  "studio": "Tarsier Studios",
  "alias": "Little Nightmares",
  "series": "小小梦魇",
  "search": "Little Nightmares",
  "official": "https://en.bandainamcoent.eu/little-nightmares/little-nightmares",
  "entry": "游戏官网"
 },
 "无路之旅": {
  "category": "独立佳作",
  "studio": "Giant Squid",
  "alias": "The Pathless",
  "search": "The Pathless",
  "official": "https://thepathless.com/",
  "entry": "游戏官网"
 },
 "最后的篝火": {
  "category": "独立佳作",
  "studio": "Hello Games",
  "alias": "The Last Campfire",
  "search": "The Last Campfire",
  "official": "https://thelastcampfiregame.com",
  "entry": "游戏官网"
 },
 "黄泉之路": {
  "category": "独立佳作",
  "studio": "Leonard Menchiari / Flying Wild Hog",
  "alias": "Trek to Yomi",
  "search": "Trek to Yomi",
  "official": "https://trektoyomi.com",
  "entry": "游戏官网"
 },
 "大神 绝景版": {
  "category": "独立佳作",
  "studio": "CAPCOM Co., Ltd.",
  "alias": "Okami HD",
  "classic": true,
  "search": "Okami HD",
  "official": "https://www.capcom-games.com/o-kami/",
  "entry": "游戏官网"
 },
 "烟火": {
  "category": "独立佳作",
  "studio": "Shiying Studio",
  "alias": "Firework",
  "search": "Firework",
  "official": "https://store.steampowered.com/app/1288310/",
  "entry": "官方商店"
 },
 "归龙潮": {
  "category": "二游",
  "studio": "上海好玩橙信息科技有限公司",
  "tags": [
   "国风 · 仙侠"
  ],
  "search": "归龙潮",
  "official": "https://store.steampowered.com/app/3823010/",
  "entry": "官方商店"
 },
 "天穗之咲稻姬": {
  "category": "二游",
  "studio": "Edelweiss",
  "alias": "Sakuna: Of Rice and Ruin",
  "search": "Sakuna: Of Rice and Ruin",
  "official": "https://www.marv.jp/special/game/sakuna/",
  "entry": "游戏官网"
 },
 "侠盗猎车手：罪恶都市": {
  "category": "开放世界",
  "studio": "Rockstar Games",
  "alias": "Grand Theft Auto: Vice City – The Definitive Edition",
  "series": "侠盗猎车手",
  "search": "Grand Theft Auto: Vice City",
  "official": "https://www.rockstargames.com/games/vicecity",
  "entry": "游戏官网"
 },
 "侠盗猎车手：圣安地列斯": {
  "category": "开放世界",
  "studio": "Rockstar Games",
  "alias": "Grand Theft Auto: San Andreas – The Definitive Edition",
  "series": "侠盗猎车手",
  "search": "Grand Theft Auto: San Andreas",
  "official": "https://www.rockstargames.com/games/sanandreas",
  "entry": "游戏官网"
 },
 "塞尔达传说 王国之泪": {
  "category": "开放世界",
  "studio": "任天堂",
  "alias": "the-legend-of-zelda-tears-of-the-kingdom-switch Zelda 塞尔达",
  "series": "塞尔达传说",
  "classic": true,
  "study": "从空岛向地面看，比较天空、云层和地表的明度跨度。观察绿色能力提示如何引导视线落在可互动的物体上。",
  "search": "Zelda Tears of the Kingdom",
  "official": "https://www.nintendo.com/jp/zelda/totk/",
  "entry": "游戏官网"
 },
 "塞尔达传说 旷野之息": {
  "category": "开放世界",
  "studio": "任天堂",
  "alias": "the-legend-of-zelda-breath-of-the-wild-switch Zelda 塞尔达",
  "series": "塞尔达传说",
  "classic": true,
  "study": "沿林克脚下的岩石看向远山，再看晨雾里的城堡。对照有无人物时的空间尺度和视觉重心。",
  "search": "Zelda Breath of the Wild",
  "official": "https://www.nintendo.com/jp/zelda/botw/",
  "entry": "游戏官网"
 },
 "塞尔达传说 智慧的再现": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "the-legend-of-zelda-echoes-of-wisdom-switch Zelda 塞尔达",
  "series": "塞尔达传说",
  "search": "Zelda Echoes of Wisdom",
  "official": "https://www.nintendo.com/jp/switch/bdgea/",
  "entry": "游戏官网"
 },
 "塞尔达传说 织梦岛": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "the-legend-of-zelda-links-awakening-switch Zelda 塞尔达",
  "series": "塞尔达传说",
  "search": "Zelda Link's Awakening",
  "official": "https://www.nintendo.com/jp/switch/ar3na/",
  "entry": "游戏官网"
 },
 "塞尔达传说 御天之剑 HD": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "the-legend-of-zelda-skyward-sword-hd-switch Zelda 塞尔达",
  "series": "塞尔达传说",
  "search": "Zelda Skyward Sword",
  "official": "https://www.nintendo.com/us/store/products/the-legend-of-zelda-skyward-sword-hd-switch/",
  "entry": "官方商店"
 },
 "塞尔达传说 时之笛": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "the-legend-of-zelda-ocarina-of-time-switch-2 Zelda 塞尔达",
  "series": "塞尔达传说",
  "classic": true,
  "study": "观察森林树干和古建筑形成的框景，比较幽暗室内与户外开阔地形之间的尺度变化。",
  "search": "Zelda Ocarina of Time",
  "official": "https://www.nintendo.co.jp/3ds/aqej/",
  "entry": "游戏官网"
 },
 "超级马力欧 奥德赛": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "super-mario-odyssey-switch",
  "search": "Super Mario Odyssey",
  "official": "https://www.nintendo.com/jp/switch/aaaca/",
  "entry": "游戏官网"
 },
 "超级马力欧兄弟 惊奇": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "super-mario-bros-wonder-switch",
  "search": "Super Mario Bros Wonder",
  "official": "https://www.nintendo.com/jp/switch/aqmxa/",
  "entry": "游戏官网"
 },
 "马力欧卡丁车 8 豪华版": {
  "category": "格斗竞速",
  "studio": "任天堂",
  "alias": "mario-kart-8-deluxe-switch",
  "series": "马力欧卡丁车",
  "search": "Mario Kart 8 Deluxe",
  "official": "https://www.nintendo.com/jp/switch/aabpa/",
  "entry": "游戏官网"
 },
 "马力欧卡丁车世界": {
  "category": "格斗竞速",
  "studio": "任天堂",
  "alias": "mario-kart-world-switch-2",
  "series": "马力欧卡丁车",
  "search": "Mario Kart World",
  "official": "https://www.nintendo.com/jp/games/switch2/aaaaa/",
  "entry": "游戏官网"
 },
 "星之卡比 探索发现": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "kirby-and-the-forgotten-land-switch",
  "search": "Kirby And The Forgotten Land",
  "official": "https://www.nintendo.com/jp/switch/arzga/",
  "entry": "游戏官网"
 },
 "集合啦！动物森友会": {
  "category": "策略模拟",
  "studio": "任天堂",
  "alias": "animal-crossing-new-horizons-switch",
  "search": "Animal Crossing New Horizons",
  "official": "https://www.nintendo.com/jp/switch/acbaa/",
  "entry": "游戏官网"
 },
 "任天堂明星大乱斗 特别版": {
  "category": "格斗竞速",
  "studio": "任天堂",
  "alias": "super-smash-bros-ultimate-switch",
  "search": "Super Smash Bros Ultimate",
  "official": "https://www.nintendo.com/us/store/products/super-smash-bros-ultimate-switch/",
  "entry": "官方商店"
 },
 "宝可梦传说 阿尔宙斯": {
  "category": "角色扮演",
  "studio": "任天堂",
  "alias": "pokemon-legends-arceus-switch",
  "series": "宝可梦",
  "search": "Pokemon Legends Arceus",
  "official": "https://www.pokemon.co.jp/ex/legends_arceus/",
  "entry": "游戏官网"
 },
 "宝可梦 朱": {
  "category": "角色扮演",
  "studio": "任天堂",
  "alias": "pokemon-scarlet-switch",
  "series": "宝可梦",
  "search": "Pokemon Scarlet",
  "official": "https://www.pokemon.co.jp/ex/sv/",
  "entry": "游戏官网"
 },
 "宝可梦大集结": {
  "category": "MOBA",
  "studio": "任天堂",
  "alias": "pokemon-unite-switch",
  "series": "宝可梦",
  "search": "Pokemon Unite",
  "official": "https://unite.pokemon.com/",
  "entry": "游戏官网"
 },
 "异度神剑 3": {
  "category": "角色扮演",
  "studio": "任天堂",
  "alias": "xenoblade-chronicles-3-switch",
  "search": "Xenoblade Chronicles 3",
  "official": "https://www.nintendo.com/jp/switch/az3ha/",
  "entry": "游戏官网"
 },
 "火焰之纹章 风花雪月": {
  "category": "角色扮演",
  "studio": "任天堂",
  "alias": "fire-emblem-three-houses-switch",
  "series": "火焰之纹章",
  "search": "Fire Emblem Three Houses",
  "official": "https://www.nintendo.com/jp/switch/anvya/",
  "entry": "游戏官网"
 },
 "斯普拉遁 3": {
  "category": "射击竞技",
  "studio": "任天堂",
  "alias": "splatoon-3-switch",
  "search": "Splatoon 3",
  "official": "https://www.nintendo.com/jp/switch/av5ja/",
  "entry": "游戏官网"
 },
 "密特罗德 生存恐惧": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "metroid-dread-switch",
  "search": "Metroid Dread",
  "official": "https://www.nintendo.com/jp/switch/ayl8a/",
  "entry": "游戏官网"
 },
 "咚奇刚 蕉力全开": {
  "category": "动作冒险",
  "studio": "任天堂",
  "alias": "donkey-kong-bananza-switch-2",
  "search": "Donkey Kong Bananza",
  "official": "https://www.nintendo.com/jp/games/switch2/aaaca/",
  "entry": "游戏官网"
 },
 "宇宙机器人": {
  "category": "动作冒险",
  "alias": "astro-bot",
  "studio": "Team Asobi",
  "search": "Astro Bot",
  "official": "https://www.playstation.com/en-us/games/astro-bot/",
  "entry": "游戏官网"
 },
 "心灵杀手 2": {
  "category": "恐怖悬疑",
  "alias": "alan-wake-2",
  "studio": "Remedy Entertainment",
  "series": "心灵杀手",
  "classic": true,
  "search": "Alan Wake 2",
  "official": "https://www.alanwake.com/",
  "entry": "游戏官网"
 },
 "侠盗猎车手 6": {
  "category": "开放世界",
  "alias": "grand-theft-auto-vi",
  "studio": "Rockstar Games",
  "series": "侠盗猎车手",
  "search": "Grand Theft Auto Vi",
  "official": "https://www.rockstargames.com/VI/",
  "entry": "游戏官网"
 },
 "恶魔之魂": {
  "category": "动作冒险",
  "alias": "demons-souls",
  "studio": "Bluepoint Games",
  "classic": true,
  "search": "Demons Souls",
  "official": "https://www.playstation.com/en-us/games/demons-souls/",
  "entry": "游戏官网"
 },
 "死亡搁浅 2 冥滩之上": {
  "category": "动作冒险",
  "alias": "death-stranding-2-on-the-beach",
  "studio": "小岛工作室",
  "series": "死亡搁浅",
  "search": "Death Stranding 2 On The Beach",
  "official": "https://www.playstation.com/en-us/games/death-stranding-2-on-the-beach/",
  "entry": "游戏官网"
 },
 "羊蹄山之魂": {
  "category": "动作冒险",
  "alias": "ghost-of-yotei",
  "studio": "Sucker Punch",
  "search": "Ghost Of Yotei",
  "official": "https://www.playstation.com/en-us/games/ghost-of-yotei/",
  "entry": "游戏官网"
 },
 "无畏契约": {
  "category": "射击竞技",
  "alias": "valorant",
  "studio": "拳头游戏",
  "search": "Valorant",
  "official": "https://val.qq.com/",
  "entry": "游戏官网"
 },
 "瑞奇与叮当 时空跳转": {
  "category": "动作冒险",
  "alias": "ratchet-and-clank-rift-apart",
  "studio": "Insomniac Games",
  "search": "Ratchet And Clank Rift Apart",
  "official": "https://www.playstation.com/en-us/games/ratchet-and-clank-rift-apart/",
  "entry": "游戏官网"
 },
 "跑车浪漫旅 7": {
  "category": "格斗竞速",
  "alias": "gran-turismo-7",
  "studio": "Polyphony Digital",
  "search": "Gran Turismo 7",
  "official": "https://www.gran-turismo.com/us/gt7/",
  "entry": "游戏官网"
 },
 "浪人崛起": {
  "category": "动作冒险",
  "alias": "rise-of-the-ronin",
  "studio": "Team NINJA",
  "search": "Rise Of The Ronin",
  "official": "https://www.playstation.com/en-us/games/rise-of-the-ronin/",
  "entry": "游戏官网"
 },
 "战场双马尾": {
  "category": "二游",
  "studio": "库洛游戏",
  "study": "看人物立绘占据竖版页面的比例，比较描边、标题与身后色块怎样分开轮廓。",
  "search": "战场双马尾",
  "official": "https://www.taptap.cn/app/9651",
  "entry": "TapTap"
 },
 "黑神话：钟馗": {
  "category": "国风 · 仙侠",
  "studio": "游戏科学",
  "alias": "Black Myth Zhong Kui 国风 仙侠 武侠 东方美学",
  "series": "黑神话",
  "study": "先看屋檐和人物压出的暗形，再看远处的雾与明亮天光。横版与竖版海报如何改变两人对峙的距离？",
  "search": "Black Myth Zhong Kui",
  "official": "https://www.gamesci.cn/zhongkui/",
  "entry": "游戏官网"
 },
 "源初之结": {
  "category": "二游",
  "studio": "米哈游",
  "alias": "Nodusfall",
  "study": "比较银蓝背光和暖色火光下的人脸与铠甲。看远景中细小的人物怎样提示巨大遗迹的尺度。",
  "search": "Nodusfall",
  "official": "https://www.mihoyo.com/?page=product",
  "entry": "厂商官网"
 },
 "死亡循环": {
  "category": "射击竞技",
  "studio": "Arkane Studios",
  "alias": "DEATHLOOP",
  "classic": true,
  "study": "比较复古橙红与青紫光线，观察大胆的平面色块如何从海报语言延伸到第一人称战斗画面。",
  "search": "DEATHLOOP",
  "official": "https://bethesda.net/en/game/deathloop",
  "entry": "游戏官网"
 },
 "英雄联盟": {
  "studio": "拳头游戏",
  "category": "MOBA",
  "series": "英雄联盟",
  "alias": "League of Legends LOL 英雄联盟 召唤师峡谷",
  "search": "League of Legends",
  "study": "把皮肤插画与实际选角界面并排。观察动作线、武器轮廓和阵营色在大画面与小头像里的可读性。",
  "official": "https://lol.qq.com/",
  "entry": "游戏官网"
 },
 "永劫无间手游": {
  "studio": "网易游戏",
  "category": "国风 · 仙侠",
  "series": "永劫无间",
  "alias": "国风 仙侠 武侠 东方美学",
  "study": "比较水墨主视觉与游戏中的服装展示，观察人物轮廓缩小后还保留哪些特征。",
  "search": "Naraka Bladepoint Mobile",
  "official": "https://m.yjwujian.cn/",
  "entry": "游戏官网"
 },
 "黑神话：悟空": {
  "category": "国风 · 仙侠",
  "studio": "游戏科学",
  "alias": "Black Myth Wukong 游戏科学",
  "tags": [
   "动作冒险"
  ],
  "series": "黑神话",
  "search": "Black Myth Wukong",
  "classic": true,
  "study": "从水墨里的龙形剪影看到林间的天命人。留意树干、石阶和逆光怎样给人物留出一块清楚的轮廓。",
  "official": "https://www.heishenhua.com/",
  "entry": "游戏官网"
 },
 "剑与远征：启程": {
  "category": "动作冒险"
 },
 "Hades": {
  "category": "动作冒险",
  "studio": "Supergiant Games",
  "series": "Hades",
  "display": "哈迪斯 Hades",
  "alias": "Hades 黑帝斯 哈迪斯 冥界",
  "classic": true,
  "search": "Hades",
  "official": "https://www.supergiantgames.com/games/hades/",
  "entry": "游戏官网"
 },
 "赛博朋克 2077": {
  "category": "开放世界",
  "studio": "CD PROJEKT RED",
  "alias": "Cyberpunk 2077",
  "classic": true,
  "study": "观察车窗、面部和湿地反射里的霓虹。红色在街道和界面里分别承担了什么作用？",
  "search": "Cyberpunk 2077",
  "official": "https://www.cyberpunk.net/",
  "entry": "游戏官网"
 },
 "光与影：33 号远征队": {
  "category": "角色扮演",
  "studio": "Sandfall Interactive",
  "alias": "Clair Obscur Expedition 33 光与影 33号远征队",
  "classic": true,
  "study": "把破碎的古典建筑与人物轮廓并排看，观察笔触般的粒子、逆光和界面装饰怎样延续同一种材质感。",
  "search": "Clair Obscur Expedition 33",
  "official": "https://www.expedition33.com/",
  "entry": "游戏官网"
 },
 "双人成行": {
  "category": "合作冒险",
  "studio": "Hazelight Studios",
  "alias": "It Takes Two",
  "search": "It Takes Two",
  "official": "https://www.ea.com/games/it-takes-two",
  "entry": "游戏官网"
 },
 "底特律：化身为人": {
  "category": "互动叙事",
  "studio": "Quantic Dream",
  "alias": "Detroit: Become Human",
  "search": "Detroit: Become Human",
  "official": "https://www.quanticdream.com/en/detroit-become-human",
  "entry": "游戏官网"
 },
 "地平线 西之绝境": {
  "category": "开放世界",
  "studio": "Guerrilla",
  "alias": "Horizon Forbidden West™ Complete Edition",
  "series": "地平线",
  "search": "Horizon Forbidden West",
  "official": "https://www.playstation.com/en-us/games/horizon-forbidden-west/",
  "entry": "游戏官网",
  "study": "把红色植被、白色机甲和蓝色远山分开看，再看近景人物靠什么与背景拉开距离。"
 },
 "风之旅人": {
  "category": "独立佳作",
  "studio": "thatgamecompany",
  "alias": "Journey 风之旅人",
  "classic": true,
  "search": "Journey",
  "official": "https://thatgamecompany.com/journey/",
  "entry": "游戏官网"
 },
 "奥日与萤火意志": {
  "category": "独立佳作",
  "studio": "Moon Studios",
  "alias": "Ori and the Will of the Wisps",
  "series": "奥日",
  "classic": true,
  "search": "Ori and the Will of the Wisps",
  "official": "https://store.steampowered.com/app/1057090/",
  "entry": "官方商店"
 },
 "双影奇境": {
  "category": "合作冒险",
  "studio": "Hazelight Studios",
  "alias": "Split Fiction",
  "search": "Split Fiction",
  "official": "https://www.ea.com/games/split-fiction/split-fiction",
  "entry": "游戏官网"
 },
 "GRIS": {
  "category": "独立佳作",
  "studio": "Nomada Studio",
  "alias": "GRIS 格莉斯的旅程",
  "classic": true,
  "search": "GRIS",
  "official": "https://nomada.studio/gris/",
  "entry": "游戏官网"
 },
 "Hades II": {
  "category": "动作冒险",
  "studio": "Supergiant Games",
  "series": "Hades",
  "display": "哈迪斯 2 · Hades II",
  "alias": "Hades 2 黑帝斯 哈迪斯 冥界",
  "classic": true,
  "search": "Hades II",
  "official": "https://www.supergiantgames.com/games/hades-ii/",
  "entry": "游戏官网"
 },
 "极乐迪斯科": {
  "category": "角色扮演",
  "studio": "ZA/UM",
  "alias": "Disco Elysium - The Final Cut",
  "classic": true,
  "search": "Disco Elysium",
  "official": "https://discoelysium.com/",
  "entry": "游戏官网"
 },
 "纪念碑谷": {
  "category": "独立佳作",
  "studio": "ustwo games",
  "alias": "Monument Valley",
  "series": "纪念碑谷",
  "classic": true,
  "search": "Monument Valley",
  "official": "https://www.monumentvalleygame.com/mv1",
  "entry": "游戏官网"
 },
 "Sable": {
  "category": "独立佳作",
  "studio": "Shedworks",
  "tags": [
   "开放世界"
  ],
  "search": "Sable",
  "official": "https://store.steampowered.com/app/757310/",
  "entry": "官方商店"
 },
 "小小梦魇 II": {
  "category": "独立佳作",
  "studio": "Tarsier Studios",
  "alias": "Little Nightmares II",
  "series": "小小梦魇",
  "search": "Little Nightmares II",
  "official": "https://en.bandainamcoent.eu/little-nightmares/little-nightmares-ii",
  "entry": "游戏官网"
 },
 "地狱之刃 II": {
  "category": "动作冒险",
  "studio": "Ninja Theory",
  "alias": "Hellblade II: Senua’s Saga",
  "search": "Hellblade II: Senua’s Saga",
  "official": "https://www.hellblade.com/",
  "entry": "游戏官网"
 }
};
const painters={"达·芬奇":{"school":"文艺复兴"},"拉斐尔":{"school":"文艺复兴"},"提香":{"school":"文艺复兴"},"波提切利":{"school":"文艺复兴"},"扬·凡·艾克":{"school":"文艺复兴"},"勃鲁盖尔":{"school":"文艺复兴"},"博斯":{"school":"文艺复兴"},"丢勒":{"school":"文艺复兴"},"埃尔·格列柯":{"school":"文艺复兴"},"伦勃朗":{"school":"巴洛克"},"维米尔":{"school":"巴洛克"},"卡拉瓦乔":{"school":"巴洛克"},"维拉斯奎兹":{"school":"巴洛克"},"鲁本斯":{"school":"巴洛克"},"阿尔泰米西娅·真蒂莱斯基":{"school":"巴洛克"},"乔治·德·拉图尔":{"school":"巴洛克"},"哈尔斯":{"school":"巴洛克"},"弗拉戈纳尔":{"school":"洛可可"},"华托":{"school":"洛可可"},"布歇":{"school":"洛可可"},"夏尔丹":{"school":"洛可可"},"大卫":{"school":"新古典主义"},"安格尔":{"school":"新古典主义"},"戈雅":{"school":"浪漫主义"},"弗里德里希":{"school":"浪漫主义"},"特纳":{"school":"浪漫主义"},"康斯特布尔":{"school":"浪漫主义"},"德拉克洛瓦":{"school":"浪漫主义"},"籍里柯":{"school":"浪漫主义"},"艾瓦佐夫斯基":{"school":"浪漫主义"},"库尔贝":{"school":"现实主义"},"米勒":{"school":"现实主义"},"柯罗":{"school":"现实主义"},"列宾":{"school":"现实主义"},"列维坦":{"school":"现实主义"},"希施金":{"school":"现实主义"},"约翰·辛格·萨金特":{"school":"现实主义"},"索罗亚":{"school":"现实主义"},"安德鲁·怀斯":{"school":"现实主义"},"霍普":{"school":"现实主义"},"约翰·埃弗里特·米莱":{"school":"拉斐尔前派"},"沃特豪斯":{"school":"拉斐尔前派"},"罗塞蒂":{"school":"拉斐尔前派"},"莫奈":{"school":"印象派"},"马奈":{"school":"印象派"},"雷诺阿":{"school":"印象派"},"德加":{"school":"印象派"},"毕沙罗":{"school":"印象派"},"西斯莱":{"school":"印象派"},"贝尔特·莫里索":{"school":"印象派"},"玛丽·卡萨特":{"school":"印象派"},"古斯塔夫·卡耶博特":{"school":"印象派"},"梵高":{"school":"后印象派"},"塞尚":{"school":"后印象派"},"高更":{"school":"后印象派"},"修拉":{"school":"后印象派"},"西涅克":{"school":"后印象派"},"劳特累克":{"school":"后印象派"},"博纳尔":{"school":"后印象派"},"卢梭":{"school":"后印象派"},"克里姆特":{"school":"象征主义"},"雷东":{"school":"象征主义"},"勃克林":{"school":"象征主义"},"莫罗":{"school":"象征主义"},"马蒂斯":{"school":"野兽派"},"德兰":{"school":"野兽派"},"弗拉芒克":{"school":"野兽派"},"蒙克":{"school":"表现主义"},"席勒":{"school":"表现主义"},"基希纳":{"school":"表现主义"},"马克":{"school":"表现主义"},"夏加尔":{"school":"表现主义"},"莫迪利亚尼":{"school":"表现主义"},"毕加索":{"school":"立体主义"},"布拉克":{"school":"立体主义"},"胡安·格里斯":{"school":"立体主义"},"莱热":{"school":"立体主义"},"莫兰迪":{"school":"形而上绘画"},"基里科":{"school":"形而上绘画"},"达利":{"school":"超现实主义"},"马格利特":{"school":"超现实主义"},"米罗":{"school":"超现实主义"},"弗里达·卡罗":{"school":"超现实主义"},"恩斯特":{"school":"超现实主义"},"康定斯基":{"school":"抽象艺术"},"蒙德里安":{"school":"抽象艺术"},"克利":{"school":"抽象艺术"},"马列维奇":{"school":"抽象艺术"},"希尔玛·阿芙·克林特":{"school":"抽象艺术"},"罗斯科":{"school":"抽象表现主义"},"波洛克":{"school":"抽象表现主义"},"德·库宁":{"school":"抽象表现主义"},"弗朗西斯·培根":{"school":"现代具象"},"卢西安·弗洛伊德":{"school":"现代具象"},"霍克尼":{"school":"现代具象"},"巴尔蒂斯":{"school":"现代具象"},"博特罗":{"school":"现代具象"},"常玉":{"school":"中国现代油画"},"赵无极":{"school":"中国现代油画"},"朱德群":{"school":"中国现代油画"},"吴冠中":{"school":"中国现代油画"},"潘玉良":{"school":"中国现代油画"},"徐悲鸿":{"school":"中国现代油画"},"林风眠":{"school":"中国现代油画"},"黑田清辉":{"school":"日本近现代"},"藤田嗣治":{"school":"日本近现代"}};
const canon=c=>['游戏 CG','游戏美术','游戏CG'].includes(c)?'游戏':c;
function metadata(a,edit){
 let d={cat:'待分类',status:'待考',via:'本机导入',...a.archive,...edit};
 d.cat=canon(d.cat);if(d.cat==='游戏'){
  const g=games[d.group]||{};
  d.genre=edit?.genre||g.category||({'乙女恋爱':'女性向','换装时尚':'女性向','策略塔防':'二游','独立叙事':'独立佳作','空间解谜':'独立佳作','平台动作':'独立佳作','互动叙事':'互动叙事'}[d.genre])||d.genre||'';
  d.series=g.series||'';d.classes=[...new Set([d.genre,...(g.tags||[]),g.classic?'美术经典':''].filter(Boolean))];
  d.studio=edit?.studio||g.studio||d.studio||'';
  d.alias=[d.alias,g.search,g.display].filter(Boolean).join(' ');
  d.classic=g.classic||'';d.study=g.study||'';
  d.medium=d.medium||(d.key?.startsWith('st')?'游戏截图':'');
  d.origin=d.origin||(d.via?.includes('Steam')?'Steam':'');
  d.format=d.format||(d.medium==='插画'?'插画':'')||(/玩家截图|玩家二创|平面设计|界面 UI|实机界面|视觉开发|角色立绘|场景设计|同人插画/.test(d.medium)?d.medium:/卡面|灵犀/.test(d.medium)?'卡面':/截图|实机|游戏画面/.test(d.medium)?'游戏截图':/服装|道具|设计/.test(d.medium)?'服装与道具':/设定|原画/.test(d.medium)?'原画':/CG|角色/.test(d.medium)?'角色 CG':/海报|宣传|主视觉/.test(d.medium)?'宣传图':'');
 }
 if(d.cat==='油画'&&d.creator){const p=painters[d.creator]||{};d.school=d.school||p.school||'';d.alias=[d.alias,p.alias].filter(Boolean).join(' ');d.study=d.study||p.study||''}
 return d
}
const meta=a=>metadata(a,patches()[a.id]);
const idOf=a=>String(a.id),img=(a,s=true)=>`<img src="${e(assetUrl(a,s))}" width="${a.dim?.[0]||640}" height="${a.dim?.[1]||420}" alt="${e(a.title)}" decoding="async" loading="lazy" style="--turn:${Number(a.turn)||0}deg">`;
const year=d=>+d.sort||+(String(d.year||'').match(/\d{4}/)?.[0]||9999);
const safe=r=>{try{let u=new URL(r);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
const srcLink=d=>safe(d.ref)?`<a class="axLink" href="${e(safe(d.ref))}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${['来源页','已核来源'].includes(d.status)?'查看出处':'出处线索'} ${ic('ArrowUpRight',14)}</a>`:'';
const opt=(vals,selected)=>vals.map(x=>`<option value="${e(x)}" ${x===selected?'selected':''}>${e(x)}</option>`).join('');
const uniq=list=>[...new Set(list.filter(Boolean))];
const act=(a,v,label,cl='')=>`<button type="button" class="${cl}" data-ax="${a}" data-v="${e(v)}">${label}</button>`;
const stamp=d=>[d.dateType,d.date].filter(Boolean).map(e).join(' ');
const cgFilters=['宣传与原画','CG 成片','制作方','个人二创','剧情插画','活动海报','游戏官网','PlayStation','任天堂','主视觉','插画','玩家截图','玩家二创','角色立绘','同人插画','平面设计','界面 UI','实机界面','角色设计','场景设计','视觉开发','动画画面','概念设计','界面档案','Steam 社区','B站官方','商店宣传','卡面与灵犀','角色 CG','服装展示','道具特写','场景海报','联动海报','Steam','App Store','官方发布','游戏截图','宣传图','服装与道具','卡面','原画'];
const isPromo=d=>d.cat==='游戏'&&!!d.medium&&!/截图|实机|商店|界面|UI/.test([d.medium,d.format,d.origin].join(' '));
const cgPass=(d,f)=>f==='宣传与原画'?isPromo(d):!f||d.source_role===f||d.origin===f||d.medium===f||d.format===f||f==='卡面与灵犀'&&/卡面|灵犀/.test(d.medium)||d.channel===f;
function moreLinks(a){
 const name=a?.d?.group;
 if(!name||a.d.cat!=='游戏'||!Object.hasOwn(games,name)||!games[name].official)return '';
 const g=games[name],cn=name+' 美术',en=/[\u4e00-\u9fa5]/.test(g.search||'')?cn:(g.search||name)+' art';
 const entry=(label,link,cls='')=>safe(link)?`<a class="${cls}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="${e(safe(link))}">${e(label)} ${ic('ArrowUpRight',14)}</a>`:'';
 const keyword=q=>`<button type="button" class="axCopyTerm" data-ax="copyTerm" data-v="${e(q)}" title="复制搜索词" aria-label="复制搜索词 ${e(q)}">${e(q)} ${ic('Copy',13)}</button>`;
 const find=(label,base,q)=>entry(label,base+encodeURIComponent(q));
 return `<details class="axFurther"><summary>${ic('Search',15)} 站外找图 ${ic('ChevronDown',13)}</summary>
  <div class="axDestinations">
   ${entry(g.entry,g.official,'axOfficial')}
   ${keyword(cn)}
   ${find('花瓣','https://huaban.com/search?q=',cn)}
   ${find('小红书','https://www.xiaohongshu.com/search_result?keyword=',cn)}
   ${find('站酷','https://www.zcool.com.cn/search/content?word=',cn)}
   ${find('哔哩哔哩','https://search.bilibili.com/all?keyword=',cn)}
   ${en===cn?'':keyword(en)}
   ${find('Pinterest','https://www.pinterest.com/search/pins/?q=',en)}
   ${find('ArtStation','https://www.artstation.com/search?sort_by=relevance&query=',en)}
  </div></details>`
}
function fitSearch(box){
 if(!box?.open)return;
 const pane=box.querySelector('.axDestinations'),r=box.querySelector('summary').getBoundingClientRect();
 const inset=12; // Same two 12 px gutters as the popover's CSS max-width.
 const x=Math.max(inset,Math.min(innerWidth-pane.offsetWidth-inset,r.left));
 pane.style.left=Math.round(x-r.left)+'px';
 const above=r.top-(document.querySelector('header')?.getBoundingClientRect().bottom||0);
 box.classList.toggle('axUp',above>pane.offsetHeight+16&&innerHeight-r.bottom<pane.offsetHeight+16)
}
function closeSearch(focus=false){
 const box=main.querySelector('.axFurther[open]');if(!box)return;
 box.open=false;if(focus)box.querySelector('summary').focus({preventScroll:true})
}
document.addEventListener('toggle',ev=>{if(ev.target.matches?.('.axFurther'))fitSearch(ev.target)},true);
document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.axFurther'))closeSearch()});
document.addEventListener('focusin',ev=>{if(!ev.target.closest('.axFurther'))closeSearch()});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&main.querySelector('.axFurther[open]')){ev.preventDefault();ev.stopImmediatePropagation();closeSearch(true)}},true);
window.addEventListener('resize',()=>fitSearch(main.querySelector('.axFurther[open]')));
function collectionSwitch(){
 return `<div class="axPicks" role="group" aria-label="参考图范围">${['精选','全部收录'].map((l,i)=>`<button type="button" data-ax="pick" data-v="${i}" aria-pressed="${Number(expanded)===i}">${l}${albumCount?' '+albumCount[i]:''}</button>`).join('')}</div>`
}
function reserveResults(words){
 if(expanded||!words.length||!['全部','游戏'].includes(tab)||how==='metadata'||scope||person||labels.length)return '';
 const missing=uniq(reserve.filter(a=>a.d.cat==='游戏'&&(!title||title===a.d.group)&&matchGenre(a.d,genre)&&(!maker||maker===a.d.studio)&&words.every(w=>TY.match(a,w))).map(a=>a.d.group));
 if(!missing.length)return '';
 return `<div class="axMissing">以下游戏暂时没有精选图。点击游戏名查看来源或切换至全部收录。<div>${missing.slice(0,18).map(k=>act('group',k,e(k)+' '+ic('ChevronRight',14))).join('')}</div></div>`
}

function credit(d){
 if(d.rights==='CC0')return [d.credit,d.via,'CC0'].filter(Boolean).join(' · ');
 if(d.via==='Studio Ghibli'&&d.rights)return d.rights.split(' ©')[0];
 const author=d.author&&d.channel!=='官方发布'?d.author:'';
 return [author?('发布者 '+author):'', d.origin==='Steam 社区'&&Number(d.votes)>0?('收录时 '+Number(d.votes).toLocaleString('zh-CN')+' 个赞'):'',d.medium||'',d.via&&d.via!==d.medium&&d.status==='来源页'?d.via:''].filter(Boolean).join(' · ')
}
const movieRank=['布达佩斯大饭店','花样年华','银翼杀手 2049','沙丘2','英雄','坠入','绝美之城','大红灯笼高高挂','爱乐之城','一代宗师','星际穿越','末代皇帝','赎罪','指环王：护戒使者','少年派的奇幻漂流','寄生虫','天使爱美丽','她','巴里·林登','重庆森林','影','闪灵','2001太空漫游','燃烧女子的肖像','月升王国','十面埋伏','卧虎藏龙','疯狂的麦克斯：狂暴之路','傲慢与偏见','荒野猎人','刺客聂隐娘','2046','降临','黑客帝国','断头谷','堕落天使','神枪手之死','亡命驾驶','请以你的名字呼唤我'];
const animationRank=['寻梦环游记','恶童','荒野机器人','蜘蛛侠：平行宇宙','千与千寻','红辣椒','冰雪奇缘','驯龙高手','千年女优','心灵奇旅','狮子王','东京教父','玩具总动员','未麻的部屋','疯狂动物城','穿靴子的猫2','机器人总动员','阿基拉','飞屋环游记','你的名字。','功夫熊猫','埃及王子','狼行者','海洋之歌','夏日友晴天','海底总动员','圣诞夜惊魂','睡美人','美食总动员','龙猫','怪兽电力公司','魔发奇缘','头脑特工队','穿越时空的少女','幻想曲','辉夜姬物语'];


const source=a=>{
 const notice=tyCanSave(a)?'':'<strong>仅展示 · 可加入本机参考板，不提供下载或带图导出</strong>';
 const d=meta(a);
 const original=a.archive?.publicCredit?a.archive:null;
 if(original){
  const external=(src,label)=>safe(src)?'<a class="axLink" href="'+e(safe(src))+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>':'';
  const policy=original.creditRule?external(original.originalSite,'游戏原站')+external(original.creditRule,'图片使用规则'):'';
  return `<div class="axSource tyGameOrigin">${notice}<div>${act('group',original.group,ic('Layers',14)+' '+e(original.group))}${srcLink(original)}${policy}</div><small class="axCredit">${e(original.publicCredit)}</small><div>${act('edit',a.id,ic('Pencil',14)+' 作品资料')}</div></div>`;
 }
 if(a.archive?.cinemaBatch){
  const orig=a.archive;
  return '<div class="axSource">'+notice+'<div>'+act('group',orig.group,ic('Layers',14)+' '+e(orig.group))+act('person',orig.creator,e(orig.creator))+srcLink(orig)+act('edit',a.id,ic('Pencil',14)+' 作品资料')+'</div><small class="axCredit tyRights">'+e(orig.credit)+'</small></div>'
 }
 return `<div class="axSource">${notice}<div>${d.group?act('group',d.group,ic('Layers',14)+' '+e(d.group)):''}${d.creator?act('person',d.creator,e(d.creator)+' ↗'):''}${d.pair?act('pair',d.pair,'对照版本'):''}${srcLink(d)}</div>${d.studyNote?`<p class="axStudyNote">${e(d.studyNote)}</p>`:''}${credit(d)?`<small class="axCredit">${e(credit(d))}</small>`:''}<div>${act('edit',a.id,ic('Pencil',14)+' 作品资料')}</div></div>`
};
let albumCount='',reserve=[],expanded=false,rows=[],pool=[],groups=[],qstr='',tab='全部',scope='',person='',title='',genre='',sortBy='',how='',loaded=0,school='',maker='',method='',labels=[],gray=false,filters=false;
const byId=x=>rows.find(a=>idOf(a)===String(x))||(String(x)==='223'&&item(223));
const genres=()=>uniq(rows.filter(a=>a.d.cat==='游戏'&&a.d.group).map(a=>a.d.genre));
const matchGenre=(d,g)=>!g||d.genre===g||d.classes?.includes(g);
function init(){
 const edits=patches();rows=all(false,true).filter(a=>a.type==='ref'&&!a.archive?.pairedOnly).map(a=>{
  const d=metadata(a,edits[a.id]);
  const tags=uniq([...(a.tags||[]).map(canon),d.cat,d.genre,d.school,d.format,d.method,a.custom?'本机导入':'']);
  const corpus=normal([a.id,a.title,...tags,d.group,d.alias,d.caption,d.studyNote,d.work_title,d.source_role,d.scene,d.originalName,d.work,d.creator,d.dp,d.design,d.author,d.studio,d.year,d.medium,d.method,d.format,d.channel,d.via,d.series,...(d.classes||[])].join(' '));
  return {...a,d,tags,corpus}
 });
 rows.sort((a,b)=>Number(!!b.custom)-Number(!!a.custom)||Number(b.d.status==='来源页')-Number(a.d.status==='来源页'));
 const p=cfg();qstr=p.get('q')||'';tab=canon(p.get('tab')||'全部');person=p.get('author')||'';title=p.get('title')||'';
 genre=p.get('genre')||'';sortBy=p.get('sort')||'';how=p.get('view')||'';scope=p.get('scope')||'';maker=p.get('maker')||'';school=p.get('school')||'';method=p.get('method')||'';
 if(how==='review')how='metadata';
 expanded=p.get('collection')==='all'||p.get('new')==='1';
 // Archived versions remain addressable from saved work, never as ordinary duplicates.
 if(scope!=='已收藏')rows=rows.filter(a=>!a.archive?.duplicateOf);
 if(p.get('new')==='1')scope='本次新增';
 const showAll=expanded||how==='metadata'||scope==='已收藏';
 const reserved=a=>!!a.archive?.reserve&&!a.custom;
 const bookmarked=how==='duo'?[p.get('img0'),p.get('img1'),read('duoBookmark',{})?.img0,read('duoBookmark',{})?.img1].map(String):[];
 // Count the whole title once, before hiding reserve frames or applying the search query.
 albumCount='';
 if(title&&scope!=='已收藏'){
  const album=rows.filter(a=>a.d.group===title&&a.d.cat.includes('电影'));
  if(album.length)albumCount=[album.filter(a=>!reserved(a)).length,album.length];
 }
 reserve=rows.filter(reserved);
 if(!showAll)rows=rows.filter(a=>!reserved(a)||bookmarked.includes(String(a.id)));
 const available=new Set(rows.map(a=>a.d.group));
 const missingPerson=person&&!rows.some(x=>people(x).includes(person));
 reserve=reserve.filter(a=>a.d.group&&!available.has(a.d.group)||missingPerson&&people(a).includes(person));
 // Preserve the chosen order in both the album and the flat game view.
 const byGame=new Map();
 for(const a of rows)if(a.d.cat==='游戏'&&a.d.group&&!a.custom){
  if(!byGame.has(a.d.group))byGame.set(a.d.group,[]);
  byGame.get(a.d.group).push(a)
 }
 for(const list of byGame.values())list.sort((a,b)=>(a.d.pick??999)-(b.d.pick??999));
 rows=rows.map(a=>a.d.cat==='游戏'&&a.d.group&&!a.custom?byGame.get(a.d.group).shift():a);
 
 if(genre==='换装时尚'||genre==='乙女恋爱')genre='女性向';
 if(tab==='游戏'&&p.get('tab')==='游戏 CG'&&!scope&&p.get('origin'))scope=p.get('origin');
 labels=uniq((p.get('tags')||'').split('|'));gray=p.get('gray')==='1';filters=!!Trail.desired()?.filters
}
function routeSet(extra){return {collection:expanded?'all':'',tab:tab==='全部'?'':tab,q:qstr,title,author:person,genre,sort:sortBy,scope,view:how,maker,school,method,tags:labels.join('|'),gray:gray?'1':'',...extra}}
function people(a){return uniq([a.d.creator,a.d.studio,a.d.dp])}
let coverMap={};
function getCover(as){const list=as||[];if(!list.length)return;const name=list[0].d.group;return list.find(a=>idOf(a)===String(coverMap[name]))||list.find(a=>a.d.cover)||list[0]}
const classKey=a=>a.d.cat==='油画'?'oil':a.d.cat==='游戏'?'game':a.d.cat.includes('电影')?'movie':'pic';
const rankGames=["王者荣耀","明日方舟","永劫无间","无期迷途","刺客信条：大革命","英雄联盟","金铲铲之战","黑神话：悟空","对马岛之魂","恋与深空","刺客信条：影","刺客信条：英灵殿","刺客信条：幻景","明日方舟：终末地","光与影：33 号远征队","战双帕弥什","源初之结","刺客信条：奥德赛","塞尔达传说 旷野之息","Stray","无限暖暖","艾尔登法环","绝区零","世界之外","原神","鸣潮","赛博朋克 2077","光与夜之恋","最终幻想 7 重生","崩坏：星穹铁道","师父","DOTA 2","塞尔达传说 王国之泪","恋与制作人","重返未来：1999","GRIS","闪耀暖暖","以闪亮之名","代号：神不言"];
const rankArtists=['梵高','伦勃朗','毕加索','莫兰迪','莫奈','维米尔','霍普','马蒂斯','达利','卡拉瓦乔','塞尚','克里姆特','透纳','常玉','康定斯基','萨金特','高更','蒙克','提香','德拉克洛瓦','拉斐尔','弗里德里希','列宾'];
const displayName=d=>games[d.group]?.display||d.group;
const gameStaff=['米哈游','鹰角网络','库洛游戏','叠纸游戏','腾讯游戏','网易游戏','任天堂','史克威尔艾尼克斯'];
const zh=(a,b)=>a.localeCompare(b,'zh-CN');
// Only a complete studio name shared by every hit is a safe search shortcut.
function studioMatch(q,hits){
 const query=normal(q);
 if(!query||/^(未知|待考|其他|未确认|佚名|unknown)$/.test(query)||!hits.length)return '';
 const edits=patches();
 let studio='';
 for(const a of hits){
  if(a.type!=='ref')return '';
  const name=metadata(a,edits[a.id]).studio;
  if(!name||normal(name)!==query||/[／/、&＆]/.test(name)||studio&&studio!==name)return '';
  studio=name
 }
 return studio
}
// Direct links stay separate from the single-image button. Modified clicks
// keep their normal browser behavior and plain clicks use Trail for Back.
function atlasLink(params,label,cls,hint){
 return `<a class="${cls}" data-atlas-link href="${e(url(params))}" title="${e(hint)}" aria-label="${e(hint)}">${label}</a>`
}
const studioPath=author=>({author,view:'all'});
const knownStudio=d=>d.studio&&!/^(未知|待考|其他|未确认|佚名|unknown)$/.test(normal(d.studio))?d.studio:'';
const studioLink=studio=>atlasLink(studioPath(studio),e(studio),'studioLink','查看'+studio+'作品年表');
function searchShortcut(q,hits){
 const query=normal(q);if(!query)return '';
 const studio=studioMatch(q,hits),arrow=ic('ArrowUpRight',16);
 if(studio)return atlasLink(studioPath(studio),'作品年表'+arrow,'searchAtlas','查看'+studio+'作品年表');
 const edits=patches();
 let exact;
 for(const a of hits){
  if(a.type!=='ref')continue;
  const d=metadata(a,edits[a.id]);
  if(!d.group||normal(d.group)!==query&&normal(displayName(d))!==query)continue;
  if(exact&&exact.group!==d.group)return '';
  exact=d
 }
 return exact?atlasLink({title:exact.group},'作品图集'+arrow,'searchAtlas','查看'+displayName(exact)+'图集'):''
}
function atlasScene(a,d){
 const text=String(a.title||'').trim();
 const prefix=[displayName(d),d.group].find(t=>t&&(text===t||text.startsWith(t+' ·')||text.startsWith(t+'·')));
 const rest=prefix?text.slice(prefix.length).replace(/^\s*·\s*/,''):text;
 return !a.custom&&/^(?:镜头\s*)?\d+$/.test(rest)&&prefix?'':rest
}
function viewerTitle(a,d=meta(a)){
 const text=tyDisplayTitle(a),group=d.group;
 if(!group)return e(text);
 const prefix=[group,displayName(d)].find(n=>n&&(text===n||text.startsWith(n+' ·')||text.startsWith(n+'·')));
 const name=prefix||displayName(d);
 const suffix=prefix?text.slice(prefix.length):text?' · '+text:'';
 const allFrames=a.archive?.reserve||page==='atlas'&&expanded;
 const target={title:group,collection:allFrames?'all':''};
 return atlasLink(target,e(name),'tyAlbumLink','打开《'+name+'》合集')+e(suffix)
}
function linkedTitle(a,d,inside=false){
 const name=displayName(d);
 const work=d.group?atlasLink({title:d.group,collection:inside&&expanded?'all':''},e(name),'workLink','查看'+name+'图集'):'';
 const prefix=[name,d.group].find(t=>t&&a.title.startsWith(t));
 const rest=inside&&!atlasScene(a,d)?'':prefix?a.title.slice(prefix.length):work?' · '+a.title:a.title;
 const shotAction=inside?'data-ax="open" data-v':'data-action="open" data-id';
 return work+(rest?`<button type="button" class="shotTitle" ${shotAction}="${e(a.id)}" aria-label="查看${e(a.title)}" title="${e(a.title)}">${e(rest)}</button>`:'')
}
function searchCaption(a){
 const d=meta(a),studio=knownStudio(d);
 if(!d.group&&!studio)return '';
 const tags=a.tags.slice(0,2).filter(t=>t&&t!==studio);
 const info=tags.map((t,i)=>`<span class="${i?'extraTag':'mainTag'}">${i?'<b>·</b>':''}${e(t)}</span>`).join('');
 const author=studio?(tags.length?'<b>·</b>':'')+studioLink(studio):'';
 return `<div class="cap"><h3>${linkedTitle(a,d)}</h3><div class="sub">${info||(!studio?e(a.ext):'')}${author}</div></div>`
}
// Searching expands matches. Group them again only on an explicit request.
const stacked=()=>!title&&how!=='all'&&how!=='metadata'&&(!qstr.trim()||how==='grouped');
const viewLabel=()=>stacked()?ic('LayoutGrid',16)+'逐图看':ic('Layers',15)+'按作品';
function albumStill(a,d,i){
 const caption=atlasScene(a,d),label=caption||('第 '+(loaded+i+1)+' 张');
 const key=e(a.id),active=getCover(pool)?.id===a.id;
 // Lay out each film roll before lazy thumbnails load, including rotated scans.
 const quarter=Math.abs(Number(a.turn)||0)%180===90;
 const [w,h]=a.dim||[],ratio=w>0&&h>0?w/h:640/420;
 return '<article class="axCard movie axStill'+(quarter?' axQuarter':'')+'" data-art="'+key+'" data-anchor="item:'+key+'" style="--i:'+Math.min(i,11)+';--film-ratio:'+(quarter?1/ratio:ratio)+'">'+
  '<button type="button" class="axThumb" data-ax="open" data-v="'+key+'" aria-label="'+e(label)+'">'+img({...a,title:label})+
  (caption?'<span class="axScene">'+e(caption)+'</span>':'')+'</button>'+
  TY.quick({...a,title:label})+
  '<button type="button" class="'+(active?'axChosen':'axStar')+'" data-ax="cover" data-v="'+key+'" title="设为封面" aria-label="设为封面 · '+e(label)+'" aria-pressed="'+active+'">'+ic('Star',17)+'</button></article>'
}
function card(as,i){
 const a=getCover(as),d=a.d,stack=!!d.group&&stacked(),names=stack&&d.cat==='游戏'?[d.studio]:people(a),name=stack?displayName(d):(d.cat==='游戏'&&d.caption?d.caption:d.work||a.title);
 const art=d.cat==='油画',film=d.cat.includes('电影'),play=d.cat==='游戏';
 if(title&&film&&how!=='metadata')return albumStill(a,d,i);
 const sub=d.mono?('黑白 · '+(a.tags.at(-1)||'光影')+(d.creator?' · '+d.creator:'')):uniq(stack?play?[d.genre,d.studio]:[d.year,names[0]||d.cat]:play?[!title?displayName(d):'',d.source_role||d.medium||d.format,(d.source_role&&d.creator)||d.author||((d.origin&&d.origin!==d.medium)?d.origin:'')]:film&&title?[d.medium,d.via==='FilmGrab'?'FilmGrab':d.studio]:person?[d.year,d.group||d.school]:[names[0],d.year||(!names.length&&d.cat)]).join('  ·  ');
 const cmd=stack?'group':'open',val=stack?d.group:a.id;
 const heading=film&&d.group&&!title&&!stack?`<span class="axTitle axLinkedTitle">${linkedTitle(a,d,true)}</span>`:act(cmd,val,e(name),'axTitle');
 let subtitle=names.length&&!person&&!(film&&title)&&(!play||stack)?act('person',names[0],e(sub),'axPerson'):`<small>${e(sub||d.cat)}</small>`;
 // In a film album the displayed studio and the director can be different.
 if(film&&title&&knownStudio(d)&&sub.endsWith(d.studio)){
  subtitle='<small>'+e(sub.slice(0,-d.studio.length))+studioLink(d.studio)+'</small>'
 }else if(film&&person&&!stack&&d.group&&!d.mono){
  const metaLine=[e(d.year),knownStudio(d)&&person!==d.studio?studioLink(d.studio):e(d.medium||d.cat)];
  subtitle='<small>'+metaLine.filter(Boolean).join(' · ')+'</small>'
 }
 return `<article class="axCard ${stack?'axStack':''} ${classKey(a)}" data-art="${e(a.id)}" data-anchor="${e((stack?'group:':'item:')+val)}" style="--i:${Math.min(i,11)}">
  <button type="button" class="axThumb" data-ax="${cmd}" data-v="${e(val)}" aria-label="${e(name)}">${img(a)}
   ${stack?`<span class="axQty">${ic('Layers',13)} ${as.length}</span>`:''}<span class="axHover">${stack?'打开图集':'查看大图'} ${ic('ArrowUpRight',15)}</span>
  </button>
  ${TY.quick(a)}<div class="axMeta"><div>${heading}${subtitle}</div>
  ${title?act('cover',a.id,ic('Star',17)+'<span class="axSr">设为封面</span>',getCover(pool)?.id===a.id?'axChosen':'axStar'):fav(a)}</div>
  ${how==='metadata'?`<div class="axReview"><span>#${e(a.id)}</span>${act('edit',a.id,ic('Pencil',14)+' 补充资料')}</div>`:''}</article>`
}
function arrange(groups){
 const gameSpread=tab==='游戏'&&how==='all';
 if(sortBy||person||title||how&&!gameSpread||maker&&!genre&&!gameSpread||scope==='本机导入'||scope==='已收藏')return groups;
 const custom=groups.filter(g=>g[0].custom),base=groups.filter(g=>!g[0].custom);
 const firstKeys=['f0-1','ani0-41','oil0-2','f3-14','illus0-7','photo16-2','bl2-0','st1-13'];
 const priority=(arr,value)=>arr.indexOf(value)<0?9999:arr.indexOf(value);
 const rank=g=>g[0].d.cat==='电影'?priority(movieRank,g[0].d.group):g[0].d.cat==='动画电影'?priority(animationRank,g[0].d.group):g[0].d.cat==='游戏'?priority(rankGames,g[0].d.group):g[0].d.cat==='油画'?priority(rankArtists,g[0].d.creator)+(g[0].d.cover?-100:0):priority(firstKeys,g[0].d.key);
 base.sort((a,b)=>rank(a)-rank(b));
 const spread=(ls,fn)=>{
  const seen=new Map(),levels=[];
  for(const g of ls){const k=fn(g),n=seen.get(k)||0;(levels[n]??=[]).push(g);seen.set(k,n+1)}
  return levels.flat()
 };
 const result=spread(base,g=>g[0].d.group||g[0].d.creator||('unnamed:'+g[0].d.cat));
 if(!genre)result.sort((a,b)=>Number(!!a[0].d.mono)-Number(!!b[0].d.mono));
 if(tab!=='全部')return custom.concat(result);
 const order=['电影','油画','游戏','动画电影','摄影','插画','习作'];
 result.sort((a,b)=>priority(order,a[0].d.cat)-priority(order,b[0].d.cat));
 return custom.concat(spread(result,g=>g[0].d.cat))
}
function results(reset=true,restore=false){
 const words=qstr.trim().split(/\s+/).map(normal).filter(Boolean);
 const base=rows.filter(a=>{
  const d=a.d;
  if(title&&d.group!==title||person&&!people(a).includes(person)||tab!=='全部'&&tab!==d.cat||!matchGenre(d,genre)||method&&d.method!==method||maker&&d.studio!==maker||school&&d.school!==school)return false;
  if(how==='metadata'&&d.status!=='待考')return false;
  if(scope==='本次新增'&&!inLatest(a))return false;
  if(scope==='影视新增'&&!d.cinemaBatch)return false;
  if(cgFilters.includes(scope)&&!cgPass(d,scope)||scope==='原库'&&(d.key||a.custom)||scope==='待考'&&d.status!=='待考'||scope==='线索'&&d.status!=='线索'||scope==='用户确认'&&d.status!=='用户确认'||scope==='本机导入'&&!a.custom||scope==='已收藏'&&!liked.has(a.id)||scope==='仅本机'&&d.status!=='私有')return false;
  if(!labels.every(t=>a.tags.includes(t)))return false;
  return words.every(w=>TY.match(a,w))
 });
 const direction=sortBy==='新到旧'?-1:1;
 pool=base.sort((a,b)=>{
  if(sortBy==='名称排序')return zh(a.d.group||a.title,b.d.group||b.title);
  if(sortBy==='文件从小到大')return a.size-b.size;
  if(sortBy==='最新导入')return (b.day||'').localeCompare(a.day||'')||Number(!!b.custom)-Number(!!a.custom);
  if(sortBy||person){const l=year(a.d),r=year(b.d);return (l===9999||r===9999?l-r:(l-r)*direction)||(a.d.date&&b.d.date?a.d.date.localeCompare(b.d.date)*direction:0)||a.id-b.id||0}
  if(title)return (a.d.pick??999)-(b.d.pick??999)||Number(!!b.d.cover)-Number(!!a.d.cover)||Number(!a.d.key)-Number(!b.d.key)||(a.d.order||0)-(b.d.order||0);
  return 0
 });
 let map=new Map();
 for(const a of pool){let k=(stacked()&&a.d.group)||'#'+a.id;if(!map.has(k))map.set(k,[]);map.get(k).push(a)}
 groups=arrange([...map.values()]);pool=groups.flat();current=pool;
 const container=$('#axGrid');if(!container)return;
 container.classList.toggle('axFilmGrid',!!title&&how!=='metadata'&&pool.length>0&&pool.every(a=>a.d.cat.includes('电影')));
 const count=$('#axCount');count.textContent=albumCount&&pool.length===albumCount[Number(expanded)]?'':tab==='游戏'&&stacked()&&groups.some(g=>g[0].d.group)?groups.filter(g=>g[0].d.group).length+' 款 · '+pool.length+' 幅':groups.length===pool.length?pool.length+' 幅':groups.length+' 项 · '+pool.length+' 幅';
 const smallTotal=$('.axNarrowTotal',main);if(smallTotal)smallTotal.textContent=' · '+count.textContent;
 if(reset){loaded=0;container.innerHTML=''}
 const missing=reserveResults(words);
 if(!pool.length&&!expanded&&title&&!reserve.some(a=>a.d.group===title)&&scope&&all(false,true).some(a=>a.archive?.reserve&&a.archive.group===title&&cgPass(metadata(a),scope))){
  container.innerHTML='<div class="axEmpty">精选中没有这类画面。'+act('include','1','在全部收录中查看','axHot')+'</div>'
 }
 else if(!pool.length&&missing&&!title)container.innerHTML=missing;
 else if(!pool.length&&!expanded&&(title||person)&&reserve.some(a=>title?a.d.group===title:people(a).includes(person))){
  container.innerHTML='<div class="axEmpty">这组作品暂时没有精选图。'+act('pick','1','查看全部收录','axHot')+'</div>'
 }
 else if(!pool.length&&!expanded&&how!=='metadata'&&scope!=='已收藏'){
  container.innerHTML='<div class="axEmpty">精选中没有匹配的作品。'+act('include','1','在全部收录中查找','axHot')+act('reset','','清除筛选')+'</div>'
 }
 else if(!pool.length){container.innerHTML=`<div class="axEmpty">${how==='metadata'?'没有需要补充出处的图片。':'没找到符合条件的图片。'}${act('reset','',how==='metadata'?'返回图库':'清除筛选','axHot')}</div>`}
 else{const n=restore?Math.max(48,Math.min(groups.length,Trail.desired()?.n||0)):48;
  const more=groups.slice(loaded,loaded+n);container.insertAdjacentHTML('beforeend',more.map((g,i)=>card(g,i)).join(''));loaded+=more.length}
 if(pool.length&&reset&&missing)container.insertAdjacentHTML('beforeend',missing);
 $('#axMore').hidden=groups.length<=loaded;
 $('#axClear').hidden=!qstr;
 if($('#axSpeakers'))$('#axSpeakers').hidden=!!qstr||!!scope||!!labels.length||!!sortBy;
}

function select(id,caption,values,value,cls=''){
 return values.length?`<select class="${cls}" id="${id}" aria-label="${e(caption)}"><option value="">${e(caption)}</option>${opt(values,value)}</select>`:''
}
function chosenArtist(artists,list){
 const choices=uniq([...rankArtists,...artists]).filter(n=>artists.includes(n)).slice(0,12);
 if(choices.length<2)return '';
 return `<div id="axSpeakers" class="axSpot" aria-label="画家年表">${choices.map(n=>{
   const all=list.filter(x=>x.d.creator===n),a=all.find(v=>v.d.cover)||all[0];
   return `<button type="button" data-ax="person" data-v="${e(n)}">${img(a)}<span>${e(n)}</span><small>${all.length} 幅</small></button>`
 }).join('')}</div>`
}
function extraTags(list){
 const common=['人像','夜景','逆光','暖调','冷调','高调','低调','高反差','低反差','场景','角色设计','窗光','竖幅','横幅','方图'];
 const excluded=['本次精选','本次新增','第二轮新增','影视新增','电影画面','动画画面',...cats,'待分类','本机导入','新收录'];
 const freq=new Map();
 for(const a of list)for(const t of a.tags)if(!excluded.includes(t))freq.set(t,(freq.get(t)||0)+1);
 const sorted=[...freq.keys()].sort((a,b)=>freq.get(b)-freq.get(a)||zh(a,b));
 const tags=uniq([...labels,...common.filter(x=>freq.has(x)),...sorted]);
 const chip=t=>act('label',t,e(t)+(labels.includes(t)?ic('X',12):''),labels.includes(t)?'axHot':'');
 return tags.length?`<div class="axChips" id="axLabels">${tags.slice(0,Math.max(14,labels.length)).map(chip).join('')}${tags.length>14?`<details><summary>全部标签 ${ic('ChevronDown',12)}</summary><div class="axChips">${tags.slice(Math.max(14,labels.length)).map(chip).join('')}</div></details>`:''}</div>`:''
}
function render(){
 shelfObserver?.disconnect();coverMap=read('covers',{});init();
 if(how==='duo'){duo();return}
 const review=how==='metadata',sub=title||person;
 const inside=rows.filter(a=>(!title||a.d.group===title)&&(!person||people(a).includes(person))&&(tab==='全部'||sub||a.d.cat===tab));
 const scoped=title&&cgFilters.includes(scope)?inside.filter(a=>cgPass(a.d,scope)):[];
 const unpicked=sub&&!inside.length&&reserve.find(x=>title?x.d.group===title:people(x).includes(person));
 const cover=unpicked|| (title?getCover(scoped.length?scoped:inside):inside.find(x=>x.d.cover)||inside[0]);
 if(sub&&!inside.length&&!unpicked){main.innerHTML='<section class="axEmpty">没有这组作品。<a class="btn" href="#atlas">返回参考图库</a></section>';return}
 const d=cover?.d||{},film=d.cat?.includes('电影'),game=!sub&&tab==='游戏',oil=!sub&&tab==='油画',gameDetail=title&&d.cat==='游戏';
 const anime=!sub&&tab==='动画电影',animDetail=title&&d.cat==='动画电影';
 const context=inside.filter(x=>(!school||x.d.school===school)&&matchGenre(x.d,genre)&&(!method||x.d.method===method)&&(!maker||x.d.studio===maker));
 const authors=uniq(context.map(a=>a.d.creator)).sort(zh);
 const tabs=cats.concat(rows.some(a=>a.d.cat==='待分类')?['待分类']:[]);
 const lead=review?'补充图片出处':title?displayName(d):person;
 const intro=title?uniq([d.cat==='游戏'?'':d.year,d.creator,d.studio,d.method,d.genre,d.dp&&'摄影 / '+d.dp]).join('   ·   '):person?uniq([d.school,inside.find(a=>a.d.originalName)?.d.originalName,'按年份浏览']).join('  ·  '):'';
 const summary='';
 const references=gameDetail?moreLinks(cover,inside):title==='英雄'?'<a class="axLink" href="https://www.themoviedb.org/movie/79/images/backdrops?language=zh-CN" target="_blank" rel="noopener noreferrer">TMDB 剧照</a><a class="axLink" href="https://www.imdb.com/title/tt0299977/mediaviewer/rm3964639488/" target="_blank" rel="noopener noreferrer">IMDb 剧照</a>':'';
 const catsRow=`<div class="axTabs" aria-label="参考分类">${tabs.map(t=>act('tab',t,t,t===tab?'sel':'')).join('')}</div>`;
 const returnTab=tab!=='全部'?tab:d.cat||'全部';
 const quick=['女性向','二游','国风 · 仙侠','MOBA','美术经典'];
 const other=genres().filter(t=>!quick.includes(t)).sort(zh);
 const studios=uniq(inside.filter(a=>matchGenre(a.d,genre)&&(!method||a.d.method===method)).map(a=>a.d.studio));
 const preferred=gameStaff.filter(n=>studios.includes(n));
 const director=!sub&&!review&&['电影','动画电影','摄影','插画','油画'].includes(tab);
 const facets=uniq(['已收藏','本机导入',inside.some(inLatest)?'本次新增':'','原库',...((gameDetail||game||tab==='全部')?['宣传与原画','CG 成片','官方发布','制作方','个人二创','游戏官网','主视觉','玩家截图','玩家二创','界面 UI','平面设计','B站官方','Steam','PlayStation','任天堂','App Store'].filter(f=>inside.some(a=>cgPass(a.d,f))):[]),scope]);
 const facetsN=[scope,sortBy,...labels].filter(Boolean).length;
 const modes=title||review||['油画','插画','摄影','习作'].includes(tab)&&!how?'':act('toggle','',viewLabel(),stacked()?'':'on');
 const from=history.state?.from||'',prior=new URLSearchParams(from.split('?')[1]);
 const backLabel=from.startsWith('#search')?'返回搜索结果':prior.has('author')?'返回年表':prior.has('title')?'返回图集':
  from.startsWith('#home')?'返回首页':from.startsWith('#saved')?'返回我的空间':'返回图库';
 const back=act('back',review?'全部':returnTab,ic('ChevronLeft',16)+backLabel,'axAlbumBack');
 const series=gameDetail?d.series:'';
 const gamesInSeries=series&&uniq([...rows,...reserve].filter(x=>x.d.series===series).map(x=>x.d.group));
 const subTabs=gameDetail?uniq([...(inside.some(a=>isPromo(a.d))?['宣传与原画']:[]),...inside.map(a=>a.d.format).filter(x=>cgFilters.includes(x))]):animDetail?uniq(inside.map(a=>a.d.medium)):[];
 main.innerHTML=`<div class="axPage axUnified ${Trail.desired()?.n?'axReturning':''} ${gray?'axGray':''} ${sub?'axInside':''}" data-category="${e(tab)}">
 ${review?`<div class="axRail">${back}</div><div class="axManage"><div><h1>补充图片出处</h1><p>这里只列出作者或原始页面尚未确认的图片，供整理分类时使用。</p></div>${act('manifest','',ic('Download',14)+' 导出列表','axPill')}</div>`:sub?`
 <div class="axHero ${film?'axCinema':''}"><div class="axBackdrop ${cover.dim?.[0]<cover.dim?.[1]?'axTall':''}">${unpicked?'':img(cover,false)}</div>
  <div class="axHeroBody">${albumCount?'':'<label>'+e(person?'作品年表':d.cat)+'<span class="axNarrowTotal"></span></label>'}
   <h1>${e(lead)}</h1>${intro?`<p>${e(intro)}</p>`:''}
   <div class="axActions">${title?`${d.creator?act('person',d.creator,film?'导演作品':'作者作品'):''}${d.studio?act('person',d.studio,gameDetail?'同厂作品':'同一工作室'):''}${gameDetail?(unpicked?'':act('customDuo',title,ic('PanelsTopLeft',15)+' 游戏对比','axHot')):srcLink(d)}${references}`:''}</div>
  </div></div>${summary?`<div class="axNote">${ic('Eye',16)} ${e(summary)}</div>`:''}`:''}
 <div class="axDock">
 ${sub||review?'':catsRow}
 <div class="axBar">
  ${sub&&!review?back:''}
  <div class="axQuery">${ic('Search',17)}<input id="axQuery" type="text" autocomplete="off" placeholder="${sub?'在这组图中搜索':game?'搜游戏、厂商或画面类型':oil?'搜画家、作品或流派':'搜作品、作者、游戏或标签'}" aria-label="搜索参考图库" value="${e(qstr)}"><button data-ax="clear" aria-label="清空搜索" id="axClear">${ic('X',16)}</button></div>
  ${game?select('axGenre','类型',other,genre)+select('axStudio','全部厂商',uniq([maker,...preferred,...studios.sort(zh)]),maker):''}
  ${anime?select('axMethod','动画形式',uniq(inside.map(a=>a.d.method)).sort(zh),method)+select('axStudio','全部工作室',uniq([maker,...studios.sort(zh)]),maker):''}
  ${oil?select('axSchool','全部流派',uniq(inside.map(a=>a.d.school)).sort(zh),school):''}
  ${director?select('axWho',tab.includes('电影')?'全部导演':oil?'全部画家':'全部作者',authors,''):''}
  ${gamesInSeries?.length>1?select('axSeries',series+'系列',gamesInSeries,title):''}
  ${!game&&!review&&scope!=='已收藏'?collectionSwitch():''}
  ${subTabs.length>1?select('axFormat','所有画面',subTabs,scope):''}
  <div class="axViewControls"><div class="axQuick">${modes}<button type="button" data-ax="gray" aria-pressed="${gray}" title="切换黑白预览" aria-label="黑白预览" class="${gray?'on':''}">${ic('Blend',17)}<span>黑白</span></button>
   <button type="button" data-ax="filter" aria-expanded="${filters}" aria-controls="axFacets">${ic('SlidersHorizontal',15)} 筛选${facetsN?' '+facetsN:''}</button></div>${TY.layoutButtons()}</div>
  ${game?act('duo',0,ic('PanelsTopLeft',16)+' 游戏对比','axHot axPlayDuo'):''}
  <span id="axCount" aria-live="polite"></span>
 </div>
 <div id="axFacets" ${filters?'':'hidden'}>
  <div class="axFilterLine">${select('axScope','全部来源',facets,scope)}
   ${select('axSort',person?'创作年表':title?'图集顺序':'精选顺序',['旧到新','新到旧','最新导入','名称排序','文件从小到大'],sortBy)}
   ${act('reset','','清除筛选')}<button data-action="refHelp">${ic('CircleHelp',15)} 使用说明</button>
   ${!review?act('review','',ic('Pencil',14)+' 补充图片出处'):''}</div>
   ${extraTags(inside)}
 </div>
 </div>
 ${game?`<div class="axGameRow">${scope==='已收藏'?'':collectionSwitch()}<div class="axSpot axReels" aria-label="游戏分类">${act('channel',scope==='宣传与原画'?'':'宣传与原画','宣传与原画',scope==='宣传与原画'?'on':'')}${['',...quick].filter(g=>!g||inside.some(a=>matchGenre(a.d,g))).map(g=>act('genre',g,g||'全部类型',genre===g?'on':'')).join('')}${other.includes(genre)?act('genre','',e(genre)+ic('X',13),'on'):''}</div></div>`:''}
 ${!filters&&facetsN?`<div class="axChips axChosenFilters">${[scope,sortBy,...labels].filter(Boolean).map(t=>act(t===scope?'unscope':t===sortBy?'unsort':'label',t,e(t)+' '+ic('X',12),'axHot')).join('')}</div>`:''}
 ${oil?chosenArtist(authors,context):''}
 <div id="axGrid" class="axGrid"></div><button id="axMore" data-ax="more" class="btn">继续浏览 ${ic('ChevronDown',16)}</button></div>`;
 TY.layout();const field=$('#axQuery');
 function applyQuery(){
  if(!field.isConnected||qstr===field.value)return;
  qstr=field.value;
  if(how==='grouped')how='';
  const toggle=$('[data-ax=toggle]',main);
  if(toggle){toggle.innerHTML=viewLabel();toggle.classList.toggle('on',!stacked())}
  history.replaceState({from:history.state?.from},'',url(routeSet({})));
  results()
 }
 // An IME may commit via compositionend without a final non-composing input.
 field.oninput=ev=>{if(!ev.isComposing)applyQuery()};
 field.addEventListener('compositionend',applyQuery);
 const change=(id,fn)=>{const el=$('#'+id);if(el)el.onchange=ev=>fn(ev.target.value)};
 change('axScope',v=>swap({scope:v},true));
 change('axSort',v=>swap({sort:v},true));
 change('axWho',v=>{if(v)go({author:v,collection:expanded?'all':''},true)});
 change('axStudio',v=>swap({maker:v}));change('axMethod',v=>swap({method:v,maker:''}));
 change('axGenre',v=>swap({genre:v,maker:''}));change('axSchool',v=>swap({school:v}));
 change('axFormat',v=>swap({scope:v}));change('axSeries',v=>{if(v)swap({title:v,scope:'',q:''})});
 results(true,true);
 const selected=$('.axTabs .sel',main);if(selected&&!Trail.desired()){const bar=selected.parentElement;if(selected.getBoundingClientRect().right>bar.getBoundingClientRect().right-8)bar.scrollLeft=Math.max(0,selected.offsetLeft-bar.offsetLeft-48)}
}
function swap(extra,keep=false){
 const options=routeSet(extra);
 history.replaceState({from:history.state?.from},'',url(options));
 render();if(keep)toggleFilters(true);
 window.scrollTo({top:0,behavior:'instant'})
}
function toggleFilters(on){
 filters=on;$('#axFacets').hidden=!on;$('.axBar [data-ax=filter]').setAttribute('aria-expanded',String(on));
 const picked=$('.axChosenFilters');if(picked)picked.hidden=on
}
// Each box is [left, top, width, height] on the uncropped official image.
// Handpicked by shot, using the same analysis functions for both pictures.
const scenes=[
 {name:'面部受光',ids:[2049,2004],rects:[[.335,.079,.34,.38],[.16,.044,.392,.878]],hint:'看发梢的光落在哪里，再比较鼻梁、眼窝和下颌的明暗过渡。'},
 {name:'室内与日光',ids:[2071,2049],rects:[[.37,.044,.45,.365],[.335,.079,.34,.38]],hint:'先比较浅发与深发的亮度，再观察额前碎发投在眼周的阴影。'},
 {name:'礼服与轮廓光',ids:[2089,2114],rects:[[.10,.112,.87,.622],[.045,.107,.93,.635]],hint:'顺着飘带与披风的边缘看，哪些区域由明暗分开，哪些区域靠红色引导视线？'}
];
function checkedRect(value){
 if(!value)return null;
 const a=String(value).split(',').map(Number);
 if(a.length!==4||a.some(v=>!Number.isFinite(v)||v>1||v<0)||a[2]<.02||a[3]<.02||a[0]+a[2]>1.00001||a[1]+a[3]>1.00001)return null;
 return a
}
function chooseRegion(a,rect,done){
 let region=rect,anchor=null,previous=null,pointer=null;
 pop(panelHead('框选分析区域','Scan')+`<section class="axCropDlg">
  <div class="axCropTitle"><strong>${e(a.title)}</strong><span>拖框选取人物或材质，避开标题和边框。</span></div>
  <div class="axCropWell"><div id="axCropStage"><img alt="${e(a.title)}" src="${e(assetUrl(a,false))}" draggable="false"><div id="axCropMask" hidden></div></div></div>
  <div class="axCropFoot"><button class="btn" id="axCropFull">整图</button><button class="btn" id="axCropCenter">中央区域</button><output id="axCropInfo"></output>
   <button id="axCropApply" class="btn primary">应用到对比</button></div></section>`,'axRegion');
 const stage=$('#axCropStage',panel),mask=$('#axCropMask',panel),info=$('#axCropInfo',panel),apply=$('#axCropApply',panel);
 function preview(){
  mask.hidden=!region;apply.disabled=false;
  if(!region){info.textContent='整图';return}
  const [x,y,w,h]=region;
  Object.assign(mask.style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'});
  apply.disabled=w<.02||h<.02;
  info.textContent=apply.disabled?'选区太小，请重新拖动':'原图面积 '+(100*w*h).toFixed(1)+'%'
 }
 function point(ev){const r=stage.getBoundingClientRect();return [[ev.clientX-r.left,r.width],[ev.clientY-r.top,r.height]].map(([n,d])=>Math.min(1,Math.max(0,Math.round(n/d*10000)/10000)))}
 function draw(ev){
  if(!anchor||pointer!==ev.pointerId)return;
  const end=point(ev);region=[Math.min(anchor[0],end[0]),Math.min(anchor[1],end[1]),+Math.abs(anchor[0]-end[0]).toFixed(4),+Math.abs(anchor[1]-end[1]).toFixed(4)];preview()
 }
 stage.onpointerdown=ev=>{if(ev.button!==0||pointer!==null)return;ev.preventDefault();pointer=ev.pointerId;previous=region;anchor=point(ev);stage.setPointerCapture(pointer)};
 stage.onpointermove=draw;
 stage.onpointerup=ev=>{if(pointer!==ev.pointerId)return;draw(ev);if(apply.disabled)region=previous;pointer=anchor=null;preview()};
 stage.onlostpointercapture=()=>{if(pointer!==null){region=previous;pointer=anchor=null;preview()}};
 $('#axCropFull').onclick=()=>{region=null;preview()};
 $('#axCropCenter').onclick=()=>{region=[.2,.2,.6,.6];preview()};
 apply.onclick=()=>{panel.close();done(region)};preview()
}
function duo(){
 const p=cfg(),gr=rows.filter(a=>a.d.group&&a.d.cat.startsWith('游戏')),games=uniq(gr.map(a=>a.d.group));
 if(games.length<2){main.innerHTML='<a class="btn" href="#atlas">暂无足够的游戏，返回索引</a>';return}
 const preset=/^[012]$/.test(p.get('case')||'')?+p.get('case'):-1;
 let left=pairs[preset]?.[0]||p.get('left'),right=pairs[preset]?.[1]||p.get('right'),role=Math.min(3,Math.max(0,+p.get('role')|0));
 if(!games.includes(left))left=games.includes('恋与制作人')?'恋与制作人':games[0];
 const groupOf=x=>gr.filter(a=>a.d.group===x),same=games.filter(g=>g!==left&&groupOf(g)[0].d.genre===groupOf(left)[0].d.genre);
 if(!games.includes(right)||left===right)right=same[0]||games.find(v=>v!==left);
 const available=[groupOf(left),groupOf(right)].every(g=>g.some(a=>a.d.origin==='B站官方'));
 const only=available&&(preset>=0||p.get('official')==='1'),both=[left,right];
 const sets=both.map(groupOf).map(v=>only?v.filter(a=>a.d.origin==='B站官方'):v).map(v=>{const cover=getCover(v);return [cover,...v.filter(a=>a!==cover)]});
 const sceneNo=pairs.findIndex(pair=>pair[0]===left&&pair[1]===right),scene=scenes[sceneNo];
 const canStudy=false&&scene&&sets.every((list,i)=>list.some(a=>a.id===scene.ids[i]));
 const pos=sets.map((list,i)=>Math.max(0,list.findIndex(a=>idOf(a)===(canStudy&&preset>=0?String(scene.ids[i]):p.get('img'+i)))));
 const boxes=sets.map((list,i)=>canStudy&&preset>=0?scene.rects[i]:idOf(list[pos[i]])===p.get('img'+i)?checkedRect(p.get('box'+i)):null);
 const modes=['原图','冷暖','饱和度','黑白灰','边缘','视觉重心','构图'];
 let compareMode=Math.max(0,Math.min(modes.length-1,+p.get('mode')|0)),version=0;
 const pair=()=>sets.map((list,i)=>list[pos[i]]);
 const args=()=>({view:'duo',collection:expanded?'all':'',left,right,role,official:only?'1':'',mode:compareMode||'',img0:pair()[0].id,img1:pair()[1].id,box0:boxes[0]?.join(','),box1:boxes[1]?.join(',')});
 const keep=()=>{if(page==='atlas'&&!view.open&&cfg().get('view')==='duo')history.replaceState({from:history.state?.from},'',url(args()))};
 const back=only?'#atlas?tab=游戏&scope=B站官方':'#atlas?tab=游戏';
 const match=()=>canStudy&&pair().every((a,i)=>a.id===scene.ids[i]&&String(boxes[i])===String(scene.rects[i]));
 const last=read('duoBookmark',null),hasSaved=last&&gr.some(a=>idOf(a)===String(last.img0))&&gr.some(a=>idOf(a)===String(last.img1));
 main.innerHTML=`<div class="axPage axDuo">
  <div class="axRail">${act('back','游戏',ic('ChevronLeft',16)+' 游戏图集')}<div><button id="axLoadDuo" ${hasSaved?'':'hidden'}>上次保存</button>${act('keepDuo','',ic('Bookmark',15)+' 保存对比')}</div></div>
  <div class="axDuoHead"><h1>游戏美术对比</h1><div class="axPairs">${pairs.map((x,j)=>act('duo',j,e(x.join(' × ')),sceneNo===j?'axHot':'')).join('')}</div></div>

  <div class="axCompareModes"><small>同步显示</small>${modes.map((n,i)=>act('duoMode',i,n,i===compareMode?'axHot':'')).join('')}</div>
  <div class="axChannels">${available?act('official',only?'0':'1',only?'✓ 仅看 B 站官方原帖':'只比较 B 站官方发布',only?'axHot':''):''}
  ${canStudy?act('lesson',sceneNo,ic('Scan',15)+' '+scene.name):''}<button id="axUnbox" hidden>两侧恢复整图</button>
  <small id="axDuoHint"></small></div>
  <div id="axSides"></div><p class="axTip">统计只计算当前可见画幅。色块可点击复制。原图与官方来源保持不变。</p></div>`;
 function show(){
  const host=$('#axSides');if(!host)return;const round=++version,study=match(),any=boxes.some(Boolean);
  if(canStudy)$('[data-ax=lesson]',main).classList.toggle('axHot',study);
  $('#axUnbox').hidden=!any;
  $('#axDuoHint').textContent=any?'':'';
  host.innerHTML=sets.map((list,i)=>{const a=list[pos[i]],d=a.d,side=i?'右':'左';
   return `<article class="axSide"><div class="axFrameHead"><select aria-label="${side}侧游戏" data-game="${i}">${opt(i?uniq([...same,...games.filter(v=>v!==left)]):games,d.group)}</select><small>${pos[i]+1} / ${list.length}</small>
   <button class="${boxes[i]?'axHot':'axPill'}" data-ax="frame" data-v="${i}" aria-label="框选${side}侧画面">${ic('Scan',14)} ${boxes[i]?'重选':'框选'}</button></div>
   <div class="axCompare"><button data-ax="open" data-v="${a.id}" aria-label="查看${side}侧完整原图">${img(a,false)}</button><canvas height="32" width="160" hidden></canvas>
   ${boxes[i]?`<button class="axClearBox" aria-label="${side}侧恢复整图" data-ax="clearFrame" data-v="${i}">局部　${ic('X',14)}</button>`:''}</div>
   <div class="axFrameTools"><button type="button" class="axPill" aria-label="${side}侧上一幅" data-ax="move" data-v="${i}-prev">${ic('ChevronLeft',16)}</button>${act('open',a.id,'查看大图','axHot')}${act('group',d.group,'全图集')}<button type="button" class="axPill" aria-label="${side}侧下一幅" data-ax="move" data-v="${i}-next">${ic('ChevronRight',16)}</button></div>
   <div class="axCredit"><span>${e(a.title)} · ${e(d.origin||d.via)} ${stamp(d)}</span>${srcLink(d)}</div>
   <div class="axStats">正在计算画面分布…</div>
   <div class="axFilmstrip">${list.map((m,j)=>act('swap',i+'-'+j,img(m),j===pos[i]?'sel':'')).join('')}</div></article>`}).join('');
  const jobs=$$('.axSide',host).map((el,i)=>{
   const a=sets[i][pos[i]],sel=$('select',el),film=$('.axFilmstrip',el),thumb=$('.sel',film);
   film.scrollLeft=thumb.getBoundingClientRect().left-film.getBoundingClientRect().left-(film.clientWidth-thumb.clientWidth)/2;
   sel.onchange=()=>go({...args(),left:i?left:sel.value,right:i?sel.value:sel.value===right?'':right});
   if(!compareMode&&!boxes[i]){$('.axStats',el).hidden=true;return null}
   return Study.sample(a,$('.axStats',el),compareMode,$('.axCompare canvas',el),boxes[i])
  });
  Promise.all(jobs).then(stats=>{
   if(!compareMode||version!==round||!host.isConnected||!stats.every(Boolean))return;
   const [l,r]=stats;
   const k=compareMode===2?'s':compareMode===4?'edges':compareMode===1?'cold':'light';
   const delta=(k==='light'?l.counts[2]-r.counts[2]:l[k]-r[k])*100;
   const label={s:'平均饱和度',cold:'冷色面积占比',edges:'高反差边缘占比',light:'亮面占比'}[k];
   const slot=document.createElement('div');slot.className='axDelta';slot.setAttribute('aria-live','polite');
   slot.textContent=label+(Math.abs(delta)<.05?'相近':(delta>0?'左侧比右侧高 ':'右侧比左侧高 ')+Math.abs(delta).toFixed(1)+' 个百分点');
   host.append(slot)
  });
  keep()
 }
 $('#axUnbox').onclick=()=>{boxes.fill(null);show()};
 $('#axLoadDuo').onclick=()=>{const saved=read('duoBookmark',null);if(saved)go(saved)};
 $('.axPage',main).onclick=ev=>{
  const b=ev.target.closest('[data-ax]');if(!b)return;const v=b.dataset.v,[i,j]=v.split('-'),action=b.dataset.ax;
  if(action==='official'){go({...args(),official:v})}
  if(action==='lesson'&&canStudy){sets.forEach((list,k)=>{pos[k]=list.findIndex(a=>a.id===scene.ids[k]);boxes[k]=scene.rects[k]});show()}
  if(action==='keepDuo'){const next=args();store('duoBookmark',next);if(JSON.stringify(read('duoBookmark',null))===JSON.stringify(next)){$('#axLoadDuo').hidden=false;notify('当前对比已保存在此浏览器')}}
  if(action==='frame')chooseRegion(pair()[i],boxes[i],r=>{boxes[i]=r;show()});
  if(action==='clearFrame'){boxes[i]=null;show()}
  if(action==='duoMode'){compareMode=+v;$$('.axCompareModes button').forEach((b,k)=>b.classList.toggle('axHot',k===compareMode));show()}

  if(['move','swap'].includes(action)){const len=sets[i].length;const next=action==='swap'?+j:(pos[i]+(j==='next'?1:len-1))%len;if(next!==pos[i]){pos[i]=next;boxes[i]=null;show()}}
  if(action==='open'){ev.stopPropagation();openDetail(v,sets.find(l=>l.some(a=>idOf(a)===v)))}
 };show()
}
function editor(a){
 const d=meta(a),input=(k,label)=>`<label>${label}<input name="${k}" value="${e(d[k])}" autocomplete="off" maxlength="200"></label>`;
 pop(panelHead('作品与出处','Link')+`<form class="axEditor"><div class="axFile">${img(a)}<div><b>${e(d.work||a.title)}</b><small>#${a.id}　${e(d.via)} · ${d.date?stamp(d):e(d.status)}</small><small>${e(d.medium||'')} ${e(d.rights||'')}</small>${srcLink(d)}</div></div>
 <label>分类<select name="cat">${opt([...cats.slice(1),'待分类'],d.cat)}</select></label>${input('group','影片 / 游戏名称') }${input('creator','导演 / 作者') }${input('year','创作年份') }${input('genre','游戏类型') }${input('studio','工作室') }${input('dp','摄影指导') }${input('work','作品原名') }<label class="axWide">来源页<input name="ref" type="url" placeholder="https://" value="${e(d.ref)}" maxlength="1000"></label><label class="axWide">整理状态<select name="status">${opt(uniq([d.status,'待考','线索','用户确认','已核来源','私有']),d.status)}</select></label>
 <p class="axWide">修改保存在本机浏览器。来源公开与允许再发布需要分别确认。工作台不会上传素材。</p><div class="axWide axActions"><button class="btn primary">保存资料</button><button type="button" id="axUndo">恢复原始资料</button></div></form>`,'axEditDialog');
 let f=$('form',panel);
 function save(update){const edits=patches();if(update)edits[a.id]=update;else delete edits[a.id];store('sourceEdits',edits);panel.close();if(page==='atlas'){const anchor=Trail.desired();render();Trail.restore(anchor,false)}if(view.open&&detail?.id===a.id){let slot=$('.axSource',view);if(slot)slot.outerHTML=source(a)}notify('已保存在本机')}
 f.onsubmit=ev=>{ev.preventDefault();const changes=Object.fromEntries(new FormData(f));if(changes.ref&&!safe(changes.ref)){notify('请使用 HTTPS 来源页');return}if(changes.status==='已核来源'&&!changes.ref){notify('请先填写核验来源');return}if((changes.ref!==String(d.ref||'')||changes.group!==String(d.group||''))&&changes.status==='来源页')changes.status='线索';
 if(a.archive?.origin&&(changes.ref!==String(a.archive.ref||'')||changes.group!==String(a.archive.group||''))){
  Object.assign(changes,{origin:'',via:'本机修订 · 来源待复核',date:'',dateType:'',account:'',verifiedDate:'',url:''})
 }if(changes.year!==String(d.year||''))changes.sort=null;save(changes)};
 $('#axUndo',panel).onclick=()=>save(null)
}
function exportFile(obj,name){const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));startDownload(u,name);setTimeout(()=>URL.revokeObjectURL(u),2000)}
function routeAction(ev){
 const link=ev.target.closest('a[data-atlas-link]');
 if(link){
  if(!ev.defaultPrevented&&ev.button===0&&!ev.altKey&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey){
   ev.preventDefault();
   const dest=link.getAttribute('href');
   if(view.open&&link.classList.contains('tyAlbumLink')&&history.state?.home===dest)view.close();
   else Trail.go(dest,true)
  }
  return
 }
 const b=ev.target.closest('[data-ax]');if(!b)return;
 const v=b.dataset.v,act=b.dataset.ax,a=item(v);
 switch(act){
 case 'open':if(a)openDetail(a.id,pool.some(x=>x.id===a.id)?pool:[a]);break;
 case 'person':if(v)go({author:v,collection:expanded?'all':''},true);break;
 case 'include':swap({collection:'all'});break;
 case 'copyTerm':copy(v);break;
 case 'pick':if(expanded!==(v==='1'))swap({collection:v==='1'?'all':''});break;
 case 'group':go({title:v,collection:expanded||scope==='已收藏'?'all':'',scope:page==='atlas'&&how!=='duo'&&[...cgFilters,'本次新增','影视新增','用户确认','原库'].includes(scope)?scope:how==='duo'&&cfg().get('official')==='1'?'B站官方':''},true);break;
 case 'channel':swap({scope:v});break;
 case 'tab':go({collection:expanded?'all':'',tab:v==='全部'?'':v,view:how==='all'?how:'',gray:gray?'1':''});break;
 case 'duo':go({view:'duo',collection:expanded?'all':'',left:pairs[v][0],right:pairs[v][1],role:how==='duo'?cfg().get('role'):null,mode:how==='duo'?cfg().get('mode'):null,official:scope==='B站官方'||cfg().get('official')==='1'?'1':'',case:v},true);break;
 case 'customDuo':go({view:'duo',collection:expanded?'all':'',left:v,official:scope==='B站官方'?'1':''},true);break;
 case 'review':go({view:'metadata'},true);break;
 case 'back':Trail.back(url(v&&v!=='全部'?{tab:v}:{}));break;
 case 'genre':swap({genre:v,maker:'',method:''});break;
 case 'filter':toggleFilters(!filters);break;
 case 'label':swap({tags:(labels.includes(v)?labels.filter(t=>t!==v):[...labels,v]).join('|')},filters);break;
 case 'unscope':swap({scope:''});break;
 case 'unsort':swap({sort:''});break;
 case 'gray':gray=!gray;$('.axPage').classList.toggle('axGray',gray);b.setAttribute('aria-pressed',String(gray));b.classList.toggle('on',gray);history.replaceState({from:history.state?.from},'',url(routeSet({})));break;
 case 'reset':if(how==='metadata')go({});else swap({q:'',tags:'',scope:'',sort:'',school:'',maker:'',genre:'',method:''});break;
 case 'more':results(false);break;
 case 'toggle':swap({view:stacked()?'all':qstr.trim()?'grouped':''});break;
 case 'clear':$('#axQuery').value='';$('#axQuery').oninput({});$('#axQuery').focus();break;
 case 'cover':if(!a)break;coverMap[title]=a.id;store('covers',coverMap);$$('[data-ax="cover"]',main).forEach(b=>{b.className=b.dataset.v===v?'axChosen':'axStar';if(b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',String(b.dataset.v===v))});if($('.axBackdrop'))$('.axBackdrop').innerHTML=img(a,false);notify('已设为图集封面');break;
 case 'edit':if(a)editor(a);break;
 case 'pair':if(a&&detail)openDetail(a.id,[item(222),item(223)],detail.id);break;
 case 'manifest':exportFile({localOnly:true,items:pool.map(a=>({id:a.id,title:a.title,category:a.d.cat,group:a.d.group,status:a.d.status,source:a.d.ref,author:a.d.creator}))},'TY_待补充出处.json');break
 }
}
document.addEventListener('click',routeAction);
document.addEventListener('pointerdown',ev=>{
 if(filters&&$('#axFacets',main)&&!ev.target.closest('.axDock,dialog'))toggleFilters(false)
});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&filters&&!view.open&&!panel.open&&$('#axFacets',main)){
  toggleFilters(false);$('.axBar [data-ax=filter]',main)?.focus({preventScroll:true})
 }
});
return {render,meta,source,viewerTitle,studioMatch,searchShortcut,searchCaption,exportFile,sourceLink:srcLink,prompts,roles}
})();
