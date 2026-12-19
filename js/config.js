// ===== 版本（集中管理）=====
// VERSION      遊戲顯示版本，只需改這一處（標題、畫面左上角、頁尾都會自動更新）
// 存檔不跨版本：存檔只有在 VERSION 與寫入時完全相同才讀得進來（見 save.js），所以不需要另外維護存檔格式版本。
export const VERSION = '1.6.0';
export const SAVE_KEY = 'cardCitySave';

// 地圖邊長（格）。用 export let 讓其他模組讀到的永遠是目前這局的大小；只能透過 setMapSize 修改。
export const MAP_SIZES = [12, 24, 50, 100];
// 每一局固定使用的地圖大小（之後若要做自訂大小，只要在開局前呼叫 setMapSize）
export const DEFAULT_MAP_SIZE = 100;
export const LEGACY_MAP_SIZE = 12;   // 沒有記錄地圖大小的舊存檔
export let SIZE = DEFAULT_MAP_SIZE;
export function setMapSize(n){
  SIZE = Number.isInteger(n) && n >= 4 && n <= 200 ? n : DEFAULT_MAP_SIZE;
  return SIZE;
}
export const MAX_TURNS = 200;   // 撐到這一回合結束即為「分數勝利」

// ===== 勝利條件 =====
// 遊戲沒有失敗：三種勝利任一達成就結束（細節在 victory.js）。
//   分數勝利  玩到最後一回合自動勝利
//   科技勝利  解鎖 techId 並建成 launchBuildingId（宇宙飛船）後發射。科技樹還沒做到那裡：兩個欄位維持 null，這條路線就不會觸發
//   文化勝利  解鎖文化樹的最終節點、建成全部奇觀，再花費文化點舉辦「世界文化盛典」
export const VICTORY_TYPES = {
  score:   { name: '分數勝利', icon: '🏆' },
  tech:    { name: '科技勝利', icon: '🚀' },
  culture: { name: '文化勝利', icon: '🎭' }
};
export const TECH_VICTORY = { techId: 'space_flight', launchBuildingId: 'spaceship' };
export const CULTURE_VICTORY = { finalNodeId: 'tourism', festivalCost: 300 };
export const HAND_LIMIT = 10;

// 地形：描述地表形狀／水系；地貌：描述地表環境／覆蓋。
export const LANDFORM_NAMES = {
  plain:'平原',
  hill:'丘陵',
  mountain:'高山',
  water:'水域'
};
export const BIOME_NAMES = {
  grassland:'草原',
  forest:'森林',
  desert:'沙漠',
  snow:'雪地',
  water:'水域',				 
  wetland:'濕地'
};
// 相容少量仍以 TERRAIN_NAMES 命名的舊 UI 文字，內容只代表地形。
export const TERRAIN_NAMES = LANDFORM_NAMES;

// ===== 地塊特殊資源（RESOURCES）=====
// 地圖生成時撒在符合條件的空地上（每格最多一種），看得到的資源會取代地塊左上角的地形符號。
//   kind           'bonus' 加成資源 / 'luxury' 奢侈資源 / 'strategic' 戰略資源（目前只用來顯示分類）
//   landforms      可以出現的地形；biomes 可以出現的地貌（省略代表不限）
//   share          符合條件的格子裡，約有多少比例會出現這種資源
//   revealTech     （戰略資源）研究這個科技後才看得到、才有加成；省略代表一開始就看得到
//   buildingTypes  蓋在資源上的建築，分類（CARDS 的 type）符合才有加成
//   bonus          加成 { output: amount }，和科技樹 buildingBonus 一樣依工作人口倍率計算
//   數值換算（1 糧＝1 產＝1 科＝1 文＝4 金＝2 信）：每種資源約值 2 點
export const RESOURCE_KINDS = { bonus:'加成資源', luxury:'奢侈資源', strategic:'戰略資源' };
export const RESOURCES = {
  wheat:  { name:'小麥', emoji:'🌾', kind:'bonus',     landforms:['plain'],          biomes:['grassland'], share:0.07, buildingTypes:['糧食'],         bonus:{ food:2 } },
  gems:   { name:'寶石', emoji:'💎', kind:'luxury',    landforms:['mountain'],       share:0.06, buildingTypes:['生產'],         bonus:{ gold:8 } },
  iron:   { name:'鐵',   emoji:'⛏️', kind:'strategic', landforms:['hill'],           share:0.07, revealTech:'irontool', buildingTypes:['生產'], bonus:{ production:2 } },
  horses: { name:'馬',   emoji:'🐎', kind:'strategic', landforms:['plain','hill'],   biomes:['grassland'], share:0.05, revealTech:'Breeding', buildingTypes:['糧食','交通'], bonus:{ food:1, production:1 } },
  // 加成資源
  cattle:  { name:'牛',   emoji:'🐄', kind:'bonus',     landforms:['plain','hill'],  biomes:['grassland'],          share:0.04, buildingTypes:['糧食'],         bonus:{ food:1, production:1 } },
  deer:    { name:'鹿',   emoji:'🦌', kind:'bonus',     landforms:['plain','hill'],  biomes:['forest'],             share:0.06, buildingTypes:['糧食','生產'],  bonus:{ food:1, production:1 } },
  banana:  { name:'香蕉', emoji:'🍌', kind:'bonus',     landforms:['plain','hill'],  biomes:['wetland'],            share:0.07, buildingTypes:['糧食'],         bonus:{ food:2 } },
  fish:    { name:'魚',   emoji:'🐟', kind:'bonus',     landforms:['water'],                                        share:0.08, buildingTypes:['糧食','交通'],  bonus:{ food:2 } },
  // 奢侈資源
  pearls:  { name:'珍珠', emoji:'🐚', kind:'luxury',    landforms:['water'],                                        share:0.04, buildingTypes:['金幣','交通'],  bonus:{ gold:4, faithPoints:2 } },
  wine:    { name:'葡萄', emoji:'🍷', kind:'luxury',    landforms:['hill'],          biomes:['grassland'],          share:0.05, buildingTypes:['金幣','文化'],  bonus:{ gold:4, culturePoints:1 } },
  tea:     { name:'茶',   emoji:'🍵', kind:'luxury',    landforms:['hill'],          biomes:['grassland','forest'], share:0.05, buildingTypes:['信仰','科技'],  bonus:{ faithPoints:2, techPoints:1 } },
  spices:  { name:'香料', emoji:'🧂', kind:'luxury',    landforms:['plain'],         biomes:['wetland','desert'],   share:0.05, buildingTypes:['金幣'],         bonus:{ gold:4, food:1 } },
  cocoa:   { name:'可可', emoji:'🍫', kind:'luxury',    landforms:['plain','hill'],  biomes:['forest','wetland'],   share:0.04, buildingTypes:['金幣','文化'],  bonus:{ gold:4, culturePoints:1 } },
  // 戰略資源（後期才出現，數值比前期資源高一些）
  coal:    { name:'煤',   emoji:'🪨', kind:'strategic', landforms:['hill','mountain'],                              share:0.05, revealTech:'steam_power', buildingTypes:['生產'],        bonus:{ production:3 } },
  oil:     { name:'石油', emoji:'🛢️', kind:'strategic', landforms:['plain','water'], biomes:['desert','water'],     share:0.05, revealTech:'combustion',  buildingTypes:['生產','交通'], bonus:{ production:4 } },
  uranium: { name:'鈾',   emoji:'☢️', kind:'strategic', landforms:['mountain'],                                     share:0.03, revealTech:'rocketry',    buildingTypes:['生產','科技'], bonus:{ production:3, techPoints:3 } },
};

// ===== 產出種類（OUTPUTS）=====
// 遊戲裡所有「數值」都是這張表裡的一種，建築效果的 output 只能填這裡有的 id。
//   group:'resource'  每回合累積的資源 / 點數（stateKey = 存放在 state 的哪個欄位）
//   group:'capacity'  常駐容量（如人口上限），不是每回合累加；隨建築等級倍增
//   group:'score'     最終分數：只在遊戲結束時結算，不能拿來花用
// scope：資源屬於哪一層 —— 'city' 每座城市各自一份、不互通；'empire' 整個帝國共用一份（見 js/cities.js）。
// resource / capacity 的產出都必須標 scope；score 一律是帝國層級。
export const OUTPUTS = {
  gold:          { label:'金幣',     icon:'◈',  group:'resource', scope:'empire', stateKey:'gold' },
  food:          { label:'糧食',     icon:'🌾', group:'resource', scope:'city',   stateKey:'storedFood' },
  maxFood:       { label:'存糧上限', icon:'🍞', group:'capacity', scope:'city' },
  culturePoints: { label:'文化點',   icon:'🎭', group:'resource', scope:'empire', stateKey:'culturePoints' },
  techPoints:    { label:'科技點',   icon:'🔬', group:'resource', scope:'empire', stateKey:'techPoints' },
  faithPoints:   { label:'信仰點',   icon:'⛪', group:'resource', scope:'empire', stateKey:'faith' },
  production:    { label:'生產力',   icon:'⚙️', group:'resource', scope:'city',   stateKey:'production' },
  population:    { label:'人口上限', icon:'👤', group:'capacity', scope:'city' },
  buildingScore: { label:'建築分',   icon:'🏛️', group:'score',    scope:'empire' },
};
// 基礎產出：帝國層級的只算一次；城市層級的每座城市各自都有一份。
export const BASE_PER_TURN = { gold:5, culturePoints:2, techPoints:2, faithPoints:2 };
export const BASE_CITY_PER_TURN = { production:1 };

//建築的稀有度與抽牌權重
export const RARITY_CONFIG = {
  common:   { name: '普通', weight: 70, color: '#a0a0a0', score: 2 },
  rare:     { name: '稀有', weight: 18, color: '#3498db', score: 3 },
  epic:     { name: '罕見', weight: 8, color: '#9b59b6', score: 5 },
  legendary:{ name: '傳說', weight: 4,  color: '#f1c40f', score: 10 },
  wonder:   { name: '奇觀', weight: 0,  color: '#ff7b54', score: 20 },
};

// ============================================================================
//  建築（CARDS）：新增一座建築 = 在下面加一筆資料，再把 id 加進最下方的 cardPool
// ============================================================================
//  id: {
//    name:'顯示名稱', emoji:'🏠', type:'分類標籤（只是文字）',
//    cost:{ gold:4, pop:0 },               // pop = 每增加 1 個工作人口槽占用的人口；0 表示不占用城市人口
//    upkeep: 0,                            // 建築的維護費
//    landforms:['plain','hill'],           // 可蓋的地形；省略代表不限
//    biomes:['grassland','forest'],        // 可蓋的地貌；省略代表不限
//    preserveForest: true,                 // True代表蓋上去後不會移除森林
//    requiresRiver:true,                   // 必須建在有河流經過的格子旁（河流位於格子邊界）																													
//    buildTurns:3,                         // 僅奇觀使用：需要幾個回合完成施工
//    productionCost:6, productionTurns:3,   // 生產力建造選填；預設成本等於金幣費，工期依城市產出估算
//	  upgradesTo: ['academy',],             // 升級後轉化成其他建築，沒有升級路線填 null 或留空
//    effects:[ ...效果... ],                // 見下表；每個效果都是 { type, output, amount, ...專用欄位 }
//    desc:'...'                            // （選填）不寫就由 effects 自動產生說明；寫了會覆蓋自動說明
//  }
//
//  效果固定格式：{ type:'規則', output:'產出種類', amount:數值, ...專用欄位 }
//    output 可填 OUTPUTS 的 id（見上方）。正向一般持續效果依工作人口倍率計算；負向效果使用固定值。人口／存糧容量依原規則處理。
//    onBuild 只在「新蓋出這座建築」或「改造成這座建築」時觸發一次；同卡升級（Lv1→Lv2→Lv3）不會再觸發。
//    target 可填：單一建築 id、建築 id 陣列、或 'any'（任何建築）。
//
//    type               專用欄位（* 必填）              意思
//    points             —                              每回合固定產出（output 用 resource / population）
//    finalScore         —                              最終分數加成（output 用 buildingScore）
//    adjacentBuilding   target*, cap                   每座「相鄰」(周圍 8 格) 的 target 建築 +amount
//    adjacentLandform   landform*, cap                 每格「相鄰」的該地形 +amount
//    adjacentBiome      biome*, cap                    每格「相鄰」的該地貌 +amount
//    adjacentRiver      cap                            每段流經本格邊界的河流 +amount																								 
//    radiusBuilding     radius*, target*, cap          半徑 radius 格(正方形)內每座 target 建築 +amount
//    buildingCount      target*, min*                  全城 target 建築 >= min 座時，+amount（只加一次）
//    uniqueTypes        cap                            城市裡每一種不同的建築 +amount
//    adjacentAura       target*                        對相鄰 target 建築提供 +amount；正值依來源及目標工作人口計算，負值為固定懲罰
//    adjacentVariety    target, targetType, by, cap    相鄰建築裡每有一「種」不同的 +amount；by:'type' 改成以建築類型計算（多樣性鄰接）
//    adjacentSame       cap                            每座相鄰的「同類」建築 +amount；填負數 = 擁擠懲罰
//    adjacentEmpty      cap                            每格相鄰的空地（沒有建築的陸地）+amount（需要留白的建築）
//    onBuild            target, cap                    建造時一次性獲得（有 target：每座相鄰的 target 算一次）
//
//    cap = 最多算幾個。output 決定計入時機：資源 / 人口每回合結算，xxxScore 只在最終計分時結算。
//    amount 填負數 = 負面效果（只有鄰接 / 光環類可以；科技 / 文化 / 信仰點結算時最低扣到 0）。
//
//  【改造規則（由 js/balance.js 檢查）】
//    Lv.3 的建築可以改造成 upgradesTo 裡的建築。改造目標 Lv.1 的「基礎數值」必須 >= 來源 Lv.1 的 1.5 倍；
//    基礎數值 = 固定產出 + 最終分數 + 一次性效果攤提 − 維護費（條件效果不算）。
//    調整任何建築數值後，執行 node tools/check.mjs 就會列出不符合規則的路線。
//
//  【目前的文化 / 科技 / 信仰效果都是「成對」的】
//    例如住宅同時有 points:culturePoints 與 finalScore:buildingScore。這是為了讓拆分機制後的數值
//    與舊版完全一致；想讓某個效果「只給點數」或「只給分數」，刪掉其中一條即可。
// ============================================================================
// farm: {
//  name:'農田', emoji:'🌾', type:'生產',rarity: 'common', 
//  cost:{ gold:3, pop:1 }, upkeep: 0, landforms:['plain','hill'], biomes:['grassland','forest','wetland'],
//	upgradesTo: ['house'],
//  effects:[
//    { type:'points',output:'food', amount:2 },
//  ]
// },
// ============================================================================
export const cardPool = [];

