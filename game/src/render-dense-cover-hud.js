// Renderer: one frame must tell the whole game — grid, both armies with HP,
// move + attack ranges, initiative queue, telegraphed Bell-fire, enemy
// intent arrows, damage forecast, objective checklist, minimap, battle log.
import { W, H, TERRAIN, alive, byId, active, tile, key, reachable, attackTiles, forecast, adaptation, dist } from './engine-turn-order-terrain-combat.js';

export const BX = 14, BY = 104, T = 57;               // board origin + tile size
export const px = x => BX + x * T, py = y => BY + y * T;
const INK = '#f2ead8', DIM = '#b9c2ab', GOLD = '#ffcf3f', RED = '#ff6b5e', BLUE = '#57b6ff', GREEN = '#8fe388';

function rr(c, x, y, w, h, r = 8) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function panel(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(18,22,18,.92)'; rr(c, x, y, w, h); c.fill();
  c.strokeStyle = '#4a5a44'; c.lineWidth = 1.5; c.stroke();
  if (title) { c.fillStyle = GOLD; c.font = 'bold 13px system-ui'; c.textAlign = 'left'; c.fillText(title, x + 10, y + 18); }
}
function txt(c, s, x, y, size = 13, col = INK, bold = false, align = 'left') {
  c.fillStyle = col; c.font = `${bold ? 'bold ' : ''}${size}px system-ui`; c.textAlign = align; c.fillText(s, x, y);
}
const hash2 = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

function drawTerrain(c, S, x, y) {
  const ch = S.map.rows[y][x], t = TERRAIN[ch], X = px(x), Y = py(y);
  c.fillStyle = (x + y) % 2 ? t.col : t.col2; c.fillRect(X, Y, T, T);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.strokeRect(X + .5, Y + .5, T - 1, T - 1);
  const h = hash2(x, y);
  if (ch === 'F') for (let i = 0; i < 3; i++) { const tx = X + 10 + (h >> i * 3) % 36, ty = Y + 14 + (h >> i * 5) % 30;
    c.fillStyle = '#17301f'; c.beginPath(); c.moveTo(tx, ty - 12); c.lineTo(tx - 8, ty + 8); c.lineTo(tx + 8, ty + 8); c.fill();
    c.fillStyle = '#ff8a3d'; c.fillRect(tx - 1, ty - 13, 3, 3); }
  else if (ch === 'H') { c.strokeStyle = '#97835c'; c.lineWidth = 3; c.beginPath();
    c.moveTo(X + 8, Y + 42); c.lineTo(X + 28, Y + 16); c.lineTo(X + 48, Y + 42); c.stroke();
    c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(X + 21, Y + 25); c.lineTo(X + 28, Y + 16); c.lineTo(X + 35, Y + 25); c.fill(); }
  else if (ch === '~') { c.strokeStyle = '#7fd4f2'; c.lineWidth = 2;
    for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(X + 16 + i * 24, Y + 20 + i * 16, 8, Math.PI, 0); c.stroke(); } }
  else if (ch === 'R') { c.fillStyle = '#8b8798'; c.fillRect(X + 10, Y + 22, 10, 24); c.fillRect(X + 30, Y + 14, 10, 32);
    c.fillRect(X + 8, Y + 18, 36, 6); }
  else if (ch === 'V') { c.fillStyle = '#a9743f'; c.fillRect(X + 14, Y + 26, 28, 20);
    c.fillStyle = '#7a3b2e'; c.beginPath(); c.moveTo(X + 10, Y + 28); c.lineTo(X + 28, Y + 12); c.lineTo(X + 46, Y + 28); c.fill();
    c.fillStyle = GOLD; c.fillRect(X + 24, Y + 34, 8, 10); }
  else if (ch === 'B') { c.fillStyle = '#5e4a12'; c.fillRect(X + 20, Y + 16, 16, 34);
    c.fillStyle = GOLD; c.beginPath(); c.arc(X + 28, Y + 20, 13, Math.PI, 0); c.lineTo(X + 41, Y + 30); c.lineTo(X + 15, Y + 30); c.fill();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(X + 28, Y + 34, 4, 0, 7); c.fill();
    txt(c, 'BELL', X + 28, Y + 54, 10, GOLD, true, 'center'); }
  else if (h % 5 === 0) { c.fillStyle = 'rgba(255,150,70,.5)'; c.fillRect(X + 8 + h % 40, Y + 10 + h % 38, 3, 3); }
  txt(c, String.fromCharCode(65 + x) + (y + 1), X + 3, Y + 11, 8, 'rgba(255,255,255,.35)');
}

