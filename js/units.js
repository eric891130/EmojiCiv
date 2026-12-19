// 可生產單位與移動規則。單位資料存於 state.units；城市只保存自己的單位生產佇列。
import { state } from './state.js';
import { CARDS, TECH_TREE, CULTURE_TREE, RESOURCES } from './config.js';
import { isResourceRevealed } from './resources.js';
import { cityOfCell } from './cities.js';
import { unitsCanCrossWater, activeTreeEffects } from './effects.js';
import { revealAround, UNIT_VISION } from './fog.js';
import { transportNetwork, transportOf, isWaterCell } from './roads.js';

export const UNIT_TYPES = {
  settler: {
    id: 'settler', name: '開拓者', emoji: '🧭', color: '#f59e0b',
    productionCost: 5, movement: 3,
    desc: '帶領居民前往新天地的先鋒。',
    details: ['抵達城鎮中心範圍外、可放置城鎮中心的空地後，可在單位資訊面板建立新城市（開拓者在建城時消耗）。']
  },
  // 斥候：開局就有，也能生產；移動快、視野大，專門拿來探索戰爭迷霧
  scout: {
    id: 'scout', name: '斥候', emoji: '🔭', color: '#a3e635',
    productionCost: 3, movement: 5,
    lightFoot: true,   // 山地、丘陵與森林的移動消耗最多 2
    desc: '輕裝快速的探路者，開局就擁有一名；視野半徑 3 格，走過的地方會永久揭開地圖。',
    details: ['🔭 視野半徑 3 格（其他單位只有 1 格）。移動時沿途經過的格子都會被探索。',
      '🥾 山地、丘陵、森林等崎嶇地形的移動消耗最多 2。水域仍然無法通行，需要先有航運技術。',
      '點選斥候後在棋盤格上按右鍵即可設定目的地，之後每回合會自動前進。']
  },
  // 商人：兩種模式，賺金幣或運糧食（規則見下方 settleArrival / loadFood）
  merchant: {
    id: 'merchant', name: '商人', emoji: '🧳', color: '#38bdf8',
    productionCost: 6, movement: 4,
    desc: '往來各城市之間的貿易使者，可選擇賺取金幣或運送糧食。需要至少兩座城市才能生產與派出。',
    details: [
      '🗺️ 出發前在單位面板選擇任務（賺金幣 / 運糧食）與目的地城市，遊戲會自動規劃最短路線，之後每回合自動前進，抵達後任務結束、在該城待命。',
      '💰 賺金幣：在不同城市的城鎮中心之間往返，每抵達一座不是上一站的城市，獲得 8 + 2 × 兩城曼哈頓距離 的金幣。',
      '🌾 運糧食：從城鎮中心出發時自動裝載該城的多餘糧食（存糧 − 目前人口，最多 20），抵達另一座城市的城鎮中心時卸下；倉儲放不下的留在身上。載著糧食時不能切換模式。'
    ],
    requiresUnlock: true,   // 需要科技 / 文化樹的 unlockUnit 效果才能生產（開拓者沒有這個欄位 = 一開始就能生產）
    trade: { base: 8, perCell: 2, capacity: 20 },
    minCities: 2   // 至少要有幾座城市才能生產 / 派出
  },
  // 探險家：製圖學解鎖的斥候進階版，視野更大、走得更快
  explorer: {
    id: 'explorer', name: '探險家', emoji: '🧗', color: '#facc15',
    productionCost: 7, movement: 7,
    lightFoot: true,
    desc: '帶著地圖與羅盤深入未知的專業探險者；視野半徑 4 格。',
    details: ['🔭 視野半徑 4 格，移動力 7。', '🥾 山地、丘陵、森林等崎嶇地形的移動消耗最多 2。', '點選後在棋盤格上按右鍵設定目的地，之後每回合自動前進。'],
    requiresUnlock: true
  },
  // 大型商隊：商隊路線解鎖，規則和商人相同，但每趟收入與載糧量更高
  caravan: {
    id: 'caravan', name: '大型商隊', emoji: '🐪', color: '#f97316',
    productionCost: 12, movement: 4,
    desc: '駱駝與貨車組成的大型商隊，規則與商人相同，但每趟賺得更多、載得更多。需要至少兩座城市才能生產與派出。',
    details: ['💰 賺金幣：每抵達一座不是上一站的城市，獲得 14 + 3 × 兩城曼哈頓距離 的金幣。', '🌾 運糧食：最多裝載 40 糧食。', '🗺️ 出發前在單位面板選擇任務與目的地城市，路線自動規劃。'],
    requiresUnlock: true,
    trade: { base: 14, perCell: 3, capacity: 40 },
    minCities: 2
  },
  // ===== 軍事單位（目前只有單位與數值，戰鬥會在之後的外敵系統加入；升級、維護費見 military.js）=====
  // military: { cls: 'melee' 近戰 | 'ranged' 遠程 | 'cavalry' 騎兵, atk 攻擊, def 防禦, range 射程（遠程才有）}
  // upkeep：每回合金幣維護費；resource：需要擁有的戰略資源（城市領地內有這種資源才能生產）；upgradesTo：可花金幣升級成的下一代單位
  warrior: {
    id: 'warrior', name: '戰士', emoji: '🗡️', color: '#ef4444',
    productionCost: 4, movement: 2, upkeep: 1,
    military: { cls: 'melee', atk: 4, def: 4 },
    upgradesTo: 'swordsman',
    desc: '拿著簡單武器的戰士，開局就能訓練，用來守城與清除早期的蠻族。'
  },
  swordsman: {
    id: 'swordsman', name: '劍士', emoji: '⚔️', color: '#dc2626',
    productionCost: 9, movement: 2, upkeep: 2, resource: 'iron',
    military: { cls: 'melee', atk: 8, def: 7 },
    upgradesTo: 'musketman', requiresUnlock: true,
    desc: '配備鐵劍與盾牌的步兵，需要城市領地內有鐵。'
  },
  musketman: {
    id: 'musketman', name: '火槍手', emoji: '💂', color: '#c2410c',
    productionCost: 14, movement: 2, upkeep: 2,
    military: { cls: 'melee', atk: 12, def: 11 },
    upgradesTo: 'infantry', requiresUnlock: true,
    desc: '手持火繩槍的步兵，火力與防禦都勝過劍士。'
  },
  infantry: {
    id: 'infantry', name: '步兵', emoji: '🪖', color: '#b91c1c',
    productionCost: 20, movement: 2, upkeep: 3,
    military: { cls: 'melee', atk: 16, def: 16 },
    requiresUnlock: true,
    desc: '近代化的步兵部隊，攻守兼備。'
  },
  archer: {
    id: 'archer', name: '弓箭手', emoji: '🏹', color: '#f472b6',
    productionCost: 6, movement: 2, upkeep: 1,
    military: { cls: 'ranged', atk: 5, def: 3, range: 2 },
    upgradesTo: 'crossbowman', requiresUnlock: true,
    desc: '從遠處放箭的部隊，射程 2 格；攻擊不錯但防禦很弱，需要近戰單位保護。'
  },
  crossbowman: {
    id: 'crossbowman', name: '弩手', emoji: '🎯', color: '#ec4899',
    productionCost: 12, movement: 2, upkeep: 2,
    military: { cls: 'ranged', atk: 10, def: 6, range: 2 },
    upgradesTo: 'artillery', requiresUnlock: true,
    desc: '使用機械弩的遠程部隊，射程 2 格。'
  },
  artillery: {
    id: 'artillery', name: '砲兵', emoji: '💣', color: '#be185d',
    productionCost: 24, movement: 2, upkeep: 3,
    military: { cls: 'ranged', atk: 20, def: 8, range: 2 },
    requiresUnlock: true,
    desc: '威力強大的火砲部隊，射程 2 格。'
  },
  horseman: {
    id: 'horseman', name: '騎手', emoji: '🐎', color: '#a855f7',
    productionCost: 7, movement: 4, upkeep: 1, resource: 'horses',
    military: { cls: 'cavalry', atk: 6, def: 3 },
    upgradesTo: 'knight', requiresUnlock: true,
    desc: '移動快速的騎兵，適合追擊掠奪者；需要城市領地內有馬。'
  },
  knight: {
    id: 'knight', name: '騎士', emoji: '🏇', color: '#9333ea',
    productionCost: 14, movement: 4, upkeep: 2, resource: 'horses',
    military: { cls: 'cavalry', atk: 11, def: 8 },
    upgradesTo: 'tank', requiresUnlock: true,
    desc: '身穿重甲的騎兵，衝鋒時威力驚人；需要城市領地內有馬。'
  },
  tank: {
    id: 'tank', name: '坦克', emoji: '🚜', color: '#7e22ce',
    productionCost: 30, movement: 5, upkeep: 4, resource: 'oil',
    military: { cls: 'cavalry', atk: 24, def: 16 },
    requiresUnlock: true,
    desc: '以內燃機驅動的裝甲部隊；需要城市領地內有石油。'
  }
};

