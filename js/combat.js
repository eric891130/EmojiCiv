// ============================================================================
//  叛亂與外敵：戰鬥、蠻族營地、城市穩定度與叛軍、時代入侵、佔領
// ============================================================================
//  資料
//    state.units                      玩家單位（軍事單位有 hp / maxHp）
//    state.enemies = {
//      camps:[{ id, x, y, hp, maxHp, timer }],                                   蠻族營地
//      units:[{ id, type, x, y, hp, maxHp, side:'barbarian'|'rebel'|'invader', campId?, cityId? }],
//      invasion:{ turn, era, cityId } | null,                                     預告中的時代入侵
//      lastEra, nextId }
//    state.destroyedWonders           被摧毀的奇觀（不能再蓋）
//    cell.occupiedTurns               敵人連續佔領這格幾回合（離開就歸零）
//    city.stability / city.stabilityParts   每次 calculate 重算的城市穩定度與明細
//
//  戰鬥：攻擊方戰力 = 攻擊 × 生命係數；防守方 = 防禦 × 地形加成 × 生命係數
//        地形：丘陵／森林／濕地 +25%、山地 +50%、營地 +50%；玩家單位站在城鎮中心／兵營／瞭望塔上 +50%
//        防守方受傷 ≈ 4 ×（攻/守）^0.8；近戰攻擊方受傷 ≈ 4 ×（守/攻）^0.8；遠程攻擊不會被反擊
//  佔領：敵人站在城市建築上時，那格停產；每佔領一回合建築降一級，降到 0 級就被摧毀（要重新蓋）
//        城鎮中心最多降到 1 級，不會被摧毀；奇觀被連續佔領 5 回合就會被摧毀，而且不能重建
// ============================================================================
import { districtStability } from './districts.js';
import { state } from './state.js';
import { SIZE, CARDS, ERAS } from './config.js';
import { UNIT_TYPES, movementCost, isMilitary, reachableCosts } from './units.js';
import { fogLevel } from './fog.js';
import { currentEraIndex } from './policy.js';

export const MAX_HP = 10;
export const WONDER_OCCUPY_TURNS = 5;
const CAMP_START_TURN = 15;
const INVASION_WARNING = 6;
const key = (x, y) => `${x},${y}`;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const cellAt = (x, y) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE) ? null : state.board[y * SIZE + x];
const isWater = c => !c || c.landform === 'water' || c.biome === 'water';
const ownedCell = c => !!c && c.cityId !== null && c.cityId !== undefined;
const cityById = id => (state.cities || []).find(c => c.id === id);
const centerOf = cityId => (state.board || []).find(c => c.building === 'town_center' && c.cityId === cityId);
export const SIDE_NAMES = { barbarian: '蠻族', rebel: '叛軍', invader: '入侵者' };

export function ensureEnemies(){
  if(!state.enemies || typeof state.enemies !== 'object') state.enemies = {};
  const e = state.enemies;
  e.camps = Array.isArray(e.camps) ? e.camps : [];
  e.units = Array.isArray(e.units) ? e.units : [];
  e.nextId = Number(e.nextId) || 1;
  if(e.invasion === undefined) e.invasion = null;
  if(!Number.isInteger(e.lastEra)) e.lastEra = 0;
  state.destroyedWonders = Array.isArray(state.destroyedWonders) ? state.destroyedWonders : [];
  return e;
}

// ----- 生命 -----
export const unitMaxHp = u => Number(u?.maxHp) || MAX_HP;
export const unitHp = u => Math.max(0, Number.isFinite(Number(u?.hp)) ? Number(u.hp) : unitMaxHp(u));
const hpFactor = u => 0.5 + 0.5 * unitHp(u) / unitMaxHp(u);
const rollDamage = ratio => Math.max(0, Math.min(MAX_HP + 5, Math.round(4 * Math.pow(ratio, 0.8) + (Math.random() * 2 - 1))));

// ----- 查詢 -----
export function enemyAt(x, y){
  const e = ensureEnemies();
  return { unit: e.units.find(u => u.x === x && u.y === y) || null, camp: e.camps.find(c => c.x === x && c.y === y) || null };
}
export const hasEnemy = cell => { const f = enemyAt(cell.x, cell.y); return !!(f.unit || f.camp); };
export function enemyCellKeys(){
  const e = ensureEnemies();
  return new Set([...e.camps, ...e.units].map(o => key(o.x, o.y)));
}
export const enemyName = foe => `${SIDE_NAMES[foe.side] || '敵方'}${UNIT_TYPES[foe.type]?.name || '單位'}`;

