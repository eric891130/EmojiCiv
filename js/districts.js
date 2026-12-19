// 建築區：幾座建築「彼此相鄰串在一起」並湊齊指定組合，就成立一個建築區，整區一起拿到加成。
// 規則：
//   - 相鄰 = 周圍 8 格；同一區的建築必須屬於同一座城市
//   - 一座建築只能屬於一個區（先判定高級區，再判定基本區）
//   - 條件可以指定建築（ids）或只看分類（types）
//   - 成立後，串在一起、符合條件的建築全都算進這個區（區越大，吃到加成的建築越多）
// 每次 calculate → computeCellStats 時重新判定，結果放在 state.districts（存檔時一起存，但讀檔後會重算）。
import { state } from './state.js';
import { CARDS, SIZE } from './config.js';

// slots：[{ ids:[...] } 或 { types:[...] }, 需要幾座]
// bonus.pct：區內建築自己的產出 +X%
// bonus.stability：所在城市穩定度 +N
// gpType：這個區每回合累積哪種偉人點數（= 區內建築等級總和 + gpFlat）。偉人點數只會從建築區來。
// bonus.unitHp：所在城市新訓練的軍事單位生命上限 +N
export const DISTRICTS = {
  // ---- 高級區：指定建築 ----
  heavy_industry: {
    name: '重工業帶', emoji: '🏭', color: '#f97316', tier: 'advanced',
    slots: [[{ ids: ['mine', 'iron_mine', 'quarry'] }, 1], [{ ids: ['smithy', 'foundry', 'stoneworks'] }, 1], [{ ids: ['factory', 'automated_factory', 'chemical_plant'] }, 1]],
    gpType: 'engineer', gpFlat: 2,
    bonus: { pct: { production: 0.35 } }
  },
  financial: {
    name: '金融區', emoji: '🏦', color: '#eab308', tier: 'advanced',
    slots: [[{ ids: ['bank', 'stock_exchange'] }, 1], [{ ids: ['market', 'business_center', 'trading_company'] }, 1], [{ ids: ['mint', 'guild_hall'] }, 1]],
    gpType: 'merchant', gpFlat: 2,
    bonus: { pct: { gold: 0.35 } }
  },
  science_park: {
    name: '科學園區', emoji: '🔬', color: '#38bdf8', tier: 'advanced',
    slots: [[{ ids: ['university', 'electronics_lab', 'data_center'] }, 1], [{ ids: ['library', 'academy', 'school'] }, 1], [{ ids: ['observatory'] }, 1]],
    gpType: 'scientist', gpFlat: 2,
    bonus: { pct: { techPoints: 0.35 } }
  },
  harbor_district: {
    name: '港灣區', emoji: '⚓', color: '#06b6d4', tier: 'advanced',
    slots: [[{ ids: ['dock', 'port'] }, 1], [{ ids: ['shipyard', 'lighthouse'] }, 1], [{ ids: ['fish_market', 'harbor'] }, 1]],
    gpType: 'merchant', gpFlat: 1,
    bonus: { pct: { food: 0.25, gold: 0.25 } }
  },
  transit_hub: {
    name: '交通樞紐', emoji: '🚉', color: '#a78bfa', tier: 'advanced',
    slots: [[{ ids: ['caravanserai', 'railway_station', 'airport'] }, 1], [{ ids: ['market', 'business_center', 'inn', 'trading_company'] }, 1]],
    gpType: 'engineer', gpFlat: 1,
    bonus: { pct: { gold: 0.25, production: 0.15 } }
  },
  arts_quarter: {
    name: '藝文特區', emoji: '🖼️', color: '#f472b6', tier: 'advanced',
    slots: [[{ ids: ['park', 'sculpture_garden', 'nature_reserve'] }, 1], [{ ids: ['museum', 'theater', 'opera_house', 'art_studio'] }, 2]],
    gpType: 'artist', gpFlat: 2,
    bonus: { pct: { culturePoints: 0.3 } }
  },
  encampment: {
    name: '軍營區', emoji: '⚔️', color: '#ef4444', tier: 'advanced',
    slots: [[{ ids: ['barracks'] }, 1], [{ ids: ['watchtower'] }, 1]],
    gpType: 'general', gpFlat: 2,
    bonus: { stability: 1, unitHp: 2 }
  },
  // ---- 基本區：只看分類 ----
  farmland: {
    name: '農業區', emoji: '🌾', color: '#84cc16', tier: 'basic',
    slots: [[{ types: ['糧食'] }, 3]],
    bonus: { pct: { food: 0.2 } }
  },
  industrial: {
    name: '工業區', emoji: '⚒️', color: '#fb923c', tier: 'basic',
    slots: [[{ types: ['生產'] }, 3]],
    gpType: 'engineer',
    bonus: { pct: { production: 0.2 } }
  },
  commercial: {
    name: '商業區', emoji: '💰', color: '#facc15', tier: 'basic',
    slots: [[{ types: ['金幣'] }, 3]],
    gpType: 'merchant',
    bonus: { pct: { gold: 0.2 } }
  },
  campus: {
    name: '學院區', emoji: '🎓', color: '#60a5fa', tier: 'basic',
    slots: [[{ types: ['科技'] }, 3]],
    gpType: 'scientist',
    bonus: { pct: { techPoints: 0.2 } }
  },
  theater_square: {
    name: '劇場區', emoji: '🎭', color: '#e879f9', tier: 'basic',
    slots: [[{ types: ['文化'] }, 3]],
    gpType: 'artist',
    bonus: { pct: { culturePoints: 0.2 } }
  },
  holy_site: {
    name: '聖地', emoji: '🛐', color: '#fde68a', tier: 'basic',
    slots: [[{ types: ['信仰'] }, 2]],
    gpType: 'prophet',
    bonus: { pct: { faithPoints: 0.2 }, stability: 1 }
  },
  entertainment_district: {
    name: '娛樂區', emoji: '🎪', color: '#fb7185', tier: 'basic',
    slots: [[{ types: ['娛樂'] }, 2], [{ types: ['居住'] }, 1]],
    gpType: 'artist',
    bonus: { stability: 2 }
  },
  residential: {
    name: '住宅區', emoji: '🏘️', color: '#94a3b8', tier: 'basic',
    slots: [[{ types: ['居住'] }, 3]],
    bonus: { pct: { food: 0.1 }, stability: 1 }
  }
};
export const DISTRICT_IDS = Object.keys(DISTRICTS);