// 帝國是否擁有某種戰略資源：任一城市領地內有這種資源，而且已經研究出來看得到
export function hasStrategicResource(id){
  if(!id) return true;
  return isResourceRevealed(id) && (state.board || []).some(cell => cell.resource === id && cell.cityId !== null && cell.cityId !== undefined);
}
export const isMilitary = unitOrType => !!UNIT_TYPES[typeof unitOrType === 'string' ? unitOrType : unitOrType?.type]?.military;

const WATER_COST = 2;   // 有 unitWaterCrossing 效果後，每格水域的移動力消耗

// 單位是否已解鎖：沒有 requiresUnlock 的單位一開始就能生產；其餘要由科技 / 文化樹的 unlockUnit 效果解鎖
export function isUnitUnlocked(unitType){
  const type = UNIT_TYPES[unitType];
  if(!type) return false;
  if(!type.requiresUnlock) return true;
  return activeTreeEffects().some(effect => effect.type === 'unlockUnit' && effect.target === unitType);
}
// 哪個科技 / 文化節點可以解鎖這個單位（顯示用）
export function unitUnlockText(unitType){
  for(const [kind, tree] of [['科技', TECH_TREE], ['文化', CULTURE_TREE]]){
    for(const id in tree){
      if((tree[id].effects || []).some(effect => effect.type === 'unlockUnit' && effect.target === unitType)) return `${kind}「${tree[id].name}」`;
    }
  }
  return '';
}