function drawUnit(c, S, u, frame) {
  const X = px(u.x) + T / 2, Y = py(u.y) + T / 2, isActive = u.id === S.activeId;
  if (u.done && u.hp > 0) c.globalAlpha = 0.55;
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(X, Y + 19, 17, 6, 0, 0, 7); c.fill();
  if (isActive) { c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath();
    c.arc(X, Y, 24 + Math.sin(frame / 8) * 2, 0, 7); c.stroke(); }
  c.fillStyle = u.side === 'hero' ? '#20344d' : '#4d2020';
  c.strokeStyle = u.col; c.lineWidth = u.boss ? 4 : 3;
  c.beginPath(); c.arc(X, Y, u.boss ? 22 : 18, 0, 7); c.fill(); c.stroke();
  // class silhouette: hood / helm / horns by kind
  c.fillStyle = u.col;
  if (u.kind === 'ranged') { c.beginPath(); c.arc(X, Y - 4, 11, Math.PI, 0); c.fill(); }
  else if (u.kind === 'magic') { c.beginPath(); c.moveTo(X, Y - 24); c.lineTo(X - 10, Y - 4); c.lineTo(X + 10, Y - 4); c.fill(); }
  else { c.fillRect(X - 11, Y - 16, 22, 7); c.fillRect(X - 2, Y - 22, 4, 7); }
  txt(c, u.icon, X, Y + 9, u.boss ? 20 : 17, '#fff', true, 'center');
  if (u.boss) txt(c, '♛ BOSS', X, Y - 28, 11, GOLD, true, 'center');
  c.fillStyle = 'rgba(10,12,10,.75)'; c.fillRect(X - 24, Y + 24, 48, 12);
  txt(c, u.name.split(' ').pop(), X, Y + 34, 9.5, u.side === 'hero' ? '#cfe6ff' : '#ffc9c0', true, 'center');
  // HP bar + numbers
  const w = 44, frac = Math.max(0, u.hp / u.max);
  c.fillStyle = '#14181a'; c.fillRect(X - w / 2, Y + 20, w, 7);
  c.fillStyle = frac > .5 ? GREEN : frac > .25 ? GOLD : RED; c.fillRect(X - w / 2 + 1, Y + 21, (w - 2) * frac, 5);
  txt(c, `${u.hp}/${u.max}`, X, Y - 20, 10, '#fff', true, 'center');
  const st = [u.status.poison > 0 && '☠', u.status.burn > 0 && '▲', u.status.shield > 0 && '◆'].filter(Boolean).join('');
  if (st) txt(c, st, X + 20, Y - 12, 12, '#fff', true, 'center');
  if (u.side === 'hero') txt(c, 'Lv' + u.lv, X - 21, Y - 12, 9, GOLD, true, 'center');
  c.globalAlpha = 1;
}