const PCT_NAMES = { food: '糧食', production: '生產', gold: '金幣', techPoints: '科技', culturePoints: '文化', faithPoints: '信仰' };
const GP_NAMES = { scientist: '大科學家', artist: '大藝術家', engineer: '大工程師', merchant: '大商人', general: '大將軍', prophet: '大聖人' };

const slotMatches = (slot, buildingId) => {
  const def = CARDS[buildingId];
  if(!def) return false;
  if(slot.ids) return slot.ids.includes(buildingId);
  return !!slot.types?.includes(def.type);
};
// 奇觀、城鎮中心不算進建築區
const eligible = c => c.building && CARDS[c.building] && CARDS[c.building].rarity !== 'wonder' && c.building !== 'town_center'
  && c.cityId !== null && c.cityId !== undefined;

// 一群建築是否湊齊某個區的條件（指定建築的格位先分配，再分配分類格位）
function satisfies(def, cells){
  const order = def.slots.map((s, i) => i).sort((a, b) => (def.slots[a][0].ids ? 0 : 1) - (def.slots[b][0].ids ? 0 : 1));
  const need = def.slots.map(([, n]) => n);
  const used = new Set();
  for(const i of order){
    const [slot] = def.slots[i];
    for(const c of cells){
      if(need[i] <= 0) break;
      if(used.has(c) || !slotMatches(slot, c.building)) continue;
      used.add(c); need[i]--;
    }
  }
  return need.every(n => n <= 0);
}

let cellDistrict = new Map();   // 格子索引 → 建築區（給畫面用）

