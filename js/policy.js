// ============================================================================
//  政策卡與時代（核心邏輯；畫面在 policyView.js）
// ============================================================================
//  state.policies = { slots: { economy, production, development, wild }, freeSwaps, era }
//  - 放入空槽位免費；替換或拆下已放入的卡，要用掉一次免費更換，沒有就付金幣。
//  - 解鎖新政策卡（研究對應的科技 / 文化節點）時獲得一次免費更換。
//  - 時代 = 科技 + 文化已解鎖節點數；進入新時代時，過時的政策卡會自動從槽位移除。
//  這個模組不 import effects.js / game.js（effects.js 會引用這裡），避免循環相依。
// ============================================================================
import { state } from './state.js';
import { POLICY_CARDS, POLICY_SLOTS, POLICY_SWAP_COST, ERAS, TECH_TREE, CULTURE_TREE } from './config.js';

export function ensurePolicyState(){
  if(!state) return null;
  const p = state.policies ||= {};
  p.slots ||= {};
  for(const slot of POLICY_SLOTS) if(!(slot.id in p.slots) || !POLICY_CARDS[p.slots[slot.id]]) p.slots[slot.id] = null;
  p.freeSwaps = Math.max(0, Number(p.freeSwaps) || 0);
  if(!Number.isInteger(p.era)) p.era = currentEraIndex();
  return p;
}

// ---------- 時代 ----------
export function unlockedNodeCount(){
  let n = 0;
  for(const tree of [TECH_TREE, CULTURE_TREE]) for(const id in tree) if(tree[id].unlocked) n++;
  return n;
}
// 某個時代的節點解鎖狀況：{ tech:{ unlocked, total }, culture:{ unlocked, total } }
export function eraNodeCount(eraIndex){
  const count = tree => {
    let unlocked = 0, total = 0;
    for(const id in tree){
      if((tree[id].era ?? 0) !== eraIndex) continue;
      total++;
      if(tree[id].unlocked) unlocked++;
    }
    return { unlocked, total };
  };
  return { tech: count(TECH_TREE), culture: count(CULTURE_TREE) };
}
// 目前時代：科技樹解鎖目前時代的節點達到 techAdvance 個，或文化樹達到 cultureAdvance 個，就進入下一個時代（可以連續前進）
export function eraAdvanceReached(eraIndex){
  const e = ERAS[eraIndex], n = eraNodeCount(eraIndex);
  return n.tech.unlocked >= (e.techAdvance ?? Infinity) || n.culture.unlocked >= (e.cultureAdvance ?? Infinity);
}
export function currentEraIndex(){
  let era = 0;
  while(era < ERAS.length - 1 && eraAdvanceReached(era)) era++;
  return era;
}
export const currentEra = () => ERAS[currentEraIndex()];

// ---------- 政策卡狀態 ----------
// 解鎖這張政策卡的節點：{ kind:'tech'|'culture', node }（科技、文化樹都可以）
export function policySource(id){
  const nodeId = POLICY_CARDS[id]?.unlockedBy;
  if(TECH_TREE[nodeId]) return { kind: 'tech', node: TECH_TREE[nodeId] };
  if(CULTURE_TREE[nodeId]) return { kind: 'culture', node: CULTURE_TREE[nodeId] };
  return null;
}
export const isPolicyUnlocked = id => !!policySource(id)?.node.unlocked;
// 讓這張政策卡失效的節點：{ kind:'tech'|'culture', node }；沒有設定 obsoletedBy 就回傳 null
export function policyObsoleteSource(id){
  const nodeId = POLICY_CARDS[id]?.obsoletedBy;
  if(TECH_TREE[nodeId]) return { kind: 'tech', node: TECH_TREE[nodeId] };
  if(CULTURE_TREE[nodeId]) return { kind: 'culture', node: CULTURE_TREE[nodeId] };
  return null;
}
// 解鎖 obsoletedBy 指定的節點後失效（第二個參數保留給舊的呼叫方式，已不使用）
export const isPolicyObsolete = (id, _era) => !!policyObsoleteSource(id)?.node.unlocked;
export const slotAccepts = (slot, id) => !slot.accepts || slot.accepts === POLICY_CARDS[id]?.category;
export const slotOf = id => POLICY_SLOTS.find(slot => state?.policies?.slots?.[slot.id] === id) || null;
export const swapCost = () => POLICY_SWAP_COST.base + POLICY_SWAP_COST.perEra * currentEraIndex();

