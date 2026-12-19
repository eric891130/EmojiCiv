// ============================================================================
//  地圖檢視：大地圖的「縮放檔位」與平移，以及遠景用的 Canvas 繪製
// ============================================================================
//  檔位 = 畫面一次顯示多少格（邊長）。檔位越大，能看到的範圍越廣，但顯示的資訊越少（能見度降低）：
//    12   詳細：和原本一樣，每格都是完整的按鈕（建築、產出、人口、領地邊線、單位）
//    24   近景：Canvas，地塊顏色、河流、領地邊線、建築圖示、單位
//    50   遠景：Canvas，地塊顏色、河流、領地邊線、建築與單位小圓點
//    100  全圖：Canvas，只有地塊顏色與河流（另外標出城鎮中心位置，才找得到自己的城）
//  地圖比檔位小時，該檔位不會出現（12×12 的地圖只有「詳細」一檔，行為與舊版完全相同）。
//  這個模組只管「看哪一塊、怎麼畫」，不修改遊戲狀態。
// ============================================================================
import { SIZE } from './config.js';

export const ZOOM_LEVELS = [
  { size: 12,  label: '詳細', detail: 'full' },
  { size: 24,  label: '近景', detail: 'icons' },
  { size: 50,  label: '遠景', detail: 'blocks' },
  { size: 100, label: '全圖', detail: 'colors' }
];

const view = { board: null, level: 0, x0: 0, y0: 0 };
// 縮放的中心：有選取單位 / 格子就以它為中心，沒有才用目前畫面中心（由 render.js 設定）
let focusFn = null;
export function setFocusProvider(fn){ focusFn = fn; }
// 檔位是否已解鎖（由 render.js 依科技 / 文化設定）；詳細檔位永遠可用
let unlockCheck = () => true;
export function setZoomUnlockCheck(fn){ unlockCheck = fn; }
export const isLevelUnlocked = index => {
  const z = availableLevels()[index];
  return !!z && (z.detail === 'full' || unlockCheck(z.detail));
};
let onChange = null;
export function setViewChangeHandler(fn){ onChange = fn; }
const notify = () => { if(onChange) onChange(); };