// ----- 戰力 -----
const DEFENSIVE_BUILDINGS = ['town_center', 'barracks', 'watchtower'];
export function terrainDefense(cell, { isCamp = false, friendly = false } = {}){
  let mult = 1;
  if(!cell) return mult;
  if(cell.landform === 'mountain') mult += 0.5;
  else if(cell.landform === 'hill' || ['forest', 'wetland'].includes(cell.biome)) mult += 0.25;
  if(isCamp) mult += 0.5;
  if(friendly && DEFENSIVE_BUILDINGS.includes(cell.building)) mult += 0.5;
  return mult;
}
const campStrength = () => 4 + Math.floor(state.turn / 10);   // 營地防禦隨回合變強
function playerDefensePower(u){
  return (UNIT_TYPES[u.type]?.military?.def ?? 1) * hpFactor(u) * terrainDefense(cellAt(u.x, u.y), { friendly: true });
}
function playerDefenderAt(x, y){
  const here = (state.units || []).filter(u => u.x === x && u.y === y);
  const military = here.filter(isMilitary).sort((a, b) => playerDefensePower(b) - playerDefensePower(a));
  return military[0] || here[0] || null;
}
const rangeOf = type => type?.military?.cls === 'ranged' ? (type.military.range || 2) : 1;

// ============================================================================
//  玩家攻擊
// ============================================================================
// { ok, standAt, reason }；standAt 是要先走到的格子（null = 原地攻擊）
export function attackPlan(unit, target){
  const type = UNIT_TYPES[unit?.type];
  if(!type?.military) return { ok: false, reason: '只有軍事單位可以攻擊。' };
  const { unit: foe, camp } = enemyAt(target.x, target.y);
  if(!foe && !camp) return { ok: false, reason: '那裡沒有敵人。' };
  const moves = Number(unit.movesLeft) || 0;
  if(moves <= 0) return { ok: false, reason: '這個單位這回合已經沒有移動力了。' };
  const range = rangeOf(type);
  if(dist(unit, target) <= range) return { ok: true, standAt: null };
  let best = null;
  for(const [k, cost] of reachableCosts(unit, state.board)){
    const [x, y] = k.split(',').map(Number);
    if(dist({ x, y }, target) > range || cost >= moves) continue;
    if(!best || cost < best.cost) best = { x, y, cost };
  }
  if(!best) return { ok: false, reason: range > 1 ? `敵人不在射程（${range} 格）內，這回合也走不到射程內。` : '這回合走不到敵人旁邊。' };
  return { ok: true, standAt: { x: best.x, y: best.y } };
}

// 這回合可以攻擊的敵人格子（畫面標紅框）
export function attackableKeys(unit){
  const set = new Set();
  if(!isMilitary(unit) || (Number(unit.movesLeft) || 0) <= 0) return set;
  const e = ensureEnemies();
  const reach = (UNIT_TYPES[unit.type]?.movement || 0) + rangeOf(UNIT_TYPES[unit.type]) + 1;
  for(const t of [...e.units, ...e.camps]) if(dist(unit, t) <= reach && attackPlan(unit, t).ok) set.add(key(t.x, t.y));
  return set;
}

