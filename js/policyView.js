// 政策分頁畫面（邏輯在 policy.js）
//  左邊：四個槽位直向排列；右邊：已解鎖、可使用的政策卡。
//  操作：把右邊的卡拖進左邊的槽位（槽位裡的卡也能拖到別的槽位）；
//        觸控或不方便拖曳時，也可以先點卡片、再點槽位。
import { state, message, playSound } from './state.js';
import { POLICY_CARDS, POLICY_SLOTS, POLICY_CATEGORIES, ERAS } from './config.js';
import { describeTreeEffect } from './effects.js';
import { ensurePolicyState, currentEraIndex, eraNodeCount, policyObsoleteSource, unlockedNodeCount, isPolicyUnlocked, isPolicyObsolete, policySource, slotAccepts, slotOf, changePrice, swapCost, placePolicy, removePolicy } from './policy.js';

let picked = null;   // 點選模式：目前選中的政策卡 id

const effectText = card => (card.effects || []).map(describeTreeEffect).filter(Boolean).join('<br>');
const priceText = () => { const p = changePrice(); return p.free ? '免費更換' : `${p.gold} ◈`; };
const nodeText = s => s ? `${s.kind === 'tech' ? '科技' : '文化'}「${s.node.icon || ''} ${s.node.name}」` : '';
const sourceText = id => { const s = policySource(id); return s ? `${s.kind === 'tech' ? '科技' : '文化'}「${s.node.icon || ''} ${s.node.name}」` : '尚未設定'; };

function cardHtml(id, { draggable = false, extra = '' } = {}){
  const card = POLICY_CARDS[id], cat = POLICY_CATEGORIES[card.category];
  const obsoleteNote = policyObsoleteSource(id) ? `<small class="policy-obsolete-note">⌛ 解鎖${nodeText(policyObsoleteSource(id))}後失效</small>` : '';
  return `<article class="policy-card${picked === id ? ' picked' : ''}" data-card="${id}" ${draggable ? 'draggable="true"' : ''} style="--slot-color:${cat.color}">
    <header><b>${card.icon} ${card.name}</b><span class="policy-cat">${cat.icon} ${cat.name}</span></header>
    <p>${effectText(card)}</p><small class="policy-desc">${card.desc || ''}</small>${obsoleteNote}${extra}</article>`;
}