// 目前生效的政策卡（effects.js 把它們的效果併入科技 / 文化樹效果）
export function slottedPolicyCards(){
  const slots = state?.policies?.slots;
  if(!slots) return [];
  const era = currentEraIndex();
  return POLICY_SLOTS.map(slot => slots[slot.id]).filter(id => id && POLICY_CARDS[id] && !isPolicyObsolete(id, era)).map(id => ({ id, ...POLICY_CARDS[id] }));
}

// 「改動已放入的卡」要付的代價：{ free:true } 或 { gold:n }
export function changePrice(){
  const p = ensurePolicyState();
  return p && p.freeSwaps > 0 ? { free: true } : { gold: swapCost() };
}
function payForChange(){
  const p = ensurePolicyState(), price = changePrice();
  if(price.free){ p.freeSwaps--; return { ok: true, text: '使用 1 次免費更換' }; }
  if(state.gold < price.gold) return { ok: false, text: `金幣不足：更換政策需要 ${price.gold} ◈。` };
  state.gold -= price.gold;
  return { ok: true, text: `花費 ${price.gold} ◈` };
}

// 把政策卡放進槽位（卡片原本在別的槽位會一併移過來）
export function placePolicy(slotId, cardId){
  const p = ensurePolicyState();
  const slot = POLICY_SLOTS.find(s => s.id === slotId), card = POLICY_CARDS[cardId];
  if(!p || !slot || !card) return { ok: false, text: '找不到這個槽位或政策卡。' };
  if(state.gameOver) return { ok: false, text: '遊戲已結束。' };
  if(!isPolicyUnlocked(cardId)) return { ok: false, text: `${card.name} 尚未解鎖。` };
  if(isPolicyObsolete(cardId)) return { ok: false, text: `${card.name} 已經過時，無法再使用。` };
  if(!slotAccepts(slot, cardId)) return { ok: false, text: `${slot.name} 不能放這種政策卡。` };
  if(p.slots[slotId] === cardId) return { ok: false, text: `${card.name} 已經在 ${slot.name}。` };
  const from = slotOf(cardId);
  const needsPay = !!p.slots[slotId] || !!from;   // 替換掉別張卡，或把卡從另一格移過來，都算更換
  let paid = { text: '免費放入' };
  if(needsPay){ paid = payForChange(); if(!paid.ok) return paid; }
  if(from) p.slots[from.id] = null;
  const replaced = p.slots[slotId];
  p.slots[slotId] = cardId;
  return { ok: true, text: `${card.icon} ${card.name} 放入${slot.name}${replaced ? `（取代 ${POLICY_CARDS[replaced].name}）` : ''}，${paid.text}。` };
}

export function removePolicy(slotId){
  const p = ensurePolicyState();
  const slot = POLICY_SLOTS.find(s => s.id === slotId), id = p?.slots?.[slotId];
  if(!slot || !id) return { ok: false, text: '這個槽位是空的。' };
  if(state.gameOver) return { ok: false, text: '遊戲已結束。' };
  const paid = payForChange();
  if(!paid.ok) return paid;
  p.slots[slotId] = null;
  return { ok: true, text: `從${slot.name}拆下 ${POLICY_CARDS[id].name}，${paid.text}。` };
}

// 研究到會解鎖政策卡的科技 / 文化節點時呼叫：回傳解鎖的卡（沒有就是空陣列）
export function onPolicyNodeUnlocked(nodeId){
  const cards = Object.keys(POLICY_CARDS).filter(id => POLICY_CARDS[id].unlockedBy === nodeId);
  if(cards.length){
    const p = ensurePolicyState();
    if(p) p.freeSwaps += 1;
  }
  return cards;
}

// 每次重繪前呼叫：檢查是否進入新時代，並移除過時的政策卡。回傳要寫進紀錄的文字
export function syncPolicies(){
  const p = ensurePolicyState();
  if(!p) return [];
  const events = [];
  const era = currentEraIndex();
  if(era > p.era){
    for(let i = p.era + 1; i <= era; i++) events.push(`${ERAS[i].icon} 進入${ERAS[i].name}！`);
    p.era = era;
  } else if(era < p.era) p.era = era;   // 讀檔或開發者模式退回節點時跟著調整
  for(const slot of POLICY_SLOTS){
    const id = p.slots[slot.id];
    if(id && isPolicyObsolete(id, era)){
      p.slots[slot.id] = null;
      events.push(`📋 政策「${POLICY_CARDS[id].name}」因為解鎖了「${policyObsoleteSource(id).node.name}」而失效，自動從${slot.name}移除。`);
    }
  }
  return events;
}