export function draw(c, S, ui, frame) {
  const camp = S.camp;
  c.fillStyle = '#171c16'; c.fillRect(0, 0, 1280, 720);
  const grad = c.createLinearGradient(0, 0, 0, 720); grad.addColorStop(0, 'rgba(255,122,69,.13)'); grad.addColorStop(1, 'rgba(0,0,0,.25)');
  c.fillStyle = grad; c.fillRect(0, 0, 1280, 720);
  c.save();
  if (S.shake > 0) { c.translate((Math.random() - .5) * S.shake, (Math.random() - .5) * S.shake); S.shake *= 0.85; if (S.shake < .4) S.shake = 0; }

  // ---- top bar: title, map, round/toll, resources, score ----
  panel(c, 10, 8, 1260, 40);
  txt(c, '🔔 ASHEN BELL TACTICS', 22, 35, 21, GOLD, true);
  txt(c, S.map.name, 330, 35, 16, INK, true);
  const foes = alive(S).filter(u => u.side === 'foe').length, heroes = alive(S).filter(u => u.side === 'hero').length;
  txt(c, `ROUND ${S.round}${S.tollLimit < 99 ? '/' + S.tollLimit : ''} · 🔔 tolls ${camp.tolls}`, 640, 35, 15, '#ffb59a', true);
  txt(c, `◆ ${camp.shards} shards`, 860, 35, 15, '#7fd4f2', true);
  txt(c, `MORALE ${camp.morale}`, 975, 35, 15, GREEN, true);
  c.fillStyle = '#2a332a'; c.fillRect(975, 40, 90, 5); c.fillStyle = GREEN; c.fillRect(975, 40, 90 * camp.morale / 100, 5);
  txt(c, `SCORE ${camp.score} · ${foes} foes · ${heroes}/6 heroes`, 1062, 35, 13, INK, true);

  // ---- initiative turn-order queue ----
  panel(c, 10, 54, 688, 42, 'TURN ORDER →');
  S.queue.forEach((id, i) => {
    const u = byId(S, id); if (!u) return;
    const x = 118 + i * 38; if (x > 660) return;
    c.globalAlpha = u.hp <= 0 ? .25 : u.done ? .45 : 1;
    c.fillStyle = u.id === S.activeId ? GOLD : u.side === 'hero' ? '#20344d' : '#4d2020';
    rr(c, x, 60, 34, 30, 6); c.fill(); c.strokeStyle = u.col; c.lineWidth = 2; c.stroke();
    txt(c, u.icon, x + 17, 76, 15, u.id === S.activeId ? '#222' : '#fff', true, 'center');
    c.fillStyle = '#14181a'; c.fillRect(x + 3, 82, 28, 4);
    c.fillStyle = u.hp / u.max > .4 ? GREEN : RED; c.fillRect(x + 3, 82, 28 * Math.max(0, u.hp / u.max), 4);
    c.globalAlpha = 1;
  });
  const act = active(S);
  panel(c, 706, 54, 564, 42);
  txt(c, act ? `${act.side === 'hero' ? '▶ YOUR MOVE' : '▶ ENEMY MOVE'}: ${act.name} (${act.name === act.cls ? '' : ''}${act.cls}) — ${S.mode === 'target' ? 'choose a target!' : S.mode === 'ability' ? 'choose ability target!' : 'move, then attack / ability / wait'}`
             : '—', 718, 81, 15, act?.side === 'hero' ? GREEN : RED, true);

  // ---- board ----
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTerrain(c, S, x, y);
  // ignited + telegraphed ember tiles
  for (const k of S.emberNow) { const [x, y] = k.split(',').map(Number);
    c.fillStyle = 'rgba(255,80,30,.45)'; c.fillRect(px(x), py(y), T, T);
    txt(c, '▲', px(x) + 28, py(y) + 36, 22, '#fff', false, 'center'); }
  for (const k of S.emberNext) { const [x, y] = k.split(',').map(Number);
    c.strokeStyle = '#ff8a3d'; c.lineWidth = 2.5; c.setLineDash([6, 4]); c.strokeRect(px(x) + 3, py(y) + 3, T - 6, T - 6); c.setLineDash([]);
    txt(c, '⚠ ignites', px(x) + 28, py(y) + 53, 9.5, '#ffb59a', true, 'center'); }
  // move + attack ranges of the active hero
  if (act && act.side === 'hero' && !S.over) {
    if (S.mode !== 'target' && S.mode !== 'ability')
      for (const k of reachable(S, act).keys()) { const [x, y] = k.split(',').map(Number);
        c.fillStyle = 'rgba(87,182,255,.34)'; c.fillRect(px(x) + 2, py(y) + 2, T - 4, T - 4); }
    for (const k of attackTiles(S, act)) { const [x, y] = k.split(',').map(Number);
      c.strokeStyle = 'rgba(255,80,60,.85)'; c.lineWidth = 2; c.strokeRect(px(x) + 5, py(y) + 5, T - 10, T - 10); }
  }
  // enemy intent arrows (the ash host thinks in the open)
  for (const e of alive(S).filter(u => u.side === 'foe' && u.intent?.targetId)) {
    const t = byId(S, e.intent.targetId); if (!t) continue;
    c.strokeStyle = 'rgba(255,90,70,.8)'; c.lineWidth = 2; c.setLineDash([5, 5]);
    c.beginPath(); c.moveTo(px(e.x) + 28, py(e.y) + 28); c.lineTo(px(t.x) + 28, py(t.y) + 28); c.stroke(); c.setLineDash([]);
    txt(c, `~${e.intent.dmg}`, (px(e.x) + px(t.x)) / 2 + 28, (py(e.y) + py(t.y)) / 2 + 24, 11, RED, true, 'center');
  }
  for (const u of alive(S)) drawUnit(c, S, u, frame);
  // cursor + hover
  c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.strokeRect(px(S.cursor.x) + 1, py(S.cursor.y) + 1, T - 2, T - 2);
  if (ui.hover) { c.strokeStyle = GOLD; c.strokeRect(px(ui.hover.x) + 4, py(ui.hover.y) + 4, T - 8, T - 8); }
  // fx: projectiles, novas, heals
  for (const f of S.fx) {
    const p = 1 - f.t / 44, x1 = px(f.x1) + 28, y1 = py(f.y1) + 28, x2 = px(f.x2) + 28, y2 = py(f.y2) + 28;
    if (f.kind === 'nova' || f.kind === 'shield') {
      c.strokeStyle = f.col; c.lineWidth = 5; c.globalAlpha = Math.max(0, f.t / 44);
      c.beginPath(); c.arc(x2, y2, 14 + p * 62, 0, 7); c.stroke();
      c.fillStyle = f.col; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + p * 2;
        c.fillRect(x2 + Math.cos(a) * (20 + p * 55) - 3, y2 + Math.sin(a) * (20 + p * 55) - 3, 6, 6); }
      c.globalAlpha = 1;
    } else {
      const x = x1 + (x2 - x1) * Math.min(1, p * 1.8), y = y1 + (y2 - y1) * Math.min(1, p * 1.8) - Math.sin(Math.min(1, p * 1.8) * Math.PI) * 26;
      c.fillStyle = f.col; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
      c.strokeStyle = f.col; c.lineWidth = 3; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x, y); c.stroke();
    }
  }
  for (const f of S.floats) txt(c, f.text, px(f.x) + 28, py(f.y) + 6 - (70 - f.t) * .45, 16, f.col, true, 'center');

  // ---- right column ----
  const RX = 706, RW = 564;
  panel(c, RX, 104, RW, 74, '◎ OBJECTIVE');
  txt(c, S.map.objective, RX + 12, 140, 15, INK, true);
  const boss = S.units.find(u => u.boss);
  txt(c, `✓ Reach valley · ✓ First blood · ☐ Rout ${foes} foes · ☐ Seize Bell${boss ? ` · ☐ Warden ${Math.max(0, boss.hp)}/${boss.max}` : ''}`,
      RX + 12, 164, 12.5, DIM);
  // active / selected unit card
  const sel = byId(S, S.selId) || act;
  panel(c, RX, 184, RW, 118, sel ? `${sel.side === 'hero' ? '◆' : '⚔'} ${sel.name.toUpperCase()} · ${sel.cls} · Lv${sel.lv}` : 'UNIT');
  if (sel) {
    c.fillStyle = sel.col; c.beginPath(); c.arc(RX + 42, 244, 26, 0, 7); c.fill();
    txt(c, sel.icon, RX + 42, 254, 26, '#1c1c1c', true, 'center');
    txt(c, `HP ${sel.hp}/${sel.max}`, RX + 82, 222, 16, sel.hp / sel.max > .4 ? GREEN : RED, true);
    c.fillStyle = '#2a332a'; c.fillRect(RX + 82, 228, 180, 9);
    c.fillStyle = sel.hp / sel.max > .4 ? GREEN : RED; c.fillRect(RX + 82, 228, 180 * Math.max(0, sel.hp / sel.max), 9);
    txt(c, `ATK ${sel.atk} · DEF ${sel.def} · MOV ${sel.mov} · RNG ${sel.rng[0]}–${sel.rng[1]} · SPD ${sel.spd} · ${sel.kind}`, RX + 82, 256, 14, INK, true);
    const st = [sel.status.poison > 0 && `☠ poison ${sel.status.poison}`, sel.status.burn > 0 && `▲ burn ${sel.status.burn}`,
                sel.status.shield > 0 && `◆ shield ${sel.status.shield}`].filter(Boolean).join('  ') || 'no status effects';
    txt(c, st + `   ·   terrain: ${tile(S, sel.x, sel.y).name}${tile(S, sel.x, sel.y).tag ? ' (' + tile(S, sel.x, sel.y).tag + ')' : ''}`, RX + 82, 278, 12.5, DIM);
    if (sel.ability) txt(c, `★ [2] ${sel.ability} (◆${sel.abCost}): ${sel.abDesc}`, RX + 12, 296, 12.5, GOLD);
  }
  // forecast / cursor terrain
  const foe = S.forecastId ? byId(S, S.forecastId) : null;
  panel(c, RX, 308, RW, 92, foe && act ? `⚔ DAMAGE FORECAST — ${act.name} → ${foe.name}` : '⚔ DAMAGE FORECAST / TILE');
  if (foe && act && foe.side !== act.side) {
    const f = forecast(S, act, foe);
    txt(c, `${f.dmg} DMG`, RX + 14, 352, 26, f.lethal ? RED : GOLD, true);
    txt(c, `${f.hit}% hit · ${f.crit}% crit · counter ${f.counter || 'none'}${f.lethal ? ' · ☠ LETHAL!' : ''}`, RX + 150, 352, 16, INK, true);
    txt(c, `cover +${f.cover} DEF${f.adapt ? ` · ash armour vs ${act.kind} −3 (they READ you!)` : ''} · ${foe.name} HP ${foe.hp} → ${Math.max(0, foe.hp - f.dmg)}`, RX + 14, 380, 13, DIM);
  } else {
    const t = tile(S, S.cursor.x, S.cursor.y);
    txt(c, `${String.fromCharCode(65 + S.cursor.x)}${S.cursor.y + 1} · ${t.name}${t.tag ? ' — ' + t.tag : ''}${S.emberNext.has(key(S.cursor.x, S.cursor.y)) ? ' · ⚠ IGNITES next round!' : ''}${S.emberNow.has(key(S.cursor.x, S.cursor.y)) ? ' · ▲ BURNING' : ''}`,
        RX + 14, 348, 15, INK, true);
    txt(c, 'Hover / aim at an enemy in red range to see exact damage, hit%, crit% and counter.', RX + 14, 376, 13, DIM);
  }
  // enemy intent + adaptation ("reads you")
  panel(c, RX, 406, RW, 118, '◎ ENEMY INTENT — the ash host thinks in the open');
  const adapt = adaptation(S);
  txt(c, adapt ? `★ READS YOU: you spam ${adapt.kind} (${adapt.uses}×) → foes gain +3 DEF vs ${adapt.kind}. Vary your attacks!`
               : `★ READS YOU: melee ${camp.adapt.melee} · ranged ${camp.adapt.ranged} · magic ${camp.adapt.magic} — spam one kind and they armour against it.`,
      RX + 12, 444, 12.5, adapt ? RED : DIM, !!adapt);
  alive(S).filter(u => u.side === 'foe').slice(0, 5).forEach((e, i) => {
    txt(c, `${e.icon} ${e.name} HP${e.hp} → ${e.intent?.label || 'advance'}`, RX + 12 + (i % 2) * 282, 468 + Math.floor(i / 2) * 20, 12.5, '#ffc9c0');
  });
  // minimap + legend
  panel(c, RX, 530, 270, 88, '▦ MINIMAP');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    c.fillStyle = TERRAIN[S.map.rows[y][x]].col2; c.fillRect(RX + 12 + x * 13, 552 + y * 7, 12, 6);
  }
  for (const u of alive(S)) { c.fillStyle = u.side === 'hero' ? BLUE : RED;
    c.fillRect(RX + 12 + u.x * 13 + 2, 552 + u.y * 7, 8, 6); }
  panel(c, RX + 280, 530, RW - 280, 88, 'LEGEND');
  txt(c, '🟦 move range  🟥 attack range  ⚠ ignites', RX + 292, 556, 12, DIM);
  txt(c, '▲ forest +2DEF · △ hill +RNG · ⌂ heal', RX + 292, 576, 12, DIM);
  txt(c, '▦ ruin +3DEF · ≈ water blocks · 🔔 seize', RX + 292, 596, 12, DIM);

  // ---- bottom: battle log + controls ----
  panel(c, 10, 620, 1260, 92, '≡ BATTLE LOG');
  S.log.slice(-3).forEach((l, i) => txt(c, l.text, 22, 658 + i * 17, 13, l.col));
  txt(c, 'Mouse click: move/attack · Keys WASD/arrows cursor · Enter confirm · [1] attack [2] ability [3] wait · Tab next hero · Esc cancel · H help · M mute',
      22, 707, 12, DIM, true);

  if (S.banner && S.banner.t > 0) {
    c.fillStyle = 'rgba(20,12,4,.88)'; rr(c, 50, 300, 620, 92, 14); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
    txt(c, S.banner.text, 360, 342, 30, GOLD, true, 'center');
    txt(c, S.banner.sub, 360, 372, 14, INK, false, 'center');
  }
  c.restore();
}