export const CARDS = {

  // ===== 生產與食物 =====
  farm: {
    name:'農田', emoji:'🌾', type:'糧食', rarity:'common',
    cost:{ gold:50, pop:1 }, upkeep:0,
    productionCost:13,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'],
    upgradesTo:['windmill'],
    effects:[
      { type:'points', output:'food', amount:1 },
      { type:'adjacentLandform', landform:'water', output:'food', amount:1 },
      { type:'adjacentRiver', output:'food', amount:1 }
    ]
  },
  pasture: {
    name:'牧場', emoji:'🐮', type:'糧食', rarity:'common',
    cost:{ gold:60, pop:1 }, upkeep:1,
    productionCost:16,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    effects:[
      { type:'points', output:'food', amount:1 },
      { type:'points', output:'gold', amount:3 },
      { type:'adjacentBiome', biome:'grassland', output:'food', amount:1 }
    ]
  },
  lumbermill: {
    name:'伐木場', emoji:'🪓', type:'生產', rarity:'common',
    cost:{ gold:30, pop:1 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill','mountain'], biomes:['forest'], preserveForest:true,
    upgradesTo:['workshop'],
    effects:[
      { type:'points', output:'gold', amount:1 },
      { type:'points', output:'production', amount:1 },
      { type:'adjacentBiome', biome:'forest', output:'production', amount:1 }
    ]
  },
  mine: {
    name:'礦場', emoji:'⛏️', type:'生產', rarity:'common',
    cost:{ gold:58, pop:1 }, upkeep:2,
    productionCost:14,
    landforms:['hill','mountain'], biomes:['grassland','forest','snow','desert'],
    upgradesTo:['smithy'],
    effects:[
      { type:'points', output:'gold', amount:1 },
      { type:'points', output:'production', amount:2 },
      { type:'adjacentLandform', landform:'mountain', output:'production', amount:2 }
    ]
  },
  dock: {
    name:'碼頭', emoji:'🐟', type:'交通', rarity:'rare',
    transport:'port',
    cost:{ gold:20, pop:1 }, upkeep:2,
    productionCost:5,
    landforms:['water'], biomes:['water'],
    upgradesTo:['lighthouse','fish_market'],
    effects:[
      { type:'points', output:'food', amount:2 },
      { type:'points', output:'gold', amount:2 }
    ]
  },
  port: {
    name:'港口', emoji:'⚓', type:'交通', rarity:'epic',
    transport:'port',
    cost:{ gold:146, pop:1 }, upkeep:3,
    productionCost:37,
    landforms:['water'], biomes:['water'],
    effects:[
      { type:'points', output:'food', amount:6 },
      { type:'points', output:'gold', amount:8 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'radiusBuilding', target:'dock', radius:8, output:'food', amount:2 },
      { type:'radiusBuilding', target:'dock', radius:8, output:'gold', amount:2 }
    ]
  },
  // 負面鄰接（汙染）：工廠讓每座相鄰的住宅 -1 文化。
  factory: {
    name:'工廠', emoji:'🏭', type:'生產', rarity:'epic',
    cost:{ gold:68, pop:2 }, upkeep:5,
    power:{ demand:3, bonus:{ production:4 } },   // 🔌 通電時的額外產出
    productionCost:17,
    landforms:['plain'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['automated_factory'],
    effects:[
      { type:'points', output:'gold', amount:6 },
      { type:'points', output:'production', amount:6 },
      { type:'adjacentBuilding', target:'lumbermill', output:'gold', amount:1 },
      { type:'adjacentBuilding', target:'mine', output:'gold', amount:2 },
      { type:'adjacentBuilding', target:'iron_mine', output:'gold', amount:3 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 }
    ]
  },

  // ===== 人口與住宅 =====
  tent: {
    name:'營地', emoji:'⛺', type:'居住', rarity:'common',
    cost:{ gold:10, pop:0 }, upkeep:0,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['house'],
    effects:[
      { type:'points', output:'population', amount:1 }
    ]
  },
  // 負面鄰接（擁擠）：每座相鄰的住宅 -1 金幣（最多 3 座），所以住宅不要堆成一團。
  house: {
    name:'住宅', emoji:'🏠', type:'居住', rarity:'common',
    cost:{ gold:99, pop:0 }, upkeep:2,
    productionCost:24,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'population', amount:6 },
      { type:'adjacentSame', output:'gold', amount:-1, cap:3 }
    ]
  },

  // ===== 環境、地標與行政 =====
  // 新增改造路線：公園 → 劇院（原本是節慶廣場 → 劇院；改成一階，避免節慶廣場之後的數值過高）。
  park: {
    name:'公園', emoji:'🌳', type:'文化', rarity:'rare',
    cost:{ gold:33, pop:0 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill'], biomes:['grassland','forest'], preserveForest:true,
    upgradesTo:['community_center'],
    effects:[
      { type:'points', output:'culturePoints', amount:1 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:'park', output:'culturePoints', amount:1 },
      { type:'adjacentBuilding', target:'park', output:'buildingScore', amount:2 }
    ]
  },

  // ===== 商業 =====
  // 多樣性鄰接：相鄰的建築每多一「種」不同的 +1 金幣（最多 4 種）；住宅加成降為 +1（最多 3 座）。
  market: {
    name:'市場', emoji:'🏪', type:'金幣', rarity:'rare',
    cost:{ gold:14, pop:1 }, upkeep:0,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['mint'],
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'adjacentBuilding', target:'house', output:'gold', amount:1, cap:3 },
      { type:'adjacentVariety', output:'gold', amount:1, cap:4 }
    ]
  },
  well: {
    name:'水井', emoji:'💧', type:'糧食', rarity:'rare',
    cost:{ gold:33, pop:0 }, upkeep:1,
    productionCost:8,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    upgradesTo:['warehouse'],
    effects:[
      { type:'points', output:'food', amount:1 },
      { type:'points', output:'maxFood', amount:10 },
      { type:'adjacentAura', target:['farm','pasture','orchard'], output:'food', amount:1 }
    ]
  },
  warehouse: {
    name:'糧倉', emoji:'🛢️', type:'糧食', rarity:'common',
    cost:{ gold:23, pop:0 }, upkeep:1,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    upgradesTo:['cold_storage'],
    effects:[
      { type:'points', output:'maxFood', amount:15 },
      { type:'points', output:'food', amount:1 }
    ]
  },

  // ===== 文化、科技與信仰 =====
  // 聚落加成：每座相鄰的圖書館 +1 科技（最多 2 座），鼓勵蓋成「圖書館區」。
  library: {
    name:'圖書館', emoji:'📚', type:'科技', rarity:'rare',
    cost:{ gold:40, pop:1 }, upkeep:2,
    productionCost:10,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','snow','desert','wetland'],
    upgradesTo:['school'],
    effects:[
      { type:'points', output:'techPoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:1 },
      { type:'buildingCount', target:'house', min:3, output:'techPoints', amount:1 },
      { type:'buildingCount', target:'house', min:3, output:'buildingScore', amount:2 },
      { type:'adjacentSame', output:'techPoints', amount:1, cap:2 }
    ]
  },
  // 空地加成：風車需要開闊的風，每格相鄰空地 +1 金幣（最多 3 格）。
  windmill: {
    name:'風車', emoji:'🌬️', type:'糧食', rarity:'epic',
    cost:{ gold:43, pop:1 }, upkeep:2,
    power:{ supply:2 },   // ⚡ 電力：電氣化後為同城建築供電
    productionCost:11,
    landforms:['plain','hill'], biomes:['grassland','snow','desert','wetland'],
    upgradesTo:['watermill'],
    effects:[
      { type:'points', output:'gold', amount:3 },
      { type:'points', output:'food', amount:1 },
      { type:'adjacentBuilding', target:'farm', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:'farm', output:'food', amount:1 },
      { type:'adjacentEmpty', output:'gold', amount:1, cap:3 }
    ]
  },
  // 維護費從 10 降到 2，並有固定產出：以前它只有一次性獎勵，卻要每回合付 10 維護費。
  monument: {
    name:'紀念碑', emoji:'🏛️', type:'特殊', rarity:'legendary',
    cost:{ gold:123, pop:0 }, upkeep:2,
    productionCost:31,
    landforms:['plain'], biomes:['grassland','forest','snow','desert','wetland'], preserveForest:true,
    upgradesTo:['heritage_site'],
    effects:[
      { type:'points', output:'culturePoints', amount:7 },
      { type:'points', output:'techPoints', amount:4 },
      { type:'finalScore', output:'buildingScore', amount:6 },
      { type:'onBuild', output:'buildingScore', amount:10 },
      { type:'onBuild', output:'culturePoints', amount:5 },
      { type:'onBuild', output:'techPoints', amount:5 }
    ]
  },
  shrine: {
    name:'祠堂', emoji:'⛪', type:'信仰', rarity:'rare',
    cost:{ gold:9, pop:1 }, upkeep:1,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['Temple'],
    effects:[
      { type:'points', output:'faithPoints', amount:2 },
      { type:'onBuild', output:'culturePoints', amount:1 }
    ]
  },
  // 空地加成：神殿需要肅穆的空間，每格相鄰空地 +1 信仰（最多 3 格）。
  Temple: {
    name:'神殿', emoji:'⛪', type:'信仰', rarity:'rare',
    cost:{ gold:57, pop:2 }, upkeep:3,
    productionCost:14,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['monastery'],
    effects:[
      { type:'points', output:'faithPoints', amount:4 },
      { type:'points', output:'culturePoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentBiome', biome:'forest', output:'faithPoints', amount:1 },
      { type:'adjacentEmpty', output:'faithPoints', amount:1, cap:3 }
    ]
  },
  academy: {
    name:'學院', emoji:'🎓', type:'科技', rarity:'epic',
    cost:{ gold:160, pop:2 }, upkeep:4,
    productionCost:40,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['university'],
    effects:[
      { type:'points', output:'techPoints', amount:11 },
      { type:'radiusBuilding', target:'house', radius:2, output:'techPoints', amount:1 },
      { type:'radiusBuilding', target:'library', radius:3, output:'techPoints', amount:1 }
    ]
  },
  // 改造成節慶廣場時才會領到「建造時一次性獲得」；另外空地 / 多樣性鄰接讓它適合蓋在開闊、混搭的地方。
  festival: {
    name:'節慶廣場', emoji:'🎪', type:'特殊', rarity:'legendary',
    cost:{ gold:57, pop:0 }, upkeep:0,
    productionCost:14,
    landforms:['plain'], biomes:['grassland','forest','desert','snow','wetland'], preserveForest:true,
    upgradesTo:['monument'],
    effects:[
      { type:'points', output:'culturePoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'onBuild', output:'gold', amount:2 },
      { type:'onBuild', target:'any', output:'gold', amount:3 },
      { type:'onBuild', target:'any', output:'buildingScore', amount:3 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:4 },
      { type:'adjacentVariety', by:'type', output:'gold', amount:1, cap:4 }
    ]
  },
  townhall: {
    name:'市政廳', emoji:'🏛️', type:'特殊', rarity:'legendary',
    cost:{ gold:155, pop:3 }, upkeep:6,
    productionCost:39,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['embassy'],
    effects:[
      { type:'points', output:'culturePoints', amount:4 },
      { type:'points', output:'techPoints', amount:3 },
      { type:'uniqueTypes', output:'culturePoints', amount:1, cap:8 },
      { type:'uniqueTypes', output:'techPoints', amount:1, cap:8 },
      { type:'uniqueTypes', output:'buildingScore', amount:1, cap:8 }
    ]
  },
  hospital: {
    name:'醫院', emoji:'🏥', type:'居住', rarity:'epic',
    cost:{ gold:148, pop:1 }, upkeep:3,
    productionCost:37,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    effects:[
      { type:'points', output:'gold', amount:10 },
      { type:'points', output:'population', amount:10 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'radiusBuilding', target:['tent','house'], radius:2, output:'population', amount:1, cap:3 }
    ]
  },
  watermill: {
    name:'水力磨坊', emoji:'⚙️', type:'糧食', rarity:'rare',
    cost:{ gold:81, pop:1 }, upkeep:2,
    power:{ supply:2 },   // ⚡ 電力：電氣化後為同城建築供電
    productionCost:20,
    landforms:['plain','hill','mountain','water'], biomes:['grassland','forest','desert','snow','wetland','water'], requiresRiver:true,
    upgradesTo:['greenhouse'],
    effects:[
      { type:'points', output:'food', amount:5 },
      { type:'points', output:'gold', amount:1 },
      { type:'adjacentAura', target:'farm', output:'food', amount:2 },
      { type:'adjacentAura', target:'farm', output:'gold', amount:1 }
    ]
  },
  // 負面鄰接（汙染）：鐵礦場讓每座相鄰的農田 -1 糧食。
  iron_mine: {
    name:'鐵礦場', emoji:'⛏️', type:'生產', rarity:'rare',
    cost:{ gold:34, pop:2 }, upkeep:3,
    landforms:['mountain'], biomes:['grassland','forest','snow','desert'],
    upgradesTo:['foundry'],
    effects:[
      { type:'points', output:'gold', amount:3 },
      { type:'points', output:'production', amount:4 },
      { type:'adjacentBuilding', target:['mine','iron_mine'], output:'gold', amount:3 },
      { type:'adjacentAura', target:'farm', output:'food', amount:-1 }
    ]
  },
  business_center: {
    name:'商務中心', emoji:'🏢', type:'金幣', rarity:'epic',
    cost:{ gold:46, pop:2 }, upkeep:4,
    power:{ demand:2, bonus:{ gold:8 } },   // 🔌 通電時的額外產出
    landforms:['plain'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['trading_company'],
    effects:[
      { type:'points', output:'gold', amount:8 },
      { type:'points', output:'techPoints', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentBuilding', target:['market','house'], output:'gold', amount:1 },
      { type:'adjacentVariety', by:'type', output:'gold', amount:1, cap:3 }
    ]
  },
  // 空地加成：溫室需要採光空間，每格相鄰空地 +1 糧食（最多 3 格）。
  greenhouse: {
    name:'溫室', emoji:'🪴', type:'糧食', rarity:'rare',
    cost:{ gold:167, pop:1 }, upkeep:2,
    productionCost:42,
    landforms:['plain'], biomes:['grassland','wetland'],
    upgradesTo:['biotech_lab'],
    effects:[
      { type:'points', output:'food', amount:11 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentRiver', output:'food', amount:1 },
      { type:'adjacentEmpty', output:'food', amount:1, cap:3 }
    ]
  },
  observatory: {
    name:'天文台', emoji:'🔭', type:'科技', rarity:'legendary',
    cost:{ gold:153, pop:2 }, upkeep:4,
    productionCost:38,
    landforms:['mountain'], biomes:['snow','grassland','desert'],
    upgradesTo:['launch_site'],
    effects:[
      { type:'points', output:'techPoints', amount:14 },
      { type:'finalScore', output:'buildingScore', amount:5 },
      { type:'adjacentLandform', landform:'mountain', output:'techPoints', amount:1, cap:3 }
    ]
  },
  aqueduct: {
    name:'引水渠', emoji:'🚰', type:'居住', rarity:'rare',
    cost:{ gold:94, pop:1 }, upkeep:3,
    productionCost:24,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'], requiresRiver:true,
    upgradesTo:['water_works'],
    effects:[
      { type:'points', output:'population', amount:5 },
      { type:'points', output:'food', amount:2 },
      { type:'points', output:'gold', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'radiusBuilding', target:['tent','house'], radius:2, output:'population', amount:1, cap:3 }
    ]
  },
  printing_press: {
    name:'印刷所', emoji:'🖨️', type:'文化', rarity:'epic',
    cost:{ gold:56, pop:1 }, upkeep:3,
    productionCost:14,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'],
    upgradesTo:['sculpture_garden'],
    effects:[
      { type:'points', output:'techPoints', amount:3 },
      { type:'points', output:'culturePoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:'library', output:'culturePoints', amount:1 }
    ]
  },
  theater: {
    name:'劇院', emoji:'🎭', type:'文化', rarity:'epic',
    cost:{ gold:68, pop:1 }, upkeep:3,
    productionCost:17,
    landforms:['plain','hill'], biomes:['grassland','forest','desert'],
    upgradesTo:['opera_house','cinema_hall'],
    effects:[
      { type:'points', output:'culturePoints', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentBuilding', target:'park', output:'culturePoints', amount:1 }
    ]
  },
  cinema_hall: {
    name:'電影院', emoji:'🎬', type:'文化', rarity:'legendary',
    cost:{ gold:150, pop:2 }, upkeep:4,
    power:{ demand:2, bonus:{ culturePoints:3 } },   // 🔌 通電時的額外產出
    productionCost:38,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'culturePoints', amount:9 },
      { type:'points', output:'gold', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'adjacentBuilding', target:['house','inn'], output:'culturePoints', amount:1, cap:3 }
    ]
  },
  mint: {
    name:'鑄幣所', emoji:'🪙', type:'金幣', rarity:'rare',
    cost:{ gold:22, pop:1 }, upkeep:2,
    landforms:['plain','hill'], biomes:['grassland','desert'],
    upgradesTo:['bank'],
    effects:[
      { type:'points', output:'gold', amount:9 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:['market','guild_hall'], output:'gold', amount:1 }
    ]
  },
  guild_hall: {
    name:'行會會館', emoji:'🏛️', type:'金幣', rarity:'rare',
    cost:{ gold:65, pop:1 }, upkeep:2,
    productionCost:16,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    upgradesTo:['textile_mill'],
    effects:[
      { type:'points', output:'gold', amount:4 },
      { type:'points', output:'culturePoints', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentBuilding', target:['house','market'], output:'gold', amount:1 },
      { type:'adjacentVariety', by:'type', output:'culturePoints', amount:1, cap:4 }
    ]
  },
  clinic: {
    name:'診療所', emoji:'🩺', type:'居住', rarity:'rare',
    cost:{ gold:89, pop:1 }, upkeep:2,
    productionCost:22,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'],
    upgradesTo:['hospital'],
    effects:[
      { type:'points', output:'population', amount:4 },
      { type:'points', output:'gold', amount:5 },
      { type:'points', output:'techPoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'radiusBuilding', target:['tent','house'], radius:2, output:'population', amount:1, cap:2 }
    ]
  },
  orchard: {
    name:'果園', emoji:'🍎', type:'糧食', rarity:'common',
    cost:{ gold:38, pop:1 }, upkeep:1,
    productionCost:9,
    landforms:['plain','hill'], biomes:['grassland'],
    upgradesTo:['botanical_garden'],
    effects:[
      { type:'points', output:'food', amount:2 },
      { type:'adjacentBiome', biome:'grassland', output:'food', amount:1 }
    ]
  },
  // 多樣性鄰接：相鄰的作物 / 牧場種類越多，授粉越好，每種 +1 糧食（最多 3 種）。
  pottery: {
    name:'陶坊', emoji:'🏺', type:'金幣', rarity:'common',
    cost:{ gold:6, pop:1 }, upkeep:1,
    landforms:['plain','hill'], biomes:['grassland','desert'],
    upgradesTo:['weaver'],
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'adjacentBuilding', target:'market', output:'gold', amount:1 }
    ]
  },
  harbor: {
    name:'商港', emoji:'🛳️', type:'金幣', rarity:'epic',
    cost:{ gold:27, pop:2 }, upkeep:4,
    landforms:['water'], biomes:['water'],
    upgradesTo:['business_center'],
    effects:[
      { type:'points', output:'gold', amount:9 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'radiusBuilding', target:'dock', radius:4, output:'gold', amount:2 }
    ]
  },
  barracks: {
    name:'守備隊', emoji:'🛡️', type:'特殊', rarity:'rare',
    cost:{ gold:6, pop:1 }, upkeep:2,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['watchtower'],
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:4 }
    ]
  },
  bathhouse: {
    name:'公共浴場', emoji:'🛁', type:'居住', rarity:'rare',
    cost:{ gold:38, pop:1 }, upkeep:2,
    productionCost:9,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    upgradesTo:['clinic'],
    effects:[
      { type:'points', output:'culturePoints', amount:2 },
      { type:'points', output:'gold', amount:1 },
      { type:'radiusBuilding', target:['house','clinic'], radius:2, output:'population', amount:1, cap:2 }
    ]
  },
  university: {
    name:'大學', emoji:'🏫', type:'科技', rarity:'legendary',
    cost:{ gold:161, pop:2 }, upkeep:6,
    power:{ demand:2, bonus:{ techPoints:3 } },   // 🔌 通電時的額外產出
    productionCost:40,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'],
    upgradesTo:['electronics_lab'],
    effects:[
      { type:'points', output:'techPoints', amount:11 },
      { type:'points', output:'culturePoints', amount:5 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'buildingCount', target:'library', min:2, output:'culturePoints', amount:2 }
    ]
  },
  courthouse: {
    name:'法院', emoji:'⚖️', type:'特殊', rarity:'epic',
    cost:{ gold:44, pop:1 }, upkeep:3,
    landforms:['plain'], biomes:['grassland','forest','desert'],
    upgradesTo:['townhall'],
    effects:[
      { type:'points', output:'gold', amount:4 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'uniqueTypes', output:'culturePoints', amount:1, cap:8 }
    ]
  },
  sculpture_garden: {
    name:'雕塑公園', emoji:'🗿', type:'文化', rarity:'epic',
    cost:{ gold:101, pop:0 }, upkeep:1,
    productionCost:24,
    landforms:['plain','hill'], biomes:['grassland','forest'], preserveForest:true,
    upgradesTo:['museum'],
    effects:[
      { type:'points', output:'culturePoints', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:['park','theater'], output:'buildingScore', amount:2 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:3 }
    ]
  },
  lighthouse: {
    name:'燈塔', emoji:'🗼', type:'交通', rarity:'epic',
    transport:'port',
    cost:{ gold:38, pop:1 }, upkeep:2,
    landforms:['water'], biomes:['water'],
    upgradesTo:['shipyard'],
    effects:[
      { type:'points', output:'gold', amount:5 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentRiver', output:'techPoints', amount:1 }
    ]
  },
  bank: {
    name:'銀行', emoji:'🏦', type:'金幣', rarity:'legendary',
    cost:{ gold:35, pop:2 }, upkeep:4,
    landforms:['plain'], biomes:['grassland','forest','desert'],
    upgradesTo:['stock_exchange'],
    effects:[
      { type:'points', output:'gold', amount:15 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'adjacentBuilding', target:['market','mint','guild_hall'], output:'gold', amount:2 }
    ]
  },
  quarry: {
    name:'採石場', emoji:'🪨', type:'生產', rarity:'common',
    cost:{ gold:38, pop:1 }, upkeep:1,
    productionCost:9,
    landforms:['hill','mountain'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['stoneworks'],
    effects:[
      { type:'points', output:'production', amount:2 },
      { type:'adjacentLandform', landform:'mountain', output:'production', amount:1 }
    ]
  },
  // 負面鄰接（粉塵）：石材工坊讓每座相鄰的住宅 -1 文化。
  stoneworks: {
    name:'石材工坊', emoji:'🧱', type:'生產', rarity:'rare',
    cost:{ gold:29, pop:1 }, upkeep:2,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['factory'],
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'points', output:'production', amount:4 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:['quarry','mine'], output:'gold', amount:1 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 }
    ]
  },
  // 學校不再升級為大學：住宅 → 學校 → 大學會變成三段連續改造，依 1.2 倍規則大學的數值會高得不合理；大學改由學院改造取得。
  school: {
    name:'學校', emoji:'🏫', type:'科技', rarity:'rare',
    cost:{ gold:81, pop:1 }, upkeep:2,
    productionCost:20,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['academy'],
    effects:[
      { type:'points', output:'techPoints', amount:4 },
      { type:'points', output:'culturePoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'radiusBuilding', target:'house', radius:2, output:'culturePoints', amount:1 }
    ]
  },
  // 工業聚落的支撐：自己產金，並讓相鄰的礦場 / 採石場 / 伐木場 / 鐵礦場多賺金幣；代價是吵到住宅，且不要蓋一堆鐵匠鋪。
  smithy: {
    name:'鐵匠鋪', emoji:'⚒️', type:'生產', rarity:'common',
    cost:{ gold:54, pop:1 }, upkeep:1,
    productionCost:14,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['iron_mine'],
    effects:[
      { type:'points', output:'gold', amount:1 },
      { type:'points', output:'production', amount:2 },
      { type:'adjacentAura', target:['mine','quarry','lumbermill','iron_mine'], output:'production', amount:2 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 },
      { type:'adjacentSame', output:'gold', amount:-1, cap:2 }
    ]
  },
  // 商路節點：需要「路邊的空間」，並把市場與碼頭串起來；不鼓勵蓋成一排。
  caravanserai: {
    name:'商隊驛站', emoji:'🐪', type:'交通', rarity:'rare',
    transport:'road',
    cost:{ gold:15, pop:1 }, upkeep:1,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:['railway_station'],
    effects:[
      { type:'points', output:'gold', amount:3 },
      { type:'adjacentEmpty', output:'gold', amount:1, cap:4 },
      { type:'radiusBuilding', radius:3, target:['market','dock'], output:'gold', amount:1, cap:3 },
      { type:'adjacentSame', output:'gold', amount:-1, cap:2 }
    ]
  },
  // 陶坊的下一階：玻璃窗讓相鄰的住宅更宜居（正面光環），也賣給相鄰的市場。
  glassworks: {
    name:'玻璃工坊', emoji:'🪟', type:'金幣', rarity:'rare',
    cost:{ gold:34, pop:1 }, upkeep:2,
    productionCost:9,
    landforms:['plain','hill'], biomes:['grassland','desert'],
    upgradesTo:['guild_hall'],
    effects:[
      { type:'points', output:'gold', amount:4 },
      { type:'points', output:'culturePoints', amount:1 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:1 },
      { type:'adjacentBuilding', target:['market','guild_hall'], output:'gold', amount:1 }
    ]
  },
  // 碼頭的另一條路：偏重造船與運輸網；與碼頭 / 港口互相加成。
  shipyard: {
    name:'造船廠', emoji:'🛠️', type:'交通', rarity:'epic',
    transport:'port',
    cost:{ gold:74, pop:2 }, upkeep:3,
    productionCost:19,
    landforms:['water'], biomes:['water'],
    upgradesTo:['port'],
    effects:[
      { type:'points', output:'gold', amount:4 },
      { type:'points', output:'production', amount:4 },
      { type:'points', output:'food', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'radiusBuilding', radius:6, target:['dock','port'], output:'gold', amount:1, cap:3 },
      { type:'adjacentAura', target:'dock', output:'gold', amount:1 }
    ]
  },
  // 神殿的科研路線：中世紀修道院抄寫與研究；需要清靜，離工業太近會被干擾（負面鄰接）。
  monastery: {
    name:'修道院', emoji:'🕯️', type:'信仰', rarity:'epic',
    cost:{ gold:108, pop:2 }, upkeep:3,
    productionCost:27,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','snow','wetland'],
    upgradesTo:['cathedral'],
    effects:[
      { type:'points', output:'faithPoints', amount:5 },
      { type:'points', output:'techPoints', amount:6 },
      { type:'points', output:'culturePoints', amount:4 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'adjacentEmpty', output:'faithPoints', amount:1, cap:3 },
      { type:'adjacentBuilding', target:['factory','smithy','barracks'], output:'techPoints', amount:-2 }
    ]
  },
  // 神殿的信仰 / 文化路線：城市地標；和住宅區互相加成，改造時一次性獲得大量信仰與分數。
  cathedral: {
    name:'大教堂', emoji:'⛪', type:'信仰', rarity:'legendary',
    cost:{ gold:209, pop:3 }, upkeep:5,
    productionCost:53,
    landforms:['plain','hill'], biomes:['grassland','forest','snow'],
    preserveForest:true,
    effects:[
      { type:'points', output:'faithPoints', amount:11 },
      { type:'points', output:'culturePoints', amount:12 },
      { type:'finalScore', output:'buildingScore', amount:8 },
      { type:'onBuild', output:'faithPoints', amount:10 },
      { type:'onBuild', output:'buildingScore', amount:6 },
      { type:'adjacentBuilding', target:'house', output:'faithPoints', amount:1, cap:4 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:3 }
    ]
  },
  // 劇院的下一階：羅馬式競技場，改造時一次性獲得大筆金幣與文化；多樣的鄰居讓它更賺，但不要蓋第二座。
  colosseum: {
    name:'競技場', emoji:'🏟️', type:'文化', rarity:'legendary',
    cost:{ gold:149, pop:2 }, upkeep:5,
    productionCost:37,
    landforms:['plain','hill'], biomes:['grassland','forest','desert'],
    upgradesTo:['stadium'],
    effects:[
      { type:'points', output:'culturePoints', amount:11 },
      { type:'points', output:'gold', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:8 },
      { type:'onBuild', output:'gold', amount:15 },
      { type:'onBuild', output:'culturePoints', amount:10 },
      { type:'adjacentVariety', by:'type', output:'gold', amount:1, cap:4 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:4 },
      { type:'adjacentSame', output:'gold', amount:-2, cap:2 }
    ]
  },
  // 近代交通樞紐：把工業、港口、礦場、市場連成網；需要空間，且噪音會影響住宅。
  railway_station: {
    name:'火車站', emoji:'🚉', type:'交通', rarity:'epic',
    transport:'road',
    cost:{ gold:15, pop:2 }, upkeep:4,
    power:{ demand:2, bonus:{ gold:8 } },   // 🔌 通電時的額外產出
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:['airport'],
    effects:[
      { type:'points', output:'gold', amount:7 },
      { type:'radiusBuilding', radius:6, target:['factory','port','mine','iron_mine','market'], output:'gold', amount:1, cap:5 },
      { type:'adjacentEmpty', output:'gold', amount:1, cap:3 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 }
    ]
  },

  // ===== 擴充內容（第一批）=====
  // 狩獵小屋：森林邊的早期糧食／金幣來源；森林越多越好，但同類太擠會搶獵場。
  hunting_lodge: {
    name:'狩獵小屋', emoji:'🏹', type:'糧食', rarity:'common',
    cost:{ gold:30, pop:1 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill'], biomes:['forest','snow','grassland'], preserveForest:true,
    upgradesTo:['pasture'],
    effects:[
      { type:'points', output:'food', amount:2 },
      { type:'points', output:'gold', amount:1 },
      { type:'adjacentBiome', biome:'forest', output:'food', amount:1, cap:3 },
      { type:'adjacentSame', output:'food', amount:-1, cap:2 }
    ]
  },
  // 織坊：與牧場、農田形成產業鏈（羊毛、麻布）。
  weaver: {
    name:'織坊', emoji:'🧵', type:'金幣', rarity:'common',
    cost:{ gold:16, pop:1 }, upkeep:1,
    landforms:['plain','hill'], biomes:['grassland','forest','desert'],
    upgradesTo:['glassworks'],
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'points', output:'culturePoints', amount:1 },
      { type:'adjacentBuilding', target:['pasture','farm'], output:'gold', amount:1, cap:3 }
    ]
  },
  // 旅店：商旅落腳處，蓋在市場與住宅旁最賺。
  inn: {
    name:'旅店', emoji:'🍺', type:'金幣', rarity:'rare',
    cost:{ gold:18, pop:1 }, upkeep:1,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['harbor'],
    effects:[
      { type:'points', output:'gold', amount:3 },
      { type:'points', output:'culturePoints', amount:1 },
      { type:'finalScore', output:'buildingScore', amount:1 },
      { type:'adjacentBuilding', target:['house','market'], output:'gold', amount:1, cap:3 }
    ]
  },
  // 博物館：收藏文化成果；半徑 2 內的圖書館、劇院、雕塑公園、紀念碑越多越好。
  museum: {
    name:'博物館', emoji:'🏺', type:'文化', rarity:'epic',
    cost:{ gold:124, pop:1 }, upkeep:3,
    power:{ demand:2, bonus:{ culturePoints:3 } },   // 🔌 通電時的額外產出
    productionCost:31,
    landforms:['plain'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'culturePoints', amount:7 },
      { type:'points', output:'techPoints', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'radiusBuilding', radius:2, target:['library','theater','sculpture_garden','monument'], output:'culturePoints', amount:1, cap:3 }
    ]
  },

  // 發射場：太空計畫的第一步；Lv.3 後可改造成宇宙飛船（科技勝利）。
  launch_site: {
    name:'發射場', emoji:'🛰️', type:'科技', rarity:'epic',
    cost:{ gold:270, pop:2 }, upkeep:4,
    power:{ demand:4, bonus:{ techPoints:4 } },   // 🔌 通電時的額外產出
    productionCost:69,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:['spaceship'],
    effects:[
      { type:'points', output:'techPoints', amount:21 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'adjacentEmpty', output:'techPoints', amount:1, cap:3 },
      { type:'radiusBuilding', radius:3, target:['observatory','university','academy'], output:'techPoints', amount:1, cap:3 }
    ]
  },
  // 宇宙飛船：建成即發射，達成科技勝利（見 TECH_VICTORY）。
  spaceship: {
    name:'宇宙飛船', emoji:'🚀', type:'科技', rarity:'legendary',
    cost:{ gold:202, pop:3 }, upkeep:8,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    effects:[
      { type:'points', output:'techPoints', amount:20 },
      { type:'points', output:'culturePoints', amount:10 },
      { type:'finalScore', output:'buildingScore', amount:10 },
      { type:'onBuild', output:'techPoints', amount:30 }
    ]
  },

  // ===== 擴充建築（分類沿用 糧食／生產／金幣／科技／信仰／文化／特殊 7 類）=====
  workshop: {
    name:'工坊', emoji:'🪚', type:'生產', rarity:'common',
    cost:{ gold:32, pop:1 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['factory'],
    effects:[
      { type:'points', output:'production', amount:2 },
      { type:'points', output:'gold', amount:1 },
      { type:'adjacentBuilding', target:['lumbermill','mine','quarry','smithy'], output:'production', amount:1, cap:2 }
    ]
  },
  sacred_grove: {
    name:'聖林', emoji:'🌳', type:'信仰', rarity:'common',
    cost:{ gold:28, pop:1 }, upkeep:1,
    productionCost:7,
    landforms:['plain','hill'], biomes:['forest','grassland'], preserveForest:true,
    upgradesTo:['pilgrim_hostel'],
    effects:[
      { type:'points', output:'faithPoints', amount:2 },
      { type:'points', output:'culturePoints', amount:1 },
      { type:'adjacentBiome', biome:'forest', output:'faithPoints', amount:1, cap:3 }
    ]
  },
  art_studio: {
    name:'畫室', emoji:'🎨', type:'文化', rarity:'common',
    cost:{ gold:32, pop:1 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['printing_press'],
    effects:[
      { type:'points', output:'culturePoints', amount:2 },
      { type:'points', output:'gold', amount:1 },
      { type:'adjacentBuilding', target:['library','house'], output:'culturePoints', amount:1, cap:2 }
    ]
  },
  fish_market: {
    name:'魚市', emoji:'🐠', type:'糧食', rarity:'rare',
    cost:{ gold:45, pop:1 }, upkeep:1,
    productionCost:11,
    landforms:['water'], biomes:['water'],
    upgradesTo:['cold_storage'],
    effects:[
      { type:'points', output:'food', amount:3 },
      { type:'points', output:'gold', amount:2 },
      { type:'adjacentBuilding', target:['dock','port'], output:'food', amount:1, cap:3 }
    ]
  },
  botanical_garden: {
    name:'植物園', emoji:'🌺', type:'糧食', rarity:'epic',
    cost:{ gold:81, pop:1 }, upkeep:2,
    productionCost:20,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'], preserveForest:true,
    upgradesTo:['greenhouse'],
    effects:[
      { type:'points', output:'food', amount:3 },
      { type:'points', output:'culturePoints', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentVariety', target:['farm','pasture','orchard','greenhouse'], output:'food', amount:1, cap:3 }
    ]
  },
  stock_exchange: {
    name:'證券交易所', emoji:'📈', type:'金幣', rarity:'legendary',
    cost:{ gold:53, pop:2 }, upkeep:4,
    power:{ demand:2, bonus:{ gold:10 } },   // 🔌 通電時的額外產出
    landforms:['plain'], biomes:['grassland','forest','desert'],
    effects:[
      { type:'points', output:'gold', amount:22 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentBuilding', target:['bank','mint','market','business_center'], output:'gold', amount:2, cap:3 }
    ]
  },
  water_works: {
    name:'自來水廠', emoji:'🚰', type:'居住', rarity:'epic',
    cost:{ gold:190, pop:1 }, upkeep:3,
    power:{ demand:2, bonus:{ food:3 } },   // 🔌 通電時的額外產出
    productionCost:48,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'],
    effects:[
      { type:'points', output:'population', amount:7 },
      { type:'points', output:'food', amount:5 },
      { type:'points', output:'maxFood', amount:10 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'radiusBuilding', radius:2, target:['tent','house'], output:'population', amount:1, cap:3 }
    ]
  },
  chemical_plant: {
    name:'化工廠', emoji:'🧪', type:'生產', rarity:'epic',
    cost:{ gold:54, pop:2 }, upkeep:4,
    power:{ demand:3, bonus:{ production:3, gold:4 } },   // 🔌 通電時的額外產出
    landforms:['plain'], biomes:['grassland','desert','snow'],
    effects:[
      { type:'points', output:'production', amount:8 },
      { type:'points', output:'gold', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:1 },
      { type:'adjacentAura', target:'farm', output:'food', amount:-1 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 }
    ]
  },
  cold_storage: {
    name:'冷凍倉庫', emoji:'🧊', type:'糧食', rarity:'rare',
    cost:{ gold:104, pop:1 }, upkeep:2,
    power:{ demand:2, bonus:{ food:3 } },   // 🔌 通電時的額外產出
    productionCost:26,
    landforms:['plain'], biomes:['grassland','forest','desert','snow','wetland'],
    effects:[
      { type:'points', output:'food', amount:6 },
      { type:'points', output:'maxFood', amount:25 },
      { type:'adjacentAura', target:['farm','pasture','greenhouse'], output:'food', amount:1 }
    ]
  },
  radio_station: {
    name:'廣播電台', emoji:'📻', type:'文化', rarity:'epic',
    cost:{ gold:142, pop:1 }, upkeep:3,
    power:{ demand:2, bonus:{ culturePoints:3 } },   // 🔌 通電時的額外產出
    productionCost:35,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow','wetland'],
    effects:[
      { type:'points', output:'culturePoints', amount:9 },
      { type:'points', output:'gold', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'radiusBuilding', radius:3, target:['theater','museum','sculpture_garden'], output:'culturePoints', amount:1, cap:3 }
    ]
  },
  airport: {
    name:'機場', emoji:'✈️', type:'交通', rarity:'legendary',
    transport:'air',
    cost:{ gold:15, pop:2 }, upkeep:5,
    power:{ demand:4, bonus:{ gold:12 } },   // 🔌 通電時的額外產出
    landforms:['plain'], biomes:['grassland','desert','snow'],
    effects:[
      { type:'points', output:'gold', amount:9 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentEmpty', output:'gold', amount:1, cap:4 },
      { type:'radiusBuilding', radius:5, target:['harbor','market','inn','business_center'], output:'gold', amount:1, cap:4 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 }
    ]
  },
  data_center: {
    name:'資料中心', emoji:'🖥️', type:'科技', rarity:'legendary',
    cost:{ gold:372, pop:2 }, upkeep:5,
    power:{ demand:5, bonus:{ techPoints:8 } },   // 🔌 通電時的額外產出
    productionCost:94,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'techPoints', amount:33 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'radiusBuilding', radius:3, target:['library','university','academy'], output:'techPoints', amount:1, cap:4 }
    ]
  },
  electronics_lab: {
    name:'電子實驗室', emoji:'🔬', type:'科技', rarity:'epic',
    cost:{ gold:201, pop:1 }, upkeep:3,
    power:{ demand:3, bonus:{ techPoints:4 } },   // 🔌 通電時的額外產出
    productionCost:50,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['data_center'],
    effects:[
      { type:'points', output:'techPoints', amount:14 },
      { type:'points', output:'gold', amount:11 },
      { type:'finalScore', output:'buildingScore', amount:2 },
      { type:'adjacentBuilding', target:['university','academy'], output:'techPoints', amount:1, cap:2 }
    ]
  },
  heritage_site: {
    name:'世界遺產', emoji:'🏯', type:'特殊', rarity:'legendary',
    cost:{ gold:237, pop:1 }, upkeep:2,
    productionCost:59,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'], preserveForest:true,
    effects:[
      { type:'points', output:'culturePoints', amount:19 },
      { type:'finalScore', output:'buildingScore', amount:6 },
      { type:'radiusBuilding', radius:3, target:['monument','festival','cathedral','museum'], output:'culturePoints', amount:1, cap:3 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:3 }
    ]
  },
  watchtower: {
    name:'瞭望塔', emoji:'🗼', type:'特殊', rarity:'common',
    cost:{ gold:14, pop:1 }, upkeep:1,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:3 },
      { type:'adjacentBuilding', target:'barracks', output:'buildingScore', amount:1 }
    ]
  },

 //==========奇觀============//
  // ---------- 擴充：科技／文化樹第二批節點解鎖的建築 ----------
  wheelwright: {
    name:'車匠鋪', emoji:'🛞', type:'交通', rarity:'common',
    transport:'road',
    cost:{ gold:24, pop:0 }, upkeep:1,
    productionCost:6,
    landforms:['plain'], biomes:['grassland','forest','desert'],
    upgradesTo:['caravanserai'],
    effects:[
      { type:'points', output:'production', amount:2 },
      { type:'adjacentBuilding', target:['lumbermill','smithy'], output:'production', amount:1, cap:2 },
      { type:'finalScore', output:'buildingScore', amount:1 }
    ]
  },
  foundry: {
    name:'鑄造廠', emoji:'🔥', type:'生產', rarity:'epic',
    cost:{ gold:107, pop:1 }, upkeep:3,
    power:{ demand:2, bonus:{ production:3 } },   // 🔌 通電時的額外產出
    productionCost:27,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['chemical_plant'],
    effects:[
      { type:'points', output:'production', amount:9 },
      { type:'adjacentBuilding', target:['mine','iron_mine'], output:'production', amount:1, cap:3 },
      { type:'finalScore', output:'buildingScore', amount:2 }
    ]
  },
  textile_mill: {
    name:'紡織廠', emoji:'🪡', type:'金幣', rarity:'epic',
    cost:{ gold:52, pop:1 }, upkeep:2,
    power:{ demand:2, bonus:{ gold:8 } },   // 🔌 通電時的額外產出
    productionCost:13,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    effects:[
      { type:'points', output:'gold', amount:10 },
      { type:'points', output:'production', amount:3 },
      { type:'adjacentBuilding', target:['weaver','pasture'], output:'gold', amount:2, cap:2 },
      { type:'finalScore', output:'buildingScore', amount:2 }
    ]
  },
  trading_company: {
    name:'貿易公司', emoji:'💼', type:'金幣', rarity:'legendary',
    cost:{ gold:108, pop:2 }, upkeep:4,
    power:{ demand:3, bonus:{ gold:12 } },   // 🔌 通電時的額外產出
    productionCost:27,
    landforms:['plain'], biomes:['grassland','forest','desert','wetland'],
    effects:[
      { type:'points', output:'gold', amount:32 },
      { type:'points', output:'culturePoints', amount:2 },
      { type:'radiusBuilding', radius:3, target:['harbor','port','market'], output:'gold', amount:2, cap:4 },
      { type:'finalScore', output:'buildingScore', amount:3 }
    ]
  },
  power_plant: {
    name:'發電廠', emoji:'⚡', type:'生產', rarity:'legendary',
    cost:{ gold:104, pop:2 }, upkeep:5,
    power:{ supply:12 },   // ⚡ 電力：電氣化後為同城建築供電
    productionCost:26,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['solar_farm','nuclear_plant'],
    effects:[
      { type:'points', output:'production', amount:10 },
      { type:'radiusBuilding', radius:3, target:['factory','foundry','chemical_plant','automated_factory'], output:'production', amount:2, cap:4 },
      { type:'finalScore', output:'buildingScore', amount:3 }
    ]
  },
  biotech_lab: {
    name:'生物科技中心', emoji:'🧬', type:'糧食', rarity:'legendary',
    cost:{ gold:186, pop:2 }, upkeep:4,
    power:{ demand:3, bonus:{ food:5 } },   // 🔌 通電時的額外產出
    productionCost:46,
    landforms:['plain'], biomes:['grassland','forest','wetland'],
    effects:[
      { type:'points', output:'food', amount:10 },
      { type:'points', output:'techPoints', amount:6 },
      { type:'radiusBuilding', radius:3, target:['farm','orchard','greenhouse'], output:'food', amount:1, cap:4 },
      { type:'finalScore', output:'buildingScore', amount:3 }
    ]
  },
  automated_factory: {
    name:'自動化工廠', emoji:'🤖', type:'生產', rarity:'legendary',
    cost:{ gold:168, pop:1 }, upkeep:6,
    power:{ demand:5, bonus:{ production:8 } },   // 🔌 通電時的額外產出
    productionCost:43,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'production', amount:12 },
      { type:'points', output:'techPoints', amount:3 },
      { type:'adjacentBuilding', target:['power_plant','data_center'], output:'production', amount:2, cap:2 },
      { type:'finalScore', output:'buildingScore', amount:4 }
    ]
  },
  amphitheater: {
    name:'露天劇場', emoji:'🎶', type:'文化', rarity:'rare',
    cost:{ gold:32, pop:0 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill'], biomes:['grassland','forest','desert'],
    upgradesTo:['theater'],
    effects:[
      { type:'points', output:'culturePoints', amount:3 },
      { type:'adjacentBuilding', target:['house','tent'], output:'culturePoints', amount:1, cap:2 },
      { type:'finalScore', output:'buildingScore', amount:1 }
    ]
  },
  pilgrim_hostel: {
    name:'朝聖旅舍', emoji:'🛖', type:'信仰', rarity:'rare',
    cost:{ gold:32, pop:0 }, upkeep:1,
    productionCost:8,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:['cathedral'],
    effects:[
      { type:'points', output:'faithPoints', amount:4 },
      { type:'points', output:'gold', amount:4 },
      { type:'adjacentBuilding', target:['shrine','Temple','monastery','cathedral'], output:'faithPoints', amount:1, cap:2 },
      { type:'finalScore', output:'buildingScore', amount:1 }
    ]
  },
  embassy: {
    name:'使館', emoji:'🏳️', type:'特殊', rarity:'epic',
    cost:{ gold:56, pop:1 }, upkeep:2,
    productionCost:14,
    landforms:['plain'], biomes:['grassland','forest','desert'],
    effects:[
      { type:'points', output:'gold', amount:12 },
      { type:'points', output:'culturePoints', amount:2 },
      { type:'finalScore', output:'buildingScore', amount:2 }
    ]
  },
  community_center: {
    name:'社區中心', emoji:'🤝', type:'文化', rarity:'epic',
    cost:{ gold:64, pop:1 }, upkeep:2,
    productionCost:16,
    landforms:['plain'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['colosseum'],
    effects:[
      { type:'points', output:'culturePoints', amount:4 },
      { type:'points', output:'food', amount:2 },
      { type:'adjacentBuilding', target:['house'], output:'culturePoints', amount:1, cap:3 },
      { type:'finalScore', output:'buildingScore', amount:2 }
    ]
  },
  stadium: {
    name:'體育場', emoji:'⚽', type:'文化', rarity:'legendary',
    cost:{ gold:184, pop:2 }, upkeep:5,
    power:{ demand:3, bonus:{ culturePoints:4 } },   // 🔌 通電時的額外產出
    productionCost:46,
    landforms:['plain'], biomes:['grassland','desert'],
    effects:[
      { type:'points', output:'culturePoints', amount:14 },
      { type:'points', output:'gold', amount:13 },
      { type:'radiusBuilding', radius:3, target:['house','community_center'], output:'culturePoints', amount:1, cap:4 },
      { type:'finalScore', output:'buildingScore', amount:4 }
    ]
  },
  nature_reserve: {
    name:'自然保護區', emoji:'🦌', type:'特殊', rarity:'epic',
    cost:{ gold:56, pop:0 }, upkeep:1,
    productionCost:14,
    landforms:['plain','hill'], biomes:['forest','grassland','wetland','snow'], preserveForest:true,
    effects:[
      { type:'points', output:'culturePoints', amount:3 },
      { type:'points', output:'food', amount:2 },
      { type:'adjacentBiome', biome:'forest', output:'culturePoints', amount:1 },
      { type:'finalScore', output:'buildingScore', amount:3 }
    ]
  },
  opera_house: {
    name:'歌劇院', emoji:'🎼', type:'文化', rarity:'legendary',
    cost:{ gold:104, pop:2 }, upkeep:5,
    power:{ demand:2, bonus:{ culturePoints:3 } },   // 🔌 通電時的額外產出
    productionCost:26,
    landforms:['plain','hill'], biomes:['grassland','forest','desert'],
    upgradesTo:['radio_station'],
    effects:[
      { type:'points', output:'culturePoints', amount:10 },
      { type:'adjacentBuilding', target:['theater','colosseum','museum'], output:'culturePoints', amount:2, cap:2 },
      { type:'finalScore', output:'buildingScore', amount:4 }
    ]
  },
  hydro_dam: {
    name:'水力發電壩', emoji:'🌊', type:'生產', rarity:'epic',
    cost:{ gold:60, pop:1 }, upkeep:2,
    power:{ supply:8 },   // ⚡ 電力：電氣化後為同城建築供電
    productionCost:15,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland','snow'], requiresRiver:true,
    upgradesTo:['power_plant'],
    effects:[
      { type:'points', output:'production', amount:2 },
      { type:'adjacentRiver', output:'production', amount:1 },
      { type:'adjacentLandform', landform:'water', output:'food', amount:1 },
      { type:'finalScore', output:'buildingScore', amount:2 }
    ]
  },
  solar_farm: {
    name:'太陽能電廠', emoji:'☀️', type:'生產', rarity:'epic',
    cost:{ gold:216, pop:0 }, upkeep:1,
    power:{ supply:10 },   // ⚡ 電力：電氣化後為同城建築供電
    productionCost:54,
    landforms:['plain','hill'], biomes:['desert','grassland','snow'],
    effects:[
      { type:'points', output:'production', amount:9 },
      { type:'adjacentBiome', biome:'desert', output:'production', amount:1 },
      { type:'finalScore', output:'buildingScore', amount:3 }
    ]
  },
  nuclear_plant: {
    name:'核電廠', emoji:'☢️', type:'生產', rarity:'legendary',
    cost:{ gold:240, pop:2 }, upkeep:6,
    power:{ supply:24 },   // ⚡ 電力：電氣化後為同城建築供電
    productionCost:60,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    effects:[
      { type:'points', output:'production', amount:14 },
      { type:'radiusBuilding', radius:3, target:['factory','foundry','chemical_plant','automated_factory'], output:'production', amount:2, cap:4 },
      { type:'finalScore', output:'buildingScore', amount:4 },
      { type:'adjacentAura', target:'house', output:'culturePoints', amount:-1 }
    ]
  },
  great_pyramid: {
    name:'大金字塔', emoji:'🔺', type:'特殊', rarity:'wonder',
    cost:{ gold:220, pop:0 }, upkeep:0, buildTurns:5,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'],
    upgradesTo:[],
    effects:[
      { type:'points', output:'culturePoints', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:12 },
      { type:'adjacentEmpty',output:'culturePoints', amount:1,cap:6 },
    ]
  },
  great_library: {
    name:'大圖書館', emoji:'📚', type:'特殊', rarity:'wonder',
    cost:{ gold:280, pop:0 }, upkeep:0, buildTurns:6,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow'], preserveForest:true,
    upgradesTo:[],
    effects:[
      { type:'points', output:'techPoints', amount:10 },
      { type:'points', output:'culturePoints', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:16 },
      { type:'radiusBuilding', radius:4, target:['library','academy','university'], output:'techPoints', amount:1, cap:5 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:3 }
    ]
  },
  hanging_gardens: {
    name:'空中花園', emoji:'🌿', type:'特殊', rarity:'wonder',
    cost:{ gold:260, pop:0 }, upkeep:0, buildTurns:5,
    landforms:['plain','hill'], biomes:['grassland','forest','wetland'], requiresRiver:true, preserveForest:true,
    upgradesTo:[],
    effects:[
      { type:'points', output:'food', amount:5 },
      { type:'points', output:'culturePoints', amount:7 },
      { type:'points', output:'population', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:14 },
      { type:'radiusBuilding', radius:4, target:['farm','orchard','greenhouse'], output:'food', amount:1, cap:5 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:4 }
    ]
  },
  // ===== 娛樂建築：提高城市穩定度（stability × 等級，見 combat.js 的 computeStability）=====
  // 兩條升級鏈：遊藝場 → 酒館 → 馬戲團 → 遊樂園；角力場 → 娛樂中心 → 娛樂城 → 電競館
  arcade: {
    name:'遊藝場', emoji:'🃏', type:'娛樂', rarity:'common',
    cost:{ gold:20, pop:0 }, upkeep:0,
    productionCost:6,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['tavern'],
    stability:2,
    effects:[
      { type:'points', output:'gold', amount:2 },
      { type:'adjacentBuilding', target:['tent','house'], output:'gold', amount:1, cap:2 }
    ]
  },
  tavern: {
    name:'酒館', emoji:'🍻', type:'娛樂', rarity:'rare',
    cost:{ gold:30, pop:0 }, upkeep:1,
    productionCost:9,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['circus'],
    stability:3,
    effects:[
      { type:'points', output:'gold', amount:4 },
      { type:'adjacentBuilding', target:['house','market','inn'], output:'gold', amount:1, cap:2 }
    ]
  },
  circus: {
    name:'馬戲團', emoji:'🎪', type:'娛樂', rarity:'epic',
    cost:{ gold:50, pop:0 }, upkeep:1,
    productionCost:15,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['amusement_park'],
    stability:4,
    effects:[
      { type:'points', output:'gold', amount:6 }
    ]
  },
  amusement_park: {
    name:'遊樂園', emoji:'🎡', type:'娛樂', rarity:'legendary',
    cost:{ gold:80, pop:0 }, upkeep:1,
    productionCost:24,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    stability:6,
    effects:[
      { type:'points', output:'gold', amount:9 },
      { type:'adjacentBuilding', target:['house','railway_station'], output:'gold', amount:1, cap:3 }
    ]
  },
  wrestling_ring: {
    name:'角力場', emoji:'🤼', type:'娛樂', rarity:'common',
    cost:{ gold:20, pop:0 }, upkeep:0,
    productionCost:6,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['entertainment_center'],
    stability:2,
    effects:[
      { type:'points', output:'gold', amount:2 }
    ]
  },
  entertainment_center: {
    name:'娛樂中心', emoji:'🎳', type:'娛樂', rarity:'rare',
    cost:{ gold:40, pop:0 }, upkeep:1,
    productionCost:12,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['casino'],
    stability:4,
    effects:[
      { type:'points', output:'gold', amount:5 },
      { type:'adjacentBuilding', target:['house','business_center'], output:'gold', amount:1, cap:2 }
    ]
  },
  casino: {
    name:'娛樂城', emoji:'🎰', type:'娛樂', rarity:'epic',
    cost:{ gold:65, pop:0 }, upkeep:1,
    productionCost:20,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    upgradesTo:['esports_arena'],
    stability:5,
    effects:[
      { type:'points', output:'gold', amount:8 }
    ]
  },
  esports_arena: {
    name:'電競館', emoji:'🎮', type:'娛樂', rarity:'legendary',
    cost:{ gold:100, pop:0 }, upkeep:1,
    productionCost:30,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'],
    stability:7,
    effects:[
      { type:'points', output:'gold', amount:12 },
      { type:'adjacentBuilding', target:['data_center'], output:'gold', amount:2, cap:2 }
    ]
  },

  // ===== 不同時代的奇觀（古代 → 現代）=====
  great_wall: {
    name:'萬里長城', emoji:'🧱', type:'特殊', rarity:'wonder',
    cost:{ gold:240, pop:0 }, upkeep:0, buildTurns:5,
    landforms:['plain','hill','mountain'], biomes:['grassland','forest','desert','snow'], preserveForest:true,
    upgradesTo:[],
    effects:[
      { type:'points', output:'gold', amount:6 },
      { type:'points', output:'culturePoints', amount:4 },
      { type:'finalScore', output:'buildingScore', amount:12 },
      { type:'radiusBuilding', radius:4, target:['barracks','quarry','stoneworks'], output:'gold', amount:1, cap:5 },
      { type:'adjacentLandform', landform:'mountain', output:'culturePoints', amount:1, cap:3 }
    ]
  },
  notre_dame: {
    name:'巴黎聖母院', emoji:'⛪', type:'特殊', rarity:'wonder',
    cost:{ gold:300, pop:0 }, upkeep:0, buildTurns:6,
    landforms:['plain','hill'], biomes:['grassland','forest','snow'], requiresRiver:true, preserveForest:true,
    upgradesTo:[],
    effects:[
      { type:'points', output:'faithPoints', amount:8 },
      { type:'points', output:'culturePoints', amount:8 },
      { type:'finalScore', output:'buildingScore', amount:16 },
      { type:'radiusBuilding', radius:4, target:['Temple','cathedral','monastery'], output:'faithPoints', amount:1, cap:4 },
      { type:'adjacentBuilding', target:'house', output:'culturePoints', amount:1, cap:4 }
    ]
  },
  eiffel_tower: {
    name:'艾菲爾鐵塔', emoji:'🗼', type:'特殊', rarity:'wonder',
    cost:{ gold:360, pop:0 }, upkeep:0, buildTurns:6,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:[],
    effects:[
      { type:'points', output:'gold', amount:10 },
      { type:'points', output:'culturePoints', amount:8 },
      { type:'points', output:'techPoints', amount:4 },
      { type:'finalScore', output:'buildingScore', amount:18 },
      { type:'radiusBuilding', radius:4, target:['inn','museum','railway_station'], output:'gold', amount:1, cap:5 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:4 }
    ]
  },
  stonehenge: {
    name:'巨石陣', emoji:'🗿', type:'特殊', rarity:'wonder',
    cost:{ gold:220, pop:0 }, upkeep:0, buildTurns:5,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:[],
    effects:[
      { type:'points', output:'faithPoints', amount:8 },
      { type:'points', output:'culturePoints', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:12 },
      { type:'radiusBuilding', radius:4, target:['shrine','Temple','sacred_grove'], output:'faithPoints', amount:1, cap:5 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:3 }
    ]
  },
  statue_of_liberty: {
    name:'自由女神像', emoji:'🗽', type:'特殊', rarity:'wonder',
    cost:{ gold:380, pop:0 }, upkeep:0, buildTurns:6,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:[],
    effects:[
      { type:'points', output:'culturePoints', amount:10 },
      { type:'points', output:'gold', amount:6 },
      { type:'points', output:'population', amount:3 },
      { type:'finalScore', output:'buildingScore', amount:18 },
      { type:'radiusBuilding', radius:4, target:['house','townhall','community_center'], output:'culturePoints', amount:1, cap:5 },
      { type:'adjacentEmpty', output:'culturePoints', amount:1, cap:4 }
    ]
  },
  space_center: {
    name:'太空中心', emoji:'🛰️', type:'特殊', rarity:'wonder',
    cost:{ gold:450, pop:0 }, upkeep:0, buildTurns:7,
    landforms:['plain'], biomes:['grassland','desert','snow'],
    upgradesTo:[],
    effects:[
      { type:'points', output:'techPoints', amount:16 },
      { type:'points', output:'culturePoints', amount:6 },
      { type:'finalScore', output:'buildingScore', amount:22 },
      { type:'radiusBuilding', radius:5, target:['observatory','university','launch_site'], output:'techPoints', amount:2, cap:5 },
      { type:'adjacentEmpty', output:'techPoints', amount:1, cap:3 }
    ]
  },
  town_center: {
    name:'城鎮中心', emoji:'🏘️', type:'特殊', rarity:'common', isTownCenter:true,
    cost:{ gold:18, pop:0 }, upkeep:0,
    landforms:['plain','hill'], biomes:['grassland','forest','desert','snow','wetland'], preserveForest:true,
    upgradesTo:[],
    effects:[{ type:'points', output:'population', amount:1 }]
  },
};

// ============================================================================
//  科技樹 / 文化樹：每個節點的 effects 同樣使用固定格式
//    unlockBuilding  { type, target, mode }                         解鎖一座建築（加入卡池）
//    buildingBonus   { type, target, output, amount }               指定建築每回合固定 +amount（依建築等級倍增）
//    effectBoost     { type, target, effectType, amount }           某建築的某種效果，每單位 amount 再 +amount（例：道路的 adjacentAura 加成 +1）
//    unlockZoom      { type, detail }                               解鎖地圖縮放檔位：detail = 'icons'（近景 24 格）/ 'blocks'（遠景 50 格）/ 'colors'（全圖 100 格）；詳細檔位一開始就有
//    terrainCap      { type, target, amount }                       指定建築的相鄰地形 / 地貌 / 河流加成上限 +amount 格（預設上限 3 格，效果上明寫 cap 的不受影響）
//                                                                   
//	  unlockBuilding的mode:
//	  upgradeOnly ：解鎖後不加入卡池抽牌，只能由基礎建築升級改造轉職而來
//	  addPool ：解鎖後加入卡池，作為可直接從手牌打出的新建築
//	  replacePool ：解鎖後將卡池中的指定舊建築替換掉，須配合 replaces 來指定替換哪些建築
//   
//    desc: 備註欄，主要用於風味化描述 
// ============================================================================
export const TECH_TREE = {

  // ---------- 第 0 層（起始）----------
  farming: {
    name: '農業', icon: '🌾', cost: 0, requires: [], era: 0,
    desc: '掌握耕作，建立穩定的糧食來源；開墾農地也讓伐木成為最早的產業。',
    unlocked: true,
    effects: [
      { type:'unlockBuilding', target:'farm', mode:'addPool' },
      { type:'unlockBuilding', target:'lumbermill', mode:'addPool' }
    ]
  },

  // ---------- 第 1 層 ----------
  Breeding: {
    name: '畜牧技術', icon: '🐑', cost: 5, requires: ['farming'], era: 0,
    desc: '馴養牲畜並建立牧場；也學會在森林邊緣狩獵，解鎖狩獵小屋。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'horseman' },
      { type:'unlockBuilding', target:'pasture', mode:'upgradeOnly' },
      { type:'unlockBuilding', target:'hunting_lodge', mode:'addPool' }
    ]
  },
  ceramics: {
    name: '陶器工藝', icon: '🏺', cost: 5, requires: ['farming'], era: 0,
    desc: '解鎖陶坊與織坊，讓工藝品進入市場流通。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'pottery', mode:'addPool' },
      { type:'unlockBuilding', target:'weaver', mode:'upgradeOnly' }
    ]
  },
  irrigation: {
    name: '灌溉技術', icon: '🚰', cost: 5, requires: ['farming'], era: 0,
    desc: '引水灌溉農地，提升農田產量並解鎖水井。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'well', mode:'addPool' },
      { type:'terrainCap', target:'farm', amount:1 }
    ]
  },

  // ---------- 第 2 層 ----------
  fishing: {
    name: '捕魚技術', icon: '🎣', cost: 12, requires: ['irrigation'], era: 0,
    desc: '發展近海捕撈，解鎖碼頭。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'dock', mode:'addPool' }
    ]
  },
  store: {
    name: '儲存技術', icon: '📦', cost: 12, requires: ['ceramics'], era: 0,
    desc: '建造糧倉，擴大城市的糧食儲存量。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'warehouse', mode:'upgradeOnly' }
    ]
  },
  irontool: {
    name: '金屬冶煉', icon: '🔨', cost: 12, requires: ['ceramics'], era: 0,
    desc: '燒窯技術讓人們學會冶煉金屬，打造更鋒利的斧與鎬，開採礦石並提高伐木效率。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'archer' },
      { type:'unlockBuilding', target:'mine', mode:'addPool' },
      { type:'terrainCap', target:'lumbermill', amount:1 },
	  { type:'unlockBuilding', target:'smithy', mode:'upgradeOnly' }
    ]
  },

  // ---------- 第 3 層 ----------
  writing: {
    name: '文字', icon: '📜', cost: 19, requires: ['store'], era: 0,
    desc: '記錄知識與交易，建立圖書館。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'library', mode:'addPool' },
	  { type:'unlockWonder', target:'great_library' },
      { type:'unlockZoom', detail:'icons' }
    ]
  },
  masonry: {
    name: '石工技術', icon: '🧱', cost: 19, requires: ['irontool'], era: 0,
    desc: '以採石與砌築技術建造耐久的石材工坊，並掌握建造大金字塔的技術。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'stoneworks', mode:'upgradeOnly' },
      { type:'unlockWonder', target:'great_pyramid' },
      { type:'unlockBuilding', target:'quarry', mode:'addPool' }
    ]
  },

  // ---------- 第 4 層 ----------
  jurisprudence: {
    name: '法制', icon: '⚖️', cost: 26, requires: ['writing','mathematics'], era: 1,
    desc: '建立法院與城市治理制度。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'courthouse', mode:'addPool' }
    ]
  },
  surveying: {
    name: '地籍測量', icon: '📏', cost: 26, requires: ['mathematics','masonry'], era: 1,
    desc: '以測量丈量田地與礦脈，讓採礦與採石更有效率，也提升公共工程的規劃品質；解鎖工坊。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'workshop', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['aqueduct','warehouse'], output:'buildingScore', amount:1 },
      { type:'terrainCap', target:['mine','quarry'], amount:1 }
    ]
  },
  iron_mining: {
    name: '冶鐵術', icon: '⚒️', cost: 26, requires: ['masonry','irontool'], era: 1,
    desc: '掌握熔煉與礦石加工，讓礦場能進一步發展為鐵礦場。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'swordsman' },
      { type:'unlockBuilding', target:'iron_mine', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'mine', output:'gold', amount:2 }
    ]
  },

  // ---------- 第 5 層 ----------
  Shipping: {
    name: '航運技術', icon: '🚢', cost: 33, requires: ['fishing','masonry'], era: 1,
    desc: '鐵製工具與船釘造出遠洋船隻，拓展海上貿易：碼頭糧食產出更高，解鎖港口與燈塔，單位也能乘船穿越水域。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'port', mode:'upgradeOnly' },
      { type:'unlockBuilding', target:'lighthouse', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'dock', output:'food', amount:1 },
      { type:'unitWaterCrossing' }
    ]
  },
  horticulture: {
    name: '園藝學', icon: '🍎', cost: 33, requires: ['surveying'], era: 1,
    desc: '解鎖果園並提高農作產量。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'orchard', mode:'addPool' },
      { type:'terrainCap', target:['farm','orchard','pasture'], amount:1 }
    ]
  },
  civic_commerce: {
    name: '貨幣鑄造', icon: '🪙', cost: 33, requires: ['mathematics','the_wheel'], era: 1,
    desc: '以法律保障的官方鑄幣取代以物易物，使交易更有效率，並解鎖鑄幣所。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'mint', mode:'upgradeOnly' },
	  { type:'unlockBuilding', target:'caravanserai', mode:'upgradeOnly' }
    ]
  },

  // ---------- 第 6 層 ----------
  fortification: {
    name: '城防工事', icon: '🛡️', cost: 40, requires: ['construction'], era: 2,
    desc: '建造守備隊以維護城市安全，並掌握修築萬里長城的工程技術。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'barracks', mode:'addPool' },
      { type:'unlockWonder', target:'great_wall' }
    ]
  },
  education: {
    name: '高等教育', icon: '🎓', cost: 40, requires: ['jurisprudence','astronomy'], era: 2,
    desc: '建立學院，讓知識研究成為城市發展的重要力量。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'academy', mode:'upgradeOnly' },
    ]
  },
  astronomy: {
    name: '天文學', icon: '🔭', cost: 40, requires: ['mathematics','surveying'], era: 1,
    desc: '以精密觀測研究天體，解鎖天文台。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'observatory', mode:'addPool' },
      { type:'buildingBonus', target:'observatory', output:'techPoints', amount:2 }
    ]
  },

  // ---------- 第 7 層 ----------
  engineering: {
    name: '工程學', icon: '🛠️', cost: 47, requires: ['fortification','construction'], era: 2,
    desc: '運用機械與結構知識建造水力磨坊與風車，為工業化生產奠定基礎。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'crossbowman' },
      { type:'unlockBuilding', target:'windmill', mode:'upgradeOnly' },
      { type:'unlockBuilding', target:'watermill', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'watermill', output:'gold', amount:2 }
    ]
  },
  urban_planning: {
    name: '都市規劃', icon: '📐', cost: 47, requires: ['fortification','construction'], era: 2,
    desc: '以道路、用地與公共設施的整體規劃支援更密集的商業聚落。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'business_center', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'house', output:'buildingScore', amount:1 },
      { type:'buildingBonus', target:'market', output:'gold', amount:1 }
    ]
  },
  crop_rotation: {
    name: '輪作制度', icon: '🌱', cost: 47, requires: ['horticulture'], era: 2,
    desc: '輪替作物與牧草地，提升農業糧食產量，並讓農田能進一步發展為溫室。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'greenhouse', mode:'upgradeOnly' }
    ]
  },

  // ---------- 第 8 層 ----------
  civil_engineering: {
    name: '土木工程', icon: '🏗️', cost: 54, requires: ['engineering','urban_planning'], era: 2,
    desc: '以拱門與水道工程跨越地形引水，並建造公共浴場。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'aqueduct', mode:'addPool' },
      { type:'unlockBuilding', target:'bathhouse', mode:'addPool' },
      { type:'buildingBonus', target:'watermill', output:'food', amount:1 }
    ]
  },
  universities: {
    name: '大學制度', icon: '🏫', cost: 54, requires: ['education','urban_planning'], era: 2,
    desc: '建立高等學府，集中發展研究與學術。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'university', mode:'upgradeOnly' }
    ]
  },
  banking: {
    name: '銀行制度', icon: '🏦', cost: 54, requires: ['urban_planning','universities'], era: 3,
    desc: '建立銀行並促進商業聚落發展。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'bank', mode:'upgradeOnly' },
    ]
  },

  // ---------- 第 9 層 ----------
  navigation: {
    name: '航海術', icon: '🧭', cost: 61, requires: ['cartography'], era: 2,
    desc: '羅盤與星象讓遠洋航行更安全，資本充足的商人出資建造商港。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'harbor', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['port','harbor'], output:'gold', amount:1 },
	  { type:'unlockBuilding', target:'shipyard', mode:'upgradeOnly' }
    ]
  },
  printing_technology: {
    name: '印刷技術', icon: '🖨️', cost: 61, requires: ['universities','engineering'], era: 3,
    desc: '讓知識更容易複製與傳播，解鎖印刷所。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'printing_press', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'library', output:'culturePoints', amount:1 }
    ]
  },
  mechanization: {
    name: '機械化生產', icon: '⚙️', cost: 61, requires: ['steam_power','economics'], era: 4,
    desc: '以機械動力取代部分人力，提升礦業與工廠的生產效率。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'factory', mode:'upgradeOnly' },
      { type:'terrainCap', target:['lumbermill','mine','quarry'], amount:1 }
    ]
  },

  // ---------- 第 10 層 ----------
  sanitation: {
    name: '衛生工程', icon: '🚿', cost: 68, requires: ['public_health'], era: 4,
    desc: '現代給排水與下水道讓城市擺脫疫病，浴場與引水渠能容納更多居民；解鎖自來水廠。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'water_works', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['bathhouse','aqueduct'], output:'population', amount:1 }
    ]
  },
  public_health: {
    name: '公共衛生', icon: '🩺', cost: 68, requires: ['scientific_theory','printing_technology'], era: 4,
    desc: '改善基礎醫療照護，解鎖診療所。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'clinic', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'hospital', output:'population', amount:1 }
    ]
  },
    railway: {
    name: '鐵路', icon: '🚆', cost: 67, requires: ['mechanization','steel'], era: 4,
    desc: '蒸汽機與資本讓鐵路連結礦場、工廠與港口，貨物流通速度大增。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'infantry' },
      { type:'unlockBuilding', target:'railway_station', mode:'upgradeOnly' },
    ]
  },
  electrification: {
    name: '電氣化', icon: '💡', cost: 78, requires: ['railway','chemistry'], era: 4,
    desc: '電力讓工廠、學府與車站全天候運轉，研究與生產都更有效率；同時啟用電力系統：發電建築開始為同城建築供電，通電的後期建築獲得額外產出。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'hydro_dam', mode:'addPool' },
      { type:'buildingBonus', target:['library','university','observatory'], output:'techPoints', amount:2 },
      { type:'buildingBonus', target:['factory','railway_station'], output:'gold', amount:2 }
    ]
  },
  chemistry: {
    name: '化學', icon: '⚗️', cost: 75, requires: ['mechanization','public_health'], era: 4,
    desc: '染料、釉料與礦物處理的科學化，讓工藝與石材產業更有效率；解鎖化工廠。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'artillery' },
      { type:'unlockBuilding', target:'chemical_plant', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['glassworks','stoneworks','weaver'], output:'gold', amount:1 }
    ]
  },
  refrigeration: {
    name: '冷藏技術', icon: '🧊', cost: 75, requires: ['sanitation','mechanization'], era: 4,
    desc: '冷鏈保存與鐵路運輸，糧倉與溫室能儲存、產出更多糧食；解鎖冷凍倉庫。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'cold_storage', mode:'upgradeOnly' },
    ]
  },
  broadcasting: {
    name: '無線廣播', icon: '📻', cost: 85, requires: ['electrification','railway'], era: 5,
    desc: '電波把音樂與新聞送進每個家庭，提升劇院、博物館與旅店的文化影響；解鎖廣播電台。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'radio_station', mode:'upgradeOnly' },
    ]
  },
  electronics: {
    name: '電子學', icon: '🔌', cost: 85, requires: ['electrification','chemistry'], era: 5,
    desc: '真空管與電晶體讓電路小型化，學院與大學的研究效率大增；解鎖電子實驗室。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'electronics_lab', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['academy','university'], output:'techPoints', amount:2 }
    ]
  },
  aviation: {
    name: '航空', icon: '✈️', cost: 85, requires: ['combustion','electrification'], era: 5,
    desc: '飛機把貨物與旅客送往世界各地，運輸樞紐的收入大幅提高；解鎖機場。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'airport', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['railway_station','harbor','port'], output:'gold', amount:2 },
      { type:'unlockZoom', detail:'colors' }
    ]
  },
  computing: {
    name: '電腦科學', icon: '💻', cost: 95, requires: ['electronics','broadcasting'], era: 5,
    desc: '程式與演算法讓資料處理自動化，圖書館、大學與印刷所成為資訊中心；解鎖資料中心。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'data_center', mode:'upgradeOnly' },
    ]
  },
  materials_science: {
    name: '材料科學', icon: '🧪', cost: 95, requires: ['electronics','combustion'], era: 5,
    desc: '合金、複合材料與精密加工，工業建築的產出更高；新型光電材料讓發電廠能升級為太陽能電廠。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'solar_farm', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['factory','iron_mine','stoneworks'], output:'gold', amount:2 }
    ]
  },
  rocketry: {
    name: '火箭技術', icon: '🚀', cost: 95, requires: ['aviation','combustion'], era: 5,
    desc: '液態燃料火箭突破大氣層，解鎖發射場。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'launch_site', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'observatory', output:'techPoints', amount:2 }
    ]
  },
  satellites: {
    name: '人造衛星', icon: '🛰️', cost: 105, requires: ['rocketry','computing'], era: 6,
    desc: '軌道上的衛星提供通訊與觀測，天文台與燈塔的效益更高，發射場產出提升。',
    unlocked: false,
    effects: [
      { type:'unlockWonder', target:'space_center' },
      { type:'buildingBonus', target:['observatory','lighthouse','launch_site'], output:'techPoints', amount:2 }
    ]
  },
  space_flight: {
    name: '太空飛行', icon: '🌌', cost: 120, requires: ['satellites','materials_science'], era: 6,
    desc: '載人太空船所需的一切技術都已就緒：Lv.3 的發射場可改造成宇宙飛船，發射升空即達成科技勝利。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'spaceship', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'launch_site', output:'buildingScore', amount:2 }
    ]
  },
  // ---------- 擴充：第二批科技節點 ----------
  the_wheel: {
    name: '輪子', icon: '🛞', cost: 7, requires: ['Breeding','irontool'], era: 0,
    desc: '車輪讓搬運與農務事半功倍，解鎖車匠鋪。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'wheelwright', mode:'addPool' }
    ]
  },
  mathematics: {
    name: '數學', icon: '➗', cost: 16, requires: ['writing'], era: 1,
    desc: '計數與幾何讓官府能精確管理土地與人口，解鎖政策卡。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['library'], output:'techPoints', amount:1 }
    ]
  },
  cartography: {
    name: '製圖學', icon: '🗺️', cost: 29, requires: ['astronomy','education'], era: 2,
    desc: '精確的地圖讓遠行不再是冒險，解鎖探險家與探險政策。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'explorer' }
    ]
  },
  metallurgy: {
    name: '冶金學', icon: '⚒️', cost: 46, requires: ['civil_engineering','engineering'], era: 3,
    desc: '掌握高溫冶煉與合金，解鎖鑄造廠。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'foundry', mode:'upgradeOnly' }
    ]
  },
  steam_power: {
    name: '蒸汽動力', icon: '♨️', cost: 56, requires: ['metallurgy','scientific_theory'], era: 4,
    desc: '蒸汽機帶動織布機與工坊，解鎖紡織廠與蒸汽時代政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'textile_mill', mode:'upgradeOnly' }
    ]
  },
  economics: {
    name: '經濟學', icon: '📈', cost: 67, requires: ['banking','printing_technology'], era: 3,
    desc: '理解市場與資本的運作，解鎖貿易公司。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'trading_company', mode:'upgradeOnly' }
    ]
  },
  combustion: {
    name: '內燃機', icon: '🛢️', cost: 92, requires: ['railway','chemistry'], era: 4,
    desc: '石油與內燃機提供強大動力，解鎖發電廠。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'tank' },
      { type:'unlockBuilding', target:'power_plant', mode:'upgradeOnly' }
    ]
  },
  genetics: {
    name: '遺傳學', icon: '🧬', cost: 92, requires: ['chemistry','refrigeration'], era: 4,
    desc: '改良作物與醫療的科學，解鎖生物科技中心與綠色革命政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'biotech_lab', mode:'upgradeOnly' }
    ]
  },
  robotics: {
    name: '機器人學', icon: '🦾', cost: 121, requires: ['computing','materials_science'], era: 6,
    desc: '機器人接手危險與重複的工作，解鎖自動化工廠與自動化政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'automated_factory', mode:'upgradeOnly' }
    ]
  },
  nanotech: {
    name: '奈米科技', icon: '🔬', cost: 137, requires: ['robotics','satellites'], era: 6,
    desc: '在原子尺度操控物質，高科技建築的研究產出再提升。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['automated_factory','data_center','electronics_lab'], output:'techPoints', amount:2 }
    ]
  },

  // ---------- 參考文明6新增的節點 ----------
  construction: {
    name: '營造學', icon: '🪜', cost: 0, requires: ['surveying','iron_mining'], era: 1,
    desc: '以滑輪與吊車搬運巨石，大型公共工程從此可行；解鎖「公共營建」政策。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['quarry','stoneworks'], output:'production', amount:1 }
    ]
  },
  gunpowder: {
    name: '火藥', icon: '🧨', cost: 0, requires: ['metallurgy'], era: 3,
    desc: '火藥武器改變了戰場，解鎖火槍手；劍士可以升級為火槍手。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'musketman' }
    ]
  },
  scientific_theory: {
    name: '科學理論', icon: '🧠', cost: 0, requires: ['universities','printing_technology'], era: 3,
    desc: '以實驗驗證假說，學者組成學會交流成果；解鎖「皇家學會」政策。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['observatory'], output:'techPoints', amount:1 }
    ]
  },
  steel: {
    name: '鋼鐵', icon: '🔩', cost: 0, requires: ['steam_power'], era: 4,
    desc: '轉爐煉鋼讓鋼材大量生產，撐起鐵路與高樓；解鎖「鋼鐵工業」政策。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['foundry'], output:'production', amount:2 }
    ]
  },
  nuclear_fission: {
    name: '核分裂', icon: '☢️', cost: 0, requires: ['materials_science','electronics'], era: 6,
    desc: '原子核的能量足以點亮整座城市；發電廠可以改建為核電廠。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'nuclear_plant', mode:'upgradeOnly' }
    ]
  },
  telecommunications: {
    name: '電信', icon: '📡', cost: 0, requires: ['satellites','computing'], era: 6,
    desc: '光纖與行動網路把世界連在一起；解鎖「全球通訊網」政策。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['radio_station','data_center'], output:'techPoints', amount:2 }
    ]
  },
};

