// ============================================================================
//  偉人系統
// ============================================================================
//  - 六種偉人：大科學家／大藝術家／大工程師／大商人／大將軍／大聖人
//  - 每回合，對應類別的建築會累積該類偉人點數（每座建築 +等級；奇觀 +2 × 等級；被敵人佔領的不算）
//  - 點數達到需求就能招募；每招募一位，同類偉人的需求 × 1.5
//  - 招募後偉人會在「偉人」分頁待命，按下「使用」發揮一次性的能力（作用在目前選取的城市）
//  資料：state.greatPeople = { points:{type:n}, recruited:{type:n}, roster:[{ id, type, name }], used:[{ type, name, turn, text }], nextId }
// ============================================================================
import { districtGreatPeoplePoints } from './districts.js';
import { state } from './state.js';
import { CARDS, TECH_TREE, CULTURE_TREE } from './config.js';
import { UNIT_TYPES, isUnitUnlocked, hasStrategicResource, isMilitary } from './units.js';
import { activeCity } from './cities.js';
import { currentEraIndex } from './policy.js';
import { initSpawnedUnit, unitMaxHp } from './military.js';

const BASE_COST = 40;
const COST_GROWTH = 1.5;

export const GREAT_PEOPLE = {
  scientist: { name: '大科學家', emoji: '🔬', color: '#60a5fa', types: ['科技'],
    source: '學院區、科學園區', ability: '立刻獲得科技點，數量等於目前最便宜、可研究的科技節點費用（至少 20）。',
    names: ['阿基米德', '張衡', '祖沖之', '伽利略', '牛頓', '達爾文', '居禮夫人', '愛因斯坦', '圖靈'] },
  artist: { name: '大藝術家', emoji: '🎨', color: '#f472b6', types: ['文化', '娛樂'],
    source: '劇場區、藝文特區、娛樂區', ability: '立刻獲得文化點，數量等於目前最便宜、可解鎖的文化節點費用（至少 20）。',
    names: ['荷馬', '李白', '達文西', '米開朗基羅', '莎士比亞', '莫札特', '梵谷', '畢卡索', '卓別林'] },
  engineer: { name: '大工程師', emoji: '🛠️', color: '#f59e0b', types: ['生產', '交通'],
    source: '工業區、重工業帶、交通樞紐', ability: '目前城市立刻獲得 15 + 10 × 時代 生產力，可以加速建設佇列或奇觀。',
    names: ['伊姆霍特普', '魯班', '李春', '布魯內列斯基', '瓦特', '艾菲爾', '福特', '馮·布朗'] },
  merchant: { name: '大商人', emoji: '💰', color: '#facc15', types: ['金幣'],
    source: '商業區、金融區、港灣區', ability: '立刻獲得 50 + 25 × 時代 金幣。',
    names: ['呂不韋', '馬可·波羅', '美第奇', '富格爾', '洛克斐勒', '卡內基', '澀澤榮一'] },
  general: { name: '大將軍', emoji: '⚔️', color: '#ef4444', types: [], buildings: ['barracks', 'watchtower'],
    source: '軍營區（守備隊＋瞭望塔）', ability: '全軍恢復滿生命，並在目前城市免費招募 2 名目前能生產的最強軍事單位。',
    names: ['孫武', '亞歷山大', '漢尼拔', '凱撒', '成吉思汗', '拿破崙', '納爾遜', '朱可夫'] },
  prophet: { name: '大聖人', emoji: '🙏', color: '#a78bfa', types: ['信仰'],
    source: '聖地', ability: '立刻獲得 30 + 15 × 時代 信仰，並讓目前城市的穩定度永久 +2。',
    names: ['老子', '孔子', '玄奘', '鑑真', '聖方濟各', '聖女貞德', '甘地', '德蕾莎修女'] }
};
export const GREAT_PERSON_IDS = Object.keys(GREAT_PEOPLE);

export function ensureGreatPeople(){
  const g = state.greatPeople && typeof state.greatPeople === 'object' ? state.greatPeople : (state.greatPeople = {});
  g.points ||= {}; g.recruited ||= {};
  for(const id of GREAT_PERSON_IDS){
    g.points[id] = Math.max(0, Number(g.points[id]) || 0);
    g.recruited[id] = Math.max(0, Math.floor(Number(g.recruited[id]) || 0));
  }
  g.roster = Array.isArray(g.roster) ? g.roster.filter(p => GREAT_PEOPLE[p?.type]) : [];
  g.used = Array.isArray(g.used) ? g.used.slice(-30) : [];
  g.nextId = Number(g.nextId) || 1;
  return g;
}

