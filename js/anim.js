// ============================================================================
//  動畫小工具：浮動提示（toast）與元素脈衝光圈。全部用 Web Animations API，不需要額外 CSS。
// ============================================================================

// 螢幕上方中央的提示框，會依序往下疊，幾秒後自動淡出
export function showToast(html, { color = '#f4c86a', ms = 3600, icon = '' } = {}){
  let stack = document.getElementById('toastStack');
  if(!stack){
    stack = document.createElement('div');
    stack.id = 'toastStack';
    stack.style.cssText = 'position:fixed;top:78px;left:50%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none';
    document.body.appendChild(stack);
  }
  const toast = document.createElement('div');
  toast.style.cssText = `display:flex;gap:10px;align-items:center;max-width:min(560px,90vw);padding:10px 16px;border-radius:14px;border:1px solid ${color};background:#17252ef2;color:var(--text);box-shadow:0 8px 28px #0009,0 0 22px ${color}55;backdrop-filter:blur(6px);font-size:14px;line-height:1.45`;
  toast.innerHTML = `${icon ? `<span style="font-size:26px;line-height:1">${icon}</span>` : ''}<div>${html}</div>`;
  stack.appendChild(toast);
  toast.animate([{ opacity: 0, transform: 'translateY(-18px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'both' });
  setTimeout(() => {
    toast.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 400, fill: 'forwards' }).onfinish = () => toast.remove();
  }, ms);
  return toast;
}

// 讓某個元素像被「點亮」：輕微放大 + 外擴的光圈（可重複呼叫）
export function pulseElement(el, color = '#f4c86a'){
  if(!el) return;
  el.animate([
    { transform: 'scale(1)', boxShadow: `0 0 0 0 ${color}cc` },
    { transform: 'scale(1.14)', boxShadow: `0 0 0 14px ${color}00`, offset: .55 },
    { transform: 'scale(1)', boxShadow: `0 0 0 0 ${color}00` }
  ], { duration: 900, easing: 'ease-out' });
}

// ----- 棋盤特效：建造 / 升級 -----
// 每次重畫棋盤時，和上一次的建築狀態比對：新出現的建築 → 'build'，同一座建築等級提高 → 'upgrade'。
// 不需要在遊戲邏輯裡加任何呼叫（手牌建造、生產完工、奇觀完工都會自動觸發）；換新地圖 / 讀檔時只記錄、不播放。
let prevBoardRef = null, prevBuildings = new Map();
export function detectBuildFx(board, emojiOf){
  const now = new Map();
  for(const c of board || []) if(c.building) now.set(c.y * 1000 + c.x, `${c.building}|${c.level || 1}`);
  const list = [];
  if(prevBoardRef === board){
    for(const c of board){
      if(!c.building) continue;
      const value = now.get(c.y * 1000 + c.x), old = prevBuildings.get(c.y * 1000 + c.x);
      if(old === value) continue;
      const sameBuilding = old && old.split('|')[0] === c.building;
      list.push({ x: c.x, y: c.y, kind: sameBuilding ? 'upgrade' : 'build', emoji: emojiOf?.(c.building) || '🏛️', level: c.level || 1 });
    }
  }
  prevBoardRef = board;
  prevBuildings = now;
  return list.slice(0, 8);
}

// 在棋盤上方蓋一層透明圖層播放特效；格子大小 = 棋盤寬度 / 視窗格數
export function playCellFx(boardEl, vp, list){
  const visible = list.filter(f => f.x >= vp.x0 && f.x < vp.x0 + vp.w && f.y >= vp.y0 && f.y < vp.y0 + vp.w);
  if(!boardEl || !visible.length) return;
  boardEl.querySelector('.cell-fx-layer')?.remove();
  const layer = document.createElement('div');
  layer.className = 'cell-fx-layer';
  layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden';
  boardEl.appendChild(layer);
  const cs = boardEl.clientWidth / vp.w;
  for(const f of visible){
    const upgrade = f.kind === 'upgrade', color = upgrade ? '#75d6a4' : '#f4c86a';
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:${(f.x - vp.x0) * cs}px;top:${(f.y - vp.y0) * cs}px;width:${cs}px;height:${cs}px;display:grid;place-items:center`;
    box.innerHTML = `<i style="position:absolute;inset:8%;border:3px solid ${color};border-radius:22%"></i>` +
      `<span style="font-size:${Math.max(10, cs * .62)}px;line-height:1">${f.emoji}</span>` +
      (upgrade ? `<b style="position:absolute;top:-4%;font-size:${Math.max(9, cs * .24)}px;color:${color};text-shadow:0 1px 3px #000;white-space:nowrap">▲ Lv.${f.level}</b>` : '');
    layer.appendChild(box);
    const [ring, emoji, label] = box.children;
    ring.animate([{ transform: 'scale(.4)', opacity: .95 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 700, easing: 'ease-out', fill: 'forwards' });
    emoji.animate(upgrade
      ? [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 1, offset: .35 }, { transform: 'scale(1)', opacity: 0 }]
      : [{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1.45)', opacity: 1, offset: .5 }, { transform: 'scale(1)', opacity: 0 }],
      { duration: 800, easing: 'ease-out', fill: 'forwards' });
    label?.animate([{ transform: 'translateY(0)', opacity: 0 }, { transform: `translateY(${-cs * .35}px)`, opacity: 1, offset: .3 }, { transform: `translateY(${-cs * .8}px)`, opacity: 0 }], { duration: 1000, easing: 'ease-out', fill: 'forwards' });
  }
  setTimeout(() => layer.remove(), 1100);
}

// ----- 頂部資源數字：增加 / 減少時跳動、變色，並在上方飄出變化量 -----
// ids：要監看的元素 id（取文字開頭的整數比較）；token：每局不同的物件（換新局 / 讀檔時只記錄、不播放）
const lastStatValues = new Map();
let statToken = null;
export function flashStats(ids, token){
  const silent = statToken !== token;
  statToken = token;
  for(const id of ids){
    const el = document.getElementById(id);
    if(!el) continue;
    const value = parseInt(el.textContent, 10);
    if(Number.isNaN(value)) continue;
    const prev = lastStatValues.get(id);
    lastStatValues.set(id, value);
    if(silent || prev === undefined || prev === value) continue;
    const up = value > prev, color = up ? '#75d6a4' : '#ff8f88';
    el.animate([{ transform: 'scale(1)', color }, { transform: 'scale(1.28)', color, offset: .3 }, { transform: 'scale(1)' }],
      { duration: 650, easing: 'ease-out' });
    const card = el.parentElement;
    if(card){
      if(getComputedStyle(card).position === 'static') card.style.position = 'relative';
      const tag = document.createElement('b');
      tag.textContent = `${up ? '+' : '−'}${Math.abs(value - prev)}`;
      tag.style.cssText = `position:absolute;right:8px;top:4px;color:${color};font-size:13px;text-shadow:0 1px 3px #000;pointer-events:none;z-index:3`;
      card.appendChild(tag);
      tag.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)', offset: .2 }, { opacity: 0, transform: 'translateY(-14px)' }],
        { duration: 1100, easing: 'ease-out' }).onfinish = () => tag.remove();
    }
  }
}

