// ============================================================================
//  地塊特殊資源（資料在 config.js 的 RESOURCES）
// ============================================================================
//  cell.resource   資源 id 或 null（地圖生成時寫入，見 mapgen.js 的 placeResources）
//  戰略資源要研究 revealTech 才看得到；看不到的資源不顯示，也沒有加成。
// ============================================================================
import { RESOURCES, TECH_TREE, CARDS, OUTPUTS } from './config.js';

export function isResourceRevealed(id){
  const r = RESOURCES[id];
  return !!r && (!r.revealTech || !!TECH_TREE[r.revealTech]?.unlocked);
}

// 這一格「看得到」的資源資料（沒有或還看不到 → null）
export function visibleResource(cell){
  return cell?.resource && isResourceRevealed(cell.resource) ? RESOURCES[cell.resource] : null;
}

// 這座建築能不能吃到資源加成
export function resourceMatches(res, buildingId){
  return !!res && !!buildingId && res.buildingTypes.includes(CARDS[buildingId]?.type);
}

// 一段說明文字，例如「🌾 小麥：糧食類建築 +2 糧食」
export function describeResource(res){
  const bonus = Object.entries(res.bonus).map(([k, v]) => `+${v} ${OUTPUTS[k]?.label || k}`).join('、');
  return `${res.emoji} ${res.name}：${res.buildingTypes.join('／')}類建築 ${bonus}`;
}