export const CULTURE_TREE = {

  // ---------- 第 0 層（起始）----------
  tradition: {
    name: '傳統文化', icon: '🪶', cost: 0, requires: [], era: 0,
    desc: '保存部落傳承與生活技藝，開啟定居發展。',
    unlocked: true,
    effects: [
      { type:'unlockBuilding', target:'tent', mode:'addPool' }
    ]
  },

  // ---------- 第 1 層 ----------
  settle: {
    name: '定居', icon: '🏘️', cost: 5, requires: ['tradition'], era: 0,
    desc: '從季節性營地轉向長期聚落，形成穩定的住宅與社區。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'house', mode:'upgradeOnly' }
    ]
  },
  Belief: {
    name: '信仰', icon: '🙏', cost: 5, requires: ['tradition'], era: 0,
    desc: '共同儀式與信念凝聚社群，並形成固定的祭祀場所。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'shrine', mode:'addPool' }
    ]
  },

  folklore: {
    name: '民俗傳說', icon: '📖', cost: 5, requires: ['tradition'], era: 0,
    desc: '口耳相傳的故事與節日，讓祠堂與住宅區更有人情味；解鎖聖林。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'sacred_grove', mode:'addPool' },
      { type:'buildingBonus', target:'shrine', output:'culturePoints', amount:1 },
      { type:'buildingBonus', target:'house', output:'culturePoints', amount:1 }
    ]
  },

  // ---------- 第 2 層 ----------
  arts: {
    name: '藝術', icon: '🎨', cost: 12, requires: ['settle'], era: 0,
    desc: '發展表演、工藝與記錄傳統，豐富城市的文化生活；解鎖畫室。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'art_studio', mode:'addPool' },
      { type:'buildingBonus', target:'library', output:'culturePoints', amount:1 },
      { type:'buildingBonus', target:'library', output:'buildingScore', amount:1 }
    ]
  },
  trading: {
    name: '貿易', icon: '🪙', cost: 12, requires: ['settle'], era: 0,
    desc: '以物易物與定期市集連結聚落，促進專業分工；商旅往來也催生了旅店。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'market', mode:'addPool' },
      { type:'unlockBuilding', target:'inn', mode:'addPool' },
      { type:'unlockUnit', target:'merchant' }
    ]
  },
  religion: {
    name: '宗教', icon: '⛪', cost: 12, requires: ['Belief'], era: 0,
    desc: '儀式制度化後，信仰中心逐漸發展為規模更大的神殿。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'Temple', mode:'upgradeOnly' }
    ]
  },

  // ---------- 第 3 層 ----------
  artisan_crafts: {
    name: '工藝傳承', icon: '🧶', cost: 19, requires: ['trading'], era: 0,
    desc: '城市中的工匠世代相傳，陶器與公共浴場成為社交與文化生活的中心。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['pottery','bathhouse'], output:'culturePoints', amount:1 },
	  { type:'unlockBuilding', target:'glassworks', mode:'upgradeOnly' }
    ]
  },
  public_gardens: {
    name: '公共園林', icon: '🌷', cost: 19, requires: ['arts','artisan_crafts'], era: 1,
    desc: '規劃公共綠地與共同空間，讓居民有交流和休憩的場所。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'park', mode:'addPool' },
      { type:'unlockBuilding', target:'townhall', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['park','hospital'], output:'culturePoints', amount:1 },
      { type:'buildingBonus', target:['park','hospital'], output:'buildingScore', amount:1 }
    ]
  },

  // ---------- 第 4 層 ----------
  maritime_tradition: {
    name: '海洋傳統', icon: '⚓', cost: 26, requires: ['artisan_crafts','hospitality'], era: 1,
    desc: '發展港灣文化，提升港口聚落的文化價值；解鎖魚市。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'fish_market', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['harbor','lighthouse'], output:'culturePoints', amount:1 },
      { type:'unlockZoom', detail:'blocks' }
    ]
  },
  civic_pride: {
    name: '城市認同', icon: '🏙️', cost: 26, requires: ['public_gardens'], era: 1,
    desc: '共同的城市認同促進公共建設、行政組織與大型集會。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'festival', mode:'addPool' },
      { type:'buildingBonus', target:['townhall','festival'], output:'culturePoints', amount:2 },
      { type:'buildingBonus', target:['townhall','festival'], output:'buildingScore', amount:2 }
    ]
  },
  philosophy: {
    name: '哲學思想', icon: '🏛️', cost: 26, requires: ['public_gardens','mysticism'], era: 1,
    desc: '支持思想交流與知識辯論，提升學術與信仰機構的文化影響。',
    unlocked: false,
    effects: [
	  { type:'unlockWonder', target:'hanging_gardens' },
      { type:'buildingBonus', target:['library','shrine'], output:'culturePoints', amount:2 },
      { type:'buildingBonus', target:['library','shrine'], output:'buildingScore', amount:2 }
    ]
  },

  // ---------- 第 5 層 ----------
  civic_law: {
    name: '城市法規', icon: '⚖️', cost: 33, requires: ['civic_pride'], era: 1,
    desc: '以共同法規與市民守望維護城市秩序，提升法院與守備隊的文化價值；解鎖瞭望塔。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'watchtower', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['courthouse','barracks'], output:'culturePoints', amount:1 }
    ]
  },
  civic_festivals: {
    name: '市民節慶', icon: '🎉', cost: 33, requires: ['philosophy','civic_pride'], era: 1,
    desc: '以公共慶典凝聚居民，建立劇院文化。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'theater', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'theater', output:'culturePoints', amount:1 }
    ]
  },
  Medical: {
    name: '醫療保健', icon: '🩺', cost: 33, requires: ['philosophy','civic_law'], era: 2,
    desc: '累積醫療知識與照護制度，讓住宅或公共綠地可發展為醫療設施。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'hospital', mode:'upgradeOnly' }
    ]
  },

  // ---------- 第 6 層 ----------
  public_works: {
    name: '公共建設', icon: '🏗️', cost: 40, requires: ['civic_law'], era: 2,
    desc: '以公共資源改善民生設施，強化引水渠與診療所。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['aqueduct','clinic'], output:'population', amount:1 },
      { type:'buildingBonus', target:['aqueduct','clinic'], output:'buildingScore', amount:1 }
    ]
  },
  horticultural_festivals: {
    name: '園藝節慶', icon: '🌼', cost: 40, requires: ['patronage','mercantilism'], era: 3,
    desc: '以園藝、釀酒與蜂蜜慶典凝聚居民，提升果園、葡萄園與蜂場的文化價值；解鎖植物園。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'botanical_garden', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['orchard','botanical_garden'], output:'culturePoints', amount:1 }
    ]
  },
  guilds: {
    name: '工匠行會', icon: '🧵', cost: 40, requires: ['civic_law','civic_pride'], era: 2,
    desc: '組織商人與工匠互助，解鎖行會會館。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'guild_hall', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['market','guild_hall'], output:'gold', amount:1 }
    ]
  },

  // ---------- 第 7 層 ----------
  scholarship: {
    name: '學術社群', icon: '📖', cost: 47, requires: ['monasticism','guilds'], era: 2,
    desc: '資助學術研究與知識交流，提升大學的文化產出。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:'university', output:'culturePoints', amount:1 }
    ]
  },
  mercantile_trust: {
    name: '商業信譽', icon: '🤝', cost: 47, requires: ['guilds','caravan_routes'], era: 2,
    desc: '以信用與互信支持金融機構，提升銀行與鑄幣所的文化產出；解鎖證券交易所。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'stock_exchange', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['bank','mint'], output:'culturePoints', amount:1 }
    ]
  },

  // ---------- 第 8 層 ----------
  patronage: {
    name: '藝術贊助', icon: '🎨', cost: 54, requires: ['mercantile_trust','scholarship'], era: 3,
    desc: '由城市與商會支持藝文創作，提升劇院與圖書館的文化產出。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['theater','library'], output:'culturePoints', amount:2 },
      { type:'buildingBonus', target:['theater','library'], output:'buildingScore', amount:1 }
    ]
  },
  public_art: {
    name: '公共藝術', icon: '🗿', cost: 54, requires: ['patronage','scholarship'], era: 3,
    desc: '將藝術帶入公共空間，解鎖雕塑公園。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'sculpture_garden', mode:'upgradeOnly' }
    ]
  },

  // ---------- 第 9 層 ----------
  public_education: {
    name: '公共教育', icon: '📖', cost: 61, requires: ['humanism','public_art'], era: 3,
    desc: '由社群支持基礎教育，建立學校並培養更多識字與研究人才。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'school', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'library', output:'techPoints', amount:1 }
    ]
  },
    monasticism: {
    name: '修道制度', icon: '🕯️', cost: 29, requires: ['Medical'], era: 2,
    desc: '僧侶集體修行並抄寫典籍，修道院成為保存與傳播知識的據點。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'monastery', mode:'upgradeOnly' },
      { type:'terrainCap', target:['Temple','sacred_grove'], amount:1 }
    ]
  },
  public_spectacle: {
    name: '公共競技', icon: '🏟️', cost: 37, requires: ['public_art','patronage'], era: 3,
    desc: '國家出資舉辦大型競技與表演，以娛樂凝聚龐大的城市人口。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'colosseum', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'theater', output:'culturePoints', amount:1 }
    ]
  },
  gothic_architecture: {
    name: '哥德式建築', icon: '🏰', cost: 56, requires: ['monasticism','scholarship'], era: 3,
    desc: '尖拱與飛扶壁讓教堂蓋得更高更亮，成為整座城市的精神地標。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'cathedral', mode:'upgradeOnly' },
      { type:'unlockWonder', target:'notre_dame' },
      { type:'buildingBonus', target:['Temple','cathedral'], output:'buildingScore', amount:1 }
    ]
  },
  opera: {
    name: '歌劇傳統', icon: '🎼', cost: 61, requires: ['public_art'], era: 3,
    desc: '把音樂、戲劇與舞台融為一體，提升劇院與競技場的文化產出。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'opera_house', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['theater','colosseum'], output:'culturePoints', amount:1 }
    ]
  },
  curation: {
    name: '典藏制度', icon: '🖼️', cost: 68, requires: ['public_education','humanism'], era: 4,
    desc: '系統性地收藏、整理與展示文物，解鎖博物館。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'museum', mode:'upgradeOnly' },
      { type:'buildingBonus', target:'museum', output:'buildingScore', amount:1 }
    ]
  },
  tourism: {
    name: '觀光產業', icon: '🧳', cost: 75, requires: ['curation'], era: 4,
    desc: '文化景點吸引遠方的旅人，博物館與旅店帶來可觀的金幣；解鎖奇觀艾菲爾鐵塔。',
    unlocked: false,
    effects: [
      { type:'unlockWonder', target:'eiffel_tower' },
      { type:'buildingBonus', target:['museum','inn'], output:'gold', amount:2 }
    ]
  },
  enlightenment: {
    name: '啟蒙運動', icon: '💡', cost: 68, requires: ['public_education','opera'], era: 4,
    desc: '理性與科學精神改變社會，圖書館與大學的文化影響力擴大。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['library','university'], output:'culturePoints', amount:2 },
      { type:'buildingBonus', target:['library','university'], output:'buildingScore', amount:1 }
    ]
  },
  mass_media: {
    name: '大眾傳媒', icon: '📰', cost: 75, requires: ['tourism','enlightenment'], era: 4,
    desc: '報紙與出版把文化傳到每一個人手中，劇院與博物館更受歡迎。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['theater','museum','printing_press'], output:'culturePoints', amount:2 }
    ]
  },
  cinema: {
    name: '電影藝術', icon: '🎬', cost: 85, requires: ['mass_media','tourism'], era: 5,
    desc: '光影敘事成為全民娛樂，劇院、競技場與旅店都跟著熱鬧；劇院可以改建為電影院。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'cinema_hall', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['theater','colosseum','inn'], output:'culturePoints', amount:2 },
      { type:'buildingBonus', target:['theater','colosseum'], output:'buildingScore', amount:1 }
    ]
  },
  globalization: {
    name: '全球化', icon: '🌐', cost: 95, requires: ['cinema','cultural_heritage'], era: 5,
    desc: '貿易與文化跨越國界，港口、商務中心與銀行成為世界網絡的節點。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'casino', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['harbor','business_center','bank'], output:'gold', amount:2 },
      { type:'buildingBonus', target:['harbor','business_center','bank'], output:'culturePoints', amount:1 }
    ]
  },
  digital_culture: {
    name: '數位文化', icon: '📱', cost: 95, requires: ['cinema'], era: 5,
    desc: '網路讓創作與社群無遠弗屆，博物館與大學的文化與分數再上一層。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['museum','university'], output:'culturePoints', amount:2 },
      { type:'buildingBonus', target:['museum','university'], output:'buildingScore', amount:1 }
    ]
  },
  romanticism: {
    name: '浪漫主義', icon: '🌹', cost: 87, requires: ['opera'], era: 4,
    desc: '強調情感與自然之美的藝術潮流，公園與雕塑公園成為市民的心靈歸宿；也催生了自然保護區。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'nature_reserve', mode:'addPool' },
      { type:'buildingBonus', target:['park','sculpture_garden'], output:'culturePoints', amount:1 },
      { type:'buildingBonus', target:['park','sculpture_garden'], output:'buildingScore', amount:1 }
    ]
  },
  urban_culture: {
    name: '都市文化', icon: '🏙️', cost: 103, requires: ['enlightenment'], era: 4,
    desc: '咖啡館、沙龍與商會讓城市成為交流的舞台，行會、商務與法院的文化產出提高。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'entertainment_center', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['guild_hall','business_center','courthouse'], output:'culturePoints', amount:2 }
    ]
  },
  cultural_heritage: {
    name: '文化遺產', icon: '🏺', cost: 120, requires: ['tourism','urban_culture'], era: 4,
    desc: '把歷史地標與傳統妥善保存下來，紀念碑、大教堂與節慶廣場成為世代共享的資產；解鎖世界遺產。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'heritage_site', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['monument','cathedral','festival'], output:'culturePoints', amount:1 },
      { type:'buildingBonus', target:['monument','cathedral','festival'], output:'buildingScore', amount:2 }
    ]
  },
  // ---------- 擴充：第二批文化節點 ----------
  music: {
    name: '音樂', icon: '🎶', cost: 9, requires: ['folklore','arts'], era: 0,
    desc: '歌謠與鼓聲凝聚聚落，解鎖露天劇場。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'amphitheater', mode:'addPool' }
    ]
  },
  pilgrimage: {
    name: '朝聖之路', icon: '🛤️', cost: 14, requires: ['mysticism','religion'], era: 1,
    desc: '信徒跋涉前往聖地，解鎖朝聖旅舍與朝聖獻金政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'pilgrim_hostel', mode:'upgradeOnly' }
    ]
  },
  hospitality: {
    name: '待客之道', icon: '🍵', cost: 14, requires: ['trading','artisan_crafts'], era: 1,
    desc: '熱情款待往來的旅人，旅館的金幣產出提升，並解鎖關稅政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'arcade', mode:'addPool' },
      { type:'buildingBonus', target:['inn'], output:'gold', amount:2 }
    ]
  },
  caravan_routes: {
    name: '商隊路線', icon: '🐪', cost: 21, requires: ['hospitality','maritime_tradition'], era: 1,
    desc: '固定的商隊路線串起各城，解鎖大型商隊。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'caravan' }
    ]
  },
  chivalry: {
    name: '騎士精神', icon: '🛡️', cost: 38, requires: ['military_tradition'], era: 2,
    desc: '榮譽與守護的信條，軍事建築帶來文化，並解鎖封建徵召政策。',
    unlocked: false,
    effects: [
      { type:'unlockUnit', target:'knight' },
      { type:'buildingBonus', target:['barracks','watchtower'], output:'culturePoints', amount:1 }
    ]
  },
  diplomacy: {
    name: '外交禮儀', icon: '🕊️', cost: 48, requires: ['mercantile_trust','guilds'], era: 2,
    desc: '與遠方城邦互派使節，解鎖使館。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'embassy', mode:'upgradeOnly' }
    ]
  },
  humanism: {
    name: '人文主義', icon: '📜', cost: 73, requires: ['scholarship','patronage'], era: 3,
    desc: '以人為本的思潮，圖書館增加文化，並解鎖人文沙龍政策。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['library'], output:'culturePoints', amount:1 }
    ]
  },
  nationalism: {
    name: '民族意識', icon: '🚩', cost: 103, requires: ['urban_culture','romanticism'], era: 4,
    desc: '共同的語言與歷史凝聚國民，解鎖民族認同政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'circus', mode:'upgradeOnly' }
    ]
  },
  social_welfare: {
    name: '社會福利', icon: '🤝', cost: 103, requires: ['urban_culture','nationalism'], era: 5,
    desc: '照顧每一位市民的生活，解鎖社區中心與社會保障政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'community_center', mode:'upgradeOnly' }
    ]
  },
  sports: {
    name: '運動競技', icon: '🏅', cost: 120, requires: ['mass_media','nationalism'], era: 5,
    desc: '職業運動與轉播讓全城沸騰，解鎖體育場。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'stadium', mode:'upgradeOnly' }
    ]
  },
  environmentalism: {
    name: '環保意識', icon: '🌿', cost: 138, requires: ['globalization'], era: 6,
    desc: '守護自然的共識，解鎖綠色政策。',
    unlocked: false,
    effects: [
    ]
  },
  pop_culture: {
    name: '流行文化', icon: '🎤', cost: 138, requires: ['digital_culture'], era: 6,
    desc: '偶像、遊戲與網路迷因席捲全球，解鎖軟實力政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'amusement_park', mode:'upgradeOnly' }
    ]
  },

  // ---------- 參考文明6新增的節點 ----------
  mysticism: {
    name: '神秘主義', icon: '🔮', cost: 0, requires: ['religion'], era: 0,
    desc: '觀測日月星辰與四季循環，形成神祕的祭典；解鎖奇觀巨石陣。',
    unlocked: false,
    effects: [
      { type:'unlockWonder', target:'stonehenge' }
    ]
  },
  military_tradition: {
    name: '軍事傳統', icon: '🎖️', cost: 0, requires: ['civic_law','guilds'], era: 2,
    desc: '把戰陣經驗整理成操典，代代傳承；解鎖「常備軍」政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'wrestling_ring', mode:'addPool' },
      { type:'buildingBonus', target:['barracks'], output:'buildingScore', amount:1 }
    ]
  },
  mercantilism: {
    name: '重商主義', icon: '💹', cost: 0, requires: ['mercantile_trust','diplomacy'], era: 3,
    desc: '國家累積金銀、保護本國商業；解鎖「重商主義」政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'tavern', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['market'], output:'gold', amount:1 }
    ]
  },
  natural_history: {
    name: '自然史', icon: '🦴', cost: 0, requires: ['curation'], era: 4,
    desc: '採集化石與標本，有系統地記錄自然；解鎖「博物學考察」政策。',
    unlocked: false,
    effects: [
      { type:'buildingBonus', target:['museum'], output:'buildingScore', amount:1 }
    ]
  },
  suffrage: {
    name: '普選權', icon: '🗳️', cost: 0, requires: ['social_welfare','nationalism'], era: 5,
    desc: '每位公民都能投票，社會更加團結；解鎖奇觀自由女神像。',
    unlocked: false,
    effects: [
      { type:'unlockWonder', target:'statue_of_liberty' }
    ]
  },
  social_media: {
    name: '社群媒體', icon: '💬', cost: 0, requires: ['digital_culture'], era: 6,
    desc: '每個人都是創作者，文化在網路上即時擴散；解鎖「網路社群」政策。',
    unlocked: false,
    effects: [
      { type:'unlockBuilding', target:'esports_arena', mode:'upgradeOnly' },
      { type:'buildingBonus', target:['data_center'], output:'culturePoints', amount:2 }
    ]
  },
};