const DIRECTIONS = [[0,-1], [1,0], [0,1], [-1,0]];
const key = (x, y) => `${x},${y}`;
const samePosition = (a, b) => a?.x === b?.x && a?.y === b?.y;

export function movementCost(cell, canCrossWater = false, unitType = null){
  if(!cell) return Infinity;
  if(cell.landform === 'water' || cell.biome === 'water') return canCrossWater ? WATER_COST : Infinity;
  let cost = 1;
  if(cell.landform === 'mountain') cost = 3;
  else if(cell.landform === 'hill' || ['forest','desert','snow','wetland'].includes(cell.biome)) cost = 2;
  return UNIT_TYPES[unitType]?.lightFoot ? Math.min(cost, 2) : cost;
}

// 從 from 走到 to 的實際花費：
//   水域：有渡水科技，或是從水上、碼頭系列建築出發才能進入
//   道路：起點與終點都在路上時，花費減半
//   機場：兩座機場之間直接運輸，花掉一整回合的移動力（不相鄰的一步）
export function stepCost(from, to, unitType, ctx){
  if(!to) return Infinity;
  if(ctx.blocked?.has(key(to.x, to.y))) return Infinity;   // 敵人（蠻族營地、敵方單位）擋住去路；要攻擊請對它按右鍵
  if(from && Math.abs(from.x - to.x) + Math.abs(from.y - to.y) > 1){
    return (transportOf(from) === 'air' && transportOf(to) === 'air') ? (UNIT_TYPES[unitType]?.movement || 1) : Infinity;
  }
  if(isWaterCell(to)){
    if(ctx.canCrossWater || isWaterCell(from) || (from && ctx.net.ports.has(key(from.x, from.y)))) return WATER_COST;
    return Infinity;
  }
  const cost = movementCost(to, false, unitType);
  if(from && ctx.net.roads.has(key(from.x, from.y)) && ctx.net.roads.has(key(to.x, to.y))) return cost / 2;
  return cost;
}
const enemyKeys = () => new Set([...(state.enemies?.camps || []), ...(state.enemies?.units || [])].map(o => key(o.x, o.y)));
const moveContext = board => ({ canCrossWater: unitsCanCrossWater(), net: transportNetwork(board), blocked: enemyKeys() });
// 沿著路徑（不含起點）加總花費
function pathCost(unit, path, board){
  const ctx = moveContext(board);
  const cells = new Map((board || []).map(cell => [key(cell.x, cell.y), cell]));
  let from = cells.get(key(unit.x, unit.y)) || { x:unit.x, y:unit.y }, total = 0;
  for(const cell of path){ total += stepCost(from, cell, unit.type, ctx); from = cell; }
  return total;
}

