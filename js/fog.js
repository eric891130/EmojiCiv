// ============================================================================
//  戰爭迷霧：未探索（全黑）→ 已探索但目前看不到（變暗）→ 目前可見
// ============================================================================
//  - 「已探索」記在每個棋盤格的 cell.explored（跟著存檔走）。
//  - 「目前可見」每次重繪時重算（updateFog）：城市領地外圍 1 格，加上每個單位的視野半徑。
//  - 單位移動時，沿路經過的格子會即時揭開（revealAround）。
//  這個模組只讀 state 與 SIZE，不 import units.js，避免循環相依。
// ============================================================================
import { state } from './state.js';
import { SIZE } from './config.js';

// 各種單位的視野半徑（格）；沒列的單位視為 1
export const UNIT_VISION = { scout: 3, explorer: 4, settler: 1, merchant: 1, caravan: 1 };
export const CITY_VISION_MARGIN = 1;   // 城市領地再往外看幾格

let visible = new Uint8Array(0);
const ensure = () => { if(visible.length !== SIZE * SIZE) visible = new Uint8Array(SIZE * SIZE); };

function markCircle(cx, cy, r){
  const limit = r * r + r;   // r=1 會包含斜角，r=3 是接近圓形
  for(let dy = -r; dy <= r; dy++) for(let dx = -r; dx <= r; dx++){
    if(dx * dx + dy * dy > limit) continue;
    const x = cx + dx, y = cy + dy;
    if(x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
    visible[y * SIZE + x] = 1;
    const cell = state.board[y * SIZE + x];
    if(cell) cell.explored = true;
  }
}

// 單位移動途中呼叫：揭開以 (x, y) 為中心、半徑 r 的範圍
export function revealAround(x, y, r = 1){
  if(!state?.board) return;
  ensure();
  markCircle(x, y, r);
}

// 重算「目前可見」並把看過的格子記成已探索
export function updateFog(){
  if(!state?.board || state.board.length !== SIZE * SIZE) return;
  ensure();
  visible.fill(0);
  for(const cell of state.board){
    if(cell.cityId === null || cell.cityId === undefined) continue;
    markCircle(cell.x, cell.y, CITY_VISION_MARGIN);
  }
  for(const unit of state.units || []) markCircle(unit.x, unit.y, UNIT_VISION[unit.type] ?? 1);
}

// 0 = 未探索、1 = 已探索但目前看不到、2 = 目前可見
export function fogLevel(cell){
  if(!cell) return 0;
  if(visible[cell.y * SIZE + cell.x]) return 2;
  return cell.explored ? 1 : 0;
}
export const isExplored = cell => fogLevel(cell) > 0;

// 開發者模式用：整張地圖標成已探索
export function revealAll(){
  for(const cell of state.board) cell.explored = true;
}