export function renderPolicyTab(rerender){
  const root = document.querySelector('#tab-policy .section-body');
  if(!root || !state) return;
  const head = document.querySelector('#tab-policy .panel-head p');
  if(head) head.textContent = '把右邊的政策卡拖進左邊的槽位就會生效（也可以先點卡片、再點槽位）。放進空槽免費；替換或拆下要用免費更換次數或金幣。';
  const p = ensurePolicyState();
  const era = currentEraIndex(), next = ERAS[era + 1], n = unlockedNodeCount(), eraNow = eraNodeCount(era);
  if(picked && (!isPolicyUnlocked(picked) || isPolicyObsolete(picked, era))) picked = null;

  const eraBox = `<div class="policy-era"><span class="policy-era-name">${ERAS[era].icon} ${ERAS[era].name}</span>
    <span>${next ? `本時代科技 ${eraNow.tech.unlocked}／${ERAS[era].techAdvance}、文化 ${eraNow.culture.unlocked}／${ERAS[era].cultureAdvance}，任一項達標即進入 ${next.icon} ${next.name}` : `已解鎖 ${n} 個節點，已是最後一個時代`}</span>
    <span>免費更換：<b>${p.freeSwaps}</b> 次 · 沒有免費次數時，替換或拆下一張卡要 ${swapCost()} ◈</span></div>`;

  // 左：槽位（直向）
  const slots = POLICY_SLOTS.map(slot => {
    const id = p.slots[slot.id];
    const cat = slot.accepts ? POLICY_CATEGORIES[slot.accepts] : null;
    const canTakePicked = picked && slotAccepts(slot, picked) && p.slots[slot.id] !== picked;
    return `<div class="policy-slot${canTakePicked ? ' can-drop' : ''}" data-slot="${slot.id}" style="--slot-color:${cat ? cat.color : '#c084fc'}">
      <div class="policy-slot-name">${cat ? cat.icon : '✨'} ${slot.name}<small>${cat ? `只能放${cat.name}卡` : '任何政策卡都能放'}</small></div>
      ${id ? cardHtml(id, { draggable: true, extra: `<button type="button" class="subtle policy-remove" data-remove="${slot.id}">拆下（${priceText()}）</button>` })
           : '<div class="policy-slot-empty">把政策卡拖到這裡</div>'}</div>`;
  }).join('');

  // 右：已解鎖、可使用、還沒放進槽位的卡
  const allIds = Object.keys(POLICY_CARDS);
  const usable = allIds.filter(id => isPolicyUnlocked(id) && !isPolicyObsolete(id, era) && !slotOf(id));
  const locked = allIds.filter(id => !isPolicyUnlocked(id));
  const obsolete = allIds.filter(id => isPolicyUnlocked(id) && isPolicyObsolete(id, era));
  const usableHtml = usable.length
    ? Object.keys(POLICY_CATEGORIES).map(catId => usable.filter(id => POLICY_CARDS[id].category === catId).map(id => cardHtml(id, { draggable: true })).join('')).join('')
    : '<p class="policy-none">目前沒有可放入的政策卡。研究科技或文化節點來解鎖更多政策卡。</p>';
  const lockedHtml = locked.map(id => `<li>${POLICY_CARDS[id].icon} ${POLICY_CARDS[id].name}（${POLICY_CATEGORIES[POLICY_CARDS[id].category].name}）<small>🔒 需要${sourceText(id)}</small></li>`).join('');
  const obsoleteHtml = obsolete.map(id => `<li>${POLICY_CARDS[id].icon} ${POLICY_CARDS[id].name}<small>已因${nodeText(policyObsoleteSource(id))}失效</small></li>`).join('');

  root.innerHTML = `${eraBox}<div class="policy-layout">
    <div class="policy-slots">${slots}</div>
    <div class="policy-hand"><h3>可用的政策卡（${usable.length}）</h3><div class="policy-grid">${usableHtml}</div>
      ${locked.length ? `<details class="policy-more"><summary>尚未解鎖（${locked.length}）</summary><ul>${lockedHtml}</ul></details>` : ''}
      ${obsolete.length ? `<details class="policy-more"><summary>已過時（${obsolete.length}）</summary><ul>${obsoleteHtml}</ul></details>` : ''}
    </div></div>`;

  const apply = result => {
    if(!result) return;
    message(result.text, !result.ok, result.ok);
    if(result.ok){ playSound('upgrade'); picked = null; }
    rerender?.();
  };

  // 拖曳
  let dragging = null;
  root.querySelectorAll('.policy-card[draggable="true"]').forEach(el => {
    el.addEventListener('dragstart', ev => {
      dragging = el.dataset.card;
      ev.dataTransfer.setData('text/plain', dragging);
      ev.dataTransfer.effectAllowed = 'move';
      el.classList.add('dragging');
      root.querySelectorAll('.policy-slot').forEach(slotEl => {
        const slot = POLICY_SLOTS.find(s => s.id === slotEl.dataset.slot);
        slotEl.classList.toggle('can-drop', slotAccepts(slot, dragging) && p.slots[slot.id] !== dragging);
      });
    });
    el.addEventListener('dragend', () => {
      el.classList.remove('dragging');
      root.querySelectorAll('.policy-slot').forEach(slotEl => slotEl.classList.remove('can-drop', 'drag-over'));
      dragging = null;
    });
  });
  root.querySelectorAll('.policy-slot').forEach(slotEl => {
    slotEl.addEventListener('dragover', ev => {
      if(!dragging || !slotEl.classList.contains('can-drop')) return;
      ev.preventDefault();
      slotEl.classList.add('drag-over');
    });
    slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
    slotEl.addEventListener('drop', ev => {
      ev.preventDefault();
      const id = ev.dataTransfer.getData('text/plain') || dragging;
      if(id) apply(placePolicy(slotEl.dataset.slot, id));
    });
  });

  // 點選（觸控用）：點卡片選取，再點槽位放入
  root.onclick = ev => {
    const removeBtn = ev.target.closest('[data-remove]');
    if(removeBtn) return apply(removePolicy(removeBtn.dataset.remove));
    const slotEl = ev.target.closest('.policy-slot');
    const cardEl = ev.target.closest('.policy-card');
    if(slotEl && picked && (!cardEl || cardEl.dataset.card !== picked)) return apply(placePolicy(slotEl.dataset.slot, picked));
    if(cardEl){
      picked = picked === cardEl.dataset.card ? null : cardEl.dataset.card;
      if(picked) message(`已選取政策卡「${POLICY_CARDS[picked].name}」，點左邊的槽位放入。`);
      rerender?.();
    }
  };
}