export function unitProductionCost(unitType){
  return Math.max(1, Math.ceil(Number(UNIT_TYPES[unitType]?.productionCost) || 1));
}

export function unitProductionTurns(city, unitType = 'settler'){
  const output = Math.max(1, Number(city?.perTurn?.production) || 1);
  const projects = [...(city?.constructionQueue || []), ...(city?.unitQueue || [])];
  const remainingWork = projects.reduce((sum, project) => sum + Math.max(0, project.productionCost - (Number(project.productionSpent) || 0)), 0);
  const remaining = Math.max(0, remainingWork + unitProductionCost(unitType) - (Number(city?.production) || 0));
  return Math.max(1, Math.ceil(remaining / output));
}

export function enqueueUnitProduction(city, unitType = 'settler'){
  const type = UNIT_TYPES[unitType];
  if(!city || !type) return { error:'無法生產這種單位。' };
  if(!isUnitUnlocked(unitType)) return { error:`尚未解鎖${type.name}（需要${unitUnlockText(unitType)}）。` };
  if(type.minCities && (state.cities || []).length < type.minCities) return { error:`需要至少 ${type.minCities} 座城市才能生產${type.name}。` };
  if(type.resource && !hasStrategicResource(type.resource)) return { error:`${type.name}需要城市領地內有${RESOURCES[type.resource]?.emoji || ''}${RESOURCES[type.resource]?.name || type.resource}。` };
  city.unitQueue ||= [];
  city.constructionQueue ||= [];
  city.productionOrder = [...new Set([...(city.productionOrder || []), ...city.constructionQueue.map(project => project.id), ...city.unitQueue.map(project => project.id)])];
  city.nextUnitId = Number.isInteger(city.nextUnitId) && city.nextUnitId > 0 ? city.nextUnitId : 1;
  const id = `${city.id}-unit-${city.nextUnitId++}`;
  const project = {
    id, cityId:city.id, unitType,
    productionCost:unitProductionCost(unitType), productionSpent:0,
    turnsRemaining:unitProductionTurns(city, unitType)
  };
  city.unitQueue.push(project);
  city.productionOrder.push(id);
  return { project };
}

// 建築佇列優先消耗城市生產力；剩餘生產力接續投入單位佇列。
export function advanceUnitProduction(cities, units, board){
  const completed = [];
  for(const city of cities || []){
    city.unitQueue ||= [];
    while(city.unitQueue.length){
      const project = city.unitQueue[0];
      const unitType = UNIT_TYPES[project.unitType];
      const center = (board || []).find(cell => cell.building === 'town_center' && cityOfCell(cell)?.id === city.id);
      if(!unitType || !center) break;
      const remaining = Math.max(0, project.productionCost - (Number(project.productionSpent) || 0));
      const invested = Math.min(Math.max(0, Number(city.production) || 0), remaining);
      project.productionSpent = (Number(project.productionSpent) || 0) + invested;
      city.production = Math.max(0, (Number(city.production) || 0) - invested);
      if(project.productionSpent + 1e-9 < project.productionCost) break;

      const unit = {
        id:project.id, type:project.unitType, cityId:city.id,
        x:center.x, y:center.y, movesLeft:unitType.movement, destination:null
      };
      units.push(unit);
      completed.push(unit);
      city.unitQueue.shift();
    }
    let workAhead = (city.constructionQueue || []).reduce((sum, project) =>
      sum + Math.max(0, project.productionCost - (Number(project.productionSpent) || 0)), 0);
    for(const project of city.unitQueue){
      const remaining = Math.max(0, project.productionCost - (Number(project.productionSpent) || 0));
      project.turnsRemaining = Math.max(1, Math.ceil(Math.max(0, workAhead + remaining - (Number(city.production) || 0)) /
        Math.max(1, Number(city.perTurn?.production) || 1)));
      workAhead += remaining;
    }
  }
  return completed;
}

