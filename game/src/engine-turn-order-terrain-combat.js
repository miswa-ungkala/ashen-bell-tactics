// ASHEN BELL TACTICS — pure deterministic engine: terrain, initiative turn
// order, movement ranges, damage forecast, status effects, enemy intent AI,
// the tolling Ashen Bell that telegraphs burning tiles one round ahead,
// and an enemy force that READS your habits and armours against them.
// No DOM, no network, no wall clock: same seed => same battle, byte for byte.

export const W = 12, H = 9;
export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, def: 0, col: '#3d4a3a', col2: '#46543f' },
  'F': { name: 'Cinder Forest', cost: 2, def: 2, col: '#24402c', col2: '#2c4d34', tag: '+2 DEF' },
  'H': { name: 'Bell Hill', cost: 2, def: 1, col: '#6b5a3e', col2: '#7a6747', tag: '+1 RNG/ATK' },
  '~': { name: 'Meltwater', cost: 99, def: 0, col: '#1d4e63', col2: '#25627c', tag: 'impassable · douses' },
  'R': { name: 'Fallen Ruin', cost: 1, def: 3, col: '#55525e', col2: '#625f6d', tag: '+3 DEF' },
  'V': { name: 'Village', cost: 1, def: 1, col: '#7a5c33', col2: '#8a6a3d', tag: 'heals 4/round' },
  'B': { name: 'ASHEN BELL', cost: 1, def: 2, col: '#8a6d1f', col2: '#a8842a', tag: 'seize to win' },
};

// Six original hero classes, each with a signature ability bought with shards.
export const CLASSES = {
  knight: { name: 'Knight', icon: 'K', col: '#e8b84b', hp: 34, atk: 11, def: 5, mov: 4, rng: [1, 1], spd: 6, kind: 'melee',
    ability: 'Shield Wall', abDesc: '+6 DEF to self & adjacent allies until next round', abCost: 2 },
  archer: { name: 'Archer', icon: 'A', col: '#7ed957', hp: 24, atk: 10, def: 2, mov: 5, rng: [2, 3], spd: 9, kind: 'ranged',
    ability: 'Piercing Volley', abDesc: 'Shot ignores DEF and forest cover', abCost: 2 },
  mage: { name: 'Ember Mage', icon: 'M', col: '#ff7a45', hp: 22, atk: 13, def: 1, mov: 4, rng: [1, 2], spd: 7, kind: 'magic',
    ability: 'Ember Nova', abDesc: '3x3 blast: 8 magic dmg to every enemy inside', abCost: 3 },
  cleric: { name: 'Cleric', icon: 'C', col: '#f2e6c9', hp: 26, atk: 8, def: 3, mov: 4, rng: [1, 2], spd: 8, kind: 'magic',
    ability: 'Mend', abDesc: 'Heal an ally 14 HP and cleanse poison/burn', abCost: 2 },
  rogue: { name: 'Rogue', icon: 'R', col: '#c792ff', hp: 25, atk: 12, def: 2, mov: 6, rng: [1, 1], spd: 12, kind: 'melee',
    ability: 'Venom Strike', abDesc: 'Strike + poison 4/round for 3 rounds', abCost: 2 },
  lancer: { name: 'Lancer', icon: 'L', col: '#4bc8e8', hp: 30, atk: 11, def: 4, mov: 6, rng: [1, 2], spd: 10, kind: 'melee',
    ability: 'Bell Charge', abDesc: '+5 dmg if you moved 3+ tiles this turn', abCost: 1 },
};
export const FOES = {
  husk: { name: 'Ash Husk', icon: 'h', col: '#9a8f85', hp: 22, atk: 9, def: 2, mov: 4, rng: [1, 1], spd: 5, kind: 'melee' },
  spitter: { name: 'Cinder Spitter', icon: 's', col: '#d96c4f', hp: 18, atk: 10, def: 1, mov: 4, rng: [2, 3], spd: 7, kind: 'ranged' },
  brute: { name: 'Slag Brute', icon: 'B', col: '#b0483e', hp: 36, atk: 13, def: 5, mov: 3, rng: [1, 1], spd: 4, kind: 'melee' },
  acolyte: { name: 'Bell Acolyte', icon: 'a', col: '#8f7bd8', hp: 20, atk: 11, def: 2, mov: 4, rng: [1, 2], spd: 8, kind: 'magic' },
  warden: { name: 'THE BELL WARDEN', icon: 'W', col: '#ffcf3f', hp: 64, atk: 13, def: 5, mov: 3, rng: [1, 2], spd: 6, kind: 'magic', boss: true },
};

