# Requirements — Haunted Night Market （怪谈夜市）

## M1 — Core loop (Day 1, Nov 30)
- **R1. Title → play.** WHEN the page loads, THEN a title screen shows the
  game name, a one-line premise, and a start button. WHEN start is clicked,
  THEN play begins and the first ghost customer arrives within 15 seconds.
- **R2. Customer card.** WHEN a ghost is active, THEN the card shows its name,
  one story line, the dish it ordered, and a draining patience bar.
- **R3. Cooking minigame.** WHEN the player starts cooking a dish, THEN a
  timing bar appears with a sweeping needle and PERFECT (centre 16%),
  OK (outer 50%), and burnt (edges) zones. WHEN the player stops the needle,
  THEN the dish is perfect / ok / burnt accordingly; a burnt dish is lost and
  costs the ghost 15 patience.
- **R4. Serving.** WHEN the player serves a ready dish, THEN:
  - correct dish → coins increase by price × quality (perfect 1.5×, ok 1×);
  - the ghost's favourite dish → +50% tip and +1 story fragment;
  - a taboo dish → the ghost is angered, −5 coins, patience empties, it leaves;
  - a wrong (non-ordered, non-taboo) dish → refused, −20 patience, dish lost.
- **R5. Patience.** WHEN a ghost's patience reaches 0, THEN it leaves angry
  with no payment.
- **R6. Night loop.** WHEN the night timer (150 s) reaches 0, THEN a night-end
  summary shows coins earned, customers served, and fragments, with a button
  to play the next night. Each night has a coin goal; reaching it marks the
  night cleared.
- **R7. HUD.** The night number, spirit coins, night timer, and fragment count
  are always visible during play.
- **R8. Offline + clean.** The app is static files only, fully offline, and
  loads with 0 console errors. three.js is vendored.
- **R9. Look.** 320×240 internal render upscaled, fog colour = horizon,
  emissive lanterns, vertex snap. The scene reads as a haunted night market
  at dusk.
- **R10. Not a reskin.** No driving, no depot, no food-truck mechanics. The
  loop is order→cook→serve at one stationary stall.

