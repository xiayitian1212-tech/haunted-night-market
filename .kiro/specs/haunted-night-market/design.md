# Design — Haunted Night Market （怪谈夜市）

## Modules
- `market.js` — three.js scene only. Owns the renderer (320×240 RT + Bayer
  dither quad), fog, stall, buildings, lanterns, moon, and the ghost meshes.
  Exposes `initMarket(canvas)` returning
  `{ setGhost(archetype|null), setMood(mood), tick(dt, t), webglOK }`.
  No game rules live here. M3: the ghost mesh now has eye meshes (colour +
  scale per mood) and three mouth variants (line / smile ∪ / frown ∩, one
  visible at a time); `setMood` handles patient / impatient / angry /
  delighted (aliases 'normal'→patient, 'happy'→delighted kept).
- `sound.js` (M3) — WebAudio synth module. Tone/noise helpers, all calls
  try/catch-guarded; mute persisted in localStorage `hnm-muted`.
- `game.js` — game state, main loop (requestAnimationFrame), orders, cooking,
  serving, economy, DOM updates, and the `window.__game` debug handle.
  Imports `initMarket` from `market.js`.

## State machine
`title → playing → nightEnd → (shop → next night | retry) → playing …`
`→ night 7: win | lose → (retry night 7 | fresh run)`.
State object: `{ phase, night, coins, nightCoins, fragments, served,
angered, timeLeft, customer, queue[], cooking, ready[], dishReady,
mengpoStock, upgrades{}, spawnTimer, ghostSeq }` plus M3 fields: `collected[]`
(fragment ids), `mood`, `moodLockUntil`, `paused` (fragment viewer open),
`serving` (serve→next-customer delay guard), `gameTime`, `delayed[]`
(game-time delayed callbacks), `timeScale` (bot fast-forward), `bot`,
`nightServed`, `nightSpawns`, `nightWalkouts` (bot diagnostics).
Phases: `title | playing | nightEnd | shop | win | lose`.

## Data
- **Dishes** (M2, all 5): 馄饨 wonton — ¥12, sweep 1.8 s; 糖葫芦 hawthorn —
  ¥8, 1.3 s; 鬼火烧烤 skewer — ¥16, 1.5 s; 纸钱煎饼 pancake — ¥10, 2.0 s;
  孟婆汤 mengpo — ¥20, 2.2 s, stock 2/night (+1 per lantern level).
- **Ghosts** (M2, 5 archetypes, cycled):
  - 溺水书生 drowned scholar — favourite 馄饨， taboo 糖葫芦.
  - 狐仙阿绣 fox spirit — favourite 糖葫芦， taboo 馄饨.
  - 无头将军 headless general — favourite 孟婆汤， no taboo.
  - 红衣女鬼 lady in red — favourite 鬼火烧烤， taboo 孟婆汤.
  - 白骨精 bone spirit — favourite 纸钱煎饼， taboo 鬼火烧烤.
  - Order pick: 60% favourite (if any), else random dish EXCLUDING the
    ghost's own taboo (a ghost never orders what it cannot touch).
- **Upgrades** (M2): stove 快火灶 ¥80/3 — perfect zone +3%/lv; pot 大铁锅
  ¥100/3 — patience drain −12%/lv; lantern 鬼灯笼 ¥90/3 — mengpo stock
  +1/lv; cat 招财猫 ¥100/3 — favourite tip +25%/lv; burner 备用炉 ¥150/2 —
  ready capacity 1+lv; banner 夜市招牌 ¥120/3 — spawn interval −1.5 s/lv.
  Cost per purchase = base × (level + 1).
- **Patience**: 100, drains 3.5/s on night 1 (+7% per later night (M3, was
  +10%), −12% per pot level). Active customer AND waiting queue both drain (M2).
- **Timing bar**: needle 0–100 ping-pong. PERFECT 50±(8+1.5×stove) (base
  42–58), OK 25–75, else burnt. M3 per-dish modes: wonton hold-and-release
  (freeze on press, stop on release), hawthorn double-tap (tap 1 dips and
  freezes, tap 2 stops, 2.0 s auto-stop), skewer moving zone (perfect zone
  drifts ±18 by sin(elapsed×1.4)), pancake shrinking zone (zone −2.5%/game-s
  from base, min 6%), mengpo stir (no sweep; needle decays 30/s, +14 per
  bar tap). `S.cooking` carries live `zoneLo`/`zoneW` for the moving and
  shrinking zones.
- **Fragments** (M3): 2 per ghost, 10 total, speaker-matched; a favourite
  serve earns the next untold fragment from THAT ghost. The viewer
  (`#frag-screen`, z-index 12) lists all 10 slots (collected text vs ？？？),
  pauses the game while open, and is reachable from the HUD (`残片 N/10`
  button), the night-end screen, and the win screen (which reveals the
  full secret when all 10 are collected).
- **Moods** (M3): patience ≥60 patient (white, 😶), 30–60 impatient (orange
  tint, 😟, patience bar `mid`), <30 angry (red tint, 😠, bar `low`,
  trembling), delighted after a favourite serve (gold tint, 😊, closed
  happy eyes, mood locked briefly). Taboo serve locks angry + wail.