export const recruitCost = id => Math.round(BASE_COST * Math.pow(COST_GROWTH, ensureGreatPeople().recruited[id] || 0));

// 每回合各類偉人點數的來源
export function greatPersonRates(){
  // 偉人點數只來自建築區：每個區每回合給「區內建築等級總和（＋高級區額外點數）」
  const rates = Object.fromEntries(GREAT_PERSON_IDS.map(id => [id, 0]));
  for(const [id, v] of Object.entries(districtGreatPeoplePoints())) if(id in rates) rates[id] += v;
  return rates;
}

// 回合結束時呼叫：累積點數，回傳提示文字
export function accrueGreatPeople(){
  const g = ensureGreatPeople();
  const rates = greatPersonRates();
  const events = [];
  for(const id of GREAT_PERSON_IDS){
    const before = g.points[id];
    g.points[id] += rates[id];
    const cost = recruitCost(id);
    if(before < cost && g.points[id] >= cost) events.push(`🌟 ${GREAT_PEOPLE[id].name}點數已達 ${cost}，可以到「偉人」分頁招募了！`);
  }
  return events;
}

export const canRecruit = id => !state.gameOver && ensureGreatPeople().points[id] >= recruitCost(id);

export function recruitGreatPerson(id){
  const g = ensureGreatPeople(), gp = GREAT_PEOPLE[id];
  if(!gp) return { error: '沒有這種偉人。' };
  if(!canRecruit(id)) return { error: `${gp.name}點數不足（需要 ${recruitCost(id)}）。` };
  g.points[id] -= recruitCost(id);
  const n = g.recruited[id]++;
  const name = gp.names[n] || `第 ${n + 1} 位${gp.name}`;
  const person = { id: `gp-${g.nextId++}`, type: id, name };
  g.roster.push(person);
  return { person, text: `🌟 ${gp.emoji} ${gp.name}「${name}」加入了你的文明！下一位${gp.name}需要 ${recruitCost(id)} 點。` };
}

// 目前最便宜、可研究的節點費用
function cheapestAvailable(tree){
  let best = Infinity;
  for(const id in tree){
    const node = tree[id];
    if(node.unlocked) continue;
    const ok = (node.requires || []).every(r => (TECH_TREE[r] || CULTURE_TREE[r])?.unlocked);
    if(ok) best = Math.min(best, Number(node.cost) || Infinity);
  }
  return Number.isFinite(best) ? best : 0;
}

// 能招募的最強軍事單位（依攻擊力）
function bestMilitaryUnit(){
  return Object.keys(UNIT_TYPES).filter(id => UNIT_TYPES[id].military && isUnitUnlocked(id) && (!UNIT_TYPES[id].resource || hasStrategicResource(UNIT_TYPES[id].resource)))
    .sort((a, b) => UNIT_TYPES[b].military.atk - UNIT_TYPES[a].military.atk)[0] || null;
}

export function useGreatPerson(personId, city = activeCity()){
  const g = ensureGreatPeople();
  const person = g.roster.find(p => p.id === personId);
  if(!person) return { error: '找不到這位偉人。' };
  if(state.gameOver) return { error: '遊戲已結束。' };
  const gp = GREAT_PEOPLE[person.type], era = currentEraIndex();
  let text = '';
  switch(person.type){
    case 'scientist': {
      const amount = Math.max(20, cheapestAvailable(TECH_TREE));
      state.techPoints = (Number(state.techPoints) || 0) + amount;
      text = `獲得 ${amount} 科技點`;
      break;
    }
    case 'artist': {
      const amount = Math.max(20, cheapestAvailable(CULTURE_TREE));
      state.culturePoints = (Number(state.culturePoints) || 0) + amount;
      text = `獲得 ${amount} 文化點`;
      break;
    }
    case 'engineer': {
      if(!city) return { error: '請先選擇一座城市。' };
      const amount = 15 + 10 * era;
      city.production = (Number(city.production) || 0) + amount;
      text = `${city.name}獲得 ${amount} 生產力`;
      break;
    }
    case 'merchant': {
      const amount = 50 + 25 * era;
      state.gold += amount;
      text = `獲得 ${amount} 金幣`;
      break;
    }
    case 'general': {
      if(!city) return { error: '請先選擇一座城市。' };
      const center = state.board.find(c => c.building === 'town_center' && c.cityId === city.id);
      if(!center) return { error: '找不到這座城市的城鎮中心。' };
      for(const u of state.units || []) if(isMilitary(u)) u.hp = unitMaxHp(u);
      const best = bestMilitaryUnit();
      if(best){
        city.nextUnitId = Number.isInteger(city.nextUnitId) && city.nextUnitId > 0 ? city.nextUnitId : 1;
        for(let i = 0; i < 2; i++) state.units.push(initSpawnedUnit({ id: `${city.id}-unit-${city.nextUnitId++}`, type: best, cityId: city.id, x: center.x, y: center.y, movesLeft: 0, destination: null }, city));
      }
      text = `全軍恢復滿生命${best ? `，並在${city.name}招募了 2 名${UNIT_TYPES[best].name}` : ''}`;
      break;
    }
    case 'prophet': {
      if(!city) return { error: '請先選擇一座城市。' };
      const amount = 30 + 15 * era;
      state.faith = (Number(state.faith) || 0) + amount;
      city.bonusStability = (Number(city.bonusStability) || 0) + 2;
      text = `獲得 ${amount} 信仰，${city.name}的穩定度永久 +2`;
      break;
    }
  }
  g.roster = g.roster.filter(p => p !== person);
  g.used.push({ type: person.type, name: person.name, turn: state.turn, text });
  return { text: `${gp.emoji} ${gp.name}「${person.name}」：${text}。` };
}

