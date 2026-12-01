# 怪谈夜市 · Haunted Night Market

A spooky night-market cooking/serving game. You run the only food stall in a
market that opens for ghosts after midnight. Take orders, cook each dish in a
timing minigame, serve before a ghost's patience runs out — and mind their
taboos: serve a ghost its forbidden dish and it will cost you coins and a
scream. Serve its favourite and it tips you, and tells you a piece of its
story. Collect all 10 story fragments across 7 nights to learn why the market
is haunted — and survive the Ghost Festival on night 7.

Built for **Kiroween 2026** (Costume Contest track) and **支付宝 PAYATHON
2026**. The core game is free to play, no sign-in, no payments; PAYATHON
premium extras (extra nights, rare dishes, lantern skins) are added through
Alipay's payment suite in a later step and never gate the core game.

![title](screenshots/title.png)

## Play

Open `index.html` in a browser (see "Run it" below) and click **开张营业**.

- **Order → cook → serve.** A ghost arrives with a story line and an order.
  Click a dish to start cooking; stop the needle in the green zone for a
  PERFECT dish (yellow = OK, grey = burnt).
- **Five dishes, five minigames.** 馄饨 hold-and-release · 糖葫芦 double-tap ·
  鬼火烧烤 moving zone · 纸钱煎饼 shrinking zone · 孟婆汤 stir-the-soup.
  孟婆汤 (Meng Po soup) is special: limited stock per night, and served to a
  ghost that didn't order it, it calms the ghost back to full patience.
- **Taboos & favourites.** Every ghost has a favourite dish (+50% tip and a
  story fragment) and a taboo dish (−5 coins, anger). A ghost never orders its
  own taboo — the mistake is always yours.
- **Story fragments.** 10 fragments, 2 per ghost, told only when you serve
  their favourite. Open the fragment book from the HUD (残片 N/10) any time.
- **7 nights, 6 upgrades.** Between cleared nights, spend spirit coins in the
  shop: faster stove, bigger pot, ghost lantern, lucky cat, extra burner,
  night-market banner. Night 7 is the Ghost Festival — clear its goal to win
  and learn the market's secret.
- **Ghost moods.** Ghosts show how they feel — patient, impatient, angry,
  delighted — in their face, tint, and patience bar. All sound is synthesized
  WebAudio (no audio files); 🔊/🔇 toggles mute.

![gameplay](screenshots/gameplay.png)
![shop](screenshots/shop.png)

## Run it

Static files only — no build step, no server needed beyond serving files:

```sh
# any static server works, e.g.:
python3 -m http.server 8000
# then open http://127.0.0.1:8000/
```

Or open `index.html` directly from disk. Fully offline (three.js is vendored
in `three.core.min.js` / `three.module.min.js`); WebGL falls back to a CSS
backdrop if unavailable.

## Tests

Playwright + system Chromium (no `npm install` needed beyond playwright-core):

```sh
node test.mjs        # 65 acceptance checks, 0 console errors expected
node bot-test.mjs    # autopilot plays all 7 nights; exit 0 = bot wins
```

`bot-report.json` is the last bot run: **WIN — 7/7 nights cleared first try,
115 served, 0 angered, 10/10 fragments**. The bot is a ceiling check, not the
difficulty target: it sets the cooking needle directly, while a human pays real
timing skill (~50–60% perfect) and stir time. Goals are tuned for humans
([130, 170, 195, 230, 265, 300, 320] spirit coins per night).

## How it was built

Vanilla JS + three.js, written as a fresh project (Nov 30–Dec 4, 2026) in the
Kiro spec-driven shape: requirements → design → tasks in `.kiro/specs/
haunted-night-market/`, steering docs in `.kiro/steering/`, hooks in
`.kiro/hooks/`. The 3D scene reuses renderer lessons from an earlier low-poly
project (320×240 internal render, vertex snap, 2×2 Bayer dither, fog colour =
horizon, emissive canvas textures) — the game itself, its art, story, and
systems are new.

### Honest note on Kiro usage

This repo is upfront about how Kiro was actually used, because the hackathon
asks for it and because the record should be accurate:

- The **specs, steering docs, and task list in `.kiro/` were written by hand
  in Kiro's format** (requirements/design/tasks + product/tech/structure
  steering). The Kiro CLI (`kiro-cli 3.7.0`) was installed on the build
  machine but **could not be authenticated there** — `kiro-cli whoami`
  reports "Not logged in" — so no spec was generated, executed, or iterated
  by Kiro itself during this build. The code, tests, art direction, and
  balance tuning were written and run by the developer (a Muse agent) following
  the hand-written specs.
- What Kiro **did** shape: the workflow — specs-before-code, steering docs,
  a task list with acceptance checks per milestone, and the `.kiro/` layout
  this repo keeps. The intent was a real spec-driven Kiro build; the missing
  piece was a one-time Builder ID sign-in on the build machine, which the
  developer did not have. If Kiro access lands before submission, the specs
  are ready to be executed in Kiro as-is.
- The 4,000 hackathon credits were requested (identity verification passed
  Nov 30); the credit code had not arrived by the time of this build.

Nothing in this repo claims Kiro generated code it did not generate.

## Project status

- M1 core loop, M2 full roster + upgrades, M3 story + polish: done and green
  (65/65 acceptance tests, bot clears all 7 nights). See `BUILD_NOTES.md` in
  the project workspace for the per-day record; the in-repo history is this
  README plus `.kiro/specs/haunted-night-market/tasks.md`.
- Kiroween 2026 submission: Dec 4 (deadline Dec 5 06:00 Beijing).
- PAYATHON 2026: payment extras added Dec 5–9; submission Dec 9 23:59.

## License

MIT — see `LICENSE`.
