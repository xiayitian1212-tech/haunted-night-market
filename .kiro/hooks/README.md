# Hooks (intended — not yet registered)

Kiro hooks are registered through the authenticated Kiro CLI. The CLI is NOT
logged in on this VM yet (`kiro-cli whoami` → "Not logged in"), so no hooks
are live. Once authenticated, register these two:

## 1. On-save smoke test (after any edit to `game/*.js`, `game/*.html`, `game/*.css`)
- Run: `node game/test.mjs`
- On failure: block the agent's next step with the failing check names until
  the test is green again.

## 2. Pre-submit checklist (before `git push` / deploy)
- `node game/test.mjs` green, screenshots fresh (title/gameplay/cooking).
- No `console.error` in a full playthrough.
- `.kiro/` present at repo root and NOT in `.gitignore`.
- `game/` contains no payment code (payment lives in `game/pay/`, Dec 5–9).

Until hooks are registered, run the smoke test manually after every change:
`node game/test.mjs` from `~/workspace/payathon-kiroween/`.