export function availableLevels(){
  const levels = ZOOM_LEVELS.filter(z => z.size <= SIZE);
  return levels.length ? levels : [{ size: SIZE, label: '詳細', detail: 'full' }];
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const windowSize = () => Math.min(SIZE, availableLevels()[clamp(view.level, 0, availableLevels().length - 1)].size);
function clampView(){
  const levels = availableLevels();
  view.level = clamp(view.level, 0, levels.length - 1);
  while(view.level > 0 && !isLevelUnlocked(view.level)) view.level--;   // 檔位被鎖住（例如讀到較早的存檔）就退回已解鎖的檔位
  const w = windowSize();
  view.x0 = clamp(Math.round(view.x0), 0, SIZE - w);
  view.y0 = clamp(Math.round(view.y0), 0, SIZE - w);
}

// 換了一局 / 讀了存檔（board 物件不同）就回到「詳細」並置中在首都
export function syncViewToBoard(board){
  if(view.board === board) return;
  view.board = board;
  view.level = 0;
  const capital = board.find(c => c.building === 'town_center') || board[0];
  centerOn(capital.x, capital.y, false);
}

export function getViewport(){
  clampView();
  const level = availableLevels()[view.level];
  return { x0: view.x0, y0: view.y0, w: windowSize(), level: view.level, detail: level.detail, label: level.label };
}

export function centerOn(x, y, shouldNotify = true){
  const w = windowSize();
  view.x0 = x - Math.floor(w / 2);
  view.y0 = y - Math.floor(w / 2);
  clampView();
  if(shouldNotify) notify();
}
export function setLevel(level, shouldNotify = true){
  if(!isLevelUnlocked(level)) return false;
  const w = windowSize();
  let cx = view.x0 + w / 2, cy = view.y0 + w / 2;      // 預設以目前畫面中心為基準縮放
  const focus = focusFn?.();
  if(focus){ cx = focus.x + 0.5; cy = focus.y + 0.5; }   // 有選取東西就以它為中心
  view.level = level;
  clampView();
  const nw = windowSize();
  view.x0 = cx - nw / 2; view.y0 = cy - nw / 2;
  clampView();
  if(shouldNotify) notify();
  return true;
}
export function zoomBy(delta){
  // 往放大 / 縮小的方向找下一個已解鎖的檔位
  const step = Math.sign(delta) || 1;
  for(let i = view.level + step; i >= 0 && i < availableLevels().length; i += step){
    if(isLevelUnlocked(i)){ setLevel(i); return; }
  }
}
// 平移：dx / dy 以「目前畫面寬度的比例」計算（1 = 整個畫面）
export function panBy(dx, dy, shouldNotify = true){
  const w = windowSize();
  view.x0 += dx * w; view.y0 += dy * w;
  clampView();
  if(shouldNotify) notify();
}
// 方向按鈕 / 方向鍵：一次移動一格（順便對齊整數格）
export function stepCells(dx, dy){
  view.x0 = Math.round(view.x0) + dx; view.y0 = Math.round(view.y0) + dy;
  clampView();
  notify();
}
export function panByCells(dx, dy){
  view.x0 += dx; view.y0 += dy;
  clampView();
}

// ---------- Canvas 繪製 ----------
const BIOME_COLORS = { grassland: '#527d58', forest: '#3b6b52', desert: '#c2a66a', snow: '#aebfc9', water: '#367e9b', wetland: '#438b87' };
const BUILDING_EDGE = '#10251e';

// ctx 的座標單位 = CSS 像素。cellPx = 一格的像素。
// data: { board, cityColorOf(cell)→色碼|null, emojiOf(cell)→字串|'', isTownCenter(cell), units, inspected, valid(cell)→bool, unitColor(unit) }
export function drawMap(canvas, vp, data){
  const ratio = window.devicePixelRatio || 1;
  const cssSize = canvas.clientWidth || canvas.parentElement?.clientWidth || 600;
  const px = Math.round(cssSize * ratio);
  if(canvas.width !== px || canvas.height !== px){ canvas.width = px; canvas.height = px; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const cell = cssSize / vp.w;
  ctx.clearRect(0, 0, cssSize, cssSize);
  const { board } = data, detail = vp.detail;
  const at = (x, y) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE) ? null : board[y * SIZE + x];
  const X = x => (x - vp.x0) * cell, Y = y => (y - vp.y0) * cell;

  // 1) 地塊顏色（山地、丘陵略為加深，方便辨識地勢）
  for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
    const c = at(x, y); if(!c) continue;
    ctx.fillStyle = BIOME_COLORS[c.biome] || '#527d58';
    ctx.fillRect(X(x), Y(y), Math.ceil(cell), Math.ceil(cell));
    if(c.landform === 'mountain' || c.landform === 'hill'){
      ctx.fillStyle = c.landform === 'mountain' ? 'rgba(0,0,0,.32)' : 'rgba(0,0,0,.14)';
      ctx.fillRect(X(x), Y(y), Math.ceil(cell), Math.ceil(cell));
    }
  }
  // 2) 河流（畫在格子邊上）
  ctx.strokeStyle = '#4cc3f0'; ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, cell * 0.16);
  ctx.beginPath();
  for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
    const c = at(x, y); if(!c || !c.riverEdges || !c.riverEdges.length) continue;
    const l = X(x), t = Y(y), r = l + cell, b = t + cell;
    for(const dir of c.riverEdges){
      if(dir === 'N'){ ctx.moveTo(l, t); ctx.lineTo(r, t); }
      else if(dir === 'S'){ ctx.moveTo(l, b); ctx.lineTo(r, b); }
      else if(dir === 'W'){ ctx.moveTo(l, t); ctx.lineTo(l, b); }
      else if(dir === 'E'){ ctx.moveTo(r, t); ctx.lineTo(r, b); }
    }
  }
  ctx.stroke();

  // 3) 領地邊線（近景、遠景）
  if(detail === 'icons' || detail === 'blocks'){
    ctx.lineWidth = Math.max(1.5, cell * 0.1);
    for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
      const c = at(x, y); const color = c && data.cityColorOf(c); if(!color) continue;
      ctx.strokeStyle = color; ctx.beginPath();
      const l = X(x), t = Y(y), r = l + cell, b = t + cell;
      for(const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]){
        const n = at(x + dx, y + dy);
        if(n && n.cityId === c.cityId) continue;
        if(dy === -1){ ctx.moveTo(l, t); ctx.lineTo(r, t); }
        else if(dy === 1){ ctx.moveTo(l, b); ctx.lineTo(r, b); }
        else if(dx === -1){ ctx.moveTo(l, t); ctx.lineTo(l, b); }
        else { ctx.moveTo(r, t); ctx.lineTo(r, b); }
      }
      ctx.stroke();
    }
  }

  // 3.6) 建築區外框（虛線，近景、遠景）
  if(data.districtOf && (detail === 'icons' || detail === 'blocks')){
    ctx.lineWidth = Math.max(1, cell * 0.08);
    ctx.setLineDash([Math.max(2, cell * 0.18), Math.max(2, cell * 0.12)]);
    const inset = Math.max(1, cell * 0.1);
    for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
      const c = at(x, y); const d = c && data.districtOf(c); if(!d) continue;
      ctx.strokeStyle = d.color; ctx.beginPath();
      const l = X(x) + inset, t = Y(y) + inset, r = X(x) + cell - inset, b = Y(y) + cell - inset;
      for(const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]){
        const n = at(x + dx, y + dy);
        if(n && data.districtOf(n)?.key === d.key) continue;
        if(dy === -1){ ctx.moveTo(l, t); ctx.lineTo(r, t); }
        else if(dy === 1){ ctx.moveTo(l, b); ctx.lineTo(r, b); }
        else if(dx === -1){ ctx.moveTo(l, t); ctx.lineTo(l, b); }
        else { ctx.moveTo(r, t); ctx.lineTo(r, b); }
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // 3.5) 道路（交通建築鋪出的路）
  if(data.roads && data.roads.size && detail !== 'blocks-lite'){
    ctx.strokeStyle = 'rgba(214,170,110,.9)'; ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, cell * 0.18);
    ctx.beginPath();
    for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
      if(!data.roads.has(`${x},${y}`)) continue;
      const c = at(x, y); if(!c || (data.fogOf && data.fogOf(c) === 0)) continue;
      const cx = X(x) + cell / 2, cy = Y(y) + cell / 2;
      let linked = false;
      for(const [dx, dy] of [[1, 0], [0, 1]]){
        if(!data.roads.has(`${x + dx},${y + dy}`)) continue;
        ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * cell, cy + dy * cell); linked = true;
      }
      if(!linked){ ctx.moveTo(cx, cy); ctx.lineTo(cx + 0.01, cy); }
    }
    ctx.stroke();
  }

  // 3.8) 選取單位這回合可以走到的格子：變亮並加框
  if(data.reach && data.reach.size && detail !== 'colors'){
    ctx.fillStyle = 'rgba(255,236,140,.30)'; ctx.strokeStyle = 'rgba(255,226,110,.85)';
    ctx.lineWidth = Math.max(1, cell * 0.06);
    for(const k of data.reach){
      const [x, y] = k.split(',').map(Number);
      if(x < vp.x0 || y < vp.y0 || x >= vp.x0 + vp.w || y >= vp.y0 + vp.w) continue;
      const c = at(x, y); if(!c || (data.fogOf && data.fogOf(c) === 0)) continue;
      const inset = Math.max(0.5, cell * 0.05);
      ctx.fillRect(X(x) + inset, Y(y) + inset, cell - inset * 2, cell - inset * 2);
      if(cell >= 6) ctx.strokeRect(X(x) + inset, Y(y) + inset, cell - inset * 2, cell - inset * 2);
    }
  }

  // 4) 建築（單位 emoji 模式下，有單位站著的格子把建築畫暗）
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const unitCells = data.unitEmoji ? new Set(data.units.map(u => `${u.x},${u.y}`)) : null;
  for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
    const c = at(x, y); if(!c) continue;
    const building = c.building || c.construction;
    if(!building) continue;
    const cx = X(x) + cell / 2, cy = Y(y) + cell / 2;
    ctx.globalAlpha = unitCells?.has(`${x},${y}`) && detail !== 'colors' ? 0.3 : 1;
    if(detail === 'icons'){
      ctx.font = `${Math.floor(cell * 0.62)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.fillText(c.building ? data.emojiOf(c) : '🏗️', cx, cy);
    } else if(detail === 'blocks'){
      const s = Math.max(2, cell * 0.5);
      ctx.fillStyle = data.isTownCenter(c) ? '#ffd166' : '#f1f5f2';
      ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
      ctx.strokeStyle = BUILDING_EDGE; ctx.lineWidth = 1; ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
    } else if(detail === 'colors' && data.isTownCenter(c)){
      const rad = Math.max(2.5, cell * 0.9);
      ctx.fillStyle = data.cityColorOf(c) || '#ef4444';
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // 5) 單位（近景、遠景）：預設畫小圓點；emoji 模式在近景直接畫單位 emoji
  if(detail === 'icons' || detail === 'blocks'){
    for(const u of data.units){
      if(u.x < vp.x0 || u.y < vp.y0 || u.x >= vp.x0 + vp.w || u.y >= vp.y0 + vp.w) continue;
      if(data.unitEmoji && detail === 'icons'){
        const cx = X(u.x) + cell / 2, cy = Y(u.y) + cell / 2;
        if(data.selectedUnitId === u.id){ ctx.strokeStyle = '#d4a017'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2); ctx.stroke(); }
        ctx.font = `${Math.floor(cell * 0.7)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.fillText(data.unitEmoji(u), cx, cy);
        continue;
      }
      const rad = Math.max(2.5, cell * 0.2);
      ctx.beginPath(); ctx.arc(X(u.x) + cell / 2, Y(u.y) + cell * 0.3, rad, 0, Math.PI * 2);
      ctx.fillStyle = data.unitColor(u); ctx.fill();
      ctx.strokeStyle = data.selectedUnitId === u.id ? '#d4a017' : '#fff'; ctx.lineWidth = data.selectedUnitId === u.id ? 2 : 1; ctx.stroke();
    }
  }

  // 5.5) 敵人（蠻族營地、敵方單位）與可攻擊目標
  if(data.enemies && data.enemies.length && detail !== 'colors'){
    for(const foe of data.enemies){
      if(foe.x < vp.x0 || foe.y < vp.y0 || foe.x >= vp.x0 + vp.w || foe.y >= vp.y0 + vp.w) continue;
      const cx = X(foe.x) + cell / 2, cy = Y(foe.y) + cell / 2;
      if(detail === 'icons'){
        ctx.fillStyle = 'rgba(239,68,68,.25)'; ctx.fillRect(X(foe.x) + 1, Y(foe.y) + 1, cell - 2, cell - 2);
        ctx.font = `${Math.floor(cell * 0.62)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.fillText(data.enemyEmoji(foe), cx, cy);
      } else {
        const rad = Math.max(2.5, cell * 0.22);
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fillStyle = foe.camp ? '#7f1d1d' : '#ef4444'; ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
  }
  if(data.attackable && data.attackable.size && detail !== 'colors'){
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = Math.max(1.5, cell * 0.1);
    for(const k of data.attackable){
      const [x, y] = k.split(',').map(Number);
      if(x < vp.x0 || y < vp.y0 || x >= vp.x0 + vp.w || y >= vp.y0 + vp.w) continue;
      ctx.strokeRect(X(x) + 1, Y(y) + 1, cell - 2, cell - 2);
    }
  }

  // 6) 可放置位置、已選取的格子
  if(data.valid){
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = Math.max(1, Math.min(3, cell * 0.12));
    for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
      const c = at(x, y);
      if(c && data.valid(c)) ctx.strokeRect(X(x) + 1, Y(y) + 1, cell - 2, cell - 2);
    }
  }
  // 7) 戰爭迷霧：未探索蓋成近乎全黑（連單位以外的資訊都看不到），已探索但看不到的略微變暗
  if(data.fogOf){
    for(let y = vp.y0; y < vp.y0 + vp.w; y++) for(let x = vp.x0; x < vp.x0 + vp.w; x++){
      const c = at(x, y); if(!c) continue;
      const level = data.fogOf(c);
      if(level === 2) continue;
      ctx.fillStyle = level === 0 ? '#070b10' : 'rgba(7,11,16,.5)';
      ctx.fillRect(X(x), Y(y), Math.ceil(cell), Math.ceil(cell));
    }
  }
  const sel = data.inspected;
  if(sel && sel.x >= vp.x0 && sel.y >= vp.y0 && sel.x < vp.x0 + vp.w && sel.y < vp.y0 + vp.w){
    ctx.strokeStyle = '#d4a017'; ctx.lineWidth = Math.max(2, Math.min(3, cell * 0.14));
    ctx.strokeRect(X(sel.x) + 1, Y(sel.y) + 1, cell - 2, cell - 2);
  }
}

// 滑鼠位置 → 棋盤格座標
export function cellFromPointer(canvas, ev, vp){
  const rect = canvas.getBoundingClientRect();
  const x = vp.x0 + Math.floor((ev.clientX - rect.left) / rect.width * vp.w);
  const y = vp.y0 + Math.floor((ev.clientY - rect.top) / rect.height * vp.w);
  return (x < 0 || y < 0 || x >= SIZE || y >= SIZE) ? null : { x, y };
}