- **Sound** (M3): sizzle / click / thud / coin / ding / wail / jingle /
  fanfare, all WebAudio-synthesised, mute toggle 🔊/🔇 persisted.
- **Economy**: serve = price × quality (perfect 1.5, ok 1.0); favourite
  +50% tip × (1+0.25×cat) + 1 fragment; taboo = −5 coins (floor 0) + anger;
  wrong dish = refused, −20 patience. 孟婆汤 served off-order: patience
  → 100, ghost stays, no coins.
- **Ready queue**: cooked dishes wait in `ready[]` (capacity 1 + burner
  levels); serving takes the first. `dishReady` mirrors `ready[0]`.

## Tuning (M3 — bot-validated, 2026-12-02)
| Item | Value |
|---|---|
| Night length | 150 s |
| Coin goal | [130, 170, 195, 230, 265, 300, 320] (M2's 90 + 40×night lost — see below) |
| Spawn interval | max(4, 10 − 0.5×(night−1) − 1.5×banner) s (M2: −0.7/night) |
| Max queue | 2 waiting |
| Patience drain | 3.5 × (1+0.07×(night−1)) × (1−0.12×pot) /s (M2: +0.10/night) |
| 孟婆汤 stock | 2 + lantern level per night |
| Wonton / Hawthorn / Skewer / Pancake / Mengpo | ¥12/1.8 s, ¥8/1.3 s, ¥16/1.5 s, ¥10/2.0 s, ¥20/2.2 s |

Bot record (`game/bot-test.mjs`, 85% perfect, 0.5–1.5 game-s reactions,
in-page autopilot at timeScale 20, ~2× slower per serve than real play so
it approximates a human's pace): run 1 (M2 curve) LOSE, night 5 needed 17
retries; run 2 (bug fixed) WIN; run 3 (M3 goals) LOSE, night 7 252/335;
run 4 (drain +0.07) LOSE, night 6 needed 8 attempts; run 5 (spawn −0.5)
LOSE, night 7 296/320; run 6 (bot stir fixed — it now sets the needle
directly instead of stirring +14/frame, which had wasted ~5 game-s per
mengpo cook and lost ghosts mid-calm) WIN, all nights first try
(337/421/358/427/447/612 vs goals). Goals are set for human players; the
bot is a ceiling check. One bot-run caveat: it does not retry night 7
after a loss (a human retries from the lose screen with coins kept).

## Rendering
- Camera fixed at (0, 3.2, 9.5), lookAt (0, 1.2, 0), gentle sway.
- Fog `0x241631` near 18 far 60; background `0x160d24`.
- Lights: hemisphere (warm sky / dark ground), directional moonlight (cool
  blue), one warm point light over the stall.
- Ghost mesh: cone body + sphere head + eye dots, semi-transparent; per-
  archetype accessory (scholar hat / fox ears / general helmet); mood tint
  (normal pale, angry red, happy gold). M3: eyes change colour + scale per
  mood, three mouth variants (line / smile / frown), delighted closes the
  eyes (scale y 0.35), angry trembles (rotation.z jitter), bob amplitude /
  speed per mood.
- Steam particles above the steamer (6 recycled spheres).

## Test strategy
`game/test.mjs` (Playwright-core + system Chromium, self-served over HTTP):
M1 (16 checks: load → start → first customer ≤15 s → cook the ordered dish
→ serve → coins increase → taboo serve penalises −5 → night-end screen)
plus M2 (19 checks: shop after a cleared night, buy stove −80 → level 1,
night 2 goal 170, skewer + pancake serves pay, mengpo stock −1 / ghost
stays / patience 30→~100 / served unchanged, queue ghost patience drops,
stove level 1 perfect zone 19% wide, night-7 win screen with the secret,
night-7 lose screen with retry) plus M3 (30 checks: fragment viewer opens
from HUD, 10 slots, ？？？ for uncollected, favourite serve +1 fragment
+ 😊, collected fragment shows text; hold-release wonton freezes then
perfects; hawthorn double-tap dips then stops; skewer zone drifts and its
centre perfects; pancake zone shrinks; mengpo needle doesn't sweep, bar
tap raises it, stir reaches the zone; mood 😟 at patience 55 + orange bar,
😠 at 20 + red bar; mute toggle 🔊/🔇 + sound.play never throws; win
screen shows fragment count). Screenshots: title, gameplay, cooking,
shop, win, lose, fragments, minigame, mood-angry.
`game/bot-test.mjs` (M3, separate script, port 8139, 8-min timeout):
in-page autopilot at timeScale 20, writes `game/bot-report.json`, exit 0
only if the bot wins with 0 console errors. NOTE: `waitForCustomer` in
test.mjs banks a ghost in the queue when the current one is mid-serve-out
— the served ghost leaves 0.7 game-s after a serve, so a customer that
exists at check time may vanish before the wait starts, and the spawn
timer (up to ~10 game-s) is far longer than the 5 s wait; without the
banked ghost the test fails 2 times in 3 (found 2026-12-02).