// 已經站在可以攻擊的位置後呼叫 → { events }
export function resolvePlayerAttack(unit, target){
  const e = ensureEnemies();
  const type = UNIT_TYPES[unit.type];
  const { unit: foe, camp } = enemyAt(target.x, target.y);
  const ranged = type.military.cls === 'ranged';
  const atk = type.military.atk * hpFactor(unit);
  const victim = foe || camp;
  const def = foe
    ? (UNIT_TYPES[foe.type]?.military?.def || 1) * hpFactor(foe) * terrainDefense(cellAt(foe.x, foe.y), { isCamp: !!camp })
    : campStrength() * hpFactor(camp) * terrainDefense(cellAt(camp.x, camp.y), { isCamp: true });
  const name = foe ? enemyName(foe) : '蠻族營地';
  const ratio = atk / Math.max(0.1, def);
  const dealt = Math.max(1, rollDamage(ratio));
  const taken = ranged ? 0 : rollDamage(1 / ratio);
  victim.hp = unitHp(victim) - dealt;
  unit.hp = unitHp(unit) - taken;
  unit.movesLeft = 0;
  unit.lastCombatTurn = state.turn;
  unit.destination = null;
  const events = [`⚔️ ${type.name}攻擊${name}：造成 ${dealt} 傷害${taken ? `，自己受到 ${taken} 傷害` : ''}。`];
  if(victim.hp <= 0){
    if(foe){
      e.units = e.units.filter(u => u !== foe);
      events.push(`🏆 消滅了${name}！`);
    } else {
      e.camps = e.camps.filter(c => c !== camp);
      e.units.forEach(u => { if(u.campId === camp.id) u.campId = null; });
      const reward = 25 + Math.floor(state.turn / 2);
      state.gold += reward;
      events.push(`🏆 攻下蠻族營地，獲得 ${reward} 金幣！`);
    }
    const left = enemyAt(target.x, target.y);
    if(!ranged && unit.hp > 0 && !left.unit && !left.camp){ unit.x = target.x; unit.y = target.y; }   // 近戰獲勝後佔領該格
  }
  if(unit.hp <= 0){
    state.units = state.units.filter(u => u !== unit);
    if(state.selectedUnitId === unit.id) state.selectedUnitId = null;
    events.push(`💀 ${type.name}在戰鬥中陣亡。`);
  }
  return { events };
}

// ============================================================================
//  城市穩定度
// ============================================================================
//  + 基礎 3
//  + 娛樂建築（CARDS 的 stability 欄位 × 等級）
//  + 駐軍：領地內每個軍事單位 +1（最多 3；城裡有兵營則最多 5）
//  + 兵營、瞭望塔：每級 +1
//  − 人口：每 4 人口 −1
//  − 孤立：離最近的其他城市超過 10 格，每多 4 格 −1（只有一座城市時不算）
//  − 缺糧：糧食產出小於人口消耗 −2
//  − 敵軍：領地內每個敵方單位 −2（最多 −4）
export function computeStability(){
  const e = ensureEnemies();
  const centers = (state.cities || []).map(c => ({ city: c, cell: centerOf(c.id) })).filter(o => o.cell);
  for(const city of state.cities || []){
    const parts = [['基礎', 3]];
    let fun = 0, guardBuildings = 0, hasBarracks = false;
    for(const c of state.board){
      if(c.cityId !== city.id || !c.building) continue;
      const def = CARDS[c.building];
      if(def?.stability && !(c.occupiedTurns > 0)) fun += def.stability * (c.level || 1);
      if(c.building === 'barracks' || c.building === 'watchtower') guardBuildings += (c.level || 1);
      if(c.building === 'barracks') hasBarracks = true;
    }
    if(fun) parts.push(['娛樂建築', fun]);
    if(Number(city.bonusStability)) parts.push(['聖人祝福', Number(city.bonusStability)]);
    const districtFun = districtStability(city.id);
    if(districtFun) parts.push(['建築區', districtFun]);
    const garrison = (state.units || []).filter(u => isMilitary(u) && cellAt(u.x, u.y)?.cityId === city.id).length;
    if(garrison) parts.push(['駐軍', Math.min(hasBarracks ? 5 : 3, garrison)]);
    if(guardBuildings) parts.push(['兵營／瞭望塔', guardBuildings]);
    const popPenalty = Math.floor((Number(city.currentPopulation) || 0) / 4);
    if(popPenalty) parts.push(['人口', -popPenalty]);
    const me = centers.find(o => o.city.id === city.id)?.cell;
    if(me && centers.length > 1){
      const nearest = Math.min(...centers.filter(o => o.city.id !== city.id).map(o => dist(o.cell, me)));
      if(nearest > 10) parts.push(['離其他城市太遠', -(1 + Math.floor((nearest - 11) / 4))]);
    }
    if((Number(city.perTurn?.food) || 0) < (Number(city.currentPopulation) || 0)) parts.push(['缺糧', -2]);
    const hostile = e.units.filter(u => cellAt(u.x, u.y)?.cityId === city.id).length;
    if(hostile) parts.push(['敵軍入境', -Math.min(4, 2 * hostile)]);   // 最多 −4，避免越亂越亂停不下來
    city.stabilityParts = parts;
    city.stability = parts.reduce((s, [, v]) => s + v, 0);
  }
}
export function stabilityLabel(v){
  if(v >= 5) return '安定';
  if(v >= 0) return '平穩';
  if(v >= -4) return '不滿';
  return '動盪';
}

