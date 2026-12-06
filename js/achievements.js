import { state } from './state.js';
import { sumCities } from './cities.js';
import { CARDS, TECH_TREE, CULTURE_TREE } from './config.js';

// ============================================================================
//  成就：像 Minecraft 的「進度」，每個遊戲階段給玩家幾個可以做的事，兼作引導。
//  stage 決定分組與顯示順序；hidden 的成就解鎖前只顯示「？？？」。
//  事件型計數放在 state.stats（任務完成數、商隊來回次數），其他都直接從遊戲狀態推算。
//  開發者模式也會累計成就（方便測試）。
// ============================================================================

export const ACHIEVEMENT_STAGES = [
  { id: 1, title: '🌱 起步：建立家園', hint: '蓋起第一批建築、學會第一項技術' },
  { id: 2, title: '🏘️ 成長：擴大城市', hint: '拓展城市、派出商隊、選擇信仰' },
  { id: 3, title: '🏛️ 繁榮：打造文明', hint: '奇觀、信仰與知識的累積' },
  { id: 4, title: '🚀 巔峰：邁向終局', hint: '時代演進與最終的勝利' }
];

const stat = key => Number(state.stats?.[key]) || 0;
const builtCount = () => Math.max(0, state.board.filter(cell => cell.building).length - (state.achievementStartingBuildingCount || 0));
const uniqueBuildingCount = () => new Set(state.board.filter(cell => cell.building && !(state.achievementStartingBuildingTypes || []).includes(cell.building)).map(cell => cell.building)).size;
const learned = (ids, tree) => (ids || []).filter(id => (tree[id]?.cost || 0) > 0).length;
const techsLearned = () => learned(state.unlockedTechs, TECH_TREE);
const culturesLearned = () => learned(state.unlockedCultures, CULTURE_TREE);
const unlockedKnowledgeCount = () => techsLearned() + culturesLearned();
const highestBuildingLevel = () => Math.max(0, ...state.board.filter(cell => cell.building).map(cell => cell.level || 1));
const wonderCount = () => state.board.filter(cell => cell.building && CARDS[cell.building]?.rarity === 'wonder').length;
const exploredPercent = () => { const n = state.board.length || 1; return Math.floor(state.board.filter(c => c.explored).length / n * 100); };
const cityCount = () => (state.cities || []).length;
const religionLevelNow = () => { const r = state.religion || {}; return r.chosen ? Number(r.levels?.[r.chosen]) || 0 : 0; };
const affixCount = () => (state.religion?.affixes || []).length;
const renamedCity = () => (state.cities || []).some(c => c.name !== (c.isCapital ? '首都' : `城市 ${c.id}`)) ? 1 : 0;
const hasTech = id => TECH_TREE[id]?.unlocked || (state.unlockedTechs || []).includes(id) ? 1 : 0;
const hasCulture = id => CULTURE_TREE[id]?.unlocked || (state.unlockedCultures || []).includes(id) ? 1 : 0;
const cap = (value, target) => [Math.min(Math.floor(value), target), target];

