// ============================================================================
//  文明（開局選擇）
// ============================================================================
//  每個文明有三樣東西：
//    effects     全局效果，格式和科技 / 文化樹的效果相同（buildingBonus、empireYield、unlockUnit…），
//                會併入 activeTreeEffects()，所以計算、說明文字都自動支援
//    modifiers   其他數值修正：
//                  wonderProduction  奇觀所需生產力倍率（0.85 = −15%）
//                  techCost          科技節點花費倍率（0.9 = −10%）
//                  unitMovement      所有單位移動力加值
//                  tradeIncome       商人 / 商隊貿易收入倍率
//                  startGold         開局額外金幣
//    cards/units 專屬建築 / 單位：直接覆蓋原本建築（或單位）的欄位，所以升級、改造、科技加成都照舊適用。
//                addEffects 會接在原本 effects 後面；effects 則整個取代。
//  套用方式：applyCivilization(id) 會先把 CARDS / UNIT_TYPES 還原成原始資料，再套上該文明的修改。
//  一定要在「地圖生成之後」呼叫，地圖生成只看原始資料（例如梯田可蓋在高山，不能影響開局農田位置）。
// ============================================================================
import { state } from './state.js';
import { CARDS, TECH_TREE, CULTURE_TREE, updateDynamicTreeCosts, setTreeCostMultiplier } from './config.js';
import { UNIT_TYPES } from './units.js';

export const CIVILIZATIONS = {
  nile: {
    name: '尼羅王國', emoji: '🏺', theme: '埃及風',
    bonus: '奇觀所需生產力 −15%',
    modifiers: { wonderProduction: 0.85 },
    cards: {
      warehouse: { name: '尼羅糧倉', emoji: '🏺', effects: [
        { type: 'points', output: 'maxFood', amount: 25 },
        { type: 'points', output: 'food', amount: 2 }
      ] }
    },
    unique: '🏺 尼羅糧倉（取代糧倉）：存糧上限 +25（原 +15）、糧食 +2（原 +1）'
  },
  steppe: {
    name: '草原汗國', emoji: '🐎', theme: '蒙古風',
    bonus: '所有單位移動力 +1；牧場 +1 生產力',
    modifiers: { unitMovement: 1 },
    effects: [{ type: 'buildingBonus', target: 'pasture', output: 'production', amount: 1 }],
    units: { scout: { name: '騎射斥候', emoji: '🏇', movement: 6 } },
    unique: '🏇 騎射斥候（取代斥候）：移動力 7（原 5），開局的斥候就是它'
  },
  aegean: {
    name: '愛琴城邦', emoji: '🏛️', theme: '希臘風',
    bonus: '每回合 +2 文化點',
    effects: [{ type: 'empireYield', output: 'culturePoints', amount: 2 }],
    cards: {
      art_studio: { name: '哲學學苑', emoji: '🏛️', addEffects: [{ type: 'points', output: 'techPoints', amount: 1 }] }
    },
    unique: '🏛️ 哲學學苑（取代畫室）：額外 +1 科技點'
  },
  eastern: {
    name: '東方王朝', emoji: '🐉', theme: '中國風',
    bonus: '科技節點花費 −10%',
    modifiers: { techCost: 0.9 },
    cards: {
      library: { name: '書院', emoji: '📜', addEffects: [{ type: 'points', output: 'culturePoints', amount: 1 }] }
    },
    unique: '📜 書院（取代圖書館）：額外 +1 文化點'
  },
  maritime: {
    name: '海洋商盟', emoji: '⚓', theme: '腓尼基／威尼斯風',
    bonus: '開局 +30 金幣；商人一開始就能生產；貿易收入 +25%',
    modifiers: { startGold: 30, tradeIncome: 1.25 },
    effects: [{ type: 'unlockUnit', target: 'merchant' }],
    cards: {
      dock: { name: '貿易碼頭', emoji: '🛶', addEffects: [{ type: 'points', output: 'gold', amount: 4 }] }
    },
    unique: '🛶 貿易碼頭（取代碼頭）：額外 +4 金幣'
  },
  andes: {
    name: '山岳帝國', emoji: '⛰️', theme: '印加風',
    bonus: '礦場、採石場 +1 生產力',
    effects: [{ type: 'buildingBonus', target: ['mine', 'quarry'], output: 'production', amount: 1 }],
    cards: {
      farm: { name: '梯田', emoji: '🌄', landforms: ['plain', 'hill', 'mountain'],
        addEffects: [{ type: 'adjacentLandform', landform: 'mountain', output: 'food', amount: 1, cap: 2 }] }
    },
    unique: '🌄 梯田（取代農田）：也能蓋在高山上；每格相鄰高山 +1 糧食（最多 2 格）'
  }
};
export const CIV_IDS = Object.keys(CIVILIZATIONS);