// 依前置節點深度整理物件順序；同層保留原有排列，方便維護與穩定排版。
function orderTreeNodesByPrerequisites(tree){
  const depths = new Map();
  const depthOf = id => {
    if(depths.has(id)) return depths.get(id);
    const node = tree[id];
    const depth = node?.requires?.length ? Math.max(...node.requires.map(depthOf)) + 1 : 0;
    depths.set(id, depth);
    return depth;
  };
  const ordered = Object.entries(tree)
    .map(([id, node], index) => ({ id, node, index, depth:depthOf(id) }))
    .sort((a, b) => a.depth - b.depth || a.index - b.index);
  for(const id of Object.keys(tree)) delete tree[id];
  for(const { id, node } of ordered) tree[id] = node;
}

orderTreeNodesByPrerequisites(TECH_TREE);
orderTreeNodesByPrerequisites(CULTURE_TREE);

// ===== 點數消耗動態生成（依節點深度）=====//
// 文化樹的節點比科技樹少，所以每個節點的消耗乘上這個係數，兩棵樹才會差不多「長」。
const CULTURE_COST_SCALE = 3.8;
const TECH_COST_SCALE = 1.5;
const TECH_REF_DEPTH = 15;      // 花費曲線以「15 層」為基準（最深的節點花費 = 原本第 15 層）
const CULTURE_REF_DEPTH = 14;   // 文化樹以「14 層」為基準    // 依 tools/sim.mjs 模擬調整：認真玩法約 130~150 回合點完