export function drawOverlay(c, S, ui) {
  const camp = S.camp;
  if (ui.screen === 'title') {
    c.fillStyle = 'rgba(10,12,10,.82)'; c.fillRect(0, 0, 1280, 720);
    txt(c, '🔔 ASHEN BELL TACTICS', 640, 150, 54, GOLD, true, 'center');
    txt(c, 'The bell tolls. The board burns. Six heroes, three maps, one Warden.', 640, 192, 20, INK, false, 'center');
    const lines = [
      '⚔ True initiative tactics: 6 hero classes vs an ash host that READS your habits',
      '▲ Every round the Bell telegraphs burning tiles — plan around the fire',
      '◎ Enemy intent, exact damage forecasts and counters are shown openly',
      '★ 3 maps that end · boon drafts between maps · seize the Bell or rout the host',
      'Mouse Mouse + Keys keyboard · deterministic seeded battles · original art & synth sound',
    ];
    lines.forEach((l, i) => txt(c, l, 640, 252 + i * 36, 18, DIM, false, 'center'));
    c.fillStyle = GOLD; rr(c, 490, 470, 300, 58, 12); c.fill();
    txt(c, '▶  ENTER / CLICK TO PLAY', 640, 508, 22, '#222', true, 'center');
    txt(c, 'Bram Knight · Sella Archer · Ivo Mage · Maren Cleric · Pell Rogue · Tova Lancer', 640, 580, 15, DIM, false, 'center');
  }
  if (ui.screen === 'draft') {
    c.fillStyle = 'rgba(10,12,10,.86)'; c.fillRect(0, 0, 1280, 720);
    txt(c, `★ MAP CLEARED — choose a boon for ${'map ' + (camp.mapIdx + 2)} of 3`, 640, 120, 34, GOLD, true, 'center');
    txt(c, `Score ${camp.score} · kills ${camp.kills} · shards ◆${camp.shards} · morale ${camp.morale} · heroes standing ${alive(S).filter(u => u.side === 'hero').length}/6`,
        640, 156, 17, DIM, false, 'center');
    ui.choices.forEach((b, i) => {
      const x = 140 + i * 350;
      c.fillStyle = '#1d2a1d'; rr(c, x, 210, 310, 300, 16); c.fill();
      c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
      txt(c, ['★', '»', '◆', '⚔', '◆', '♪'][i] || '★', x + 155, 300, 54, GOLD, false, 'center');
      txt(c, b.name, x + 155, 360, 26, INK, true, 'center');
      txt(c, b.desc, x + 155, 402, 15, DIM, false, 'center');
      txt(c, `press ${i + 1} or click`, x + 155, 470, 14, GOLD, true, 'center');
    });
    txt(c, 'Party: ' + alive(S).filter(u => u.side === 'hero').map(u => `${u.name} Lv${u.lv} HP${u.hp}`).join(' · '), 640, 580, 15, DIM, false, 'center');
  }
  if (ui.screen === 'end') {
    c.fillStyle = 'rgba(10,12,10,.84)'; c.fillRect(0, 0, 1280, 720);
    const won = S.over?.won && camp.mapIdx === 2;
    txt(c, won ? '★ THE BELL IS SILENT — VICTORY!' : S.over?.won ? '★ VICTORY' : '☠ DEFEAT', 640, 170, 46, won || S.over?.won ? GOLD : RED, true, 'center');
    txt(c, S.over?.why || '', 640, 214, 20, INK, false, 'center');
    const rows = [['Final score', camp.score], ['Grade', S.grade], ['Maps cleared', camp.mapIdx + (S.over?.won ? 1 : 0) + ' / 3'],
      ['Foes slain', camp.kills], ['Bell tolls survived', camp.tolls], ['Heroes fallen', camp.heroesFallen],
      ['Boons taken', camp.boons.join(', ') || 'none'], ['Morale', camp.morale]];
    rows.forEach(([k, v], i) => { txt(c, k, 470, 280 + i * 36, 18, DIM); txt(c, String(v), 810, 280 + i * 36, 18, INK, true, 'right'); });
    txt(c, 'Party: ' + S.units.filter(u => u.side === 'hero').map(u => `${u.name} Lv${u.lv} ${u.hp > 0 ? 'HP' + u.hp : '☠'}`).join(' · '), 640, 600, 15, DIM, false, 'center');
    c.fillStyle = GOLD; rr(c, 490, 630, 300, 52, 12); c.fill();
    txt(c, '▶  ENTER: NEW CAMPAIGN', 640, 664, 20, '#222', true, 'center');
  }
  if (S.help) {
    c.fillStyle = 'rgba(8,10,8,.92)'; rr(c, 290, 90, 700, 540, 16); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
    txt(c, 'HOW TO PLAY — ASHEN BELL TACTICS', 640, 140, 26, GOLD, true, 'center');
    const lines = ['Turn order is by SPD (top strip). On a hero turn: click a blue tile to move,',
      'then click an enemy in red range to attack — the forecast is exact.',
      '[2] spends Ember Shards on the class ability · [3]/Space waits · Esc cancels.',
      '🔔 At round end, ⚠ telegraphed tiles ignite for 6 dmg + burn. Never end there.',
      '▲ Forest/ruin give cover DEF · △ hill +1 range & ATK · ⌂ village heals · ≈ blocks.',
      '◎ Red dashed arrows = enemy intent (target + ~damage). It is always honest.',
      '★ Spam melee/ranged/magic and the ash host armours +3 DEF against that kind.',
      'Win: rout all foes, slay the boss, or end a hero turn on the 🔔 Bell tile.',
      'Lose: all heroes fall (map III also: survive past the 12th toll and you lose).',
      'Clear a map → draft 1 of 3 boons → next map. Three maps, then the Warden.'];
    lines.forEach((l, i) => txt(c, l, 640, 196 + i * 40, 17, INK, false, 'center'));
    txt(c, 'H / Esc to close', 640, 600, 15, GOLD, true, 'center');
  }
}
