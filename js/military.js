// ============================================================================
//  軍事單位：生命、維護費、升級
// ============================================================================
//  單位資料在 units.js 的 UNIT_TYPES（有 military 欄位的就是軍事單位）。
//  目前只有單位與數值；戰鬥、外敵會在之後的系統加入，到時候會用到這裡的生命欄位。
//    - 生命：軍事單位有 hp / maxHp，基本 10；在有兵營的城市訓練，生命上限 +3
//    - 維護費：每個軍事單位每回合扣 upkeep 金幣（在 game.js calculate 裡從金幣收入扣掉）
//    - 升級：有 upgradesTo 的單位，在下一代解鎖、而且有需要的戰略資源時，可以花金幣升級
// ============================================================================
import { districtUnitHp } from './districts.js';
import { state } from './state.js';
import { RESOURCES } from './config.js';
import { UNIT_TYPES, isMilitary, hasStrategicResource, isUnitUnlocked, unitUnlockText } from './units.js';

export const MAX_HP = 10;
export const BARRACKS_HP_BONUS = 3;
export const unitMaxHp = u => Number(u?.maxHp) || MAX_HP;
export const unitHp = u => Math.max(0, Number.isFinite(Number(u?.hp)) ? Number(u.hp) : unitMaxHp(u));
export const CLASS_NAMES = { melee: '近戰', ranged: '遠程', cavalry: '騎兵' };

// 新單位出生時呼叫：軍事單位設定生命；城市裡有兵營的話生命上限 +3
export function initSpawnedUnit(unit, city){
  if(!isMilitary(unit)) return unit;
  const barracks = (state.board || []).some(c => c.building === 'barracks' && c.cityId === city?.id);
  unit.maxHp = MAX_HP + (barracks ? BARRACKS_HP_BONUS : 0) + districtUnitHp(city?.id);
  unit.hp = unit.maxHp;
  return unit;
}

// 全國軍事單位每回合的維護費
export function militaryUpkeep(){
  return (state.units || []).reduce((sum, u) => sum + (UNIT_TYPES[u.type]?.upkeep || 0), 0);
}

// 需要的戰略資源（文字），例如「⛏️ 鐵」
export const resourceLabel = id => id ? `${RESOURCES[id]?.emoji || ''} ${RESOURCES[id]?.name || id}` : '';

// 升級資訊：{ id, type, cost, ok, reason } 或 null（不能升級的單位）
export function upgradeInfo(unit){
  const type = UNIT_TYPES[unit?.type];
  const nextId = type?.upgradesTo;
  const next = UNIT_TYPES[nextId];
  if(!next) return null;
  const cost = Math.max(10, (next.productionCost - type.productionCost) * 3);
  let reason = '';
  if(!isUnitUnlocked(nextId)) reason = `需要先解鎖${unitUnlockText(nextId)}`;
  else if(next.resource && !hasStrategicResource(next.resource)) reason = `城市領地內需要有${resourceLabel(next.resource)}`;
  else if((Number(unit.movesLeft) || 0) <= 0) reason = '這回合已經沒有移動力';
  else if(state.gold < cost) reason = '金幣不足';
  return { id: nextId, type: next, cost, ok: !reason, reason };
}

export function upgradeUnit(unitId){
  const unit = (state.units || []).find(u => u.id === unitId);
  const info = unit && upgradeInfo(unit);
  if(!info) return { error: '這個單位不能升級。' };
  if(!info.ok) return { error: `無法升級：${info.reason}。` };
  const ratio = unitHp(unit) / unitMaxHp(unit);
  const from = UNIT_TYPES[unit.type].name;
  state.gold -= info.cost;
  unit.type = info.id;
  unit.hp = Math.max(1, Math.round(unitMaxHp(unit) * ratio));
  unit.movesLeft = 0;
  unit.destination = null;
  return { unit, text: `⬆️ ${from}升級為${info.type.name}（花費 ${info.cost} 金幣）。` };
}

// 存檔載入時整理軍事單位的生命欄位
export function sanitizeMilitaryUnits(){
  for(const u of state.units || []){
    if(!isMilitary(u)) continue;
    u.maxHp = unitMaxHp(u);
    u.hp = Math.max(1, Math.min(u.maxHp, unitHp(u)));
  }
}