// 點數消耗計算函數：
function calculateLevelCost(level) {
  if (level === 0) return 0;
  
  // 前期便宜、後期越來越陡：第 1~10 層約為 4、7、11、16、22、29、37、46、56、67
  const baseCost = 4;   // 第 1 層的基礎消耗點數
  const stepCost = 3;   // 第 1→2 層增加的點數
  const accel = 1;      // 之後每一層「增加量」再多 +1（越往後越陡）
  
  return baseCost + (level - 1) * stepCost + accel * ((level - 1) * (level - 2)) / 2;
}

// 依節點深度計算整棵樹的消耗（已取消「每解鎖一個節點全部變便宜」的折扣）
// 文明加成用的樹節點花費倍率（civs.js 透過 setTreeCostMultiplier 設定；1 = 不變）
const TREE_COST_MULT = { tech: 1, culture: 1 };
export function setTreeCostMultiplier(kind, mult){ TREE_COST_MULT[kind] = Number(mult) > 0 ? Number(mult) : 1; }
export function updateDynamicTreeCosts(tree, unlockedIds = []) {
  const levels = {};
  
  // 遞迴計算每個節點的深度層級 (Level)
  const getLevel = (id) => {
    if (levels[id] !== undefined) return levels[id];
    const node = tree[id];
    if (!node || !node.requires || node.requires.length === 0) return (levels[id] = 0);
    return (levels[id] = Math.max(...node.requires.map(r => getLevel(r))) + 1);
  };
  
  // 樹拉長後層數變多：把深度換算回原本的層數範圍（科技 15 層、文化 14 層），花費曲線才不會因為層數變多而暴漲
  const maxLevel = Math.max(1, ...Object.keys(tree).map(getLevel));
  const depthScale = (tree === CULTURE_TREE ? CULTURE_REF_DEPTH : TECH_REF_DEPTH) / maxLevel;
  // 套用公式到每個節點（unlockedIds 參數保留給舊的呼叫方式，已不影響花費）
  for (const id in tree) {
    const lvl = getLevel(id) * depthScale;
    tree[id].cost = Math.round(calculateLevelCost(lvl) * (tree === CULTURE_TREE ? CULTURE_COST_SCALE * TREE_COST_MULT.culture : TECH_COST_SCALE * TREE_COST_MULT.tech));
  }
}

