// ============================================================================
//  電力系統：解鎖「電氣化」後啟用。
// ============================================================================
//  CARDS 裡的 power 欄位：
//    power: { supply: N }                         發電建築：每回合供電 N（隨建築等級倍增）
//    power: { demand: N, bonus: { 產出: 數量 } }   用電建築：通電時多出 bonus 的產出（和一般產出一樣受工作人口影響）
//  電網以「城市」為單位：每座城市的發電量只供給自己城內的建築，不跨城。
//  沒有工作人口的用電建築不用電。電不夠時，依「每 1 點電力換到的產出價值」由高到低優先供電，同分時依座標。
//  computePower 在 effects.js 的 computeCellStats 最後呼叫，結果寫入 cell.powered 與 powerByCity。
// ============================================================================
import { CARDS, TECH_TREE } from './config.js';
import { cityOfCell } from './cities.js';

export const POWER_TECH = 'electrification';
export const powerActive = () => !!TECH_TREE[POWER_TECH]?.unlocked;

// 用使用者設定的價值比例估算優先順序（1 糧食 = 1 生產 = 1 科技 = 1 文化 = 4 金幣 = 2 信仰）
const VALUE = { food: 1, production: 1, techPoints: 1, culturePoints: 1, gold: 0.25, faithPoints: 0.5 };
const bonusValue = bonus => Object.entries(bonus || {}).reduce((t, [k, v]) => t + (VALUE[k] ?? 1) * v, 0);

// 城市 id → { supply, demand, used, powered, unpowered }
export let powerByCity = new Map();
export const cityPower = city => powerByCity.get(city?.id) || { supply: 0, demand: 0, used: 0, powered: 0, unpowered: 0 };

export function computePower(board, factor){
  powerByCity = new Map();
  for(const c of board) if(c.powered !== undefined) delete c.powered;
  if(!powerActive()) return;
  const rowOf = city => {
    if(!powerByCity.has(city.id)) powerByCity.set(city.id, { supply: 0, demand: 0, used: 0, powered: 0, unpowered: 0 });
    return powerByCity.get(city.id);
  };
  const consumers = [];
  for(const c of board){
    const p = c.building && CARDS[c.building]?.power;
    if(!p) continue;
    const city = cityOfCell(c);
    if(!city) continue;
    const row = rowOf(city);
    if(p.supply) row.supply += p.supply * Math.max(1, Number(c.level) || 1);
    if(p.demand){
      // 沒有人上班（產出倍率為 0）的建築不用電，也不佔電力
      const [output, amount] = Object.entries(p.bonus || {})[0] || ['production', 1];
      if(factor(c, output, amount) <= 0) continue;
      row.demand += p.demand;
      consumers.push({ c, row, p, value: bonusValue(p.bonus) / p.demand });
    }
  }
  consumers.sort((a, b) => b.value - a.value || a.c.y - b.c.y || a.c.x - b.c.x);
  for(const { c, row, p } of consumers){
    if(row.used + p.demand > row.supply){ c.powered = false; row.unpowered++; continue; }
    row.used += p.demand; row.powered++;
    c.powered = true;
    for(const [output, amount] of Object.entries(p.bonus || {})) c.stats[output] += amount * factor(c, output, amount);
  }
}

// 卡牌 / 建築說明用的文字
export function describePower(card, OUTPUTS){
  const p = card?.power;
  if(!p) return '';
  if(p.supply) return `⚡ 發電 ${p.supply}（隨等級倍增），電氣化後供同城建築用電`;
  const bonus = Object.entries(p.bonus || {}).map(([k, v]) => `${OUTPUTS[k]?.icon || ''}${OUTPUTS[k]?.label || k} +${v}`).join('、');
  return `🔌 用電 ${p.demand}：電氣化後若城市電力足夠，額外 ${bonus}`;
}