## M2 — Full roster + upgrades (Dec 1) — DONE
- **R11. Dishes 3–5.** 鬼火烧烤 ¥16 (sweep 1.5 s), 纸钱煎饼 ¥10 (2.0 s),
  孟婆汤 ¥20 (2.2 s, stock 2/night +1 per 鬼灯笼 level). A ghost NEVER orders
  its own taboo dish (M1 latent bug: it could, and serving it angered the
  ghost on its own order). Two new ghost archetypes: 红衣女鬼 (fav 鬼火烧烤，
  taboo 孟婆汤） and 白骨精 (fav 纸钱煎饼， taboo 鬼火烧烤）; 无头将军's
  favourite is now 孟婆汤.
- **R12. 孟婆汤 special.** WHEN served to a ghost who did NOT order it, THEN
  the ghost's patience resets to 100 and it stays (no coins, no serve count);
  stock is spent when cooking starts. WHEN ordered, it serves normally.
- **R13. Upgrades + shop.** WHEN a night is cleared (nights 1–6), THEN a
  between-nights shop offers 6 upgrades, each up to 2–3 levels, cost
  base × (level + 1), bought with earned coins: 快火灶 (perfect zone +3%/lv),
  大铁锅 (patience drain −12%/lv), 鬼灯笼 （孟婆汤 stock +1/lv), 招财猫
  (favourite tip +25%/lv), 备用炉 (ready-dish capacity 1+lv), 夜市招牌
  (spawn interval −1.5 s/lv, min 4 s). Levels persist across nights.
- **R14. Seven nights.** Goals [130, 170, 195, 230, 265, 300, 320] (M3
  bot-tuned — see R21; M2's 90 + 40×night curve was lost by the bot);
  spawn interval max(4, 10 − 0.5×(night−1) − 1.5×banner) (M3: was
  −0.7/night — late-night arrivals outran the service rate and ghosts
  walked out in cascades); patience drain
  3.5×(1+0.07×(night−1))×(1−0.12×pot) (M3: was +0.10/night). Night 7 is
  the Ghost Festival: fog/background darken across nights and red festival
  lanterns show on night 7.
- **R15. Win/lose.** WHEN night 7 ends at/above its goal, THEN the win screen
  reveals the market's secret + run stats. WHEN night 7 ends below goal,
  THEN the lose screen offers retry night 7 or a fresh run. Failing nights
  1–6 still retries the same night (M1 behaviour).
- **R16. Queue patience.** Waiting-queue ghosts drain patience at the same
  rate as the active customer; at 0 they leave unserved.

## M3 — Story + polish (Dec 2) — DONE
- **R17. Story-fragment viewer.** WHEN a favourite serve earns a fragment,
  THEN it is added to the collection (2 per ghost, 10 total, speaker-matched
  — each favourite serve earns the next untold fragment from THAT ghost).
  WHEN the player opens the viewer (HUD button, night-end screen, or win
  screen), THEN it lists all 10 slots with collected text or ？？？, pauses
  the game while open during play, and shows the teaser "集齐 10 个残片，
  鬼市之夜揭开市集的秘密。" WHEN all 10 are collected, THEN the night-7
  win screen reveals the full secret.
- **R18. Per-dish cooking minigames.** The timing-bar base and price/quality
  rules stay, but each dish has a distinct interaction: 馄饨 hold-and-release
  (press the stop button to freeze the needle, release to stop); 糖葫芦
  double-tap (tap 1 dips the needle and freezes it, tap 2 stops — 2.0 s
  auto-stop); 鬼火烧烤 moving zone (the perfect zone drifts ±18 by
  sin(elapsed×1.4)); 纸钱煎饼 shrinking zone (zone loses 2.5%/game-s from
  its base width, min 6%); 孟婆汤 stir (the needle does not sweep — it
  decays 30/s and only rises +14 per tap on the timing bar). The cook panel
  shows a per-dish hint naming the interaction.
- **R19. Ghost moods.** WHEN patience changes, THEN the ghost shows a mood:
  patient (≥60), impatient (30–60, orange tint + 😟), angry (<30, red tint
  + 😠, trembling), delighted (after a favourite serve, gold tint + 😊,
  closed happy eyes, locked briefly so patience moods don't overwrite it).
  The patience bar is green / orange (30–60) / red (<30). A taboo serve
  shows anger clearly (😠 + red tint + wail).
- **R20. Sound.** WebAudio-synthesised only — no audio files: sizzle (cook
  start), click (dish ready), thud (burnt / wrong dish), coin (serve),
  ding (favourite / 孟婆汤 calm), wail (taboo / walk-out / lose), jingle
  (night end), fanfare (win). A mute toggle (🔊/🔇) persists in localStorage
  (`hnm-muted`). All sound calls are try/catch-guarded so a suspended or
  missing AudioContext can never throw.
- **R21. Balance validation.** A bot playthrough (`game/bot-test.mjs`) plays
  all 7 nights with a reasonable strategy (85% perfect needle, 0.5–1.5
  game-s reactions, mengpo calm below patience 12, buys upgrades by
  priority, retries failed nights) and reports per-night income vs goal.
  The final coin goals ARE achievable: the bot wins (see BUILD_NOTES.md M3
  for the 6-run record). Goals are set for human players — the bot is a
  ceiling check, not the difficulty target.

## M4 — Kiroween packaging (Dec 3)
- Public GitHub repo with `.kiro/` at root, LICENSE, README, deployed app URL,
  Kiro-usage write-up; demo video <3 min (public YouTube).

## M5 — Submit (Dec 4)
- Kiroween submission (Dec 5 06:00 Beijing deadline) + PAYATHON payment
  prep (Dec 5–9: Vibe Pay suite, premium extras only).
