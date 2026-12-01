# Steering — Structure

```
payathon-kiroween/
├── DESIGN.md            # concept (locked 2026-11-28)
├── RESEARCH.md          # rules, dates, deliverables, open verifications
├── BUILD_NOTES.md       # per-day build log: what was built, tests, blockers
├── .kiro/
│   ├── steering/        # product.md / tech.md / structure.md (this file)
│   ├── specs/
│   │   └── haunted-night-market/
│   │       ├── requirements.md
│   │       ├── design.md
│   │       └── tasks.md
│   └── hooks/           # README only for now (see below)
└── game/                # the app itself (static, deployable as-is)
    ├── index.html
    ├── style.css
    ├── game.js          # game logic + DOM
    ├── market.js        # three.js scene
    ├── three.module.min.js   # vendored three.js 0.180.0 (ES module build)
    ├── test.mjs         # Playwright smoke test
    └── screenshots/     # title.png / gameplay.png / cooking.png
```

## Rules
- `.kiro/` must be committed at the GitHub repo root and NEVER added to
  `.gitignore` (Kiroween disqualification risk).
- `game/` is the deployable unit: copy it as-is to any static host.
- No payments in the core game. Payment code (Dec 5–9) lives in a separate
  `game/pay/` module and gates ONLY premium extras.
- No `node_modules` in the repo. The test uses the shared playwright-core at
  `~/workspace/opengame-ghostkitchen/node_modules/playwright-core` and the
  system Chromium — neither is part of the deliverable.

## Kiro CLI status (2026-11-30)
`kiro-cli 3.7.0` is installed at `~/.local/bin/kiro-cli` but **NOT logged in**
(`kiro-cli whoami` → "Not logged in"). The spec-driven workflow below was
written by hand in the Kiro shape on Day 1 so the work is not blocked.
Once the CLI is authenticated (Builder ID sign-in — a user step, do NOT ask
for credentials in chat), drive it with `kiro-cli chat` from this directory
and let it execute the spec tasks; keep these files as the source of truth.