export const MAPS = [
  { name: 'I · Village of Cinders', objective: 'Rout the ash host — or seize the Bell',
    rows: ['..FF....RR..', '.F....~~..R.', '....HH~~.F..', '.V..HH....F.', '.....FF..B..',
           '..R..FF.....', '.F....~~.VV.', '....F.~~....', '..FF....RR..'],
    heroes: [[1, 4], [0, 2], [0, 6], [1, 7], [2, 3], [2, 5]],
    foes: [['husk', 8, 2], ['husk', 9, 5], ['spitter', 10, 3], ['husk', 8, 6], ['acolyte', 10, 6], ['brute', 9, 4]] },
  { name: 'II · The Meltwater Crossing', objective: 'Cross the river and break the acolytes',
    rows: ['.FF..~~..FF.', '....F~~.R...', '.R...~~..F..', '..HH.....HH.', '.V.HH~~HH.B.',
           '..HH.~~.HH..', '.F...~~...R.', '...R....F...', '.FF..~~..FF.'],
    heroes: [[1, 4], [0, 2], [0, 6], [1, 7], [2, 3], [2, 5]],
    foes: [['husk', 8, 1], ['spitter', 10, 2], ['acolyte', 9, 4], ['brute', 8, 4], ['husk', 8, 7],
           ['spitter', 10, 6], ['acolyte', 11, 5], ['husk', 9, 7]] },
  { name: 'III · The Ashen Bell', objective: 'Slay THE BELL WARDEN before the 12th toll',
    rows: ['RR..F....FRR', '.F...HH...F.', '....HHHH....', '.V..HBBH..V.', '....HBBH....',
           '.F..HHHH..F.', '....F..F....', '.R...~~...R.', '..FF.~~.FF..'],
    heroes: [[1, 7], [0, 5], [0, 8], [1, 8], [2, 6], [3, 7]],
    foes: [['warden', 6, 2], ['acolyte', 4, 2], ['acolyte', 8, 2], ['brute', 5, 4], ['brute', 7, 4],
           ['spitter', 3, 1], ['spitter', 9, 1], ['husk', 8, 5]] },
];
export const BOONS = [
  { id: 'ember', name: 'Ember Hearts', desc: 'All heroes +6 max HP and heal 6' },
  { id: 'swift', name: 'Swift Boots', desc: 'All heroes +1 MOV' },
  { id: 'shards', name: 'Shard Purse', desc: '+6 Ember Shards, abilities cost 1 less' },
  { id: 'keen', name: 'Keen Edges', desc: 'All heroes +2 ATK' },
  { id: 'ward', name: 'Bell Wards', desc: 'All heroes +2 DEF, immune to burn' },
  { id: 'morale', name: 'War Hymn', desc: '+30 Morale, crit chance doubled' },
];

let uid = 1;
export function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export function newCampaign(seed = 20261213) {
  return { seed, rand: rng(seed), mapIdx: 0, shards: 4, morale: 50, score: 0, boons: [],
           kills: 0, tolls: 0, heroesFallen: 0, adapt: { melee: 0, ranged: 0, magic: 0 }, phase: 'title' };
}

