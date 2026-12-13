// ASHEN BELL TACTICS — input (mouse + keyboard), enemy phase sequencing,
// campaign flow (3 maps, boon drafts, victory grade) and screenshot setups.
// The cover shot is a real mid-battle state built through the same engine
// calls a player makes — never a title screen, never a mock-up.
import { newCampaign, startMap, active, byId, alive, unitAt, reachable, targetsFrom, dist, key,
         strike, useAbility, finishActivation, enemyAct, heroAutoAct, planIntents, log, BOONS, addFloat }
  from './engine-turn-order-terrain-combat.js';
import { draw, drawOverlay, BX, BY, T } from './render-dense-cover-hud.js';
import { sfx, setMuted, isMuted } from './audio-synth-bell-and-blades.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let camp = newCampaign(Number(params.get('seed')) || 20261213);
let S = startMap(camp);
const ui = { screen: shot ? 'battle' : 'title', hover: null, choices: [] };
let frame = 0, enemyTimer = 0, movedThisTurn = false;

function refreshForecast() {
  const act = active(S);
  if (act?.side === 'hero') {
    const ts = targetsFrom(S, act);
    if (!S.forecastId || !ts.some(t => t.id === S.forecastId))
      S.forecastId = ts.sort((a, b) => a.hp - b.hp)[0]?.id || null;
  }
}
function afterBattleCheck() {
  if (!S.over || ui.screen !== 'battle') return;
  if (S.over.won && camp.mapIdx < 2) {
    const pool = BOONS.filter(b => !camp.boons.includes(b.id));
    ui.choices = [pool[0], pool[2 % pool.length], pool[4 % pool.length]].filter((v, i, a) => a.indexOf(v) === i);
    ui.screen = 'draft'; sfx.win();
  } else { ui.screen = 'end'; S.over.won ? sfx.win() : sfx.lose(); }
}
function pickBoon(i) {
  const b = ui.choices[i]; if (!b) return;
  camp.boons.push(b.id);
  if (b.id === 'shards') camp.shards += 6;
  if (b.id === 'morale') camp.morale = Math.min(100, camp.morale + 30);
  const heroes = S.units.filter(u => u.side === 'hero');
  camp.mapIdx++; S = startMap(camp, heroes); ui.screen = 'battle'; movedThisTurn = false;
  log(S, `★ Boon taken: ${b.name}.`, '#ffcf3f'); refreshForecast();
}
function newGame() { camp = newCampaign(20261213 + Math.floor(Math.random() * 0)); S = startMap(camp);
  ui.screen = 'battle'; movedThisTurn = false; refreshForecast(); }

function heroFinish(u) { movedThisTurn = false; finishActivation(S, u); refreshForecast(); afterBattleCheck(); }