export const ACHIEVEMENTS = [
  // ---- 階段 1：起步 ----
  { id: 'first_building', stage: 1, title: '城市的第一塊磚', description: '建造第一座建築（打出手牌放到地圖上）。', points: 3, progress: () => cap(builtCount(), 1) },
  { id: 'first_tech', stage: 1, title: '靈光一閃', description: '在「科技」分頁解鎖第一項科技。', points: 3, progress: () => cap(techsLearned(), 1) },
  { id: 'first_culture', stage: 1, title: '文化的種子', description: '在「文化」分頁解鎖第一項文化。', points: 3, progress: () => cap(culturesLearned(), 1) },
  { id: 'first_mission', stage: 1, title: '接下委託', description: '在「任務」分頁領取第一份任務獎勵。', points: 3, progress: () => cap(stat('missionsDone'), 1) },
  { id: 'chain_foundation', stage: 1, title: '奠基完成', description: '完成「城市奠基」任務鏈的全部 5 步。', points: 5, progress: () => cap(state.missionChains?.foundation || 0, 5) },
  { id: 'explore_3', stage: 1, title: '走出城門', description: '用斥候或城市領地探索 3% 的地圖。', points: 3, progress: () => cap(exploredPercent(), 3) },
  { id: 'full_granary', stage: 1, title: '糧倉滿滿', description: '存糧累積至 30。', points: 3, progress: () => cap(Math.floor(sumCities('storedFood')), 30) },
  { id: 'busy_city', stage: 1, title: '街坊開始熱鬧', description: '同時建成 5 座建築。', points: 5, progress: () => cap(builtCount(), 5) },

  // ---- 階段 2：成長 ----
  { id: 'city_diversity', stage: 2, title: '百業俱興', description: '建造 5 種不同的建築。', points: 5, progress: () => cap(uniqueBuildingCount(), 5) },
  { id: 'found_city', stage: 2, title: '開枝散葉', description: '派出開拓者，建立第 2 座城市。', points: 8, progress: () => cap(cityCount(), 2) },
  { id: 'rename_city', stage: 2, title: '名正言順', description: '替任一座城市改名。', points: 3, progress: () => cap(renamedCity(), 1) },
  { id: 'first_trade', stage: 2, title: '商路初開', description: '派商人完成第一次貿易任務（需要 2 座以上城市）。', points: 8, progress: () => cap(stat('merchantTrips'), 1) },
  { id: 'pick_religion', stage: 2, title: '信仰之路', description: '在「宗教」分頁選擇你的宗教。', points: 5, progress: () => cap(state.religion?.chosen ? 1 : 0, 1) },
  { id: 'scholar_city', stage: 2, title: '學城風氣', description: '累計解鎖 6 項科技與文化。', points: 5, progress: () => cap(unlockedKnowledgeCount(), 6) },
  { id: 'rich_city', stage: 2, title: '金庫充盈', description: '持有 100 枚金幣。', points: 5, progress: () => cap(state.gold || 0, 100) },
  { id: 'turn_25', stage: 2, title: '站穩腳跟', description: '撐過第 25 回合。', points: 5, progress: () => cap(state.turn || 0, 25) },
  { id: 'early_rich', stage: 2, hidden: true, title: '第一桶金', description: '在第 30 回合以前累積 150 枚金幣。', points: 8, progress: () => [(state.turn || 0) <= 30 ? Math.min(Math.floor(state.gold || 0), 150) : 0, 150] },

  // ---- 階段 3：繁榮 ----
  { id: 'master_builder', stage: 3, title: '地標建築', description: '將任一建築升級至 Lv.3。', points: 10, progress: () => cap(highestBuildingLevel(), 3) },
  { id: 'large_population', stage: 3, title: '人口大城', description: '人口上限達到 20。', points: 10, progress: () => cap(sumCities('maxPopulation'), 20) },
  { id: 'four_cities', stage: 3, title: '星羅棋佈', description: '擁有 4 座城市。', points: 10, progress: () => cap(cityCount(), 4) },
  { id: 'trade_10', stage: 3, title: '絲路商人', description: '累計完成 10 次貿易任務。', points: 10, progress: () => cap(stat('merchantTrips'), 10) },
  { id: 'religion_lv3', stage: 3, title: '虔誠', description: '將你的宗教升到 Lv.3。', points: 10, progress: () => cap(religionLevelNow(), 3) },
  { id: 'affix_full', stage: 3, title: '全副武裝', description: '宗教 Lv.3 並裝滿 3 個副詞條。', points: 10, progress: () => cap(religionLevelNow() >= 3 ? affixCount() : 0, 3) },
  { id: 'first_wonder', stage: 3, title: '奇蹟誕生', description: '建成第一座奇觀。', points: 12, progress: () => cap(wonderCount(), 1) },
  { id: 'missions_10', stage: 3, title: '有求必應', description: '累計完成 10 個任務。', points: 10, progress: () => cap(stat('missionsDone'), 10) },
  { id: 'knowledge_15', stage: 3, title: '博學多聞', description: '累計解鎖 15 項科技與文化。', points: 10, progress: () => cap(unlockedKnowledgeCount(), 15) },
  { id: 'turn_50', stage: 3, title: '半百歲月', description: '撐過第 50 回合。', points: 8, progress: () => cap(state.turn || 0, 50) },
  { id: 'lone_capital', stage: 3, hidden: true, title: '孤高之城', description: '第 60 回合時仍只有首都一座城市。', points: 10, progress: () => [(state.turn || 0) >= 60 && cityCount() === 1 ? 1 : 0, 1] },

  // ---- 階段 4：巔峰 ----
  { id: 'wonders_3', stage: 4, title: '世界奇觀收藏家', description: '建成 3 座奇觀。', points: 15, progress: () => cap(wonderCount(), 3) },
  { id: 'era_electric', stage: 4, title: '電氣時代', description: '解鎖「電氣化」科技。', points: 15, progress: () => cap(hasTech('electrification'), 1) },
  { id: 'big_gold', stage: 4, title: '富可敵國', description: '持有 1000 枚金幣。', points: 15, progress: () => cap(state.gold || 0, 1000) },
  { id: 'knowledge_40', stage: 4, title: '文明的巔峰', description: '累計解鎖 40 項科技與文化。', points: 20, progress: () => cap(unlockedKnowledgeCount(), 40) },
  { id: 'space_age', stage: 4, title: '仰望星空', description: '解鎖「太空飛行」科技。', points: 20, progress: () => cap(hasTech('space_flight'), 1) },
  { id: 'culture_final', stage: 4, title: '文化輸出', description: '解鎖文化樹的最終節點「旅遊」。', points: 20, progress: () => cap(hasCulture('tourism'), 1) },
  { id: 'turn_100', stage: 4, title: '百年基業', description: '撐過第 100 回合。', points: 15, progress: () => cap(state.turn || 0, 100) },
  { id: 'turn_150', stage: 4, title: '長治久安', description: '撐過第 150 回合。', points: 15, progress: () => cap(state.turn || 0, 150) },
  { id: 'victory', stage: 4, title: '文明的終點', description: '以任一方式贏得勝利。', points: 25, progress: () => cap(state.victory ? 1 : 0, 1) }
];