export function startMap(camp, keepHeroes = null) {
  const m = MAPS[camp.mapIdx], units = [];
  const heroKeys = Object.keys(CLASSES);
  const names = { knight: 'Bram', archer: 'Sella', mage: 'Ivo', cleric: 'Maren', rogue: 'Pell', lancer: 'Tova' };
  heroKeys.forEach((k, i) => {
    const c = CLASSES[k], old = keepHeroes && keepHeroes.find(u => u.cls === k);
    units.push({ id: uid++, side: 'hero', cls: k, ...c, name: names[k], x: m.heroes[i][0], y: m.heroes[i][1],
      hp: old ? Math.max(Math.ceil(c.hp/2), Math.min(old.hp + 16, c.hp + (camp.boons.includes('ember') ? 6 : 0))) : c.hp,
      max: c.hp + (camp.boons.includes('ember') ? 6 : 0),
      atk: c.atk + (camp.boons.includes('keen') ? 2 : 0), def: c.def + (camp.boons.includes('ward') ? 2 : 0),
      mov: c.mov + (camp.boons.includes('swift') ? 1 : 0), lv: camp.mapIdx + 1, xp: old ? old.xp : 0,
      status: {}, movedTiles: 0, done: false });
  });
  for (const [k, x, y] of m.foes) {
    const c = FOES[k], scale = camp.mapIdx;
    units.push({ id: uid++, side: 'foe', cls: k, name: c.name, ...c, x, y,
      hp: c.hp + scale * 3, max: c.hp + scale * 3, atk: c.atk + (scale ? 1 : 0), lv: scale + 1, xp: 0,
      status: {}, movedTiles: 0, done: false, intent: null });
  }
  const S = { camp, map: m, units, round: 1, queue: [], qi: 0, activeId: null, selId: null,
    cursor: { x: 1, y: 4 }, mode: 'select', log: [], fx: [], floats: [], banner: null, shake: 0,
    emberNext: new Set(), emberNow: new Set(), phase: 'battle', forecastId: null, help: false,
    over: null, grade: null, tollLimit: camp.mapIdx === 2 ? 12 : 99 };
  log(S, `— ${m.name} — ${m.objective}`);
  log(S, 'The Ashen Bell tolls every round: glowing cracks ignite next round. Do not stand on them.');
  telegraphEmbers(S); beginRound(S); planIntents(S);
  return S;
}

export function log(S, text, col = '#cfd8c3') { S.log.push({ text, col }); if (S.log.length > 40) S.log.shift(); }
export const alive = S => S.units.filter(u => u.hp > 0);
export const byId = (S, id) => S.units.find(u => u.id === id);
export const unitAt = (S, x, y) => alive(S).find(u => u.x === x && u.y === y);
export const tile = (S, x, y) => TERRAIN[S.map.rows[y][x]];

export function beginRound(S) {
  S.queue = alive(S).sort((a, b) => b.spd - a.spd || a.id - b.id).map(u => u.id);
  S.qi = 0; for (const u of S.units) { u.done = false; u.movedTiles = 0; }
  advance(S);
}
export function active(S) { return byId(S, S.activeId); }

function advance(S) {
  while (S.qi < S.queue.length) {
    const u = byId(S, S.queue[S.qi]);
    if (u && u.hp > 0 && !u.done) { S.activeId = u.id; S.selId = u.side === 'hero' ? u.id : S.selId;
      S.cursor = { x: u.x, y: u.y }; S.mode = 'select'; return; }
    S.qi++;
  }
  endRound(S);
}