const initialTechs = Object.keys(TECH_TREE).filter(id => TECH_TREE[id].unlocked);
const initialCultures = Object.keys(CULTURE_TREE).filter(id => CULTURE_TREE[id].unlocked);

updateDynamicTreeCosts(TECH_TREE, initialTechs);
updateDynamicTreeCosts(CULTURE_TREE, initialCultures);

// 商店與事件的效果函式：effect(state, city)。城市層級的資源（存糧、人口上限…）要寫在 city 上，
// 帝國層級的資源（金幣、科技點…）寫在 state 上。
export const SHOP_ITEMS = [
  { id: 'blessing', name: '豐收祈福', emoji: '🍞', cost: 15, desc: '立即獲得 8 點存糧與 10 金幣。', effect: (state, city) => { city.storedFood += 8; state.gold += 10; } },
  { id: 'inspiration', name: '靈感湧現', emoji: '🔬', cost: 20, desc: '立即獲得 15 點科技點與 15 點文化點。', effect: (state) => { state.techPoints += 15; state.culturePoints += 15; } },
  { id: 'growth', name: '人口增長', emoji: '👤', cost: 25, desc: '永久增加 2 點人口上限。', effect: (state, city) => { city.bonusPopulation = (Number(city.bonusPopulation) || 0) + 2; } },
  { id: 'golden_age', name: '黃金盛世', emoji: '✨', cost: 30, desc: '立即獲得 30 金幣。', effect: (state) => { state.gold += 30; } }
];

