/* 怪谈夜市 M3 平衡验证 — bot 全程打通 7 晚
   用法: node game/bot-test.mjs
   策略（见 game.js startBot）：客人到后 0.5–1.5 游戏秒反应，85% 完美出锅，
   耐心 <35 且有库存时用孟婆汤安抚，小店按优先级买升级。
   以 timeScale 20 倍速跑（游戏内延时都是游戏时间，所以加速不失真），
   输出每晚收入 vs 目标 + 最终胜负，据此判断目标定得是否合理。
   退出码 0 = bot 赢了（目标可达）；1 = bot 输了（目标过难）或 harness 出错。 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/opengame-ghostkitchen/node_modules/playwright-core/index.js');

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8139;
const BASE = `http://127.0.0.1:${PORT}/index.html`;

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', DIR], {
  stdio: 'ignore',
});
async function waitForServer(tries = 30) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

let browser = null;
try {
  if (!(await waitForServer())) throw new Error('http server did not start');
  browser = await chromium.launch({
    executablePath: '/home/hatch/.cache/ms-playwright/chromium-1187/chrome-linux/chrome',
    args: ['--no-sandbox', '--disable-gpu'],
  });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.click('#start-btn');
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  // mute: the bot triggers every sound; headless AudioContext stays suspended anyway
  await page.evaluate(() => {
    window.__game.sound.play('coin'); // must not throw
    window.__game.startBot({ timeScale: 20, perfectProb: 0.85 });
  });

  const t0 = Date.now();
  let report = null;
  while (Date.now() - t0 < 480000) {
    report = await page.evaluate(() => window.__game.state.botReport);
    if (report) break;
    const st = await page.evaluate(() => ({
      phase: window.__game.state.phase,
      night: window.__game.state.night,
      nightCoins: window.__game.state.nightCoins,
      goal: window.__game.goalFor(window.__game.state.night),
    }));
    if ((Date.now() - t0) % 30000 < 2000) {
      console.log(`... ${(Math.floor((Date.now() - t0) / 1000))}s wall, night ${st.night} ${st.phase}, ${st.nightCoins}/${st.goal} 灵`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  if (!report) throw new Error('bot did not finish in 8 minutes');

  console.log('\n=== BOT PLAYTHROUGH — 7 nights, 85% perfect, reaction 0.5–1.5s ===');
  for (const n of report.nights) {
    const margin = n.income - n.goal;
    const pct = ((margin / n.goal) * 100).toFixed(0);
    console.log(`night ${n.night}: goal ${n.goal} 灵, income ${n.income} 灵 (${margin >= 0 ? '+' : ''}${margin}, ${pct}%), served ${n.served}/${n.spawns} spawns, walkouts ${n.walkouts}, angered ${n.angered}, fragments ${n.fragments} — ${n.cleared ? 'CLEARED' : 'FAILED'}`);
  }
  console.log(`final: ${report.win ? 'WIN' : 'LOSE'} — total ${report.coins} 灵, served ${report.served}, angered ${report.angered}, fragments ${report.fragments}/10`);
  console.log(`wall time: ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  console.log('console/page errors: ' + (errors.length === 0 ? '0' : errors.slice(0, 3).join(' | ')));
  fs.writeFileSync(path.join(DIR, 'bot-report.json'), JSON.stringify(report, null, 2));
  console.log('report saved: game/bot-report.json');
  process.exitCode = report.win && errors.length === 0 ? 0 : 1;
} catch (e) {
  console.log('FAIL  bot harness error — ' + e.message);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