// The Bell: cracks telegraphed one round ahead ignite at round end.
export function telegraphEmbers(S) {
  S.emberNext = new Set(); const n = 5 + S.camp.mapIdx * 2 + Math.min(4, S.round);
  let guard = 0;
  while (S.emberNext.size < n && guard++ < 200) {
    const x = Math.floor(S.camp.rand() * W), y = Math.floor(S.camp.rand() * H);
    if (S.map.rows[y][x] !== '~' && S.map.rows[y][x] !== 'B') S.emberNext.add(key(x, y));
  }
}
function endRound(S) {
  S.camp.tolls++;
  S.emberNow = new Set(S.emberNext);
  for (const u of alive(S)) {
    if (S.emberNow.has(key(u.x, u.y)) && !(u.side === 'hero' && S.camp.boons.includes('ward'))) {
      hurt(S, u, 6, 'burns on ignited ash'); u.status.burn = 2;
    }
    if (u.status.poison > 0) { hurt(S, u, 4, 'poison'); u.status.poison--; }
    if (u.status.burn > 0) { hurt(S, u, 3, 'burning'); u.status.burn--; }
    if (S.map.rows[u.y][u.x] === 'V' && u.hp > 0) { u.hp = Math.min(u.max, u.hp + 4); addFloat(S, u.x, u.y, '+4 village', '#8fe388'); }
    if (u.status.shield > 0) u.status.shield--;
  }
  S.banner = { text: `🔔 THE BELL TOLLS — round ${S.round + 1}`, sub: 'Telegraphed cracks ignite! New cracks glow for next round.', t: 90 };
  log(S, `🔔 Bell toll ${S.camp.tolls}: ${S.emberNow.size} tiles ignite.`, '#ffcf3f');
  S.camp.shards += 1; S.round++;
  if (S.round > S.tollLimit && !S.over) finish(S, false, 'The 12th toll drowned the valley in ash.');
  telegraphEmbers(S); planIntents(S);
  if (!S.over) beginRound(S);
}

export function reachable(S, u) {
  const seen = new Map([[key(u.x, u.y), 0]]), q = [[u.x, u.y, 0]];
  while (q.length) {
    const [x, y, c] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (!inGrid(nx, ny)) continue;
      const t = tile(S, nx, ny), nc = c + t.cost;
      if (t.cost > 90 || nc > u.mov) continue;
      const occ = unitAt(S, nx, ny);
      if (occ && occ.side !== u.side) continue; // cannot pass through enemies
      if (!seen.has(key(nx, ny)) || seen.get(key(nx, ny)) > nc) { seen.set(key(nx, ny), nc); q.push([nx, ny, nc]); }
    }
  }
  for (const [k] of [...seen]) { const [x, y] = k.split(',').map(Number);
    const occ = unitAt(S, x, y); if (occ && occ.id !== u.id) seen.delete(k); }
  return seen;
}
export function attackTiles(S, u, from = u) {
  const out = [], hill = S.map.rows[from.y][from.x] === 'H' ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= u.rng[0] && d <= u.rng[1] + hill) out.push(key(x, y));
  }
  return out;
}
export function targetsFrom(S, u, from = u) {
  const set = new Set(attackTiles(S, u, from));
  return alive(S).filter(v => v.side !== u.side && set.has(key(v.x, v.y)));
}