// 任務庫暫時清空，等新任務設計好再加入。格式：{id, title, desc, target, reward, building}（building 可為建築 id 或 '__variety__'）
export const MISSION_POOL = [];

// 事件數值隨回合放大：每 20 回合 +25%（第 1 回合 ×1、第 100 回合 ×2、第 200 回合 ×3.25）。
// 想調整成長速度只改這個函式；effect 執行時會依當回合算出係數，彈窗的 desc 也用同一個係數產生。
export function eventScale(turn){
  return 1 + Math.floor(Math.max(0, (Number(turn) || 1) - 1) / 20) * 0.25;
}
const scaled = (n, k) => Math.max(1, Math.round(n * k));
function makeEvent(id, title, describe, apply){
  return {
    id, title, _k: 1,
    get desc(){ return describe(n => scaled(n, this._k)); },
    effect(s, city){ this._k = eventScale(s.turn); apply(s, city, n => scaled(n, this._k)); }
  };
}
const addProduction = (city, n) => { city.production = (Number(city.production) || 0) + n; };

export const EVENT_POOL = [
  makeEvent('harvest', '豐收祭', v => `今年風調雨順，民心歡欣！獲得 ${v(10)} 金幣與 ${v(5)} 點存糧。`, (s, city, v) => { s.gold += v(10); city.storedFood += v(5); }),
  makeEvent('drought', '大旱災', v => `氣候乾旱導致水源吃緊，存糧消耗 ${v(5)} 點。`, (s, city, v) => { city.storedFood = Math.max(0, city.storedFood - v(5)); }),
  makeEvent('boom', '貿易繁榮', v => `商隊帶來了遠方的特產與資金，獲得 ${v(15)} 金幣。`, (s, city, v) => { s.gold += v(15); }),
  makeEvent('storm', '暴風雨', v => `強風吹襲城市，修繕設施花費了 ${v(8)} 金幣。`, (s, city, v) => { s.gold = Math.max(0, s.gold - v(8)); }),
  makeEvent('scholars', '學者來訪', v => `遠方的學者帶來新知識，獲得 ${v(10)} 點科技點與 ${v(3)} 點文化點。`, (s, city, v) => { s.techPoints += v(10); s.culturePoints += v(3); }),
  makeEvent('folk_festival', '民俗慶典', v => `居民自發舉辦盛大慶典，獲得 ${v(10)} 點文化點。`, (s, city, v) => { s.culturePoints += v(10); }),
  makeEvent('pilgrims', '朝聖者', v => `虔誠的朝聖者途經此地，留下 ${v(8)} 點信仰點與 ${v(5)} 金幣的奉獻。`, (s, city, v) => { s.faith += v(8); s.gold += v(5); }),
  makeEvent('ore_vein', '發現礦脈', v => `勘探隊發現新礦脈，獲得 ${v(12)} 金幣，並為城市帶來 ${v(3)} 點生產力。`, (s, city, v) => { s.gold += v(12); addProduction(city, v(3)); }),
  makeEvent('artisans', '工匠湧入', v => `外地工匠前來謀生，為城市帶來 ${v(5)} 點生產力。`, (s, city, v) => { addProduction(city, v(5)); }),
  makeEvent('immigrants', '移民潮', v => `鄰近地區的居民遷入，獲得 ${v(8)} 點存糧與 ${v(5)} 金幣。`, (s, city, v) => { city.storedFood += v(8); s.gold += v(5); }),
  makeEvent('meteor_shower', '流星雨', v => `壯觀的流星雨激發了人們的想像，獲得 ${v(6)} 點科技點與 ${v(6)} 點文化點。`, (s, city, v) => { s.techPoints += v(6); s.culturePoints += v(6); }),
  makeEvent('locusts', '蝗災', v => `蝗蟲啃食了田地，存糧損失 ${v(8)} 點。`, (s, city, v) => { city.storedFood = Math.max(0, city.storedFood - v(8)); }),
  makeEvent('plague', '瘟疫', v => `疫病在城中蔓延，存糧消耗 ${v(6)} 點，並花費 ${v(5)} 金幣治療。`, (s, city, v) => { city.storedFood = Math.max(0, city.storedFood - v(6)); s.gold = Math.max(0, s.gold - v(5)); }),
  makeEvent('bandits', '盜匪劫掠', v => `盜匪襲擊商路，損失了 ${v(12)} 金幣。`, (s, city, v) => { s.gold = Math.max(0, s.gold - v(12)); })
];