// ----- #5 回合橫幅：結束回合時，畫面中央掃過「第 N 回合」 -----
export function showTurnBanner(turn){
  const el = document.createElement('div');
  el.textContent = `第 ${turn} 回合`;
  el.style.cssText = 'position:fixed;left:0;right:0;top:38%;text-align:center;z-index:70;pointer-events:none;font-size:44px;font-weight:800;letter-spacing:6px;color:#f4e3b0;text-shadow:0 3px 18px #000c,0 0 28px #f4c86a88;background:linear-gradient(90deg,transparent,#0d171dcc 25%,#0d171dcc 75%,transparent);padding:14px 0';
  document.body.appendChild(el);
  el.animate([
    { opacity: 0, transform: 'translateX(-14vw) scaleY(.6)' },
    { opacity: 1, transform: 'none', offset: .25 },
    { opacity: 1, transform: 'none', offset: .65 },
    { opacity: 0, transform: 'translateX(14vw) scaleY(.6)' }
  ], { duration: 1100, easing: 'ease-in-out' }).onfinish = () => el.remove();
}

// ----- #6 彩帶：從畫面上方灑下 -----
export function confetti(count = 36){
  const colors = ['#f4c86a', '#75d6a4', '#7fc6ff', '#ff8f88', '#d9a8ff'];
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;z-index:75;pointer-events:none;overflow:hidden';
  document.body.appendChild(layer);
  for(let i = 0; i < count; i++){
    const p = document.createElement('i');
    const size = 6 + Math.random() * 7;
    p.style.cssText = `position:absolute;left:${10 + Math.random() * 80}vw;top:-20px;width:${size}px;height:${size * 1.6}px;background:${colors[i % colors.length]};border-radius:2px`;
    layer.appendChild(p);
    const dx = (Math.random() - .5) * 220, fall = innerHeight * (.55 + Math.random() * .4);
    p.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx}px,${fall}px) rotate(${360 + Math.random() * 540}deg)`, opacity: 0 }
    ], { duration: 1400 + Math.random() * 900, delay: Math.random() * 300, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'forwards' });
  }
  setTimeout(() => layer.remove(), 2800);
}

// ----- #7 單位移動滑行：重畫後，位置變了的單位標記從舊格滑到新格 -----
let prevUnitRef = null, prevUnitPos = new Map();
export function slideUnits(units, boardEl, vp){
  const moves = [];
  if(prevUnitRef === units){
    for(const u of units){
      const old = prevUnitPos.get(u.id);
      if(old && (old.x !== u.x || old.y !== u.y)) moves.push({ id: u.id, dx: old.x - u.x, dy: old.y - u.y });
    }
  }
  prevUnitRef = units;
  prevUnitPos = new Map(units.map(u => [u.id, { x: u.x, y: u.y }]));
  if(!boardEl || !vp || !moves.length) return;
  const cs = boardEl.clientWidth / vp.w;
  for(const m of moves){
    const el = boardEl.querySelector(`.unit-marker[data-unit-id="${m.id}"]`);
    if(!el || Math.abs(m.dx) + Math.abs(m.dy) > 12) continue;
    const cell = el.closest('.cell, [class*="cell"]') || el.parentElement;
    if(cell) cell.style.zIndex = 8;
    el.animate([{ transform: `translate(${m.dx * cs}px,${m.dy * cs}px)` }, { transform: 'translate(0,0)' }], { duration: 420, easing: 'ease-in-out' })
      .onfinish = () => { if(cell) cell.style.zIndex = ''; };
  }
}

// ----- #8 宗教升級 / 詞條裝備：整塊發光 + 粒子星光 -----
export function glowElement(el, color = '#d9a8ff'){
  if(!el) return;
  el.animate([
    { boxShadow: `0 0 0 0 ${color}00, inset 0 0 0 0 ${color}00`, filter: 'brightness(1)' },
    { boxShadow: `0 0 26px 6px ${color}cc, inset 0 0 18px 2px ${color}66`, filter: 'brightness(1.35)', offset: .35 },
    { boxShadow: `0 0 0 0 ${color}00, inset 0 0 0 0 ${color}00`, filter: 'brightness(1)' }
  ], { duration: 1100, easing: 'ease-out' });
  const r = el.getBoundingClientRect();
  for(let i = 0; i < 10; i++){
    const s = document.createElement('span');
    s.textContent = '✦';
    s.style.cssText = `position:fixed;left:${r.left + Math.random() * r.width}px;top:${r.top + r.height * .6}px;color:${color};font-size:${10 + Math.random() * 10}px;pointer-events:none;z-index:70;text-shadow:0 0 8px ${color}`;
    document.body.appendChild(s);
    s.animate([{ transform: 'translateY(0) scale(.5)', opacity: 1 }, { transform: `translateY(${-30 - Math.random() * 50}px) scale(1.2)`, opacity: 0 }], { duration: 800 + Math.random() * 500, delay: Math.random() * 200, easing: 'ease-out', fill: 'forwards' }).onfinish = () => s.remove();
  }
}
