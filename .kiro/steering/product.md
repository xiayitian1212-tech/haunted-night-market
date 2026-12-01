# Steering — Product (怪谈夜市 Haunted Night Market)

## What this is
A spooky night-market cooking/serving game. You run a food stall in a haunted
night market. Ghost customers arrive with a story line and a dietary taboo;
serve the right dish before their patience runs out, earn spirit coins, upgrade
the stall across 7 nights. Night 7 is the Ghost Festival — the market's secret
is revealed; win by reaching the coin goal.

## Two entries, one shared app
- **Kiroween 2026 (Devpost, Costume Contest)** — submit Dec 5 06:00 Beijing.
  Public GitHub repo with `.kiro/` at root (NEVER .gitignore it), working app
  URL, <3 min public YouTube demo, Kiro-usage write-up.
- **支付宝 PAYATHON 2026 (Vibe Pay track)** — submit Dec 9 23:59.
  Same app + Vibe Pay 智能收款套件 payment (Dec 5–9 work).

## Hard rules (from RESEARCH.md)
- Neither competition forbids cross-submission.
- Kiroween: the app must stay **free of charge, without restriction, for
  testing until the Judging Period ends (~Jan 29)**. Payment gates ONLY
  premium extras (extra nights, rare dishes, lantern skins). Core stays free.
- PAYATHON commercialization score (25%) counts real paying users Sep 21–Dec 9
  — expect ~0; the other 75% is winnable.
- PAYATHON whitelist approval is the gating risk: if not approved by ~Dec 7,
  the Vibe Pay integration cannot go live; Dec 5–9 pivots to Kiroween polish.

## What makes it NOT a reskin
深夜餐车 (OpenGame) is a food-truck DRIVING game with a depot shop. This is a
STATIONARY stall game: no driving, no depot. The loop is order→cook→serve at
one stall; progression is story fragments + taboos; the setting is a haunted
market. Engine patterns (timing bar, patience, economy) are generic; the game,
art, story, and systems are new. Kiroween requires a new project started after
Oct 30 — built fresh Nov 30–Dec 4.

## Dishes (5, M1 ships 2)
馄饨 wonton soup · 糖葫芦 candied hawthorn · 鬼火烧烤 ghost-fire skewers ·
纸钱煎饼 joss-paper pancake · 孟婆汤 Meng Po soup (special: resets a ghost's
patience, limited stock).

## Upgrades (6, M2+)
Faster stove · bigger pot · ghost lantern (patience +) · lucky cat (tips +) ·
extra burner · night-market banner (more customers).

## Ghost twist (the differentiator)
Each ghost has a story line + a taboo. Serving a taboo dish angers the ghost
(lose patience + coins); serving their favourite earns a tip + a story
fragment. Fragments across nights unlock why the market is haunted.