// ---------- 分頁畫面 ----------
export function renderGreatPeopleTab(onChange){
  const root = document.querySelector('#tab-greatpeople .section-body');
  if(!root || !state) return;
  const head = document.querySelector('#tab-greatpeople .panel-head p');
  if(head) head.textContent = '只有「建築區」會累積偉人點數（每回合 = 區內建築等級總和，高級區另有加成），點數夠了就能招募。每招募一位，同類偉人的需求就會提高 50%。招募後在下方按「使用」發揮能力。';
  const g = ensureGreatPeople(), rates = greatPersonRates(), city = activeCity();
  const cards = GREAT_PERSON_IDS.map(id => {
    const gp = GREAT_PEOPLE[id], cost = recruitCost(id), pts = Math.floor(g.points[id]);
    const pct = Math.min(100, Math.round(pts / cost * 100));
    const turns = rates[id] > 0 ? Math.max(0, Math.ceil((cost - pts) / rates[id])) : null;
    return `<div class="gp-card" style="--gp-color:${gp.color}">
      <div class="gp-title"><span class="gp-emoji">${gp.emoji}</span><b>${gp.name}</b><small>已招募 ${g.recruited[id]} 位</small></div>
      <div class="gp-bar"><i style="width:${pct}%"></i></div>
      <div class="gp-points">${pts} / ${cost} 點 · 每回合 +${rates[id]}${pts < cost ? (turns === null ? '（目前沒有來源）' : `（約 ${turns} 回合）`) : ''}</div>
      <small>來源：${gp.source}</small>
      <small>能力：${gp.ability}</small>
      <button class="primary" data-gp-recruit="${id}" ${canRecruit(id) ? '' : 'disabled'}>招募${gp.name}</button>
    </div>`;
  }).join('');
  const roster = g.roster.length ? g.roster.map(p => {
    const gp = GREAT_PEOPLE[p.type];
    return `<div class="gp-person"><span class="gp-emoji">${gp.emoji}</span><div><b>${p.name}</b><small>${gp.name} · ${gp.ability}</small></div><button class="primary" data-gp-use="${p.id}" ${state.gameOver ? 'disabled' : ''}>使用${['engineer', 'general', 'prophet'].includes(p.type) && city ? `（${city.name}）` : ''}</button></div>`;
  }).join('') : '<p style="color:var(--muted)">還沒有待命的偉人。</p>';
  const used = g.used.length ? `<details class="gp-history"><summary>已使用的偉人（${g.used.length}）</summary>${g.used.slice().reverse().map(u => `<div>第 ${u.turn} 回合 · ${GREAT_PEOPLE[u.type]?.emoji || ''} ${u.name}：${u.text}</div>`).join('')}</details>` : '';
  root.innerHTML = `<div class="gp-grid">${cards}</div><h3 style="margin:14px 0 6px">待命中的偉人</h3><div class="gp-roster">${roster}</div>${used}
    <small style="color:var(--muted);display:block;margin-top:8px">大工程師、大將軍、大聖人的能力作用在目前選取的城市（在棋盤上點選該城市的格子即可切換）。</small>`;
  root.onclick = event => {
    const recruit = event.target.closest('[data-gp-recruit]');
    const use = event.target.closest('[data-gp-use]');
    if(recruit) onChange?.(recruitGreatPerson(recruit.dataset.gpRecruit));
    else if(use) onChange?.(useGreatPerson(use.dataset.gpUse));
  };
}

// 是否有偉人可以招募或待命（分頁紅點用）
export const greatPeopleReady = () => GREAT_PERSON_IDS.some(canRecruit) || ensureGreatPeople().roster.length > 0;