function findPath(unit, destination, board){
  const ctx = moveContext(board);
  const cells = new Map((board || []).map(cell => [key(cell.x, cell.y), cell]));
  const start = key(unit.x, unit.y), goal = key(destination.x, destination.y);
  if(!cells.has(goal)) return null;
  const distances = new Map([[start, 0]]), previous = new Map(), pending = new Set([start]);
  while(pending.size){
    let current = null, best = Infinity;
    for(const position of pending){
      const distance = distances.get(position);
      if(distance < best){ best = distance; current = position; }
    }
    if(current === null || current === goal) break;
    pending.delete(current);
    const [x, y] = current.split(',').map(Number);
    const here = cells.get(current) || { x, y };
    const neighbors = DIRECTIONS.map(([dx, dy]) => key(x + dx, y + dy));
    if(transportOf(here) === 'air') ctx.net.airports.forEach(a => { if(a !== here) neighbors.push(key(a.x, a.y)); });
    for(const next of neighbors){
      const cell = cells.get(next), cost = stepCost(here, cell, unit.type, ctx);
      if(!Number.isFinite(cost)) continue;
      const candidate = best + cost;
      if(candidate < (distances.get(next) ?? Infinity)){
        distances.set(next, candidate);
        previous.set(next, current);
        pending.add(next);
      }
    }
  }
  if(start !== goal && !previous.has(goal)) return null;
  const path = [];
  for(let at = goal; at !== start; at = previous.get(at)){
    if(!at) return null;
    path.push(cells.get(at));
  }
  return path.reverse();
}
// 單位這回合（剩餘移動力內）可以走到的所有格子，回傳 "x,y" 的 Set（不含起點）
// 商人不能手動移動，回傳空集合
export function reachableCells(unit, board = state.board){
  return new Set(reachableCosts(unit, board).keys());
}
// 同上，但回傳 Map："x,y" → 走到那格要花的移動力
export function reachableCosts(unit, board = state.board){
  const result = new Map();
  if(!unit || UNIT_TYPES[unit.type]?.trade) return result;
  const budget = Number(unit.movesLeft) || 0;
  if(budget <= 0) return result;
  const ctx = moveContext(board);
  const cells = new Map((board || []).map(cell => [key(cell.x, cell.y), cell]));
  const start = key(unit.x, unit.y);
  const distances = new Map([[start, 0]]), pending = new Set([start]);
  while(pending.size){
    let current = null, best = Infinity;
    for(const position of pending){
      const distance = distances.get(position);
      if(distance < best){ best = distance; current = position; }
    }
    pending.delete(current);
    const [x, y] = current.split(',').map(Number);
    const here = cells.get(current) || { x, y };
    const neighbors = DIRECTIONS.map(([dx, dy]) => key(x + dx, y + dy));
    if(transportOf(here) === 'air') ctx.net.airports.forEach(a => { if(a !== here) neighbors.push(key(a.x, a.y)); });
    for(const next of neighbors){
      const cell = cells.get(next), cost = stepCost(here, cell, unit.type, ctx);
      if(!Number.isFinite(cost)) continue;
      const candidate = best + cost;
      if(candidate > budget + 1e-9) continue;
      if(candidate < (distances.get(next) ?? Infinity)){
        distances.set(next, candidate);
        pending.add(next);
        if(next !== start) result.set(next, candidate);
      }
    }
  }
  return result;
}
// 取得單位到目的地的完整路徑（不含起點）
export function getUnitPath(unit, board = state.board){
  if(!unit?.destination) return null;
  return findPath(unit, unit.destination, board)?.map(c => ({ x:c.x, y:c.y })) || null;
}
// 取得單位依照實際尋路結果的下一個移動格
export function getUnitNextStep(unit, board = state.board){
  if(!unit?.destination) return null;
  const path = findPath(unit, unit.destination, board);
  return path?.[0] ? { x:path[0].x, y:path[0].y } : null;
}

