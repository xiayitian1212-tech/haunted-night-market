# Steering — Tech

## Stack
- Vanilla JS + vendored three.js (ES module build, `three.module.min.js`),
  static files, no build step, no bundler, no sign-in, no payments in the core.
- Fully offline except the PAYATHON payment step (Dec 5–9).
- Import map: `{ "imports": { "three": "./three.module.min.js" } }`.

## Renderer (PS1-lantern style, lessons from the PS1 jam — NOT its game code)
- 320×240 internal WebGLRenderTarget, upscaled with a 2×2 Bayer dither
  post-pass quad (posterize to 5 bits/channel).
- Vertex snap: object-space quantize 1/8 unit via `onBeforeCompile`
  (`transformed = floor(transformed * 8.0 + 0.5) / 8.0`).
- Short fog with fog colour = horizon colour; emissive lanterns + lit windows
  via canvas textures (NearestFilter).
- Few lights: 1 hemisphere + 1 directional (moon) + 1 point (stall lamp).
- WebGL fallback: if the renderer cannot be created (headless/old GPU), the
  game must still run — CSS gradient backdrop, `window.__game.webglOK=false`.

## Files
- `game/index.html` — page shell, HUD, overlays, import map.
- `game/style.css` — all styling (dark haunted theme, red/gold lantern accents).
- `game/market.js` — three.js scene only (stall, buildings, lanterns, ghosts,
  moon, fog). No game rules in here.
- `game/game.js` — game state, loop, orders, cooking, serving, economy, DOM.
- `game/test.mjs` — Playwright smoke test (see below).

## Testing
- `node game/test.mjs` — self-contained: spawns `python3 -m http.server`
  on 127.0.0.1:8138, drives Playwright-core with the system Chromium at
  `~/.cache/ms-playwright/chromium-1187/chrome-linux/chrome`
  (module at `~/workspace/opengame-ghostkitchen/node_modules/playwright-core`).
- Must prove: page loads with 0 console errors, first customer arrives, a full
  cook/serve cycle completes, coins increase, taboo serve penalises, night-end
  screen appears. Screenshots: title, gameplay, cooking.
- `window.__game` debug handle exposes state + test helpers
  (`spawnGhost(id)`, `forceTabooOrder()`, `setTimeLeft(s)`). Never ship
  credentials or secrets in it; it is state only.

## Conventions
- All user-facing text in Chinese (zh-CN). Prices in spirit coins (¥-style
  display uses the coin glyph 灵, e.g. `+18 灵`).
- Deterministic where cheap: seeded RNG for the town layout (mulberry32);
  gameplay randomness via Math.random is fine.
- Keep the bundle small (< 500 KB total incl. vendored three.js).