// ============================================================================
//  佔領：敵人站在城市建築上 → 停產、降級、摧毀
// ============================================================================
export const isOccupied = cell => !!cell && (state.enemies?.units || []).some(u => u.x === cell.x && u.y === cell.y);
// calculate 之後呼叫：被佔領的格子產出歸零
export function applyOccupation(board){
  const occupied = enemyCellKeys();
  for(const c of board){
    if(!c.building || !c.stats || !occupied.has(key(c.x, c.y))) continue;
    for(const k in c.stats) if(typeof c.stats[k] === 'number' && c.stats[k] > 0) c.stats[k] = 0;
  }
}

function occupyStep(events){
  const occupied = new Set(state.enemies.units.map(u => key(u.x, u.y)));
  for(const c of state.board){
    if(!c.occupiedTurns) continue;
    if(!occupied.has(key(c.x, c.y)) || !c.building) delete c.occupiedTurns;
  }
  for(const foe of state.enemies.units){
    const c = cellAt(foe.x, foe.y);
    if(!ownedCell(c) || !c.building) continue;
    const def = CARDS[c.building];
    const city = cityById(c.cityId);
    c.occupiedTurns = (Number(c.occupiedTurns) || 0) + 1;
    if(def?.rarity === 'wonder'){
      if(c.occupiedTurns >= WONDER_OCCUPY_TURNS){
        state.destroyedWonders.push(c.building);
        events.push(`💥 ${def.name}被${enemyName(foe)}佔領 ${WONDER_OCCUPY_TURNS} 回合後摧毀了，這座奇觀再也無法重建！`);
        destroyBuilding(c);
      } else events.push(`🔥 ${enemyName(foe)}正在佔領奇觀${def.name}（${c.occupiedTurns} / ${WONDER_OCCUPY_TURNS} 回合後摧毀）！`);
      continue;
    }
    if(def?.isTownCenter){
      const stolen = Math.max(0, Math.min(Math.floor(state.gold), 5 + Math.floor(state.turn / 10)));
      state.gold -= stolen;
      if((c.level || 1) > 1){ c.level--; }
      events.push(`🔥 ${enemyName(foe)}佔領了${city?.name || '城市'}的城鎮中心${stolen ? `，搶走 ${stolen} 金幣` : ''}（城鎮中心 Lv.${c.level || 1}）！`);
      continue;
    }
    const level = (c.level || 1) - 1;
    if(level <= 0){
      events.push(`💥 ${city?.name || '城市'}的${def?.name || '建築'}被${enemyName(foe)}摧毀了，需要重新建造。`);
      destroyBuilding(c);
    } else {
      c.level = level;
      events.push(`🔥 ${enemyName(foe)}佔領${city?.name || '城市'}的${def?.name || '建築'}，降為 Lv.${level}。`);
    }
  }
}
function destroyBuilding(c){
  c.building = null;
  c.level = 1;
  c.workers = 0;
  delete c.occupiedTurns;
}

// ============================================================================
//  回合結束：敵人行動
// ============================================================================
export function processEnemyTurn(){
  const e = ensureEnemies();
  const events = [];
  healUnits();
  checkEraInvasion(events);
  spawnCamps(events);
  campProduction(events);
  spawnRebels(events);
  for(const foe of [...e.units]) if(e.units.includes(foe)) actEnemy(foe, events);
  occupyStep(events);
  return events;
}

function healUnits(){
  for(const u of state.units || []){
    if(!isMilitary(u) || u.lastCombatTurn >= state.turn - 1) continue;
    const max = unitMaxHp(u);
    if(unitHp(u) < max) u.hp = Math.min(max, unitHp(u) + (ownedCell(cellAt(u.x, u.y)) ? 3 : 1));
  }
  for(const foe of state.enemies.units) foe.hp = Math.min(unitMaxHp(foe), unitHp(foe) + 1);
  for(const camp of state.enemies.camps) camp.hp = Math.min(unitMaxHp(camp), unitHp(camp) + 1);
}

