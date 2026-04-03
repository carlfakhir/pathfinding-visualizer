const ROWS = 20, COLS = 40;
let grid = [], startNode = [5, 5], endNode = [14, 34];
let isMouseDown = false, dragging = null, drawMode = 'wall';
let running = false;

const gridEl = document.getElementById('grid');
const status  = document.getElementById('status');
const btnMode = document.getElementById('btnMode');

// ── Build grid ──────────────────────────────────────────────
function buildGrid() {
  gridEl.style.gridTemplateColumns = `repeat(${COLS}, 22px)`;
  grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => ({ r, c, wall: false, el: null }))
  );
  gridEl.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const el = document.createElement('div');
      el.className = 'cell';
      el.dataset.r = r; el.dataset.c = c;
      el.addEventListener('mousedown',  onMouseDown);
      el.addEventListener('mouseenter', onMouseEnter);
      el.addEventListener('mouseup',    () => { isMouseDown = false; dragging = null; });
      grid[r][c].el = el;
      gridEl.appendChild(el);
    }
  }
  setStart(...startNode); setEnd(...endNode);
}

function cellClass(r, c) {
  const [sr, sc] = startNode, [er, ec] = endNode;
  if (r === sr && c === sc) return 'start';
  if (r === er && c === ec) return 'end';
  if (grid[r][c].wall)     return 'wall';
  return '';
}
function refreshCell(r, c) { grid[r][c].el.className = 'cell ' + cellClass(r, c); }
function setStart(r, c) { const [pr, pc] = startNode; startNode = [r, c]; refreshCell(pr, pc); refreshCell(r, c); }
function setEnd(r, c)   { const [pr, pc] = endNode;   endNode   = [r, c]; refreshCell(pr, pc); refreshCell(r, c); }

function onMouseDown(e) {
  if (running) return;
  isMouseDown = true;
  const r = +e.target.dataset.r, c = +e.target.dataset.c;
  const [sr, sc] = startNode, [er, ec] = endNode;
  if (r === sr && c === sc) { dragging = 'start'; return; }
  if (r === er && c === ec) { dragging = 'end';   return; }
  toggleWall(r, c);
}
function onMouseEnter(e) {
  if (!isMouseDown || running) return;
  const r = +e.target.dataset.r, c = +e.target.dataset.c;
  if (dragging === 'start') { setStart(r, c); return; }
  if (dragging === 'end')   { setEnd(r, c);   return; }
  toggleWall(r, c);
}
function toggleWall(r, c) {
  const [sr, sc] = startNode, [er, ec] = endNode;
  if ((r === sr && c === sc) || (r === er && c === ec)) return;
  grid[r][c].wall = !grid[r][c].wall;
  refreshCell(r, c);
}

document.addEventListener('mouseup', () => { isMouseDown = false; dragging = null; });

// ── Clear ────────────────────────────────────────────────────
function clearPath() {
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const el = grid[r][c].el;
      if (el.classList.contains('visited') || el.classList.contains('path'))
        el.className = 'cell ' + cellClass(r, c);
    }
}
function clearAll() {
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) { grid[r][c].wall = false; refreshCell(r, c); }
  clearPath();
}

// ── Algorithms ───────────────────────────────────────────────
function neighbors(r, c) {
  return [[r-1,c],[r+1,c],[r,c-1],[r,c+1]]
    .filter(([nr, nc]) => nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !grid[nr][nc].wall);
}
function key(r, c) { return r * COLS + c; }
function heuristic(r, c, er, ec) { return Math.abs(r - er) + Math.abs(c - ec); }

function bfs() {
  const [sr, sc] = startNode, [er, ec] = endNode;
  const visited = new Set([key(sr, sc)]);
  const prev = new Map();
  const queue = [[sr, sc]];
  const order = [];
  while (queue.length) {
    const [r, c] = queue.shift();
    if (r === er && c === ec) return { order, prev };
    for (const [nr, nc] of neighbors(r, c)) {
      if (!visited.has(key(nr, nc))) {
        visited.add(key(nr, nc)); prev.set(key(nr, nc), [r, c]); queue.push([nr, nc]); order.push([nr, nc]);
      }
    }
  }
  return { order, prev: null };
}

