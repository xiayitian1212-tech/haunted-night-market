# Tasks — Haunted Night Market （怪谈夜市）

## M1 — Core loop (Day 1, Nov 30) — DONE
- [x] Specs + steering written by hand (Kiro CLI unauthenticated — see blocker)
- [x] Scaffold: `game/` with vendored three.js, import map, static files
- [x] three.js night-market scene (stall, buildings, lanterns, moon, fog,
      320×240 RT + dither, vertex snap, ghost meshes)
- [x] Game loop: spawn, order card, patience, timing-bar cooking, serving,
      coins, taboo/favourite resolution, night timer + night-end
- [x] HUD (night / coins / timer / fragments) + title + night-end screens
- [x] Playwright smoke test + 3 screenshots
- [x] M1 verified green (run `node game/test.mjs`) — 16/16 passed 2026-11-30,
      0 console errors, screenshots verified (see BUILD_NOTES.md)

## M2 — Full roster + upgrades (Dec 1) — DONE
- [x] Dishes 3–5: 鬼火烧烤， 纸钱煎饼， 孟婆汤 (limited stock, patience reset)
- [x] 6 upgrades + between-nights shop
- [x] 7 nights, escalating difficulty, Ghost Festival finale, win/lose screens
- [x] Waiting-queue ghosts drain patience too (M1 simplification removed)
- [x] M2 verified green — 35/35 passed 2026-12-01, 0 console errors,
      screenshots verified (see BUILD_NOTES.md)

## M3 — Story + polish (Dec 2) — DONE
- [x] Story-fragment viewer (10 fragments, HUD + night-end + win screens,
      pauses game while open, win screen reveals the secret)
- [x] Per-dish cooking minigames (hold-release / double-tap / moving zone /
      shrinking zone / stir) on the timing-bar base
- [x] Ghost mood visuals (patient / impatient / angry / delighted, face +
      tint + patience-bar colour) + WebAudio synth sounds + mute toggle
- [x] Bot playthrough balance validation (`game/bot-test.mjs`) — goals
      tuned until the bot wins; final goals [130, 170, 195, 230, 265, 300,
      320], spawn −0.5/night, drain +0.07/night
- [x] M3 verified green — 65/65 passed 2026-12-02 (run twice after a test
      race fix), 0 console errors, screenshots verified (see BUILD_NOTES.md)

## M4 — Kiroween packaging (Dec 3) — DONE (prep only; push/deploy/upload are separate steps)
- [x] Repo content ready to push in `submit/repo/` — full game + tests +
      screenshots, `.kiro/` at root, LICENSE (MIT), README with honest
      Kiro-usage section. Verified standalone from a fresh directory
      (title loads, WebGL OK, first customer spawns, 0 console errors).
      **GitHub repo NOT created and NOTHING pushed (separate step).**
- [x] Demo video `submit/demo-video.mp4` — 50.6 s, 1280×720@30fps H.264,
      4.12 MB, verified frame by frame: title card, title screen, full
      night 1 (bot, 2×), fragment viewer, shop, finale card, night 7
      (staged late-game state, bot plays it live, 2×), win screen, end
      card. 0 console errors during recording. **YouTube upload NOT done
      (needs the user's Google/YouTube account — separate step).**
- [ ] Deploy app URL + public YouTube link (separate steps, then fill into
      `submit/devpost.md` before submitting)

## M5 — Submit (Dec 4)
- [ ] Kiroween submission before Dec 5 06:00 Beijing
- [ ] PAYATHON payment prep (Dec 5–9: Vibe Pay suite, premium extras only)

## Known simplifications (M1, to revisit)
- Waiting-queue ghosts do not lose patience (only the active customer does).
- No sound in M1. No upgrades, no story-fragment viewer, no win screen —
  night-end only reports the night result and offers the next night.
- Ghost visuals: 3 archetypes distinguished by colour + one accessory each.
