// Deterministic grid map generator: the same seed + options always yields the same map.

export type Theme = "dungeon" | "cave" | "tavern";

export interface DungeonOptions {
  seed: string;
  width: number;
  height: number;
  rooms: number;
  theme: Theme;
}

export const WALL = 0;
export const FLOOR = 1;
export const WATER = 2;

export interface Room { x: number; y: number; w: number; h: number }
export interface Door { x: number; y: number; vertical: boolean } // vertical: door leaf runs top-to-bottom
export type FeatureType = "stairsUp" | "stairsDown" | "trap" | "chest" | "pillar" | "table" | "counter";
export interface Feature { x: number; y: number; type: FeatureType }

export interface Dungeon {
  width: number;
  height: number;
  theme: Theme;
  cells: number[][]; // cells[y][x]
  rooms: Room[];
  labels: { x: number; y: number }[]; // room number positions (cell coordinates, centre of cell)
  doors: Door[];
  features: Feature[];
}

type Rng = () => number;

export function mulberry32(seed: string): Rng {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (r: Rng, min: number, max: number) => min + Math.floor(r() * (max - min + 1));
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n) || min));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export function normalizeOptions(o: Partial<DungeonOptions>): DungeonOptions {
  return {
    seed: String(o.seed ?? "taverne"),
    width: clamp(o.width ?? 60, 20, 100),
    height: clamp(o.height ?? 40, 20, 100),
    rooms: clamp(o.rooms ?? 12, 2, 40),
    theme: o.theme === "cave" || o.theme === "tavern" ? o.theme : "dungeon",
  };
}

export function generateDungeon(input: DungeonOptions): Dungeon {
  const o = normalizeOptions(input);
  const rng = mulberry32(`${o.seed}|${o.theme}|${o.width}x${o.height}|${o.rooms}`);
  const d: Dungeon = {
    width: o.width, height: o.height, theme: o.theme,
    cells: Array.from({ length: o.height }, () => new Array<number>(o.width).fill(WALL)),
    rooms: [], labels: [], doors: [], features: [],
  };
  if (o.theme === "cave") cave(d, o, rng);
  else if (o.theme === "tavern") tavern(d, o, rng);
  else classic(d, o, rng);
  return d;
}

const used = (d: Dungeon, x: number, y: number) =>
  d.features.some((f) => f.x === x && f.y === y) || d.doors.some((p) => p.x === x && p.y === y);

/** Places a feature on a free floor cell inside the room (a few random attempts). */
function place(d: Dungeon, rng: Rng, room: Room, type: FeatureType) {
  for (let i = 0; i < 30; i++) {
    const x = int(rng, room.x, room.x + room.w - 1);
    const y = int(rng, room.y, room.y + room.h - 1);
    if (d.cells[y][x] === FLOOR && !used(d, x, y)) {
      d.features.push({ x, y, type });
      return;
    }
  }
}