// Enemy adaptation: the ash host armours against whichever kind you spam.
export function adaptation(S) {
  const a = S.camp.adapt, top = Object.entries(a).sort((x, y) => y[1] - x[1])[0];
  return top && top[1] >= 4 ? { kind: top[0], uses: top[1] } : null;
}
export function forecast(S, att, def, opts = {}) {
  const hill = S.map.rows[att.y][att.x] === 'H' ? 1 : 0;
  const cover = opts.pierce ? 0 : tile(S, def.x, def.y).def;
  const shield = def.status.shield > 0 ? 6 : 0;
  const adapt = def.side === 'foe' && adaptation(S)?.kind === att.kind ? 3 : 0;
  let dmg = Math.max(1, att.atk + hill + (opts.bonus || 0) - (opts.pierce ? 0 : def.def) - cover - shield - adapt);
  const hit = Math.max(55, Math.min(100, 92 - cover * 6 - (dist(att, def) > 2 ? 8 : 0)));
  const crit = (S.camp.boons.includes('morale') ? 20 : 10) + (att.cls === 'rogue' ? 10 : 0);
  const counter = !opts.noCounter && def.hp - dmg > 0 && dist(att, def) >= def.rng[0] && dist(att, def) <= def.rng[1]
    ? Math.max(1, def.atk - att.def - tile(S, att.x, att.y).def) : 0;
  return { dmg, hit, crit, counter, cover, adapt, lethal: dmg >= def.hp };
}
export function addFloat(S, x, y, text, col = '#fff') { S.floats.push({ x, y, text, col, t: 70 }); }
export function hurt(S, u, dmg, why) {
  u.hp -= dmg; addFloat(S, u.x, u.y, `-${dmg}`, '#ff6b5e');
  if (u.hp <= 0 && !u.counted) {
    u.counted = true; log(S, `☠ ${u.name} falls (${why}).`, u.side === 'hero' ? '#ff8a7a' : '#ffd98a');
    if (u.side === 'foe') { S.camp.kills++; S.camp.score += u.boss ? 1000 : 120; S.camp.shards += u.boss ? 4 : 1; S.camp.morale = Math.min(100, S.camp.morale + 4); }
    else { S.camp.heroesFallen++; S.camp.morale = Math.max(0, S.camp.morale - 12); }
  }
  checkEnd(S);
}
export function strike(S, att, def, opts = {}) {
  const f = forecast(S, att, def, opts);
  S.fx.push({ kind: att.kind, x1: att.x, y1: att.y, x2: def.x, y2: def.y, t: 26, col: att.col });
  if (att.side === 'hero') S.camp.adapt[att.kind]++;
  const roll = S.camp.rand() * 100;
  if (roll > f.hit) { addFloat(S, def.x, def.y, 'MISS', '#b8c4d8'); log(S, `${att.name} misses ${def.name} (${f.hit}% hit).`); }
  else {
    const crit = S.camp.rand() * 100 < f.crit, dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
    hurt(S, def, dmg, att.name);
    log(S, `${att.name} ${crit ? 'CRITS ' : 'hits '}${def.name} for ${dmg}${f.adapt ? ' (ash armour vs ' + att.kind + ')' : ''}.`,
        crit ? '#ffcf3f' : '#e8e2d0');
    if (crit) S.shake = 6;
    att.xp += 10; if (att.xp >= 30 && att.side === 'hero') { att.xp -= 30; att.lv++; att.atk += 2; att.max += 4; att.hp += 4;
      addFloat(S, att.x, att.y, `LEVEL ${att.lv}!`, '#ffcf3f'); log(S, `★ ${att.name} reaches level ${att.lv} (+2 ATK, +4 HP).`, '#ffcf3f'); }
  }
  if (f.counter && def.hp > 0 && att.hp > 0) { hurt(S, att, f.counter, 'counter'); log(S, `${def.name} counters for ${f.counter}.`, '#ffb59a'); }
  planIntents(S); return f;
}