// ----- 商人 -----
// 兩種模式（unit.mode）：'gold' 賺金幣（預設）；'food' 運糧食。
//   賺金幣：抵達另一座（不是上一站的）城市的城鎮中心，獲得 基本 + 兩城曼哈頓距離 × 每格 的金幣。
//   運糧食：從城鎮中心出發時，自動裝載該城的「多餘糧食」（存糧 − 目前人口，最多 capacity）；
//           抵達另一座城市的城鎮中心時卸下，存不下的（超過倉儲上限）留在商人身上。
// 這些函式回傳 events（事件文字陣列），由呼叫端寫進日誌 / 訊息。
export const MERCHANT_MODES = { gold: '💰 賺金幣', food: '🌾 運糧食' };
export const merchantMode = unit => unit?.mode === 'food' ? 'food' : 'gold';
export function setMerchantMode(unitId, mode){
  const unit = (state.units || []).find(item => item.id === unitId);
  if(!unit || !UNIT_TYPES[unit.type]?.trade || !MERCHANT_MODES[mode]) return { error:'只有商人可以切換模式。' };
  if(unit.mission) return { error:'商人正在執行任務，抵達或取消任務後才能更改。' };
  if((Number(unit.cargo) || 0) > 0 && mode !== 'food') return { error:'商人還載著糧食，請先送達再切換模式。' };
  unit.mode = mode;
  return { unit };
}

const townCenterCityAt = (unit, board) => {
  const here = (board || []).find(cell => cell.x === unit.x && cell.y === unit.y);
  if(!here || here.building !== 'town_center') return null;
  const city = cityOfCell(here);
  return city ? { cell: here, city } : null;
};
const cityName = id => (state.cities || []).find(city => city.id === id)?.name || '出發城市';

// 出發前：運糧模式、空手、站在城鎮中心 → 裝載該城的多餘糧食
function loadFood(unit, board){
  const type = UNIT_TYPES[unit.type];
  if(!type?.trade || merchantMode(unit) !== 'food' || (Number(unit.cargo) || 0) > 0) return [];
  const here = townCenterCityAt(unit, board);
  if(!here) return [];
  const city = here.city;
  const surplus = Math.floor(Math.max(0, (Number(city.storedFood) || 0) - (Number(city.currentPopulation) || 0)));
  const amount = Math.min(type.trade.capacity, surplus);
  if(amount <= 0) return [`${city.name}沒有多餘糧食可以裝載（存糧需高於目前人口）。`];
  city.storedFood -= amount;
  unit.cargo = amount;
  unit.cargoFrom = city.id;
  return [`🧳 ${type.name}從${city.name}裝載了 ${amount} 糧食。`];
}

// 抵達目的地：結算金幣貿易或卸下糧食
function settleArrival(unit, board){
  const type = UNIT_TYPES[unit.type];
  const rule = type?.trade;
  if(!rule) return [];
  const here = townCenterCityAt(unit, board);
  if(!here) return [];
  const toCity = here.city;

  if(merchantMode(unit) === 'food'){
    const cargo = Number(unit.cargo) || 0;
    if(cargo <= 0 || toCity.id === unit.cargoFrom) return [];
    const room = Math.max(0, Math.floor((Number(toCity.maxStoredFood) || 0) - (Number(toCity.storedFood) || 0)));
    const delivered = Math.min(cargo, room);
    toCity.storedFood = (Number(toCity.storedFood) || 0) + delivered;
    unit.cargo = cargo - delivered;
    if(unit.cargo <= 0){ unit.cargo = 0; delete unit.cargoFrom; }
    const from = cityName(unit.cargoFrom ?? toCity.id);
    return [delivered > 0
      ? `🌾 ${type.name}將 ${delivered} 糧食送到${toCity.name}${unit.cargo > 0 ? `（倉儲放不下，還剩 ${unit.cargo} 在商人身上）` : ''}。`
      : `${toCity.name}的糧倉已滿，${type.name}還載著 ${unit.cargo} 糧食。`];
  }

  const fromId = unit.tradeFrom ?? unit.cityId;
  if(toCity.id === fromId) return [];
  const origin = (board || []).find(cell => cell.building === 'town_center' && cityOfCell(cell)?.id === fromId);
  const distance = origin ? Math.abs(origin.x - here.cell.x) + Math.abs(origin.y - here.cell.y) : 0;
  const gold = Math.round((rule.base + rule.perCell * distance) * (rule.mult || 1));   // mult：文明的貿易收入加成
  state.gold += gold;
  unit.tradeFrom = toCity.id;
  return [`🧳 ${type.name}從${cityName(fromId)}抵達${toCity.name}，貿易獲得 ${gold} ◈。`];
}