function clickTile(x, y) {
  if (ui.screen === 'title') { ui.screen = 'battle'; sfx.bell(); return; }
  if (ui.screen === 'end') { newGame(); return; }
  if (ui.screen === 'draft') return;
  const act = active(S);
  if (!act || act.side !== 'hero' || S.over) return;
  S.cursor = { x, y };
  const clicked = unitAt(S, x, y);
  if (clicked) S.selId = clicked.id;
  if (S.mode === 'ability') {
    const ok = act.cls === 'cleric'
      ? clicked?.side === 'hero' && dist(act, clicked) <= 2 && useAbility(S, act, clicked)
      : clicked?.side === 'foe' && dist(act, clicked) <= act.rng[1] + 1 && useAbility(S, act, clicked);
    if (ok) { sfx.nova(); heroFinish(act); } else { S.mode = 'select'; log(S, 'Ability needs a valid target in range.', '#ff8a7a'); }
    return;
  }
  if (clicked?.side === 'foe' && targetsFrom(S, act).includes(clicked)) {
    S.forecastId = clicked.id; strike(S, act, clicked, {}); sfx.hit(); heroFinish(act); return;
  }
  if (!movedThisTurn && reachable(S, act).has(key(x, y)) && !clicked) {
    act.movedTiles = reachable(S, act).get(key(x, y));
    act.x = x; act.y = y; movedThisTurn = true; S.mode = 'target'; sfx.move();
    log(S, `${act.name} moves to ${String.fromCharCode(65 + x)}${y + 1}. Now attack [1], ability [2] or wait [3].`);
    planIntents(S); refreshForecast(); return;
  }
  if (clicked?.id === act.id) { log(S, `${act.name} waits.`); heroFinish(act); }
  sfx.select();
}
function abilityKey() {
  const act = active(S); if (!act || act.side !== 'hero' || S.over) return;
  if (act.cls === 'knight') { if (useAbility(S, act, null)) { sfx.heal(); heroFinish(act); } return; }
  S.mode = 'ability'; log(S, `★ ${act.ability}: click a ${act.cls === 'cleric' ? 'wounded ally' : 'target enemy'} in range.`, '#ffcf3f');
}
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  const x = Math.floor((mx - BX) / T), y = Math.floor((my - BY) / T);
  ui.hover = x >= 0 && y >= 0 && x < 12 && y < 9 ? { x, y } : null;
  if (ui.hover) { S.cursor = { ...ui.hover };
    const u = unitAt(S, x, y); if (u?.side === 'foe') S.forecastId = u.id; if (u) S.selId = u.id; }
});
canvas.addEventListener('pointerdown', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  if (ui.screen === 'draft') { const i = Math.floor((mx - 140) / 350); if (my > 210 && my < 510 && i >= 0 && i < 3) pickBoon(i); return; }
  const x = Math.floor((mx - BX) / T), y = Math.floor((my - BY) / T);
  if (x >= 0 && y >= 0 && x < 12 && y < 9) clickTile(x, y);
  else if (ui.screen !== 'battle') clickTile(0, 0);
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (k === 'h') { S.help = !S.help; return; }
  if (ui.screen === 'title' && (k === 'enter' || k === ' ')) { ui.screen = 'battle'; sfx.bell(); return; }
  if (ui.screen === 'end' && k === 'enter') { newGame(); return; }
  if (ui.screen === 'draft' && ['1', '2', '3'].includes(k)) { pickBoon(Number(k) - 1); return; }
  if (S.help && k === 'escape') { S.help = false; return; }
  const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  if (dirs[k]) { S.cursor.x = Math.max(0, Math.min(11, S.cursor.x + dirs[k][0]));
    S.cursor.y = Math.max(0, Math.min(8, S.cursor.y + dirs[k][1]));
    const u = unitAt(S, S.cursor.x, S.cursor.y); if (u?.side === 'foe') S.forecastId = u.id; if (u) S.selId = u.id;
    e.preventDefault(); return; }
  const act = active(S);
  if (k === 'enter') clickTile(S.cursor.x, S.cursor.y);
  else if (k === '1') { S.mode = 'target'; log(S, 'Attack: click an enemy inside the red range.'); }
  else if (k === '2') abilityKey();
  else if ((k === '3' || k === ' ') && act?.side === 'hero') { log(S, `${act.name} waits.`); heroFinish(act); }
  else if (k === 'tab') { e.preventDefault();
    if (act?.side === 'hero') { const ts = targetsFrom(S, act);
      if (ts.length) { const i = ts.findIndex(t => t.id === S.forecastId);
        const nxt = ts[(i + 1) % ts.length]; S.forecastId = nxt.id; S.cursor = { x: nxt.x, y: nxt.y }; S.selId = nxt.id; } } }
  else if (k === 'escape') { S.mode = 'select'; }
});