export function updateAchievements() {
  if(!Array.isArray(state.unlockedAchievements)) state.unlockedAchievements = [];
  const newlyUnlocked = [];
  for(const achievement of ACHIEVEMENTS){
    if(state.unlockedAchievements.includes(achievement.id)) continue;
    const [current, target] = achievement.progress();
    if(current >= target){
      state.unlockedAchievements.push(achievement.id);
      newlyUnlocked.push(achievement);
    }
  }
  state.achievementScore = getAchievementScore();
  return newlyUnlocked;
}

export function getAchievementScore() {
  const unlocked = new Set(state?.unlockedAchievements || []);
  return ACHIEVEMENTS.reduce((total, achievement) => total + (unlocked.has(achievement.id) ? achievement.points : 0), 0);
}

function achievementCard(achievement, unlocked) {
  const isUnlocked = unlocked.has(achievement.id);
  const secret = achievement.hidden && !isUnlocked;
  const [current, target] = achievement.progress();
  const percent = Math.min(100, Math.floor(current / target * 100));
  return `<article class="achievement${isUnlocked ? ' unlocked' : ''}">
      <div class="achievement-icon">${isUnlocked ? '🏆' : secret ? '❔' : '🔒'}</div>
      <div class="achievement-info">
        <div class="achievement-title">${secret ? '？？？' : achievement.title}<span>+${achievement.points} ★</span></div>
        <p>${secret ? '隱藏成就：達成條件未知，用自己的方式玩下去就會發現。' : achievement.description}</p>
        <div class="progress"><i style="width:${isUnlocked ? 100 : secret ? 0 : percent}%"></i></div>
        <small>${isUnlocked ? '已解鎖' : secret ? '尚未解鎖' : `進度 ${current} / ${target}`}</small>
      </div>
    </article>`;
}