// ============================================================================
//  政策卡與時代
// ============================================================================
//  政策卡由科技 / 文化樹解鎖（unlockedBy = 節點 id，兩棵樹都可以），放進槽位才會生效。
//  effects 沿用科技 / 文化樹的效果格式（buildingBonus / terrainCap …），另外多一種：
//    empireYield  { type, output, amount }   每回合直接增加（或減少）全國的某種資源（金幣 / 科技點 / 文化點 / 信仰點）
//  category：economy 經濟（金幣、糧食、信仰）/ production 生產（生產力）/ development 發展（科技、文化）
//  obsoletedBy：解鎖這個節點 id（科技或文化樹都可以）後失效，會自動從槽位移除、不能再放入；沒寫 = 不會失效
export const POLICY_CATEGORIES = {
  economy:     { name: '經濟', icon: '💰', color: '#f1c40f' },
  production:  { name: '生產', icon: '⚙️', color: '#e67e22' },
  development: { name: '發展', icon: '📚', color: '#3498db' }
};
// 槽位：三種屬性限定槽 + 一個萬能槽（accepts 省略 = 任何屬性都能放）
export const POLICY_SLOTS = [
  { id: 'economy',     name: '經濟槽', accepts: 'economy' },
  { id: 'production',  name: '生產槽', accepts: 'production' },
  { id: 'development', name: '發展槽', accepts: 'development' },
  { id: 'wild',        name: '萬能槽' }
];
// 沒有免費更換次數時，替換 / 拆下一張已放入的政策卡要花的金幣（每進入一個時代 +10）
export const POLICY_SWAP_COST = { base: 20, perEra: 10 };

// 時代：每個科技 / 文化節點都有 era 欄位（ERAS 的索引），樹狀圖依時代分段顯示。
//   進入下一個時代的條件：科技樹解鎖「目前時代」的節點達到 techAdvance 個，或文化樹達到 cultureAdvance 個（其中一棵達成即可）。
//   門檻約為該時代節點數的六成；最後一個時代不需要門檻。其他系統可以用 policy.js 的 currentEraIndex() 依時代調整內容
export const ERAS = [
  { id: 'ancient',      name: '遠古時代',     icon: '🪨', techAdvance: 6, cultureAdvance: 6 },   // 本時代節點：科技 10、文化 10
  { id: 'classical',    name: '古典時代',     icon: '🏛️', techAdvance: 5, cultureAdvance: 5 },   // 科技 9、文化 9
  { id: 'medieval',     name: '中世紀',       icon: '🏰', techAdvance: 5, cultureAdvance: 5 },   // 科技 9、文化 9
  { id: 'renaissance',  name: '文藝復興',     icon: '🎨', techAdvance: 4, cultureAdvance: 5 },   // 科技 6、文化 9
  { id: 'industrial',   name: '工業時代',     icon: '🏭', techAdvance: 7, cultureAdvance: 5 },   // 科技 11、文化 9
  { id: 'modern',       name: '現代',         icon: '🏙️', techAdvance: 4, cultureAdvance: 4 },   // 科技 6、文化 6
  { id: 'future',       name: '未來時代',     icon: '🚀' }                                       // 科技 6、文化 3
];

export const POLICY_CARDS = {
  // ---- 經濟（金幣、糧食、信仰）----
  agrarian_subsidy: {
    name: '農業補貼', icon: '🌾', category: 'economy', unlockedBy: 'settle', obsoletedBy: 'mechanization',
    desc: '由官府補助開墾，鼓勵農民耕作。',
    effects: [ { type:'buildingBonus', targetType:'糧食', output:'food', amount:1 } ]
  },
  market_tax: {
    name: '市集稅制', icon: '🪙', category: 'economy', unlockedBy: 'trading',
    desc: '在市集設立稅官，穩定地收取商業稅。',
    effects: [ { type:'buildingBonus', targetType:'金幣', output:'gold', amount:2 } ]
  },
  theocracy: {
    name: '神權統治', icon: '⛪', category: 'economy', unlockedBy: 'religion',
    desc: '神職人員參與治理，信仰深入日常生活。',
    effects: [
      { type:'buildingBonus', targetType:'信仰', output:'faithPoints', amount:1 },
      { type:'empireYield', output:'faithPoints', amount:2 }
    ]
  },
  welfare_state: {
    name: '福利國家', icon: '🏥', category: 'economy', unlockedBy: 'public_works',
    desc: '由國庫保障糧食供應，代價是更高的財政支出。',
    effects: [
      { type:'buildingBonus', targetType:'糧食', output:'food', amount:2 },
      { type:'empireYield', output:'gold', amount:-5 }
    ]
  },
  // ---- 生產（生產力）----
  corvee: {
    name: '徭役制度', icon: '🪓', category: 'production', unlockedBy: 'artisan_crafts', obsoletedBy: 'steam_power',
    desc: '徵召百姓輪流服勞役，投入公共工程。',
    effects: [ { type:'buildingBonus', targetType:'生產', output:'production', amount:1 } ]
  },
  guild_charter: {
    name: '行會特許', icon: '⚒️', category: 'production', unlockedBy: 'guilds',
    desc: '授予工匠行會特許狀，讓城市中心的工坊全力運轉。',
    effects: [ { type:'buildingBonus', target:'town_center', output:'production', amount:1 } ]
  },
  industrialization: {
    name: '工業化', icon: '🏭', category: 'production', unlockedBy: 'urban_culture',
    desc: '全力推動工廠與機械化，但城市的文化生活被擠壓。',
    effects: [
      { type:'buildingBonus', targetType:'生產', output:'production', amount:3 },
      { type:'buildingBonus', targetType:'文化', output:'culturePoints', amount:-1 }
    ]
  },
  // ---- 發展（科技、文化）----
  oral_tradition: {
    name: '口述傳統', icon: '🗣️', category: 'development', unlockedBy: 'folklore', obsoletedBy: 'education',
    desc: '長老把故事與知識一代代口耳相傳。',
    effects: [
      { type:'empireYield', output:'culturePoints', amount:2 },
      { type:'empireYield', output:'techPoints', amount:1 }
    ]
  },
  academic_freedom: {
    name: '學術自由', icon: '🎓', category: 'development', unlockedBy: 'scholarship',
    desc: '學者可以自由研究與辯論，研究機構蓬勃發展。',
    effects: [ { type:'buildingBonus', targetType:'科技', output:'techPoints', amount:2 } ]
  },
  enlightened_spirit: {
    name: '啟蒙精神', icon: '💡', category: 'development', unlockedBy: 'enlightenment',
    desc: '理性與藝術並重，文化設施成為城市的驕傲。',
    effects: [ { type:'buildingBonus', targetType:'文化', output:'culturePoints', amount:2 } ]
  },

  // ---- 由科技樹解鎖（原本是科技節點上的建築加成，改成要放進槽位才生效，數值調高）----
  currency_reform: {
    name: '貨幣改革', icon: '🪙', category: 'economy', unlockedBy: 'civic_commerce',
    desc: '統一幣制，讓商業與金融機構的收入更穩定。',
    effects: [ { type:'buildingBonus', target:['market','mint','bank'], output:'gold', amount:2 } ]
  },
  central_bank: {
    name: '中央銀行', icon: '🏦', category: 'economy', unlockedBy: 'banking',
    desc: '由中央銀行調控貨幣，金融機構獲利大增。',
    effects: [ { type:'buildingBonus', target:['bank','mint','stock_exchange'], output:'gold', amount:3 } ]
  },
  crop_rotation_policy: {
    name: '輪耕制', icon: '🌱', category: 'economy', unlockedBy: 'crop_rotation',
    desc: '規劃田地輪流休耕，讓土地保持肥沃。',
    effects: [ { type:'buildingBonus', target:['farm','pasture','greenhouse','orchard'], output:'food', amount:2 } ]
  },
  cold_chain: {
    name: '冷鏈物流', icon: '🧊', category: 'economy', unlockedBy: 'refrigeration',
    desc: '冷藏運輸讓糧食能長期保存、送往各地。',
    effects: [ { type:'buildingBonus', target:['warehouse','cold_storage','greenhouse'], output:'food', amount:2 } ]
  },
  assembly_line: {
    name: '機械化產線', icon: '⚙️', category: 'production', unlockedBy: 'mechanization',
    desc: '以機器取代人力，礦場與工廠全速運轉。',
    effects: [ { type:'buildingBonus', target:['factory','mine','iron_mine'], output:'production', amount:2 } ]
  },
  rail_logistics: {
    name: '鐵路運輸', icon: '🚂', category: 'production', unlockedBy: 'railway',
    desc: '鐵路把原料快速送進工廠與港口。',
    effects: [ { type:'buildingBonus', target:['factory','railway_station','port'], output:'production', amount:2 } ]
  },
  public_schools: {
    name: '公立學堂', icon: '📖', category: 'development', unlockedBy: 'education',
    desc: '由城市出資興辦學堂，讓更多孩子讀書識字。',
    effects: [ { type:'buildingBonus', target:['library','academy','school'], output:'techPoints', amount:2 } ]
  },
  public_broadcasting: {
    name: '公共廣播', icon: '📻', category: 'development', unlockedBy: 'mass_media',
    desc: '廣播節目把戲劇與音樂送進每個家庭。',
    effects: [ { type:'buildingBonus', target:['theater','museum','inn','radio_station'], output:'culturePoints', amount:2 } ]
  },
  information_age: {
    name: '資訊社會', icon: '💻', category: 'development', unlockedBy: 'digital_culture',
    desc: '電腦與網路讓知識的累積速度倍增。',
    effects: [ { type:'buildingBonus', target:['library','university','printing_press','data_center'], output:'techPoints', amount:3 } ]
  },
  // ---- 擴充：第二批科技／文化節點解鎖的政策卡 ----
  census: {
    name: '人口普查', icon: '📋', category: 'development', unlockedBy: 'mathematics', obsoletedBy: 'economics',
    desc: '清查戶口與土地，讓官府知道該把資源投到哪裡。',
    effects: [
      { type:'empireYield', output:'techPoints', amount:3 }
    ]
  },
  exploration_charter: {
    name: '探險特許狀', icon: '🧭', category: 'economy', unlockedBy: 'cartography', obsoletedBy: 'globalization',
    desc: '王室資助遠航，沿海據點帶回香料與黃金。',
    effects: [
      { type:'empireYield', output:'gold', amount:6 },
      { type:'buildingBonus', target:['dock','lighthouse','harbor','port'], output:'gold', amount:2 }
    ]
  },
  pilgrim_tithes: {
    name: '朝聖獻金', icon: '🙏', category: 'economy', unlockedBy: 'pilgrimage', obsoletedBy: 'enlightenment',
    desc: '朝聖者在路上留下奉獻與旅費。',
    effects: [
      { type:'buildingBonus', targetType:'信仰', output:'faithPoints', amount:1 },
      { type:'empireYield', output:'gold', amount:3 }
    ]
  },
  caravan_tolls: {
    name: '關卡稅', icon: '🚧', category: 'economy', unlockedBy: 'hospitality', obsoletedBy: 'railway',
    desc: '在商道關卡向往來商隊收取通行費。',
    effects: [
      { type:'empireYield', output:'gold', amount:5 }
    ]
  },
  feudal_levy: {
    name: '封建徵召', icon: '⚔️', category: 'production', unlockedBy: 'chivalry', obsoletedBy: 'nationalism',
    desc: '領主徵召子民修築城池，但壓縮了文化生活。',
    effects: [
      { type:'buildingBonus', target:'town_center', output:'production', amount:2 },
      { type:'empireYield', output:'culturePoints', amount:-1 }
    ]
  },
  steam_age: {
    name: '蒸汽時代', icon: '♨️', category: 'production', unlockedBy: 'steam_power',
    desc: '煙囪林立，蒸汽機日夜運轉。',
    effects: [
      { type:'buildingBonus', targetType:'生產', output:'production', amount:2 }
    ]
  },
  free_market: {
    name: '自由市場', icon: '📈', category: 'economy', unlockedBy: 'globalization',
    desc: '放手讓市場決定價格，商業蓬勃但傳統信仰式微。',
    effects: [
      { type:'buildingBonus', targetType:'金幣', output:'gold', amount:3 },
      { type:'empireYield', output:'faithPoints', amount:-2 }
    ]
  },
  humanist_salons: {
    name: '人文沙龍', icon: '🖋️', category: 'development', unlockedBy: 'humanism',
    desc: '學者與藝術家在沙龍中交流思想。',
    effects: [
      { type:'buildingBonus', targetType:'文化', output:'culturePoints', amount:2 }
    ]
  },
  national_identity: {
    name: '民族認同', icon: '🚩', category: 'development', unlockedBy: 'nationalism',
    desc: '國旗、國歌與共同的歷史記憶。',
    effects: [
      { type:'empireYield', output:'culturePoints', amount:5 },
      { type:'empireYield', output:'techPoints', amount:2 }
    ]
  },
  social_security: {
    name: '社會保障', icon: '🏥', category: 'economy', unlockedBy: 'social_welfare',
    desc: '由國家保障每個人的基本生活，代價是財政支出。',
    effects: [
      { type:'buildingBonus', targetType:'糧食', output:'food', amount:2 },
      { type:'empireYield', output:'culturePoints', amount:2 },
      { type:'empireYield', output:'gold', amount:-4 }
    ]
  },
  green_revolution: {
    name: '綠色革命', icon: '🌾', category: 'economy', unlockedBy: 'genetics',
    desc: '改良品種與化肥讓農田產量倍增。',
    effects: [
      { type:'buildingBonus', targetType:'糧食', output:'food', amount:3 }
    ]
  },
  automation: {
    name: '全面自動化', icon: '🤖', category: 'production', unlockedBy: 'robotics',
    desc: '機器人接手生產線，工廠全天候運轉。',
    effects: [
      { type:'buildingBonus', targetType:'生產', output:'production', amount:3 },
      { type:'buildingBonus', targetType:'科技', output:'techPoints', amount:1 }
    ]
  },
  green_policy: {
    name: '綠色政策', icon: '♻️', category: 'economy', unlockedBy: 'environmentalism',
    desc: '限制污染、保護自然，工業產出略降。',
    effects: [
      { type:'buildingBonus', targetType:'糧食', output:'food', amount:2 },
      { type:'buildingBonus', targetType:'特殊', output:'culturePoints', amount:2 },
      { type:'buildingBonus', targetType:'生產', output:'production', amount:-1 }
    ]
  },
  smart_city: {
    name: '智慧城市', icon: '🏙️', category: 'development', unlockedBy: 'nanotech',
    desc: '感測器與奈米材料讓整座城市像一台電腦。',
    effects: [
      { type:'buildingBonus', targetType:'科技', output:'techPoints', amount:3 },
      { type:'empireYield', output:'culturePoints', amount:4 }
    ]
  },
  soft_power: {
    name: '軟實力', icon: '🎤', category: 'development', unlockedBy: 'pop_culture',
    desc: '流行文化席捲世界，比軍隊更有影響力。',
    effects: [
      { type:'empireYield', output:'culturePoints', amount:8 },
      { type:'buildingBonus', targetType:'金幣', output:'gold', amount:1 }
    ]
  },
  // ---- 參考文明6新增的節點解鎖的政策卡 ----
  master_builders: {
    name: '公共營建', icon: '🪜', category: 'production', unlockedBy: 'construction',
    desc: '由官府統籌石料與工匠，大型工程進度飛快。',
    effects: [ { type:'buildingBonus', target:['quarry','stoneworks','workshop'], output:'production', amount:2 } ]
  },
  standing_army: {
    name: '常備軍', icon: '🎖️', category: 'production', unlockedBy: 'military_tradition',
    desc: '職業軍人長期駐守，軍事設施全力運作，但軍餉開銷不小。',
    effects: [
      { type:'buildingBonus', target:['barracks','watchtower','smithy'], output:'production', amount:2 },
      { type:'empireYield', output:'gold', amount:-3 }
    ]
  },
  art_patronage: {
    name: '藝術贊助制度', icon: '🖼️', category: 'development', unlockedBy: 'patronage',
    desc: '富商與貴族供養藝術家，畫室與劇院佳作不斷，代價是每回合的贊助金。',
    effects: [
      { type:'buildingBonus', target:['art_studio','sculpture_garden','theater'], output:'culturePoints', amount:2 },
      { type:'empireYield', output:'gold', amount:-4 }
    ]
  },
  mercantilism_policy: {
    name: '重商主義', icon: '💹', category: 'economy', unlockedBy: 'mercantilism',
    desc: '保護本國商人、鼓勵出口，市集與港口的收入大增。',
    effects: [ { type:'buildingBonus', target:['market','port','harbor','trading_company'], output:'gold', amount:3 } ]
  },
  royal_society: {
    name: '皇家學會', icon: '🧠', category: 'development', unlockedBy: 'scientific_theory',
    desc: '學者定期聚會發表研究，大學與天文台的成果更加豐碩。',
    effects: [ { type:'buildingBonus', target:['university','observatory','academy'], output:'techPoints', amount:2 } ]
  },
  steel_industry: {
    name: '鋼鐵工業', icon: '🔩', category: 'production', unlockedBy: 'steel',
    desc: '高爐與軋鋼廠日夜不停，重工業全速前進。',
    effects: [ { type:'buildingBonus', target:['foundry','factory','iron_mine'], output:'production', amount:3 } ]
  },
  naturalist_expeditions: {
    name: '博物學考察', icon: '🦴', category: 'development', unlockedBy: 'natural_history',
    desc: '探險隊帶回化石與珍奇標本，博物館與植物園吸引大批參觀者。',
    effects: [ { type:'buildingBonus', target:['museum','botanical_garden','nature_reserve'], output:'culturePoints', amount:2 } ]
  },
  global_network: {
    name: '全球通訊網', icon: '📡', category: 'development', unlockedBy: 'telecommunications',
    desc: '即時通訊讓研究團隊跨越國界合作。',
    effects: [ { type:'empireYield', output:'techPoints', amount:6 } ]
  },
  online_communities: {
    name: '網路社群', icon: '💬', category: 'development', unlockedBy: 'social_media',
    desc: '迷因與創作在網路上瘋傳，文化影響力無遠弗屆。',
    effects: [ { type:'empireYield', output:'culturePoints', amount:8 } ]
  },
};
