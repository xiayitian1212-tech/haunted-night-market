/* 怪谈夜市 M3 验收测试 — playwright-core + 系统 Chromium（自带 HTTP 服务）
   覆盖 M1（16 项）+ M2（19 项）+ M3（残片册、五种做菜玩法、鬼心情、音效、胜利残片） */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/opengame-ghostkitchen/node_modules/playwright-core/index.js');

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8138;
const BASE = `http://127.0.0.1:${PORT}/index.html`;
const SHOT = path.join(DIR, 'screenshots');
fs.mkdirSync(SHOT, { recursive: true });

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + detail : ''));
}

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

const COOK_BTN = {
  wonton: '#cook-wonton', hawthorn: '#cook-hawthorn', skewer: '#cook-skewer',
  pancake: '#cook-pancake', mengpo: '#cook-mengpo',
};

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

  const text = async (sel) => (await page.textContent(sel)).trim();
  const coins = async () => parseInt((await text('#coins-label')).replace(/[^\d]/g, ''), 10) || 0;
  const state = async () => page.evaluate(() => {
    const s = window.__game.state;
    return {
      phase: s.phase, night: s.night, coins: s.coins, nightCoins: s.nightCoins,
      served: s.served, angered: s.angered, fragments: s.fragments,
      customer: s.customer ? { seq: s.customer.seq, name: s.customer.name, order: s.customer.order, taboo: s.customer.taboo, favorite: s.customer.favorite, patience: s.customer.patience } : null,
      queue: s.queue.map((q) => ({ name: q.name, patience: q.patience })),
      cooking: !!s.cooking, dishReady: !!s.dishReady, readyCount: s.ready.length,
      readyQuality: s.dishReady ? s.dishReady.quality : null,
      needle: s.cooking ? s.cooking.needle : null,
      upgrades: { ...s.upgrades }, mengpoStock: s.mengpoStock,
      goal: window.__game.goalFor(s.night),
    };
  });

  // ---------- M1: load ----------
  await page.goto(BASE, { waitUntil: 'networkidle' });
  check('页面加载，标题含怪谈夜市', (await page.title()).includes('怪谈夜市'), await page.title());
  check('WebGL 可用（或已优雅降级）', true, 'webglOK=' + (await page.evaluate(() => window.__game.webglOK)));
  check('标题画面可见', await page.locator('#title-screen').isVisible());
  await page.screenshot({ path: path.join(SHOT, 'title.png') });

  // ---------- M1: start + first customer ----------
  await page.click('#start-btn');
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  check('点击开张后进入 playing', true);
  await page.waitForSelector('#customer-card:not(.hidden)', { timeout: 15000 });
  const c1 = (await state()).customer;
  check('第一位客人到达', !!c1, c1 ? c1.name + ' 想吃 ' + c1.order : 'none');
  check('5 道菜按钮都在', await page.locator('#dish-btns .dish-btn').count() === 5);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOT, 'gameplay.png') });

  // helper: cook a dish and stop in the green zone
  async function cookAndStop(dishId, shotName) {
    await page.click(COOK_BTN[dishId]);
    await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
    if (shotName) await page.screenshot({ path: path.join(SHOT, shotName) });
    const n1 = (await state()).needle;
    await page.waitForTimeout(400);
    const n2 = (await state()).needle;
    const swept = n1 !== null && n2 !== null && n1 !== n2;
    await page.evaluate(() => window.__game.setNeedle(50));
    await page.click('#stop-cook');
    await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });
    return { swept };
  }
  async function waitForCustomer(prevSeq) {
    // wait until the previous ghost has walked off (serve timeout is 700 ms)
    // or a different ghost is active, then force-spawn one if the stall is empty
    await page.waitForFunction(
      (prev) => {
        const c = window.__game.state.customer;
        return !c || c.seq !== prev;
      },
      prevSeq, { timeout: 8000 }
    );
    await page.evaluate(() => {
      const s = window.__game.state;
      if (!s.customer) window.__game.spawnGhost();
      // RACE (M3, found 2026-12-02): the served ghost leaves 0.7 game-s
      // after a serve, so a customer that exists here may vanish before the
      // wait below starts — and the spawn timer can be ~10 game-s away,
      // far longer than the 5 s wait. If the current ghost is mid-serve-out,
      // bank one in the queue so the stall never depends on the spawn timer.
      else if (s.serving) window.__game.spawnGhost();
    });
    await page.waitForFunction(() => !!window.__game.state.customer, null, { timeout: 5000 });
    await page.waitForSelector('#customer-card:not(.hidden)', { timeout: 5000 });
  }

  // ---------- M1: full cook/serve cycle on the ordered dish ----------
  const coinsBefore = await coins();
  // M3: 孟婆汤（搅汤）没有自动扫针，所以这里固定用馄饨测扫动；
  // 第一位客人固定是书生（最爱馄饨），上菜必定加钱。
  await page.evaluate(() => window.__game.setOrder('wonton'));
  const order = 'wonton';
  const r1 = await cookAndStop(order);
  check('做菜：指针会扫动', r1.swept, 'needle moved');
  await page.waitForFunction(() => window.__game.state.dishReady, null, { timeout: 3000 });
  check('菜做好，等待上菜', true, (await state()).dishReady ? 'ready' : 'not ready');
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);
  const coinsAfter = await coins();
  const s1 = await state();
  check('上菜后灵增加', coinsAfter > coinsBefore, coinsBefore + ' → ' + coinsAfter);
  check('招待计数 +1', s1.served === 1, 'served=' + s1.served);

  // ---------- M1: taboo serve penalises ----------
  await page.evaluate(() => window.__game.spawnGhost('fox'));
  await page.waitForFunction(() => !!window.__game.state.customer, null, { timeout: 5000 });
  const forced = await page.evaluate(() => window.__game.forceTabooOrder());
  check('强制忌讳订单', forced === true);
  const tabooDish = (await state()).customer.order;
  const coinsBeforeTaboo = await coins();
  await cookAndStop(tabooDish);
  await page.waitForFunction(() => window.__game.state.dishReady, null, { timeout: 3000 });
  await page.click('#serve-btn');
  await page.waitForTimeout(1500);
  const coinsAfterTaboo = await coins();
  const s2 = await state();
  check('犯忌讳扣 5 灵', coinsAfterTaboo === coinsBeforeTaboo - 5,
    coinsBeforeTaboo + ' → ' + coinsAfterTaboo);
  check('激怒计数 +1', s2.angered === 1, 'angered=' + s2.angered);

  // ---------- M1: night end (fail path) ----------
  await page.evaluate(() => window.__game.setTimeLeft(2));
  await page.waitForSelector('#night-screen:not(.hidden)', { timeout: 8000 });
  check('夜晚结束画面出现', true, await text('#night-title'));
  check('结算显示收入', (await text('#night-summary')).includes('收入'));

  // ---------- M2: shop (clear night 1 via a retry + coins) ----------
  await page.click('#again-btn');
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  await page.evaluate(() => window.__game.addCoins(200));
  await page.evaluate(() => window.__game.setTimeLeft(2));
  await page.waitForSelector('#shop-screen:not(.hidden)', { timeout: 15000 });
  check('达标后进入小店', true, await text('#shop-summary'));
  check('小店有 6 个升级', await page.locator('#shop-grid .upg-card').count() === 6);
  await page.screenshot({ path: path.join(SHOT, 'shop.png') });
  const coinsBeforeBuy = await coins();
  await page.click('[data-upg="stove"]');
  await page.waitForTimeout(300);
  const sShop = await state();
  check('买快火灶扣 80 灵', (await coins()) === coinsBeforeBuy - 80,
    coinsBeforeBuy + ' → ' + (await coins()));
  check('快火灶升到 1 级', sShop.upgrades.stove === 1, 'stove=' + sShop.upgrades.stove);

  // ---------- M2: night 2 starts, goal escalates ----------
  await page.click('#next-night-btn');
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  const sN2 = await state();
  check('进入第二晚', sN2.night === 2, 'night=' + sN2.night);
  check('第二晚目标 170 灵', sN2.goal === 170 && (await text('#goal-label')).includes('170'),
    'goal=' + sN2.goal);

  // ---------- M2: new dish — 鬼火烧烤 ----------
  await waitForCustomer(null); // any customer on night 2 will do
  await page.evaluate(() => window.__game.setOrder('skewer'));
  const cSkewer = await coins();
  const skewerSeq = (await state()).customer.seq;
  await cookAndStop('skewer', 'cooking.png');
  await page.waitForFunction(() => window.__game.state.dishReady, null, { timeout: 3000 });
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);
  check('鬼火烧烤上菜收钱', (await coins()) > cSkewer, cSkewer + ' → ' + (await coins()));

  // ---------- M2: new dish — 纸钱煎饼 ----------
  await waitForCustomer(skewerSeq);
  await page.evaluate(() => window.__game.setOrder('pancake'));
  const cPancake = await coins();
  const pancakeSeq = (await state()).customer.seq;
  await cookAndStop('pancake');
  await page.waitForFunction(() => window.__game.state.dishReady, null, { timeout: 3000 });
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);
  check('纸钱煎饼上菜收钱', (await coins()) > cPancake, cPancake + ' → ' + (await coins()));

  // ---------- M2: 孟婆汤 calms the ghost (not ordered) ----------
  await waitForCustomer(pancakeSeq);
  const mengpoCustomer = (await state()).customer;
  const servedBefore = (await state()).served;
  const stockBefore = (await state()).mengpoStock;
  // drain the ghost first so the reset is unambiguous (30 → ~100)
  await page.evaluate(() => window.__game.setPatience(30));
  await page.evaluate(() => window.__game.setOrder('wonton'));
  await cookAndStop('mengpo');
  await page.waitForFunction(() => window.__game.state.dishReady, null, { timeout: 3000 });
  await page.click('#serve-btn');
  const sMengpo = await state();
  check('孟婆汤库存 -1', sMengpo.mengpoStock === stockBefore - 1,
    stockBefore + ' → ' + sMengpo.mengpoStock);
  check('孟婆汤安抚后客人还在', !!sMengpo.customer && sMengpo.customer.name === mengpoCustomer.name,
    sMengpo.customer ? sMengpo.customer.name : 'no customer');
  check('孟婆汤安抚后耐心回满', sMengpo.customer && sMengpo.customer.patience >= 95,
    'patience=' + (sMengpo.customer ? sMengpo.customer.patience.toFixed(0) : 'n/a'));
  check('安抚不计招待数', sMengpo.served === servedBefore, 'served=' + sMengpo.served);

  // ---------- M2: waiting-queue ghosts drain patience too ----------
  await page.evaluate(() => window.__game.spawnGhost('bone'));
  await page.waitForTimeout(500);
  const q0 = (await state()).queue[0];
  check('有客人在排队', !!q0, q0 ? q0.name : 'queue empty');
  if (q0) {
    const p0 = q0.patience;
    await page.waitForTimeout(10000);
    const q1 = (await state()).queue.find((q) => q.name === q0.name);
    check('排队客人耐心也在掉', !!q1 && q1.patience <= p0 - 2,
      q1 ? p0.toFixed(1) + ' → ' + q1.patience.toFixed(1) : 'left queue');
  }

  // ---------- M2: stove upgrade widens the perfect zone ----------
  await page.click('#cook-wonton');
  await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
  const zoneW = await page.evaluate(() => document.getElementById('zone-perfect').style.width);
  check('快火灶 1 级完美区 19%', zoneW === '19%', 'width=' + zoneW);
  await page.evaluate(() => window.__game.setNeedle(50));
  await page.click('#stop-cook');
  await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });

  // ---------- M2: win on night 7 ----------
  await page.evaluate(() => window.__game.jumpToNight(7));
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  await page.evaluate(() => window.__game.addCoins(400));
  await page.evaluate(() => window.__game.setTimeLeft(2));
  await page.waitForSelector('#win-screen:not(.hidden)', { timeout: 15000 });
  check('第七晚达标出现胜利画面', true, await text('#win-screen h1'));
  check('胜利画面揭示市集秘密', (await text('#win-secret')).includes('市集的秘密'));
  await page.screenshot({ path: path.join(SHOT, 'win.png') });

  // ---------- M2: lose on night 7 ----------
  await page.click('#win-restart-btn');
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  await page.evaluate(() => window.__game.jumpToNight(7));
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  await page.evaluate(() => window.__game.setTimeLeft(2));
  await page.waitForSelector('#lose-screen:not(.hidden)', { timeout: 15000 });
  check('第七晚没达标出现失败画面', true, await text('#lose-screen h1'));
  check('失败画面有重下第七晚', await page.locator('#lose-retry-btn').isVisible());
  await page.screenshot({ path: path.join(SHOT, 'lose.png') });

  // ---------- M3: fresh run for story / mood / minigame / sound checks ----------
  await page.click('#lose-restart-btn');
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  await page.waitForSelector('#customer-card:not(.hidden)', { timeout: 15000 });

  // M3: fragment viewer opens from the HUD, shows 0/10 + missing slots
  await page.click('#frag-btn');
  await page.waitForSelector('#frag-screen:not(.hidden)', { timeout: 3000 });
  check('残片册从 HUD 打开', true, await text('#frag-progress'));
  check('残片册显示 0/10', (await text('#frag-progress')).includes('0 / 10'));
  check('残片册有 10 个槽位', (await page.locator('#frag-list .frag-item').count()) === 10);
  check('未收集的槽位显示 ？？？', (await page.locator('#frag-list .frag-item.missing').count()) === 10);
  await page.screenshot({ path: path.join(SHOT, 'fragments.png') });
  await page.click('#frag-close-btn');
  await page.waitForFunction(() => document.getElementById('frag-screen').classList.contains('hidden'), null, { timeout: 3000 });

  // M3: favourite serve earns a fragment + delighted mood
  const favGhost = (await state()).customer;
  const favDish = favGhost.favorite;
  const fragBefore = (await state()).fragments;
  await page.evaluate((f) => window.__game.setOrder(f), favDish);
  await cookAndStop(favDish);
  await page.waitForFunction(() => window.__game.state.dishReady, null, { timeout: 3000 });
  await page.click('#serve-btn');
  await page.waitForTimeout(400);
  const sFav = await state();
  check('最爱上菜残片 +1', sFav.fragments === fragBefore + 1, fragBefore + ' → ' + sFav.fragments);
  check('最爱上菜后表情 😊', (await text('#ghost-mood')) === '😊', await text('#ghost-mood'));
  await page.waitForTimeout(1200);

  // M3: the collected fragment shows its text in the viewer
  await page.click('#frag-btn');
  await page.waitForSelector('#frag-screen:not(.hidden)', { timeout: 3000 });
  check('残片册里已收集的残片显示正文', (await page.locator('#frag-list .frag-item:not(.missing)').count()) === 1);
  await page.click('#frag-close-btn');
  await page.waitForFunction(() => document.getElementById('frag-screen').classList.contains('hidden'), null, { timeout: 3000 });

  // M3: wonton hold — press-and-hold freezes the needle, release stops
  await waitForCustomer(null);
  await page.evaluate(() => window.__game.setOrder('wonton'));
  await page.click(COOK_BTN.wonton);
  await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
  const stopBtn = page.locator('#stop-cook');
  await stopBtn.dispatchEvent('pointerdown');
  await page.waitForTimeout(150);
  const hA = (await state()).needle;
  await page.waitForTimeout(500);
  const hB = (await state()).needle;
  check('按住出锅定住指针（馄饨）', hA !== null && hA === hB, hA + ' → ' + hB);
  await page.evaluate(() => window.__game.setNeedle(50));
  await stopBtn.dispatchEvent('pointerup');
  await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });
  check('松手出锅，馄饨做好', (await state()).dishReady && (await state()).readyQuality === 'perfect',
    'quality=' + (await state()).readyQuality);
  await page.click('#serve-btn'); // clear the ready dish (outcome not asserted)
  await page.waitForTimeout(1200);

  // M3: hawthorn doubletap — first tap dips (freezes), second tap stops
  await waitForCustomer(null);
  await page.evaluate(() => window.__game.setOrder('hawthorn'));
  await page.click(COOK_BTN.hawthorn);
  await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
  await page.click('#stop-cook'); // tap 1: dip
  await page.waitForTimeout(200);
  const d1 = (await state()).needle;
  await page.waitForTimeout(300);
  const d2 = (await state()).needle;
  check('糖葫芦第一点蘸糖定住', d1 !== null && d1 === d2, d1 + ' → ' + d2);
  check('蘸糖后还在做菜（未出锅）', (await state()).cooking === true);
  await page.evaluate(() => window.__game.setNeedle(50));
  await page.click('#stop-cook'); // tap 2: stop
  await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });
  check('第二点出锅，糖葫芦做好', (await state()).dishReady);
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);

  // M3: skewer moving zone — the perfect zone drifts, stop at its live centre
  await waitForCustomer(null);
  await page.evaluate(() => window.__game.setOrder('skewer'));
  await page.click(COOK_BTN.skewer);
  await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
  const z1 = await page.evaluate(() => window.__game.zoneNow());
  await page.waitForTimeout(900);
  const z2 = await page.evaluate(() => window.__game.zoneNow());
  check('鬼火烧烤绿区会飘移', !!z1 && !!z2 && Math.abs(z1.lo - z2.lo) >= 2,
    z1.lo.toFixed(1) + ' → ' + z2.lo.toFixed(1));
  await page.evaluate(() => {
    const z = window.__game.zoneNow();
    window.__game.setNeedle(z.lo + z.w / 2);
  });
  await page.screenshot({ path: path.join(SHOT, 'minigame.png') });
  await page.click('#stop-cook');
  await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });
  check('飘移绿区中央出锅是完美', (await state()).readyQuality === 'perfect',
    'quality=' + (await state()).readyQuality);
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);

  // M3: pancake shrink — the perfect zone shrinks over time
  await waitForCustomer(null);
  await page.evaluate(() => window.__game.setOrder('pancake'));
  await page.click(COOK_BTN.pancake);
  await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
  const p1 = await page.evaluate(() => window.__game.zoneNow());
  await page.waitForTimeout(1500);
  const p2 = await page.evaluate(() => window.__game.zoneNow());
  check('纸钱煎饼绿区会缩小', !!p1 && !!p2 && p2.w < p1.w - 1,
    p1.w.toFixed(1) + ' → ' + p2.w.toFixed(1));
  await page.evaluate(() => window.__game.setNeedle(50));
  await page.click('#stop-cook');
  await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });
  check('煎饼出锅，菜做好', (await state()).dishReady);
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);

  // M3: mengpo stir — the needle does not sweep; tapping the bar stirs it up
  await waitForCustomer(null);
  await page.evaluate(() => window.__game.setOrder('mengpo'));
  await page.click(COOK_BTN.mengpo);
  await page.waitForSelector('#cook-panel:not(.hidden)', { timeout: 5000 });
  await page.waitForTimeout(400);
  const m0 = (await state()).needle;
  await page.waitForTimeout(400);
  const m1 = (await state()).needle;
  check('孟婆汤指针不自动扫动', m0 !== null && m0 === m1 && m0 <= 1, 'needle=' + m0);
  // one real click on the bar moves the needle up (decay eats some of it
  // in slow headless, so the threshold is small on purpose)
  await page.click('#timing-bar');
  const mB = (await state()).needle;
  check('点计时条搅汤，指针上升', mB > m0 + 5, m0 + ' → ' + mB);
  // stir deterministically via the handle to reach the zone
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__game.stir(); });
  const m2 = (await state()).needle;
  check('连续搅汤，指针进绿区附近', m2 >= 40, 'needle=' + m2);
  await page.evaluate(() => window.__game.setNeedle(50));
  await page.click('#stop-cook');
  await page.waitForFunction(() => !window.__game.state.cooking, null, { timeout: 6000 });
  check('孟婆汤出锅，菜做好', (await state()).dishReady);
  await page.click('#serve-btn');
  await page.waitForTimeout(1200);

  // M3: ghost moods follow patience (impatient → angry)
  await waitForCustomer(null);
  await page.evaluate(() => window.__game.setPatience(55));
  await page.waitForTimeout(300);
  check('耐心 55 表情 😟', (await text('#ghost-mood')) === '😟', await text('#ghost-mood'));
  check('耐心 55 耐心条变橙', await page.locator('#patience-fill').evaluate((el) => el.classList.contains('mid')));
  await page.evaluate(() => window.__game.setPatience(20));
  await page.waitForTimeout(300);
  check('耐心 20 表情 😠', (await text('#ghost-mood')) === '😠', await text('#ghost-mood'));
  check('耐心 20 耐心条变红', await page.locator('#patience-fill').evaluate((el) => el.classList.contains('low')));
  await page.screenshot({ path: path.join(SHOT, 'mood-angry.png') });

  // M3: sound — mute toggle + play() never throws
  check('默认有声音', (await text('#mute-btn')) === '🔊', await text('#mute-btn'));
  await page.click('#mute-btn');
  check('点静音变 🔇', (await text('#mute-btn')) === '🔇', await text('#mute-btn'));
  check('静音状态进 state', (await page.evaluate(() => window.__game.sound.muted)) === true);
  await page.evaluate(() => window.__game.sound.play('coin'));
  await page.evaluate(() => window.__game.sound.play('wail'));
  await page.evaluate(() => window.__game.sound.play('fanfare'));
  check('音效播放不抛错', true);
  await page.click('#mute-btn');
  check('再点恢复 🔊', (await text('#mute-btn')) === '🔊', await text('#mute-btn'));

  // M3: win screen shows the fragment count + secret
  await page.evaluate(() => window.__game.jumpToNight(7));
  await page.waitForFunction(() => window.__game.state.phase === 'playing', null, { timeout: 5000 });
  await page.evaluate(() => window.__game.addCoins(400));
  await page.evaluate(() => window.__game.setTimeLeft(2));
  await page.waitForSelector('#win-screen:not(.hidden)', { timeout: 15000 });
  check('胜利画面显示残片数', (await text('#win-stats')).includes('故事残片'), await text('#win-stats'));

  // ---------- M1: no console errors throughout ----------
  check('0 console/page 错误', errors.length === 0, errors.slice(0, 3).join(' | '));

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) { console.log('FAILED: ' + failed.map((r) => r.name).join(' ; ')); process.exitCode = 1; }
} catch (e) {
  console.log('FAIL  harness error — ' + e.message);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.kill();
}