// 各時代派出的兵種（蠻族比目前時代落後一個時代）
const ERA_TROOPS = [
  ['warrior', 'warrior', 'archer'],
  ['warrior', 'archer', 'horseman', 'swordsman'],
  ['swordsman', 'horseman', 'crossbowman', 'knight'],
  ['musketman', 'knight', 'crossbowman'],
  ['musketman', 'artillery', 'infantry'],
  ['infantry', 'artillery', 'tank'],
  ['infantry', 'tank', 'artillery']
];
function troopFor(era){
  const pool = ERA_TROOPS[Math.max(0, Math.min(ERA_TROOPS.length - 1, era))].filter(id => UNIT_TYPES[id]);
  return pool[Math.floor(Math.random() * pool.length)] || 'warrior';
}
function addEnemy(side, type, x, y, extra = {}){
  const e = state.enemies;
  const foe = { id: `${side}-${e.nextId++}`, side, type, x, y, hp: MAX_HP, maxHp: MAX_HP, ...extra };
  e.units.push(foe);
  return foe;
}
const occupiedByAnyone = (x, y) => (state.units || []).some(u => u.x === x && u.y === y) || enemyCellKeys().has(key(x, y));

// ----- 蠻族營地 -----
function spawnCamps(events){
  const e = state.enemies;
  if(state.turn < CAMP_START_TURN) return;
  const limit = Math.min(6, 1 + Math.floor((state.turn - CAMP_START_TURN) / 30));
  if(e.camps.length >= limit) return;
  if(e.camps.length && Math.random() > 0.15) return;
  const owned = state.board.filter(ownedCell);
  for(let tries = 0; tries < 400; tries++){
    const c = state.board[Math.floor(Math.random() * state.board.length)];
    if(!c || isWater(c) || c.landform === 'mountain' || c.building || c.construction || ownedCell(c)) continue;
    if(fogLevel(c) === 2) continue;   // 不在玩家眼前憑空出現
    if(owned.some(o => dist(o, c) < 7) || (owned.length && !owned.some(o => dist(o, c) < 20))) continue;
    if(e.camps.some(o => dist(o, c) < 8) || occupiedByAnyone(c.x, c.y)) continue;
    e.camps.push({ id: `camp-${e.nextId++}`, x: c.x, y: c.y, hp: MAX_HP, maxHp: MAX_HP, timer: 3 });
    events.push('☠️ 遠方出現了蠻族營地的蹤跡，他們會派人來佔領城市建築。');
    return;
  }
}
function campProduction(events){
  const e = state.enemies;
  for(const camp of e.camps){
    camp.timer = (Number(camp.timer) || 0) - 1;
    if(camp.timer > 0) continue;
    camp.timer = 7 + Math.floor(Math.random() * 4);
    if(e.units.filter(u => u.campId === camp.id).length >= 2 || occupiedByAnyone(camp.x, camp.y)) continue;
    const foe = addEnemy('barbarian', troopFor(currentEraIndex() - 1), camp.x, camp.y, { campId: camp.id });
    if(fogLevel(cellAt(camp.x, camp.y)) > 0) events.push(`☠️ 蠻族營地派出了${UNIT_TYPES[foe.type].name}。`);
  }
}

// ----- 叛軍：穩定度低於 0 的城市 -----
function spawnRebels(events){
  for(const city of state.cities || []){
    const s = Number(city.stability) || 0;
    if(city.rebelCooldown > 0){ city.rebelCooldown--; continue; }
    if(s >= 0 || Math.random() > Math.min(0.6, -s * 0.1)) continue;
    const alive = state.enemies.units.filter(u => u.side === 'rebel' && u.cityId === city.id).length;
    const count = Math.min(4 - alive, 1 + Math.floor(-s / 4));   // 同一座城市最多 4 支叛軍
    if(count <= 0) continue;
    const spots = state.board.filter(c => c.cityId === city.id && !isWater(c) && !c.building && !c.construction && !occupiedByAnyone(c.x, c.y));
    let made = 0;
    for(let i = 0; i < count && spots.length; i++){
      const c = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
      addEnemy('rebel', troopFor(currentEraIndex()), c.x, c.y, { cityId: city.id });
      made++;
    }
    if(made){
      city.rebelCooldown = 6;
      events.push(`🔥 ${city.name}的穩定度太低（${s}），${made} 支叛軍在城裡起事了！`);
    }
  }
}