function classic(d: Dungeon, o: DungeonOptions, rng: Rng) {
  const maxW = Math.max(4, Math.min(11, Math.floor(o.width / 4)));
  const maxH = Math.max(4, Math.min(9, Math.floor(o.height / 4)));
  for (let i = 0; i < 1500 && d.rooms.length < o.rooms; i++) {
    const w = int(rng, 4, maxW);
    const h = int(rng, 4, maxH);
    const room = { x: int(rng, 1, o.width - w - 2), y: int(rng, 1, o.height - h - 2), w, h };
    const clash = d.rooms.some((r) =>
      room.x < r.x + r.w + 2 && room.x + w + 2 > r.x && room.y < r.y + r.h + 2 && room.y + h + 2 > r.y);
    if (!clash) d.rooms.push(room);
  }
  // Number rooms top-to-bottom, left-to-right.
  d.rooms.sort((a, b) => Math.floor(a.y / 8) - Math.floor(b.y / 8) || a.x - b.x);
  for (const r of d.rooms)
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) d.cells[y][x] = FLOOR;

  const centre = (r: Room) => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) });
  d.labels = d.rooms.map(centre);

  const dist = (a: number, b: number) =>
    Math.abs(d.labels[a].x - d.labels[b].x) + Math.abs(d.labels[a].y - d.labels[b].y);

  const carve = (a: number, b: number) => {
    const from = d.labels[a];
    const to = d.labels[b];
    let { x, y } = from;
    const xFirst = rng() < 0.5;
    const walkX = () => { while (x !== to.x) { x += Math.sign(to.x - x); d.cells[y][x] = FLOOR; } };
    const walkY = () => { while (y !== to.y) { y += Math.sign(to.y - y); d.cells[y][x] = FLOOR; } };
    if (xFirst) { walkX(); walkY(); } else { walkY(); walkX(); }
  };

  // Minimum spanning tree (Prim) plus a few loops.
  const done = [0];
  const edges = new Set<string>();
  while (done.length < d.rooms.length) {
    let best = [0, 0];
    let bestDist = Infinity;
    for (const a of done)
      for (let b = 0; b < d.rooms.length; b++)
        if (!done.includes(b) && dist(a, b) < bestDist) { best = [a, b]; bestDist = dist(a, b); }
    carve(best[0], best[1]);
    edges.add(`${Math.min(...best)}-${Math.max(...best)}`);
    done.push(best[1]);
  }
  for (let i = 0; i < Math.floor(d.rooms.length / 5); i++) {
    const a = int(rng, 0, d.rooms.length - 1);
    const near = d.rooms
      .map((_, b) => b)
      .filter((b) => b !== a && !edges.has(`${Math.min(a, b)}-${Math.max(a, b)}`))
      .sort((p, q) => dist(a, p) - dist(a, q))[0];
    if (near !== undefined) { carve(a, near); edges.add(`${Math.min(a, near)}-${Math.max(a, near)}`); }
  }

  // Doors: one-cell-wide corridor cells directly outside a room.
  const floor = (x: number, y: number) => d.cells[y]?.[x] === FLOOR;
  for (const r of d.rooms) {
    const border: Door[] = [];
    for (let x = r.x; x < r.x + r.w; x++) border.push({ x, y: r.y - 1, vertical: false }, { x, y: r.y + r.h, vertical: false });
    for (let y = r.y; y < r.y + r.h; y++) border.push({ x: r.x - 1, y, vertical: true }, { x: r.x + r.w, y, vertical: true });
    for (const c of border) {
      const framed = c.vertical
        ? !floor(c.x, c.y - 1) && !floor(c.x, c.y + 1)
        : !floor(c.x - 1, c.y) && !floor(c.x + 1, c.y);
      if (floor(c.x, c.y) && framed && !used(d, c.x, c.y) && rng() < 0.75) d.doors.push(c);
    }
  }

  const last = d.rooms.length - 1;
  place(d, rng, d.rooms[0], "stairsUp");
  place(d, rng, d.rooms[last], "stairsDown");
  d.rooms.forEach((r, i) => {
    if (r.w >= 7 && r.h >= 6 && rng() < 0.6) {
      for (const [x, y] of [[r.x + 1, r.y + 1], [r.x + r.w - 2, r.y + 1], [r.x + 1, r.y + r.h - 2], [r.x + r.w - 2, r.y + r.h - 2]])
        if (!used(d, x, y)) d.features.push({ x, y, type: "pillar" });
    } else if (i !== 0 && i !== last && rng() < 0.15) {
      // shallow pool
      for (let y = r.y + 1; y < r.y + r.h - 1; y++)
        for (let x = r.x + 1; x < r.x + r.w - 1; x++) if (rng() < 0.8 && !used(d, x, y)) d.cells[y][x] = WATER;
    }
    if (i !== 0 && rng() < 0.25) place(d, rng, r, "trap");
    if (i !== 0 && rng() < 0.3) place(d, rng, r, "chest");
  });
}

function cave(d: Dungeon, o: DungeonOptions, rng: Rng) {
  const { width: w, height: h } = o;
  const edge = (x: number, y: number) => x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1;
  let g = d.cells.map((row, y) => row.map((_, x) => (edge(x, y) || rng() < 0.44 ? WALL : FLOOR)));
  for (let step = 0; step < 5; step++) {
    g = g.map((row, y) => row.map((_, x) => {
      if (edge(x, y)) return WALL;
      let walls = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g[y + dy][x + dx] === WALL) walls++;
      return walls >= 5 ? WALL : FLOOR;
    }));
  }
  // Keep only the largest connected region.
  const seen = new Set<number>();
  let largest: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x] !== FLOOR || seen.has(y * w + x)) continue;
    const region = [y * w + x];
    seen.add(y * w + x);
    for (let i = 0; i < region.length; i++) {
      const cx = region[i] % w;
      const cy = Math.floor(region[i] / w);
      for (const [dx, dy] of DIRS) {
        const k = (cy + dy) * w + cx + dx;
        if (g[cy + dy]?.[cx + dx] === FLOOR && !seen.has(k)) { seen.add(k); region.push(k); }
      }
    }
    if (region.length > largest.length) largest = region;
  }
  const cells = largest.map((k) => ({ x: k % w, y: Math.floor(k / w) }));
  for (const c of cells) d.cells[c.y][c.x] = FLOOR;
  if (!cells.length) return;

  // Water pools grow as small blobs.
  for (let i = 0; i < 3; i++) {
    const c = cells[int(rng, 0, cells.length - 1)];
    const radius = int(rng, 2, 4);
    for (const p of cells)
      if (Math.hypot(p.x - c.x, p.y - c.y) < radius - rng()) d.cells[p.y][p.x] = WATER;
  }

  // Numbered areas, spread out by farthest-point sampling.
  const dry = cells.filter((c) => d.cells[c.y][c.x] === FLOOR);
  if (!dry.length) return;
  const points = [dry[int(rng, 0, dry.length - 1)]];
  while (points.length < Math.min(o.rooms, dry.length)) {
    let best = dry[0];
    let bestDist = -1;
    for (const c of dry) {
      const near = Math.min(...points.map((p) => Math.hypot(p.x - c.x, p.y - c.y)));
      if (near > bestDist) { best = c; bestDist = near; }
    }
    if (bestDist < 5) break;
    points.push(best);
  }
  d.labels = points;
  const area = (p: { x: number; y: number }): Room => {
    const x = Math.max(0, p.x - 2);
    const y = Math.max(0, p.y - 2);
    return { x, y, w: Math.min(5, w - x), h: Math.min(5, h - y) };
  };
  d.rooms = points.map(area);
  place(d, rng, d.rooms[0], "stairsUp");
  place(d, rng, d.rooms[d.rooms.length - 1], "stairsDown");
  d.rooms.slice(1).forEach((r) => {
    if (rng() < 0.2) place(d, rng, r, "trap");
    if (rng() < 0.25) place(d, rng, r, "chest");
  });
}