// 原始資料快照：第一次套用時才建立（避免和 units.js 互相引用時讀到尚未初始化的資料）
let baseCards = null, baseUnits = null;
const clone = value => JSON.parse(JSON.stringify(value));
function snapshot(){
  if(baseCards) return;
  baseCards = {}; baseUnits = {};
  for(const id in CARDS) baseCards[id] = clone(CARDS[id]);
  for(const id in UNIT_TYPES) baseUnits[id] = clone(UNIT_TYPES[id]);
}
function restore(target, base){
  for(const id in base){
    const obj = target[id];
    for(const key of Object.keys(obj)) if(!(key in base[id])) delete obj[key];
    Object.assign(obj, clone(base[id]));
  }
}

let appliedCivId = null;
export function currentCiv(){ return CIVILIZATIONS[state?.civ] || null; }
export function civById(id){ return CIVILIZATIONS[id] || null; }
export function civModifier(key, fallback){
  const value = currentCiv()?.modifiers?.[key];
  return value === undefined ? fallback : value;
}
// 文明的全局效果（併入 activeTreeEffects）
export function civEffects(){ return currentCiv()?.effects || []; }

// 把文明的修改套用到 CARDS / UNIT_TYPES；id 為 null 代表「無文明」（還原原始資料）
export function applyCivilization(id){
  snapshot();
  restore(CARDS, baseCards);
  restore(UNIT_TYPES, baseUnits);
  const civ = CIVILIZATIONS[id] || null;
  appliedCivId = civ ? id : null;
  setTreeCostMultiplier('tech', civ?.modifiers?.techCost ?? 1);
  if(civ){
    for(const [cardId, patch] of Object.entries(civ.cards || {})){
      const card = CARDS[cardId];
      if(!card) continue;
      const { addEffects, ...fields } = patch;
      Object.assign(card, clone(fields));
      if(addEffects) card.effects = [...(card.effects || []), ...clone(addEffects)];
      card.civUnique = `${civ.emoji} ${civ.name}專屬（取代${baseCards[cardId].emoji} ${baseCards[cardId].name}）`;
    }
    for(const [unitId, patch] of Object.entries(civ.units || {})){
      if(!UNIT_TYPES[unitId]) continue;
      Object.assign(UNIT_TYPES[unitId], clone(patch));
      UNIT_TYPES[unitId].civUnique = `${civ.emoji} ${civ.name}專屬（取代${baseUnits[unitId].emoji} ${baseUnits[unitId].name}）`;
    }
    const move = civ.modifiers?.unitMovement || 0;
    if(move) for(const unitId in UNIT_TYPES) UNIT_TYPES[unitId].movement += move;
    const trade = civ.modifiers?.tradeIncome;
    if(trade) for(const unitId in UNIT_TYPES) if(UNIT_TYPES[unitId].trade) UNIT_TYPES[unitId].trade.mult = trade;
    const wonder = civ.modifiers?.wonderProduction;
    if(wonder) for(const cardId in CARDS){
      const card = CARDS[cardId];
      if(card.rarity !== 'wonder') continue;
      const base = Number(card.productionCost ?? (Number(card.cost?.gold) || 0) / 4) || 1;
      card.productionCost = Math.max(1, Math.ceil(base * wonder));
    }
  }
  // 科技花費倍率改變後重算節點成本（開局時 main.js 也會再算一次，重複計算不影響結果）
  updateDynamicTreeCosts(TECH_TREE, Object.keys(TECH_TREE).filter(k => TECH_TREE[k].unlocked));
  updateDynamicTreeCosts(CULTURE_TREE, Object.keys(CULTURE_TREE).filter(k => CULTURE_TREE[k].unlocked));
}
export function appliedCivilization(){ return appliedCivId; }

// 文明說明（選擇視窗、資訊面板共用）
export function civSummary(id){
  const civ = CIVILIZATIONS[id];
  if(!civ) return '沒有文明加成。';
  return `${civ.bonus}\n${civ.unique}`;
}