// ----- 時代入侵：進入新時代後預告，幾回合後一大波敵軍來襲 -----
function checkEraInvasion(events){
  const e = state.enemies;
  const era = currentEraIndex();
  if(era > e.lastEra){
    e.lastEra = era;
    if(era >= 1 && !e.invasion && (state.cities || []).length){
      const target = [...state.cities].sort((a, b) => (b.currentPopulation || 0) - (a.currentPopulation || 0))[0];
      e.invasion = { turn: state.turn + INVASION_WARNING, era, cityId: target.id };
      events.push(`⚠️ 進入${ERAS[era]?.name || '新時代'}，鄰近的勢力虎視眈眈：${INVASION_WARNING} 回合後將有入侵者攻向${target.name}，快準備軍隊！`);
    }
  }
  const inv = e.invasion;
  if(!inv || state.turn < inv.turn) return;
  e.invasion = null;
  const city = cityById(inv.cityId) || state.cities?.[0];
  const center = city && centerOf(city.id);
  if(!center) return;
  const size = Math.min(8, 1 + inv.era);
  const spots = state.board.filter(c => !isWater(c) && c.landform !== 'mountain' && !ownedCell(c) && !c.building &&
    dist(c, center) >= 8 && dist(c, center) <= 13 && !occupiedByAnyone(c.x, c.y));
  if(!spots.length) return;
  // 從同一個方向湧入：選一個起點，挑離它最近的幾格
  const origin = spots[Math.floor(Math.random() * spots.length)];
  spots.sort((a, b) => dist(a, origin) - dist(b, origin));
  for(let i = 0; i < size && i < spots.length; i++) addEnemy('invader', troopFor(inv.era - 1), spots[i].x, spots[i].y, { cityId: city.id });   // 兵種比新時代落後一個時代，給玩家準備的空間
  events.push(`🚨 ${size} 支入侵者從 (${origin.x}, ${origin.y}) 一帶攻向${city.name}！`);
}
export function invasionCountdown(){
  const inv = state.enemies?.invasion;
  return inv ? { turns: Math.max(0, inv.turn - state.turn), city: cityById(inv.cityId), era: ERAS[inv.era] } : null;
}

// ----- 敵人移動與攻擊 -----
// 只走陸地，不能穿過其他單位；回傳預算內最接近目標的格子
function stepToward(foe, goal, budget){
  const blocked = new Set([...(state.units || []).map(u => key(u.x, u.y)), ...state.enemies.units.filter(u => u !== foe).map(u => key(u.x, u.y)), ...state.enemies.camps.map(c => key(c.x, c.y))]);
  blocked.delete(key(foe.x, foe.y));
  const start = key(foe.x, foe.y);
  const dists = new Map([[start, 0]]), pending = [start];
  let best = { k: start, d: dist(foe, goal), cost: 0 };
  while(pending.length){
    pending.sort((a, b) => dists.get(a) - dists.get(b));
    const cur = pending.shift();
    const [x, y] = cur.split(',').map(Number);
    const d = dist({ x, y }, goal);
    if(d < best.d || (d === best.d && dists.get(cur) < best.cost)) best = { k: cur, d, cost: dists.get(cur) };
    for(const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]){
      const nx = x + dx, ny = y + dy, nk = key(nx, ny), c = cellAt(nx, ny);
      if(!c || blocked.has(nk)) continue;
      const cost = movementCost(c, false, foe.type);
      if(!Number.isFinite(cost)) continue;
      const nd = dists.get(cur) + cost;
      if(nd > budget || nd >= (dists.get(nk) ?? Infinity)) continue;
      dists.set(nk, nd); pending.push(nk);
    }
  }
  const [x, y] = best.k.split(',').map(Number);
  return { x, y };
}