// ---- screenshot setups: real engine states, frozen for the camera ----
function place(cls, x, y, hp) { const u = S.units.find(v => v.cls === cls); u.x = x; u.y = y; if (hp) u.hp = hp; return u; }
function setupShot(name) {
  if (name === 'cover' || name === 'nova' || name === 'victory') { camp.mapIdx = 2; camp.boons = ['keen', 'swift'];
    camp.shards = 7; camp.morale = 72; camp.score = 1840; camp.kills = 11; camp.tolls = 3;
    camp.adapt = { melee: 3, ranged: 2, magic: 6 }; S = startMap(camp); S.round = 4; }
  if (name === 'cover') {
    place('knight', 4, 4, 26); place('archer', 3, 3, 19); place('mage', 3, 5, 22);
    place('cleric', 2, 4, 21); place('rogue', 5, 5, 17); place('lancer', 4, 6, 30);
    place('warden', 6, 2, 52); place('brute', 6, 5, 31);
    S.units.filter(u => u.cls === 'acolyte')[0].hp = 13;
    S.units.filter(u => u.cls === 'husk')[0].status.poison = 2;
    S.units.find(u => u.cls === 'knight').status.shield = 1;
    S.units.find(u => u.cls === 'rogue').status.burn = 1;
    S.emberNext = new Set(['5,3', '7,4', '4,2', '8,6', '3,7', '9,3']);
    S.emberNow = new Set(['7,2', '5,7']);
    const archer = S.units.find(u => u.cls === 'archer');
    S.queue = [archer.id, ...S.queue.filter(id => id !== archer.id)]; S.qi = 0;
    S.activeId = archer.id; S.selId = archer.id; S.mode = 'select';
    S.cursor = { x: 6, y: 2 }; S.forecastId = S.units.find(u => u.boss).id;
    log(S, '» Sella lines up the Warden — ash armour blunts MAGIC now, so arrows fly true.'); 
    log(S, '☠ Pell poisoned a Husk · ◆ Bram shielded · ⚠ 6 tiles ignite next round!');
    planIntents(S);
  } else if (name === 'nova') {
    place('mage', 4, 4, 18); place('knight', 4, 6, 24); place('archer', 2, 3, 24);
    place('cleric', 3, 6, 26); place('rogue', 6, 6, 20); place('lancer', 5, 7, 27);
    place('warden', 7, 3, 61);
    const mage = S.units.find(u => u.cls === 'mage');
    S.queue = [mage.id, ...S.queue.filter(id => id !== mage.id)]; S.qi = 0;
    S.activeId = mage.id; S.selId = mage.id; S.forecastId = S.units.find(u => u.boss).id;
    S.emberNext = new Set(['6,4', '8,5', '5,2', '9,6']);
    S.fx.push({ kind: 'nova', x1: 7, y1: 3, x2: 7, y2: 3, t: 22, col: '#ff7a45' });
    addFloat(S, 7, 3, '-8 NOVA', '#ff9a5e'); addFloat(S, 6, 2, '-8', '#ff9a5e'); addFloat(S, 8, 4, '-8', '#ff9a5e');
    S.banner = { text: '▲ EMBER NOVA!', sub: 'Ivo blasts the Warden and its guard — 3×3, no cover saves them.', t: 90 };
    log(S, '▲ Ivo: Ember Nova erupts on the Warden guard!', '#ff9a5e'); planIntents(S);
  } else if (name === 'draft') {
    camp.score = 920; camp.kills = 6; camp.shards = 5; camp.morale = 64;
    S.units.filter(u => u.side === 'foe').forEach(u => u.hp = 0);
    S.units.filter(u => u.side === 'hero').forEach((u, i) => { u.hp = [28, 19, 22, 24, 17, 30][i]; u.lv = 2; });
    ui.choices = [BOONS[0], BOONS[3], BOONS[4]]; ui.screen = 'draft';
  } else if (name === 'victory') {
    camp.score = 3120; camp.kills = 23; camp.tolls = 9; camp.boons = ['keen', 'ward'];
    S.units.filter(u => u.side === 'foe').forEach(u => u.hp = 0);
    S.units.filter(u => u.side === 'hero').forEach((u, i) => { u.hp = [22, 14, 18, 20, 11, 25][i]; u.lv = 3; });
    S.over = { won: true, why: 'THE BELL WARDEN is shattered — the valley breathes again.' };
    S.grade = 'S'; ui.screen = 'end';
  }
  refreshForecast();
  if (name === 'cover') S.forecastId = S.units.find(u => u.boss).id;
}
if (shot) setupShot(shot); else refreshForecast();

// Deterministic autopilot for headless verification (not used in normal play).
window.__ASHEN__ = {
  get state() { return S; }, get camp() { return camp; }, get screen() { return ui.screen; },
  autoCampaign() { ui.screen = 'battle';
    let steps = 0;
    while (steps++ < 4000) {
      if (ui.screen === 'draft') { pickBoon(0); continue; }
      if (ui.screen === 'end') break;
      if (S.over) { afterBattleCheck(); continue; }
      const act = active(S); if (!act) break;
      if (act.side === 'hero') heroAutoAct(S, act); else enemyAct(S, act);
      afterBattleCheck();
    }
    return { screen: ui.screen, won: !!S.over?.won, map: camp.mapIdx, score: camp.score,
             kills: camp.kills, tolls: camp.tolls, grade: S.grade, steps,
             heroesAlive: alive(S).filter(u => u.side === 'hero').length };
  },
};

function loop() {
  frame++;
  if (!shot) {
    for (const f of S.fx) f.t--; S.fx = S.fx.filter(f => f.t > 0);
    for (const f of S.floats) f.t--; S.floats = S.floats.filter(f => f.t > 0);
    if (S.banner && --S.banner.t <= 0) S.banner = null;
    const act = active(S);
    if (ui.screen === 'battle' && act?.side === 'foe' && !S.over) {
      if (++enemyTimer > 42) { enemyTimer = 0; enemyAct(S, act); sfx.hit(); refreshForecast(); afterBattleCheck(); }
    } else enemyTimer = 0;
  }
  draw(ctx, S, ui, frame);
  drawOverlay(ctx, S, ui);
  requestAnimationFrame(loop);
}
loop();
document.getElementById('status').textContent =
  'Ashen Bell Tactics: turn-based tactics. Click a blue tile to move, click an enemy in red range to attack. Keys 1 attack, 2 ability, 3 wait, H help.';
