# ASHEN BELL TACTICS — the bell tolls, the board burns: 6 hero classes, initiative turn order, enemy intent arrows, exact damage forecasts, telegraphed burning tiles, and an ash host that reads your habits

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/miswa-ungkala/ashen-bell-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/miswa-ungkala/ashen-bell-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Entry for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
(`best-turn-based-tactics-game-20261213-1600`). New to make.fun? Join with my referral:
https://make.fun/r/sg70sg70

A complete, original turn-based tactics game in plain static files — no
network, no library, no build step. Open `game/index.html` in desktop Chrome.

**The twist — the board itself is on a timer, and the enemy reads you.**
Every round the Ashen Bell tolls: glowing cracks telegraph exactly which
tiles ignite next round (6 damage + burn to anyone standing there), so
positioning is a puzzle you re-solve every round. Meanwhile the ash host
tracks whether you spam melee, ranged or magic attacks — repeat one kind
and every foe gains +3 DEF against it, announced on screen. Vary your
army or watch your damage melt.

## What's in the game

- **True initiative tactics** on a 12×9 grid: turn order by SPD, shown in a
  queue strip with live HP; blue move range, red attack range, terrain
  (cinder forest, bell hill, meltwater, ruin, healing village, the Bell).
- **6 hero classes** (Knight, Archer, Ember Mage, Cleric, Rogue, Lancer),
  each with a signature ability bought with Ember Shards: Shield Wall,
  Piercing Volley, 3×3 Ember Nova, Mend+cleanse, Venom Strike, Bell Charge.
- **Open information**: enemy intent arrows with target + expected damage,
  exact damage forecast (damage / hit% / crit% / counter / lethal), status
  effects (poison, burn, shield), objective checklist, minimap, battle log.
- **3 maps that end**: Village of Cinders → Meltwater Crossing → The Ashen
  Bell, with a boss (THE BELL WARDEN, toll-nova every 3rd round), boon
  drafts between maps, levels/XP, morale, score and an S/A/B victory grade.
  Win by routing the host, slaying the boss, or seizing the Bell tile.
- Mouse + keyboard (WASD/arrows, Enter, 1 attack, 2 ability, 3 wait,
  Tab cycle target, H help, M mute), original canvas art and WebAudio
  synth sound (bell tolls, blades, nova). Deterministic seeded battles.

## Run / verify

- Play: open `game/index.html` (any static server works too).
- Hand-in: `node main.ts` copies `game/` + `screenshots/` to `/output`
  (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
  `vendor/makefun-game.ts` (kit copy, unchanged).

## Why this wins

The cover frame alone shows ~20 readable systems: grid + terrain variety,
both armies with HP bars and levels, move/attack ranges, initiative queue,
telegraphed fire, intent arrows, damage forecast vs the boss, objective
checklist, enemy-intent panel, "READS YOU" adaptation, resources, minimap,
legend, battle log and controls — a complete tactics game at a glance,
with a fresh twist (tolling fire + adaptive enemy) no commercial copy has.