function dfs() {
  const [sr, sc] = startNode, [er, ec] = endNode;
  const visited = new Set([key(sr, sc)]);
  const prev = new Map();
  const stack = [[sr, sc]];
  const order = [];
  while (stack.length) {
    const [r, c] = stack.pop();
    if (r === er && c === ec) return { order, prev };
    for (const [nr, nc] of neighbors(r, c)) {
      if (!visited.has(key(nr, nc))) {
        visited.add(key(nr, nc)); prev.set(key(nr, nc), [r, c]); stack.push([nr, nc]); order.push([nr, nc]);
      }
    }
  }
  return { order, prev: null };
}

function dijkstra() {
  const [sr, sc] = startNode, [er, ec] = endNode;
  const dist = new Map([[key(sr, sc), 0]]);
  const prev = new Map();
  const pq = [[0, sr, sc]];
  const visited = new Set();
  const order = [];
  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0]);
    const [d, r, c] = pq.shift();
    if (visited.has(key(r, c))) continue;
    visited.add(key(r, c));
    if (r === er && c === ec) return { order, prev };
    for (const [nr, nc] of neighbors(r, c)) {
      const nd = d + 1;
      if (nd < (dist.get(key(nr, nc)) ?? Infinity)) {
        dist.set(key(nr, nc), nd); prev.set(key(nr, nc), [r, c]); pq.push([nd, nr, nc]); order.push([nr, nc]);
      }
    }
  }
  return { order, prev: null };
}

function astar() {
  const [sr, sc] = startNode, [er, ec] = endNode;
  const g = new Map([[key(sr, sc), 0]]);
  const f = new Map([[key(sr, sc), heuristic(sr, sc, er, ec)]]);
  const prev = new Map();
  const open = [[f.get(key(sr, sc)), sr, sc]];
  const closed = new Set();
  const order = [];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [, r, c] = open.shift();
    if (closed.has(key(r, c))) continue;
    closed.add(key(r, c));
    if (r === er && c === ec) return { order, prev };
    for (const [nr, nc] of neighbors(r, c)) {
      const ng = (g.get(key(r, c)) ?? Infinity) + 1;
      if (ng < (g.get(key(nr, nc)) ?? Infinity)) {
        g.set(key(nr, nc), ng);
        f.set(key(nr, nc), ng + heuristic(nr, nc, er, ec));
        prev.set(key(nr, nc), [r, c]);
        open.push([f.get(key(nr, nc)), nr, nc]);
        order.push([nr, nc]);
      }
    }
  }
  return { order, prev: null };
}

function getPath(prev) {
  const [er, ec] = endNode;
  const path = [];
  let cur = [er, ec];
  while (prev.has(key(cur[0], cur[1]))) {
    path.unshift(cur);
    cur = prev.get(key(cur[0], cur[1]));
  }
  return path;
}

// ── Animate ──────────────────────────────────────────────────
async function animate(order, prev) {
  const algos = { bfs, dfs, dijkstra, astar };
  status.textContent = 'Searching...';
  for (let i = 0; i < order.length; i++) {
    const [r, c] = order[i];
    const [er, ec] = endNode;
    if (r === er && c === ec) break;
    grid[r][c].el.className = 'cell visited';
    if (i % 4 === 0) await new Promise(res => setTimeout(res, 0));
  }
  if (!prev) { status.textContent = 'No path found!'; running = false; return; }
  const path = getPath(prev);
  for (let i = 0; i < path.length; i++) {
    const [r, c] = path[i];
    grid[r][c].el.className = 'cell path';
    await new Promise(res => setTimeout(res, 25));
  }
  status.textContent = `Done! Path length: ${path.length} cells, visited: ${order.length} cells.`;
  running = false;
}

// ── Controls ─────────────────────────────────────────────────
document.getElementById('btnVisualize').addEventListener('click', () => {
  if (running) return;
  clearPath(); running = true;
  const algo = document.getElementById('algo').value;
  const algos = { bfs, dfs, dijkstra, astar };
  const { order, prev } = algos[algo]();
  animate(order, prev);
});
document.getElementById('btnClearPath').addEventListener('click', () => { if (!running) { clearPath(); status.textContent = 'Path cleared.'; } });
document.getElementById('btnClearAll').addEventListener('click', () => { if (!running) { clearAll(); status.textContent = 'Grid cleared.'; } });

buildGrid();