export function useAbility(S, u, target) {
  const cost = Math.max(0, u.abCost - (S.camp.boons.includes('shards') ? 1 : 0));
  if (S.camp.shards < cost) { log(S, `Not enough Ember Shards (${cost} needed).`, '#ff8a7a'); return false; }
  S.camp.shards -= cost;
  if (u.cls === 'knight') { for (const v of alive(S).filter(v => v.side === 'hero' && dist(u, v) <= 1)) v.status.shield = 2;
    S.fx.push({ kind: 'shield', x1: u.x, y1: u.y, x2: u.x, y2: u.y, t: 40, col: '#e8b84b' });
    log(S, `◆ ${u.name}: Shield Wall — adjacent allies +6 DEF.`, '#e8b84b'); }
  else if (u.cls === 'archer' && target) { log(S, `» ${u.name}: Piercing Volley!`, '#7ed957'); strike(S, u, target, { pierce: true }); }
  else if (u.cls === 'mage' && target) { S.shake = 10;
    S.fx.push({ kind: 'nova', x1: target.x, y1: target.y, x2: target.x, y2: target.y, t: 44, col: '#ff7a45' });
    log(S, `▲ ${u.name}: Ember Nova erupts!`, '#ff9a5e');
    for (const v of alive(S).filter(v => v.side === 'foe' && Math.abs(v.x - target.x) <= 1 && Math.abs(v.y - target.y) <= 1))
      hurt(S, v, Math.max(2, 8 - (v.boss ? 2 : 0)), 'Ember Nova'); }
  else if (u.cls === 'cleric' && target) { target.hp = Math.min(target.max, target.hp + 14);
    target.status.poison = 0; target.status.burn = 0;
    S.fx.push({ kind: 'heal', x1: u.x, y1: u.y, x2: target.x, y2: target.y, t: 40, col: '#8fe388' });
    addFloat(S, target.x, target.y, '+14 Mend', '#8fe388'); log(S, `+ ${u.name} mends ${target.name} (+14 HP, cleansed).`, '#8fe388'); }
  else if (u.cls === 'rogue' && target) { strike(S, u, target, {}); if (target.hp > 0) target.status.poison = 3;
    log(S, `☠ Venom courses through ${target.name} (4/round ×3).`, '#c792ff'); }
  else if (u.cls === 'lancer' && target) { const bonus = u.movedTiles >= 3 ? 5 : 0;
    log(S, `» ${u.name}: Bell Charge${bonus ? ' (+5 momentum!)' : ''}`, '#4bc8e8'); strike(S, u, target, { bonus }); }
  else { S.camp.shards += cost; return false; }
  return true;
}

export function finishActivation(S, u) {
  u.done = true;
  if (u.side === 'hero' && S.map.rows[u.y][u.x] === 'B' && !S.over)
    return finish(S, true, `${u.name} seized the Ashen Bell!`);
  S.qi++; checkEnd(S); if (!S.over) advance(S); planIntents(S);
}
export function checkEnd(S) {
  if (S.over) return;
  const foes = alive(S).filter(u => u.side === 'foe'), heroes = alive(S).filter(u => u.side === 'hero');
  const boss = S.units.find(u => u.boss);
  if (!heroes.length) finish(S, false, 'Every hero has fallen to the ash.');
  else if (boss && boss.hp <= 0) finish(S, true, 'THE BELL WARDEN is shattered!');
  else if (!foes.length) finish(S, true, 'The ash host is routed!');
}
function finish(S, won, why) {
  S.over = { won, why };
  S.camp.score += won ? Math.max(0, 600 - S.round * 40) + alive(S).filter(u => u.side === 'hero').length * 100 : 0;
  S.grade = !won ? '—' : S.camp.heroesFallen === 0 && S.round <= 6 ? 'S' : S.camp.heroesFallen <= 1 ? 'A' : 'B';
  log(S, (won ? '★ VICTORY — ' : '☠ DEFEAT — ') + why, won ? '#ffcf3f' : '#ff8a7a');
}

