// 交通建築：道路、港口出海、機場運輸。
//   CARDS 裡寫 transport:'road' / 'port' / 'air' 的建築才有效果。
//   道路：每座陸路交通建築（車匠鋪、商隊驛站、火車站）會鋪一條路到自己城市的城鎮中心，
//         再從城鎮中心鋪到最近的另一座城市。單位沿道路移動（起點與終點格都在路上）只花一半行動力。
//   港口：站在碼頭系列建築上的單位，沒有航海科技也能出海。
//   機場：機場之間可以單點運輸，需要用掉一整回合的移動力。
// 道路不存檔，每次依棋盤上的交通建築與城鎮中心即時推算（有快取）。
import { CARDS } from './config.js';

export const transportOf = cell => (cell?.building && CARDS[cell.building]?.transport) || null;
export const isWaterCell = cell => !!cell && (cell.landform === 'water' || cell.biome === 'water');
const isTownCenterCell = cell => !!(cell?.building && CARDS[cell.building]?.isTownCenter);

// 鋪路時使用的地形成本（只走陸地）
function landCost(cell){
  if(!cell || isWaterCell(cell)) return Infinity;
  if(cell.landform === 'mountain') return 3;
  if(cell.landform === 'hill' || ['forest', 'desert', 'snow', 'wetland'].includes(cell.biome)) return 2;
  return 1;
}

// 小型二元堆積，給 Dijkstra 用
class MinHeap {
  constructor(){ this.a = []; }
  get size(){ return this.a.length; }
  push(item){
    const a = this.a; a.push(item);
    let i = a.length - 1;
    while(i > 0){ const p = (i - 1) >> 1; if(a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop(){
    const a = this.a, top = a[0], last = a.pop();
    if(a.length){
      a[0] = last;
      let i = 0;
      for(;;){
        const l = i * 2 + 1, r = l + 1; let m = i;
        if(l < a.length && a[l][0] < a[m][0]) m = l;
        if(r < a.length && a[r][0] < a[m][0]) m = r;
        if(m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
}

// 從 start 出發，找到第一個符合 isGoal 的格子，回傳路徑（含起點與終點的索引）
function landPath(board, size, start, isGoal){
  const dist = new Float64Array(board.length).fill(Infinity), prev = new Int32Array(board.length).fill(-1);
  const heap = new MinHeap();
  dist[start] = 0; heap.push([0, start]);
  while(heap.size){
    const [d, i] = heap.pop();
    if(d > dist[i]) continue;
    if(i !== start && isGoal(i)){
      const path = [];
      for(let at = i; at !== -1; at = prev[at]) path.push(at);
      return path;
    }
    const x = i % size, y = (i - x) / size;
    for(const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]){
      const nx = x + dx, ny = y + dy;
      if(nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const j = ny * size + nx, cost = landCost(board[j]);
      if(!Number.isFinite(cost) || d + cost >= dist[j]) continue;
      dist[j] = d + cost; prev[j] = i; heap.push([dist[j], j]);
    }
  }
  return null;
}

let cacheKey = null, cacheValue = null;

// 回傳 { roads:Set<'x,y'>, ports:Set<'x,y'>, airports:[cell] }
export function transportNetwork(board){
  const list = board || [];
  const size = Math.round(Math.sqrt(list.length)) || 0;
  const roadBuildings = [], ports = [], airports = [], centers = [];
  list.forEach((cell, i) => {
    const t = transportOf(cell);
    if(t === 'road') roadBuildings.push(i);
    else if(t === 'port') ports.push(i);
    else if(t === 'air') airports.push(i);
    if(isTownCenterCell(cell)) centers.push(i);
  });
  const key = `${size}|${roadBuildings.map(i => `${i}:${list[i].cityId ?? ''}`).join(',')}|${centers.join(',')}|${ports.join(',')}|${airports.join(',')}`;
  if(key === cacheKey && cacheValue) return cacheValue;

  const roadIdx = new Set();
  const addPath = path => (path || []).forEach(i => roadIdx.add(i));
  const centerSet = new Set(centers);
  const cityCenter = new Map(centers.map(i => [list[i].cityId, i]));
  const linkedCities = new Set();
  for(const b of roadBuildings){
    const own = cityCenter.get(list[b].cityId);
    if(own !== undefined){
      roadIdx.add(b);
      if(own !== b) addPath(landPath(list, size, b, i => i === own));
      if(!linkedCities.has(own)){
        linkedCities.add(own);
        addPath(landPath(list, size, own, i => centerSet.has(i) && i !== own));   // 連到最近的另一座城市
      }
    }
  }
  const k = i => `${list[i].x},${list[i].y}`;
  cacheKey = key;
  cacheValue = {
    roads: new Set([...roadIdx].map(k)),
    ports: new Set(ports.map(k)),
    airports: airports.map(i => list[i])
  };
  return cacheValue;
}

export const isRoadCell = (cell, board) => !!cell && transportNetwork(board).roads.has(`${cell.x},${cell.y}`);