function followUnitOrder(unit, board){
  if(!unit.destination) return { moved:0, arrived:true, events:[] };
  const path = findPath(unit, unit.destination, board);
  if(!path) return { moved:0, arrived:false, error:'目的地目前沒有可通行的四向路線。' };
  const movement = UNIT_TYPES[unit.type]?.movement || 0;
  unit.movesLeft = Math.max(0, Math.min(movement, Number(unit.movesLeft) || 0));
  const events = loadFood(unit, board);
  let moved = 0;
  const ctx = moveContext(board);
  let from = (board || []).find(cell => cell.x === unit.x && cell.y === unit.y) || { x:unit.x, y:unit.y };
  for(const cell of path){
    const cost = stepCost(from, cell, unit.type, ctx);
    if(cost > unit.movesLeft) break;
    from = cell;
    unit.x = cell.x; unit.y = cell.y;
    unit.movesLeft -= cost;
    moved++;
    revealAround(unit.x, unit.y, UNIT_VISION[unit.type] ?? 1);   // 沿路揭開戰爭迷霧
  }
  const arrived = samePosition(unit, unit.destination);
  if(arrived) unit.destination = null;
  if(arrived) events.push(...settleArrival(unit, board));
  if(arrived && unit.mission){ if(unit.mission.mode){ state.stats = state.stats || {}; state.stats.merchantTrips = (state.stats.merchantTrips || 0) + 1; } delete unit.mission; events.push(`🧳 ${UNIT_TYPES[unit.type].name}完成任務，在 (${unit.x}, ${unit.y}) 待命，可設定下一個任務。`); }
  return { moved, arrived, events };
}

export function orderUnitMovement(unitId, destination, board = state.board){
  const unit = (state.units || []).find(item => item.id === unitId);
  if(!unit || !destination || state.gameOver) return { error:'沒有可移動的單位。' };
  if(UNIT_TYPES[unit.type]?.trade) return { error:'商人不能手動移動：請在右側單位面板選擇任務與目的地城市，路線會自動規劃。' };
  if(!Number.isInteger(destination.x) || !Number.isInteger(destination.y)) return { error:'目的地座標無效。' };
  if(samePosition(unit, destination)){
    unit.destination = null;
    return { moved:0, arrived:true, unit };
  }
  const path = findPath(unit, destination, board);
  if(!path) return { error:'目的地目前沒有可通行的四向路線。' };
  unit.destination = { x:destination.x, y:destination.y };
  const result = followUnitOrder(unit, board);
  return { ...result, unit };
}

// 回合「結束」時呼叫：還有移動指令的單位，用這回合剩下的移動力沿路線前進。
// （不在新回合一開始就自動走，玩家在新回合還能先改路線；按下結束回合才會繼續走）
export function advanceUnitMovement(units, board){
  const movedUnits = [];
  for(const unit of units || []){
    if(!UNIT_TYPES[unit.type] || !unit.destination) continue;
    const result = followUnitOrder(unit, board);
    movedUnits.push({ unit, ...result });
  }
  return movedUnits;
}
// 新回合開始：所有單位的移動力補滿（不會自動移動）
export function resetUnitMoves(units){
  for(const unit of units || []){
    const type = UNIT_TYPES[unit.type];
    if(type) unit.movesLeft = type.movement;
  }
}

export function canFoundCityWithSettler(unitId, cell){
  const unit = (state.units || []).find(item => item.id === unitId);
  const center = CARDS.town_center;
  return !!unit && unit.type === 'settler' && samePosition(unit, cell) && !unit.destination &&
    !state.gameOver && !!cell && !cell.building && !cell.construction && !cityOfCell(cell) &&
    (!center.landforms || center.landforms.includes(cell.landform)) &&
    (!center.biomes || center.biomes.includes(cell.biome));
}

export function getUnitForCell(cell){
  return (state.units || []).find(unit => samePosition(unit, cell)) || null;
}