// Enemy intent: computed openly and drawn on the board — no hidden moves.
export function planIntents(S) {
  for (const e of alive(S).filter(u => u.side === 'foe')) {
    const heroes = alive(S).filter(u => u.side === 'hero');
    if (!heroes.length) { e.intent = null; continue; }
    const inRange = targetsFrom(S, e);
    let target = inRange.sort((a, b) => a.hp - b.hp)[0];
    let moveTo = null;
    if (!target) {
      let best = null;
      for (const k of reachable(S, e).keys()) {
        const [x, y] = k.split(',').map(Number), probe = { ...e, x, y };
        const ts = targetsFrom(S, probe);
        const emberPenalty = S.emberNext.has(k) ? 50 : 0;
        const score = (ts.length ? 1000 - Math.min(...ts.map(t => t.hp)) : 0)
          - Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y))) * 10 - emberPenalty;
        if (!best || score > best.score) best = { x, y, score, ts };
      }
      if (best) { moveTo = { x: best.x, y: best.y }; target = best.ts.sort((a, b) => a.hp - b.hp)[0] || null; }
    }
    e.intent = target ? { targetId: target.id, dmg: forecast(S, e, target).dmg, moveTo, label: `⚔ ${target.name} ~${forecast(S, e, target).dmg}` }
      : { targetId: null, moveTo, label: 'advance' };
  }
}
export function enemyAct(S, e) {
  planIntents(S);
  const it = e.intent;
  if (it?.moveTo && (it.moveTo.x !== e.x || it.moveTo.y !== e.y)) {
    e.movedTiles = Math.abs(it.moveTo.x - e.x) + Math.abs(it.moveTo.y - e.y);
    e.x = it.moveTo.x; e.y = it.moveTo.y;
    log(S, `${e.name} advances to ${String.fromCharCode(65 + e.x)}${e.y + 1}.`, '#c9b8a8');
  }
  const target = it?.targetId ? byId(S, it.targetId) : targetsFrom(S, e)[0];
  if (target && target.hp > 0 && targetsFrom(S, e).includes(target)) {
    if (e.boss && S.round % 3 === 0) { // Warden toll-nova telegraphed by intent label
      S.shake = 10; S.fx.push({ kind: 'nova', x1: target.x, y1: target.y, x2: target.x, y2: target.y, t: 44, col: '#ffcf3f' });
      log(S, `🔔 THE BELL WARDEN tolls doom on ${target.name}!`, '#ffcf3f'); hurt(S, target, 10, 'Warden toll');
    } else strike(S, e, target, {});
  } else log(S, `${e.name} waits, watching.`, '#c9b8a8');
  finishActivation(S, e);
}
// Greedy hero autopilot — used by the deterministic self-test, not by players.
export function heroAutoAct(S, u) {
  let ts = targetsFrom(S, u);
  if (!ts.length) {
    let best = null;
    for (const k of reachable(S, u).keys()) {
      if (S.emberNext.has(k)) continue;
      const [x, y] = k.split(',').map(Number), probe = { ...u, x, y }, t2 = targetsFrom(S, probe);
      const foes = alive(S).filter(v => v.side === 'foe');
      const score = (t2.length ? 1000 : 0) - Math.min(...foes.map(f => Math.abs(f.x - x) + Math.abs(f.y - y))) * 10;
      if (!best || score > best.score) best = { x, y, score };
    }
    if (best) { u.movedTiles = Math.abs(best.x - u.x) + Math.abs(best.y - u.y); u.x = best.x; u.y = best.y; }
    ts = targetsFrom(S, u);
  }
  if (u.cls === 'cleric') {
    const hurtAlly = alive(S).filter(v => v.side === 'hero' && v.hp < v.max - 8).sort((a, b) => a.hp - b.hp)[0];
    if (hurtAlly && dist(u, hurtAlly) <= 2 && S.camp.shards >= 2) { useAbility(S, u, hurtAlly); return finishActivation(S, u); }
  }
  if (ts.length) {
    const target = ts.sort((a, b) => a.hp - b.hp)[0];
    const cluster = alive(S).filter(v => v.side === 'foe' && Math.abs(v.x - target.x) <= 1 && Math.abs(v.y - target.y) <= 1).length;
    if (u.cls === 'mage' && cluster >= 2 && S.camp.shards >= 3) useAbility(S, u, target);
    else if (u.cls === 'archer' && (target.boss || target.def >= 5) && S.camp.shards >= 2) useAbility(S, u, target);
    else if (u.cls === 'rogue' && target.hp > 14 && S.camp.shards >= 2) useAbility(S, u, target);
    else if (u.cls === 'lancer' && u.movedTiles >= 3 && S.camp.shards >= 1) useAbility(S, u, target);
    else if (u.cls === 'knight' && alive(S).filter(v => v.side === 'foe' && dist(u, v) <= 3).length >= 2 && S.camp.shards >= 2)
      useAbility(S, u, null);
    else strike(S, u, target, {});
  }
  finishActivation(S, u);
}
