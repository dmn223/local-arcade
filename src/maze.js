export const DIRS = [[-1,0],[0,1],[1,0],[0,-1]];
const NAMES = ['sus','dreapta','jos','stânga'];

function random(seed) {
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function slide(board, from, dir) {
  const d = typeof dir === 'number' ? DIRS[dir] : dir;
  let r = Math.floor(from / board.cols), c = from % board.cols;
  const path = [];
  while (true) {
    const nr = r + d[0], nc = c + d[1];
    if (nr < 0 || nr >= board.rows || nc < 0 || nc >= board.cols || board.walls[nr*board.cols+nc]) break;
    r = nr; c = nc; path.push(r*board.cols+c);
  }
  return { end: r*board.cols+c, path };
}
export function inspectMaze(board) {
  const stops = new Set([board.start]), covered = new Set([board.start]), queue = [board.start], reverse = new Map();
  for (let i=0;i<queue.length;i++) {
    const p = queue[i];
    for (let d=0;d<4;d++) {
      const m = slide(board,p,d);
      if (!m.path.length) continue;
      for (const cell of m.path) covered.add(cell);
      if (!reverse.has(m.end)) reverse.set(m.end, new Set());
      reverse.get(m.end).add(p);
      if (!stops.has(m.end)) { stops.add(m.end); queue.push(m.end); }
    }
  }
  const returning = new Set([board.start]), back = [board.start];
  for (let i=0;i<back.length;i++) for (const prev of reverse.get(back[i]) || []) if (!returning.has(prev)) { returning.add(prev); back.push(prev); }
  return { stops, covered, reversible: returning.size === stops.size };
}
export function mazeSize(level) {
  return { cols: Math.min(29,25+2*Math.floor((level-1)/7)), rows: Math.min(37,31+2*Math.floor((level-1)/5)) };
}
export function createMaze(level) {
  const { rows, cols } = mazeSize(level);
  let best = null, bestScore = -1;
  for (let attempt=0;attempt<110;attempt++) {
    const rng = random((level*2654435761 + attempt*374761393) >>> 0);
    const walls = Array.from({length:rows*cols},(_,i) => {
      const r=Math.floor(i/cols), c=i%cols;
      return r===0||c===0||r===rows-1||c===cols-1||rng()<.22;
    });
    const endpoints = [];
    for (let i=0;i<walls.length;i++) if (!walls[i] && ([i-1,i+1,i-cols,i+cols].some(j=>walls[j]))) endpoints.push(i);
    if (!endpoints.length) continue;
    const start = endpoints[Math.floor(rng()*endpoints.length)];
    const candidate = { level, rows, cols, walls, start };
    const stats = inspectMaze(candidate);
    if (!stats.reversible) continue;
    const score = stats.covered.size + stats.stops.size*1.25;
    if (score > bestScore) {
      // Unvisitable cells cannot participate in any legal move, so seal them.
      best = { ...candidate, walls: walls.map((wall,i)=>wall || !stats.covered.has(i)), total: stats.covered.size, stopCount: stats.stops.size };
      bestScore = score;
    }
  }
  if (!best) throw new Error('Nu am putut genera nivelul.');
  return best;
}
export function newMazeGame(level=1) {
  const board=createMaze(level);
  return { level, position:board.start, painted:[board.start], moves:0, history:[], complete:false };
}
export function mazeMove(game,board,dir) {
  if (game.complete) return game;
  const move=slide(board,game.position,dir);
  if (!move.path.length) return game;
  const painted=[...new Set([...game.painted,...move.path])];
  return { ...game, position:move.end, painted, moves:game.moves+1,
    history:[...game.history,{position:game.position,painted:game.painted}], complete:painted.length===board.total };
}
export function undoMaze(game) {
  if (!game.history.length || game.complete) return game;
  const previous=game.history.at(-1);
  return {...game, ...previous, moves:game.moves-1, history:game.history.slice(0,-1)};
}
export const directionName = d=>NAMES[d];