// 分頁解鎖規則：第 1 階段一開始就開放；其他階段要「該階段已有任一成就達成」或「前一階段全部完成」。
let activeStage = null;
const stageList = stage => ACHIEVEMENTS.filter(a => a.stage === stage);
const stageDone = (stage, unlocked) => stageList(stage).filter(a => unlocked.has(a.id)).length;
export function isStageUnlocked(stage, unlocked = new Set(state.unlockedAchievements || [])) {
  if(stage <= 1) return true;
  return stageDone(stage, unlocked) > 0 || stageDone(stage - 1, unlocked) >= stageList(stage - 1).length;
}

export function renderAchievements() {
  const container = document.getElementById('achievementsContainer');
  if(!container) return;
  const unlocked = new Set(state.unlockedAchievements || []);
  const score = getAchievementScore();
  document.getElementById('achievementScoreLabel').textContent = `🏆 ${score} 分 · ${unlocked.size} / ${ACHIEVEMENTS.length}`;
  if(!container.dataset.bound){
    container.dataset.bound = '1';
    container.addEventListener('click', event => {
      const tab = event.target.closest('.ach-stage-tab');
      if(!tab || tab.classList.contains('locked')) return;
      activeStage = Number(tab.dataset.stage);
      renderAchievements();
    });
  }
  // 目前分頁若還沒解鎖（換局 / 讀檔）就回到預設：第一個尚未完成的已解鎖階段
  const firstOpen = ACHIEVEMENT_STAGES.find(st => isStageUnlocked(st.id, unlocked) && stageDone(st.id, unlocked) < stageList(st.id).length) || ACHIEVEMENT_STAGES[0];
  if(activeStage === null || !isStageUnlocked(activeStage, unlocked)) activeStage = firstOpen.id;
  const tabs = ACHIEVEMENT_STAGES.map(st => {
    const open = isStageUnlocked(st.id, unlocked), done = stageDone(st.id, unlocked), total = stageList(st.id).length;
    const title = open ? `${st.hint}` : `尚未開放：達成本階段任一成就，或完成前一階段全部成就後解鎖`;
    return `<button class="ach-stage-tab${st.id === activeStage ? ' active' : ''}${open ? '' : ' locked'}" data-stage="${st.id}" title="${title}" style="flex:1;min-width:130px;padding:9px 8px;border-radius:12px;border:1px solid ${st.id === activeStage ? 'var(--gold)' : '#ffffff22'};background:${st.id === activeStage ? '#f4c86a22' : '#ffffff0a'};color:inherit;cursor:${open ? 'pointer' : 'not-allowed'};opacity:${open ? 1 : .5}">${open ? st.title : '🔒 ' + st.title.replace(/^\S+\s*/, '')}<br><small style="opacity:.75">${open ? `${done} / ${total}` : '尚未開放'}</small></button>`;
  }).join('');
  const stage = ACHIEVEMENT_STAGES.find(st => st.id === activeStage);
  const nextGoals = ACHIEVEMENTS.filter(a => !unlocked.has(a.id) && !a.hidden && isStageUnlocked(a.stage, unlocked)).slice(0, 3);
  const goalsHtml = nextGoals.length
    ? `<div class="achievement-next" style="border:1px solid var(--gold);border-radius:12px;padding:10px 14px;margin-bottom:14px;background:#f4c86a14"><b>🧭 下一步目標</b>${nextGoals.map(a => { const [c, t] = a.progress(); return `<div style="margin-top:4px">• ${a.title}：${a.description}<small style="opacity:.7">（${c} / ${t}）</small></div>`; }).join('')}</div>`
    : '';
  container.innerHTML = `<div class="ach-stage-tabs" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">${tabs}</div>${goalsHtml}<p style="margin:6px 2px 10px;opacity:.75">${stage.hint}</p>${stageList(stage.id).map(a => achievementCard(a, unlocked)).join('')}`;
}