function pickGoal(foe){
  // 1) 附近的玩家單位
  const nearUnit = (state.units || []).filter(u => dist(u, foe) <= 5).sort((a, b) => dist(a, foe) - dist(b, foe))[0];
  if(nearUnit) return { x: nearUnit.x, y: nearUnit.y, unit: true };
  // 2) 城市建築（叛軍、入侵者只找目標城市；蠻族找最近的城市）
  const here = cellAt(foe.x, foe.y);
  if(ownedCell(here) && here.building) return { x: foe.x, y: foe.y, stay: true };   // 已經在建築上：留下來佔領
  let best = null;
  const taken = enemyCellKeys();
  for(const c of state.board){
    if(!ownedCell(c) || !c.building || taken.has(key(c.x, c.y))) continue;
    if(foe.cityId && foe.side !== 'barbarian' && c.cityId !== foe.cityId) continue;
    const d = dist(c, foe);
    if((foe.side === 'barbarian' ? d <= 20 : true) && (!best || d < best.d)) best = { c, d };
  }
  if(best) return { x: best.c.x, y: best.c.y };
  const camp = state.enemies.camps.find(c => c.id === foe.campId);
  return camp ? { x: camp.x, y: camp.y, home: true } : null;
}

function actEnemy(foe, events){
  const type = UNIT_TYPES[foe.type];
  if(!type?.military) return;
  const range = rangeOf(type);
  const goal = pickGoal(foe);
  if(goal && !goal.stay && !(goal.unit && dist(foe, goal) <= range) && !(goal.home && dist(foe, goal) <= 2)){
    const s = stepToward(foe, goal, type.movement);
    foe.x = s.x; foe.y = s.y;
  }
  // 攻擊射程內最近的玩家單位
  const victim = (state.units || []).filter(u => dist(u, foe) <= range).sort((a, b) => dist(a, foe) - dist(b, foe))[0];
  if(!victim) return;
  const defender = playerDefenderAt(victim.x, victim.y);
  const dtype = UNIT_TYPES[defender.type];
  if(!dtype.military){
    state.units = state.units.filter(u => u !== defender);
    if(state.selectedUnitId === defender.id) state.selectedUnitId = null;
    events.push(`💀 ${enemyName(foe)}擄走了你的${dtype.name}（${defender.x}, ${defender.y}）！`);
    return;
  }
  const ratio = type.military.atk * hpFactor(foe) / Math.max(0.1, playerDefensePower(defender));
  const dealt = Math.max(1, rollDamage(ratio));
  const taken = range > 1 ? 0 : rollDamage(1 / ratio);
  defender.hp = unitHp(defender) - dealt;
  defender.lastCombatTurn = state.turn;
  foe.hp = unitHp(foe) - taken;
  events.push(`☠️ ${enemyName(foe)}攻擊你的${dtype.name}：造成 ${dealt} 傷害${taken ? `，自己受到 ${taken} 傷害` : ''}。`);
  if(defender.hp <= 0){
    state.units = state.units.filter(u => u !== defender);
    if(state.selectedUnitId === defender.id) state.selectedUnitId = null;
    events.push(`💀 你的${dtype.name}陣亡了。`);
  }
  if(foe.hp <= 0){
    state.enemies.units = state.enemies.units.filter(u => u !== foe);
    events.push(`🏆 ${enemyName(foe)}在反擊中被消滅。`);
  }
}

// 開發者 / 測試用
export function debugSpawnCamp(x, y){
  const e = ensureEnemies();
  const camp = { id: `camp-${e.nextId++}`, x, y, hp: MAX_HP, maxHp: MAX_HP, timer: 1 };
  e.camps.push(camp);
  return camp;
}
export function debugSpawnEnemy(side, type, x, y, extra = {}){ ensureEnemies(); return addEnemy(side, type, x, y, extra); }

// 存檔載入時整理
export function sanitizeEnemies(){
  const e = ensureEnemies();
  const okPos = o => Number.isInteger(o?.x) && Number.isInteger(o?.y) && o.x >= 0 && o.y >= 0 && o.x < SIZE && o.y < SIZE;
  const fixHp = o => ({ ...o, maxHp: unitMaxHp(o), hp: Math.max(1, Math.min(unitMaxHp(o), unitHp(o))) });
  e.camps = e.camps.filter(okPos).map(fixHp);
  e.units = e.units.filter(u => okPos(u) && UNIT_TYPES[u.type]?.military && SIDE_NAMES[u.side]).map(fixHp);
  if(e.invasion && !(Number.isInteger(e.invasion.turn) && cityById(e.invasion.cityId))) e.invasion = null;
  state.destroyedWonders = state.destroyedWonders.filter(id => CARDS[id]);
}