// 重新判定所有建築區
export function computeDistricts(board = state.board){
  const occupied = new Set((state.enemies?.units || []).map(u => `${u.x},${u.y}`));
  const taken = new Set();
  const list = [];
  cellDistrict = new Map();
  const idx = c => c.y * SIZE + c.x;
  for(const id of DISTRICT_IDS){
    const def = DISTRICTS[id];
    const candidate = c => eligible(c) && !taken.has(idx(c)) && !occupied.has(`${c.x},${c.y}`)
      && def.slots.some(([slot]) => slotMatches(slot, c.building));
    const seen = new Set();
    for(const start of board){
      if(seen.has(idx(start)) || !candidate(start)) continue;
      // 找出和 start 串在一起、同一城市、符合條件的所有建築
      const group = [], queue = [start];
      seen.add(idx(start));
      while(queue.length){
        const c = queue.pop();
        group.push(c);
        for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++){
          if(!dx && !dy) continue;
          const x = c.x + dx, y = c.y + dy;
          if(x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
          const n = board[y * SIZE + x];
          if(!n || seen.has(idx(n)) || n.cityId !== start.cityId || !candidate(n)) continue;
          seen.add(idx(n)); queue.push(n);
        }
      }
      if(!satisfies(def, group)) continue;
      const district = { type: id, cityId: start.cityId, cells: group.map(idx), levels: group.reduce((s, c) => s + (c.level || 1), 0) };
      list.push(district);
      for(const c of group){ taken.add(idx(c)); cellDistrict.set(idx(c), district); }
    }
  }
  state.districts = list;
  return list;
}

// computeCellStats 最後呼叫：判定建築區並加上產出百分比
export function applyDistrictBonuses(board){
  for(const d of computeDistricts(board)){
    const pct = DISTRICTS[d.type].bonus.pct;
    if(!pct) continue;
    for(const i of d.cells){
      const c = board[i];
      for(const [output, p] of Object.entries(pct)){
        const v = Number(c.stats?.[output]) || 0;
        if(v > 0) c.stats[output] = v + Math.max(1, Math.round(v * p));   // 取整數，每座至少 +1
      }
    }
  }
}

export const districtAt = c => c ? cellDistrict.get(c.y * SIZE + c.x) || null : null;
export const districtsOfCity = cityId => (state.districts || []).filter(d => d.cityId === cityId);

// 某城市所有建築區的穩定度加成
export function districtStability(cityId){
  return districtsOfCity(cityId).reduce((s, d) => s + (DISTRICTS[d.type].bonus.stability || 0), 0);
}
// 某城市新訓練單位的生命加成
export function districtUnitHp(cityId){
  return Math.max(0, ...districtsOfCity(cityId).map(d => DISTRICTS[d.type].bonus.unitHp || 0));
}
// 單一建築區每回合給的偉人點數：區內建築等級總和 + 高級區額外點數
export const districtGpPoints = d => (Number(d.levels) || 0) + (DISTRICTS[d.type].gpFlat || 0);
// 全國建築區每回合的偉人點數
export function districtGreatPeoplePoints(){
  const out = {};
  for(const d of state.districts || []){
    const def = DISTRICTS[d.type];
    if(def.gpType) out[def.gpType] = (out[def.gpType] || 0) + districtGpPoints(d);
  }
  return out;
}

// ---- 說明文字 ----
export function districtBonusText(id){
  const b = DISTRICTS[id].bonus, parts = [];
  for(const [o, p] of Object.entries(b.pct || {})) parts.push(`區內${PCT_NAMES[o] || o} +${Math.round(p * 100)}%`);
  if(b.stability) parts.push(`城市穩定度 +${b.stability}`);
  if(b.unitHp) parts.push(`新單位生命 +${b.unitHp}`);
  const def = DISTRICTS[id];
  if(def.gpType) parts.push(`${GP_NAMES[def.gpType]}點數 +區內建築等級總和${def.gpFlat ? ` +${def.gpFlat}` : ''}/回合`);
  return parts.join('、');
}
export function districtNeedText(id){
  return DISTRICTS[id].slots.map(([slot, n]) => {
    const what = slot.ids ? slot.ids.map(b => CARDS[b]?.name || b).join('／') : `任意${slot.types.join('／')}建築`;
    return `${what}${n > 1 ? ` ×${n}` : ''}`;
  }).join(' ＋ ');
}