// ----- 商人任務：出發前選好模式與目的地城市，路線由 findPath（最短路徑）自動規劃 -----
const cityCenter = (cityId, board) => (board || []).find(cell => cell.building === 'town_center' && cityOfCell(cell)?.id === cityId) || null;

// 目前可以派往的城市（排除商人正站著的那座城市）
export function merchantTargets(unit, board = state.board){
  const here = townCenterCityAt(unit, board);
  return (state.cities || []).filter(city => city.id !== here?.city.id && cityCenter(city.id, board));
}

// 預覽一條任務路線：{ path, cells, cost, turns, gold, food } 或 { error }
export function previewMerchantMission(unitId, targetCityId, mode = 'gold', board = state.board){
  const unit = (state.units || []).find(item => item.id === unitId);
  const type = UNIT_TYPES[unit?.type];
  if(!unit || !type?.trade) return { error:'只有商人可以設定任務。' };
  if((state.cities || []).length < (type.minCities || 0)) return { error:`需要至少 ${type.minCities} 座城市才能派出商人。` };
  const center = cityCenter(targetCityId, board);
  if(!center) return { error:'找不到目的地城市的城鎮中心。' };
  const here = townCenterCityAt(unit, board);
  if(here?.city.id === targetCityId) return { error:'商人已經在這座城市。' };
  const path = findPath(unit, center, board);
  if(!path) return { error:'目前沒有可通行的路線（可能需要先研發能渡水的科技）。' };
  const cost = pathCost(unit, path, board);
  const turns = Math.max(1, Math.ceil(cost / Math.max(1, type.movement)));
  const fromId = here?.city.id ?? unit.tradeFrom ?? unit.cityId;
  const origin = cityCenter(fromId, board);
  const gold = Math.round((type.trade.base + type.trade.perCell * (origin ? Math.abs(origin.x - center.x) + Math.abs(origin.y - center.y) : 0)) * (type.trade.mult || 1));
  const carried = Number(unit.cargo) || 0;
  const food = carried > 0 ? carried : here ? Math.min(type.trade.capacity, Math.floor(Math.max(0, (Number(here.city.storedFood) || 0) - (Number(here.city.currentPopulation) || 0)))) : 0;
  return { path: path.map(c => ({ x:c.x, y:c.y })), cells: path.length, cost, turns, gold, food, mode };
}

// 派出商人：設定任務後立刻用本回合剩餘的移動力出發
export function dispatchMerchant(unitId, targetCityId, mode = 'gold', board = state.board){
  const unit = (state.units || []).find(item => item.id === unitId);
  if(state.gameOver) return { error:'遊戲已結束。' };
  if(!unit) return { error:'找不到商人。' };
  if(unit.mission) return { error:'商人已經在執行任務。' };
  if(!MERCHANT_MODES[mode]) return { error:'請選擇任務。' };
  if((Number(unit.cargo) || 0) > 0 && mode !== 'food') return { error:'商人還載著糧食，只能執行運糧任務。' };
  const preview = previewMerchantMission(unitId, targetCityId, mode, board);
  if(preview.error) return preview;
  if(mode === 'food' && preview.food <= 0) return { error:'出發城市沒有多餘糧食可以運送（存糧需高於目前人口），也可以改成賺金幣任務。' };
  const center = cityCenter(targetCityId, board);
  unit.mode = mode;
  unit.mission = { mode, targetCityId };
  unit.destination = { x:center.x, y:center.y };
  const result = followUnitOrder(unit, board);
  return { ...result, unit, preview };
}

// 取消任務：商人停在目前位置（身上的糧食保留）
export function cancelMerchantMission(unitId){
  const unit = (state.units || []).find(item => item.id === unitId);
  if(!unit?.mission) return { error:'商人目前沒有任務。' };
  delete unit.mission;
  unit.destination = null;
  return { unit };
}

// 單位剩餘路線資訊（顯示用）：{ cells, cost, turns } 或 null
export function unitRouteInfo(unit, board = state.board){
  if(!unit?.destination) return null;
  const path = findPath(unit, unit.destination, board);
  if(!path) return null;
  const cost = pathCost(unit, path, board);
  return { cells: path.length, cost, turns: Math.max(1, Math.ceil(cost / Math.max(1, UNIT_TYPES[unit.type]?.movement || 1))) };
}