function tavern(d: Dungeon, o: DungeonOptions, rng: Rng) {
  const bw = Math.max(14, Math.floor(o.width * 0.7));
  const bh = Math.max(12, Math.floor(o.height * 0.7));
  const bx = Math.floor((o.width - bw) / 2);
  const by = Math.floor((o.height - bh) / 2);
  for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) d.cells[y][x] = FLOOR;

  const leaves: Room[] = [{ x: bx, y: by, w: bw, h: bh }];
  const blocked = new Set<number>(); // leaves that cannot be split any further
  const target = Math.min(o.rooms, 16);
  while (leaves.length < target) {
    let pick = -1;
    leaves.forEach((r, i) => {
      if (!blocked.has(i) && (r.w >= 9 || r.h >= 9) && (pick < 0 || r.w * r.h > leaves[pick].w * leaves[pick].h)) pick = i;
    });
    if (pick < 0) break;
    const r = leaves[pick];
    const vertical = r.w >= r.h; // direction of the new wall
    const start = vertical ? r.x : r.y;
    const len = vertical ? r.w : r.h;
    // A new wall must not end in front of an existing door.
    const spots: number[] = [];
    for (let s = start + 4; s <= start + len - 5; s++) {
      const a = vertical ? d.cells[r.y - 1]?.[s] : d.cells[s][r.x - 1];
      const b = vertical ? d.cells[r.y + r.h]?.[s] : d.cells[s][r.x + r.w];
      if (!a && !b) spots.push(s);
    }
    if (!spots.length) { blocked.add(pick); continue; }
    const s = spots[int(rng, 0, spots.length - 1)];
    if (vertical) {
      for (let y = r.y; y < r.y + r.h; y++) d.cells[y][s] = WALL;
      const dy = int(rng, r.y + 1, r.y + r.h - 2);
      d.cells[dy][s] = FLOOR;
      d.doors.push({ x: s, y: dy, vertical: true });
      leaves.splice(pick, 1, { x: r.x, y: r.y, w: s - r.x, h: r.h }, { x: s + 1, y: r.y, w: r.x + r.w - s - 1, h: r.h });
    } else {
      for (let x = r.x; x < r.x + r.w; x++) d.cells[s][x] = WALL;
      const dx = int(rng, r.x + 1, r.x + r.w - 2);
      d.cells[s][dx] = FLOOR;
      d.doors.push({ x: dx, y: s, vertical: false });
      leaves.splice(pick, 1, { x: r.x, y: r.y, w: r.w, h: s - r.y }, { x: r.x, y: s + 1, w: r.w, h: r.y + r.h - s - 1 });
    }
    blocked.clear();
  }
  // Largest room is the taproom and gets number 1.
  leaves.sort((a, b) => b.w * b.h - a.w * a.h);
  d.rooms = leaves;
  d.labels = leaves.map((r) => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) }));

  // Entrance in the outer wall of the taproom (or of any room on the building edge).
  const front = leaves.find((r) => r.y + r.h === by + bh) ?? leaves[0];
  const ex = front.x + Math.floor(front.w / 2);
  d.cells[by + bh][ex] = FLOOR;
  d.doors.push({ x: ex, y: by + bh, vertical: false });

  const tap = leaves[0];
  for (let x = tap.x + 1; x < tap.x + Math.min(tap.w - 1, 6); x++)
    if (!used(d, x, tap.y + 1)) d.features.push({ x, y: tap.y + 1, type: "counter" });
  for (let y = tap.y + 3; y < tap.y + tap.h - 1; y += 3)
    for (let x = tap.x + 2; x < tap.x + tap.w - 2; x += 3)
      if (rng() < 0.7 && !used(d, x, y)) d.features.push({ x, y, type: "table" });
  leaves.slice(1).forEach((r, i) => {
    if (i === 0) place(d, rng, r, "stairsUp");
    if (i === 1) place(d, rng, r, "stairsDown");
    if (rng() < 0.6) place(d, rng, r, "table");
    if (rng() < 0.4) place(d, rng, r, "chest");
  });
}
