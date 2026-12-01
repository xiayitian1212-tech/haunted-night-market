// 怪谈夜市 M3 — 5 dishes with distinct cooking minigames, story fragments,
// ghost moods, synth sound, bot balance validation.
// Stationary stall game. No driving, no depot. Vanilla JS + market.js scene.
import { initMarket } from './market.js';
import { createSound } from './sound.js';

const $ = (id) => document.getElementById(id);

// mode: how this dish is cooked on the timing bar.
// hold — press-and-hold 出锅 to freeze the needle, release to stop.
// doubletap — first tap dips (freezes), second tap stops (auto-stops 2.0 s).
// moving — the perfect zone drifts left/right while cooking.
// shrink — the perfect zone shrinks over time; stop while it is still wide.
// stir — the needle does not sweep; tap the timing bar to stir it up.
const DISHES = {
  wonton: { id: 'wonton', name: '馄饨', price: 12, sweep: 1.8, mode: 'hold', modeName: '按住定住',
    hint: '按住「出锅」定住指针，松手就出锅——定在绿区才完美。' },
  hawthorn: { id: 'hawthorn', name: '糖葫芦', price: 8, sweep: 1.3, mode: 'doubletap', modeName: '蘸糖两点',
    hint: '点一下「出锅」蘸糖定住，再点一下出锅；2 秒内不点就自动出锅。' },
  skewer: { id: 'skewer', name: '鬼火烧烤', price: 16, sweep: 1.5, mode: 'moving', modeName: '绿区飘移',
    hint: '绿区会左右飘移！等它飘到指针上再点出锅。' },
  pancake: { id: 'pancake', name: '纸钱煎饼', price: 10, sweep: 2.0, mode: 'shrink', modeName: '绿区渐缩',
    hint: '绿区会越缩越小，趁还宽的时候赶紧出锅！' },
  mengpo: { id: 'mengpo', name: '孟婆汤', price: 20, sweep: 2.2, special: true, mode: 'stir', modeName: '搅汤',
    hint: '点上面的计时条搅汤，把指针搅进绿区再点出锅。' },
};
const GHOST_TYPES = [
  { id: 'scholar', name: '溺水书生', story: '生前赶考落水，死后还在等船。', favorite: 'wonton', taboo: 'hawthorn' },
  { id: 'fox', name: '狐仙阿绣', story: '山里修行三百年，下山只为一口甜。', favorite: 'hawthorn', taboo: 'wonton' },
  { id: 'general', name: '无头将军', story: '头丢在了古战场，饭还得照吃。孟婆汤能让他忘掉那场仗。', favorite: 'mengpo', taboo: null },
  { id: 'lady', name: '红衣女鬼', story: '嫁衣还没穿上身，就等在桥头不肯走。', favorite: 'skewer', taboo: 'mengpo' },
  { id: 'bone', name: '白骨精', story: '白骨成精，最爱人间烟火气。', favorite: 'pancake', taboo: 'skewer' },
];
// Upgrades: cost is the base price; each further level costs base × (level + 1).
const UPGRADES = {
  stove: { id: 'stove', name: '快火灶', desc: '火候更准，完美区更宽', base: 80, max: 3 },
  pot: { id: 'pot', name: '大铁锅', desc: '大锅炖得香，客人等得住', base: 100, max: 3 },
  lantern: { id: 'lantern', name: '鬼灯笼', desc: '灯笼招魂，孟婆汤多备一份', base: 90, max: 3 },
  cat: { id: 'cat', name: '招财猫', desc: '最爱打赏更多', base: 100, max: 3 },
  burner: { id: 'burner', name: '备用炉', desc: '可同时备好多一份菜', base: 150, max: 2 },
  banner: { id: 'banner', name: '夜市招牌', desc: '客人来得更快', base: 120, max: 3 },
};
const NIGHT_LENGTH = 150;
const MAX_QUEUE = 2;
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七'];
const MENGPO_BASE_STOCK = 2;
const SECRET =
  '市集的秘密：百年前，这里是一条灯火通明的夜市。一场大火之后，摊主和食客都没能离开——他们留了下来，夜夜开张，等一个能把他们的故事听完的人。你收下的每一枚灵钱，都是他们没吃完的那顿饭的饭钱。鬼节之夜，所有的灯笼都为你亮着。';
// Story fragments — 2 per ghost, 10 total. A favourite serve earns the next
// untold fragment from THAT ghost, so the speaker always matches the tale.
// Together they unfold why the market is haunted; the win screen reveals
// the full secret (fragment 10 names the listener — the player).
const FRAGMENTS = {
  scholar: [
    '百年前这条街灯火通明，摊主们夜夜开张，我赶考路过，吃了碗馄饨。',
    '那年中元节，一场大火从东街烧到了西街，我落水那夜，火光映红了半条河。',
  ],
  fox: [
    '山里修行三百年，下山只为一口甜。糖葫芦的甜，是人间才有的。',
    '大火之后，市集没了，但摊主和食客都没离开——他们舍不得这口烟火气。',
  ],
  general: [
    '头丢在了古战场，饭还得照吃。孟婆汤能让我忘掉那场仗。',
    '火起的时候，摊主还在给食客盛汤，没人肯先走。我敬他们是条汉子。',
  ],
  lady: [
    '嫁衣还没穿上身，就等在桥头不肯走。烧烤的烟，是我闻过最暖的东西。',
    '鬼节之夜，所有的灯笼都会为你亮着——那是市集在说谢谢。',
  ],
  bone: [
    '白骨成精，最爱人间烟火气。煎饼的香，能让我想起做人的时候。',
    '等故事听完的那一天，市集才能真正打烊。你，就是那个听故事的人。',
  ],
};
const FRAGMENT_ORDER = ['scholar', 'fox', 'general', 'lady', 'bone'];
const TOTAL_FRAGMENTS = 10;
const ghostName = (id) => {
  const g = GHOST_TYPES.find((x) => x.id === id);
  return g ? g.name : id;
};
// Moods: patient → impatient → angry (from patience) + delighted (events).
const MOOD_EMOJI = { patient: '👻', impatient: '😟', angry: '😠', delighted: '😊' };
const moodFor = (patience) => (patience < 30 ? 'angry' : patience < 60 ? 'impatient' : 'patient');

const upgLevel = (id) => S.upgrades[id] || 0;
// Nightly coin goals (M3 bot-tuned, 2026-12-02): the first bot run (M2 curve
// 90 + 40×night = 130→370) lost — night 5 needed 17 retries. After fixing the
// stale-cook taboo bug the bot won, but nights 3/5/6 still needed 3–4
// attempts each (a skilled bot at 85% perfect); the retry loop does not
// strengthen the player (shop opens only after a cleared night), so a wall
// there is pure RNG grind. The curve below keeps nights 1–2 and softens
// 3–7 (195/230/265/300/320 vs 210/250/290/330/370), so a good player clears
// the spike nights in 1–2 attempts.
const NIGHT_GOALS = [130, 170, 195, 230, 265, 300, 320];
const goalFor = (night) => NIGHT_GOALS[Math.min(Math.max(night, 1), 7) - 1];
const spawnIntervalFor = (night) =>
  Math.max(4, 10 - 0.5 * (night - 1) - 1.5 * upgLevel('banner')); // M3: was −0.7/night —
// at night 6–7 the 5.8–6.5 s interval pushed arrival rate (1/5.8) above the
// realistic service rate, so the queue backed up and ghosts walked out in
// cascades (bot night-6 serves swung 9–16 across runs). −0.5/night keeps
// arrivals just below service rate, so serves are spawn-limited and stable.
const drainFor = (night) =>
  3.5 * (1 + 0.07 * (night - 1)) * (1 - 0.12 * upgLevel('pot')); // M3: was +10%/night —
// at night 7 the 5.6/s drain made walk-outs cascade (bot night-7 serves swung
// 10–18 across runs); +7% keeps the pressure while giving ghosts ~2 game-s
// more to be served, so the finale is a skill test, not an RNG coin flip.
const perfectZone = () => {
  const w = 16 + 3 * upgLevel('stove');
  return { lo: 50 - w / 2, hi: 50 + w / 2, w };
};
const readyCapacity = () => 1 + upgLevel('burner');
const mengpoStockMax = () => MENGPO_BASE_STOCK + upgLevel('lantern');

const S = {
  phase: 'title', // title | playing | nightEnd | shop | win | lose
  night: 1,
  coins: 0,
  nightCoins: 0,
  fragments: 0, // = collected.length (kept as a number for HUD/tests)
  collected: [], // fragment ids, e.g. 'scholar-0' — in earn order
  served: 0,
  nightServed: 0, // serves this night (for the bot balance report)
  nightSpawns: 0, // ghosts spawned this night (bot diagnostics)
  nightWalkouts: 0, // ghosts that walked out this night (bot diagnostics)
  angered: 0,
  timeLeft: NIGHT_LENGTH,
  gameTime: 0, // game-seconds clock (resets each night; drives afterGame)
  timeScale: 1, // test-only fast-forward (bot playthrough)
  paused: false, // fragment viewer open during play
  mood: 'patient',
  moodLockUntil: 0, // performance.now() ms — event moods override patience moods
  customer: null, // { type, name, story, order, favorite, taboo, patience }
  queue: [],
  serving: false, // a dish was just served; the ghost is leaving — no new
  // cooking until nextCustomer() fires (else the dish lands on the NEXT
  // ghost: M3 bot found it serving taboo dishes to the wrong ghost)
  cooking: null, // { dish, needle, dir, speed, mode, elapsed, zoneLo, zoneW, dipped, dipTimer }
  ready: [], // [{ dish, quality }] — served in order
  dishReady: null, // ready[0], kept for the test handle / M1 compat
  mengpoStock: MENGPO_BASE_STOCK,
  upgrades: {},
  spawnTimer: 2,
  ghostCycle: 0,
  ghostSeq: 0,
  delayed: [], // { at (gameTime), fn } — game-time delayed callbacks
  bot: null, // autopilot state (test-only)
  botReport: null,
};

const market = initMarket($('scene'));
const sound = createSound();

// ---------- helpers ----------
function fmtTime(s) {
  const m = Math.floor(Math.max(0, s) / 60);
  const ss = Math.floor(Math.max(0, s) % 60);
  return m + ':' + String(ss).padStart(2, '0');
}
function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  $('toasts').appendChild(el);
  setTimeout(() => el.remove(), 2400);
}
// Game-time delayed callback (survives headless slowdown + bot fast-forward;
// wall-clock setTimeout would drift against game time at timeScale > 1).
function afterGame(seconds, fn) {
  S.delayed.push({ at: S.gameTime + seconds, fn });
}
// Mood: event moods (delighted/angry) lock the face for a while so the
// per-frame patience mood does not immediately overwrite them.
function applyMood(m, lockMs) {
  S.mood = m;
  market.setMood(m);
  const el = $('ghost-mood');
  if (el) el.textContent = MOOD_EMOJI[m] || '👻';
  if (lockMs) S.moodLockUntil = performance.now() + lockMs;
}
// A favourite serve earns the next untold fragment from THAT ghost.
function earnFragment(ghostId) {
  const list = FRAGMENTS[ghostId] || [];
  for (let i = 0; i < list.length; i++) {
    const id = ghostId + '-' + i;
    if (!S.collected.includes(id)) {
      S.collected.push(id);
      S.fragments = S.collected.length;
      return { id, text: list[i], by: ghostName(ghostId) };
    }
  }
  return null; // this ghost has told all its stories
}
function pickOrder(type) {
  if (type.favorite && Math.random() < 0.6) return type.favorite;
  // a ghost never orders its own taboo dish — it cannot touch it
  const ids = Object.keys(DISHES).filter((id) => id !== type.taboo);
  return ids[(Math.random() * ids.length) | 0];
}
function makeGhost(typeId) {
  const type = GHOST_TYPES.find((g) => g.id === typeId)
    || GHOST_TYPES[S.ghostCycle++ % GHOST_TYPES.length];
  return {
    seq: ++S.ghostSeq,
    type: type.id, name: type.name, story: type.story,
    order: pickOrder(type), favorite: type.favorite, taboo: type.taboo,
    patience: 100,
  };
}
function syncReady() {
  S.dishReady = S.ready.length ? S.ready[0] : null;
  const el = $('dish-ready');
  el.classList.toggle('hidden', !S.dishReady);
  if (S.dishReady) {
    $('dish-ready-name').textContent = DISHES[S.dishReady.dish].name;
    $('dish-ready-quality').textContent = S.dishReady.quality === 'perfect' ? '完美' : '还行';
    if (S.ready.length > 1) {
      $('dish-ready-name').textContent += '（共 ' + S.ready.length + ' 份）';
    }
  }
}

// ---------- customer flow ----------
function activateCustomer(g) {
  S.customer = g;
  S.moodLockUntil = 0;
  market.setGhost(g.type);
  applyMood('patient');
  renderCustomer();
}
function spawnGhost(typeId) {
  const g = makeGhost(typeId);
  S.nightSpawns++;
  if (!S.customer) activateCustomer(g);
  else if (S.queue.length < MAX_QUEUE) S.queue.push(g);
  return g;
}
function nextCustomer() {
  S.customer = null;
  S.serving = false;
  market.setGhost(null);
  if (S.queue.length > 0) activateCustomer(S.queue.shift());
  else renderCustomer();
}
function renderCustomer() {
  const card = $('customer-card');
  const g = S.customer;
  if (!g || S.phase !== 'playing') { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  $('ghost-name').textContent = g.name;
  $('ghost-story').textContent = '“' + g.story + '”';
  $('ghost-order').textContent = DISHES[g.order].name;
  $('ghost-mood').textContent = MOOD_EMOJI[S.mood] || '👻';
  updatePatience();
  updateCookButtons();
}
function updatePatience() {
  const g = S.customer;
  if (!g) return;
  const fill = $('patience-fill');
  fill.style.width = Math.max(0, g.patience).toFixed(0) + '%';
  fill.classList.toggle('low', g.patience < 30);
  fill.classList.toggle('mid', g.patience >= 30 && g.patience < 60);
  // patience-driven mood, unless an event mood is still locked
  if (performance.now() >= S.moodLockUntil) {
    const m = moodFor(g.patience);
    if (m !== S.mood) applyMood(m);
  }
}
function renderDishButtons() {
  const wrap = $('dish-btns');
  wrap.innerHTML = '';
  for (const d of Object.values(DISHES)) {
    const b = document.createElement('button');
    b.id = 'cook-' + d.id;
    b.className = 'dish-btn';
    b.innerHTML = '做' + d.name + ' <span class="price">' + d.price + ' 灵' +
      (d.id === 'mengpo' ? ' · 剩 <span id="mengpo-stock">' + S.mengpoStock + '</span>' : '') + '</span>';
    b.addEventListener('click', () => startCook(d.id));
    wrap.appendChild(b);
  }
}
function updateCookButtons() {
  const busy = !!S.cooking || S.ready.length >= readyCapacity() || S.serving;
  for (const d of Object.values(DISHES)) {
    const b = $('cook-' + d.id);
    if (!b) continue;
    b.disabled = busy || !S.customer || (d.id === 'mengpo' && S.mengpoStock <= 0);
  }
  const stock = $('mengpo-stock');
  if (stock) stock.textContent = String(S.mengpoStock);
  $('serve-btn').disabled = S.ready.length === 0;
  syncReady();
}

// ---------- cooking ----------
function clearDipTimer() {
  if (S.cooking && S.cooking.dipTimer) {
    clearTimeout(S.cooking.dipTimer);
    S.cooking.dipTimer = null;
  }
}
function hideCookPanel() {
  $('cook-panel').classList.add('hidden');
  $('timing-bar').classList.remove('stir');
}
function startCook(dishId) {
  if (!S.customer || S.serving || S.cooking || S.ready.length >= readyCapacity()) return;
  const dish = DISHES[dishId];
  if (dishId === 'mengpo') {
    if (S.mengpoStock <= 0) return;
    S.mengpoStock--;
  }
  const z = perfectZone();
  S.cooking = {
    dish: dishId, needle: 0, dir: 1, speed: 200 / dish.sweep,
    mode: dish.mode, elapsed: 0, zoneLo: z.lo, zoneW: z.w,
    dipped: false, dipTimer: null,
  };
  const zp = $('zone-perfect');
  zp.style.left = z.lo + '%';
  zp.style.width = z.w + '%';
  $('needle').style.left = '0%';
  $('cook-dish-name').textContent = dish.name + ' · ' + dish.modeName;
  $('cook-hint').textContent = dish.hint;
  $('timing-bar').classList.toggle('stir', dish.mode === 'stir');
  $('cook-panel').classList.remove('hidden');
  sound.play('sizzle');
  updateCookButtons();
}
function stopCook() {
  if (!S.cooking) return;
  const { dish, needle, zoneLo, zoneW } = S.cooking;
  clearDipTimer();
  S.cooking = null;
  hideCookPanel();
  let quality;
  if (needle >= zoneLo && needle <= zoneLo + zoneW) quality = 'perfect';
  else if (needle >= 25 && needle <= 75) quality = 'ok';
  else quality = 'burnt';
  if (quality === 'burnt') {
    toast('糊了！' + DISHES[dish].name + '白做了', 'bad');
    sound.play('thud');
    if (S.customer) { S.customer.patience -= 15; updatePatience(); }
    updateCookButtons();
    return;
  }
  S.ready.push({ dish, quality });
  sound.play('click');
  toast(DISHES[dish].name + (quality === 'perfect' ? '做得完美！' : '做好了'), quality === 'perfect' ? 'gold' : 'good');
  updateCookButtons();
}

// ---------- serving ----------
function serveDish() {
  const g = S.customer;
  const ready = S.ready[0];
  if (!g || !ready) return;
  const dish = DISHES[ready.dish];
  const mult = ready.quality === 'perfect' ? 1.5 : 1.0;
  S.ready.shift();
  syncReady();

  // 孟婆汤 special: served to a ghost who did NOT order it — calms them,
  // patience back to full, ghost stays and still waits for its order.
  if (ready.dish === 'mengpo' && ready.dish !== g.order) {
    g.patience = 100;
    applyMood('delighted', 1200);
    sound.play('ding');
    toast('孟婆汤让' + g.name + '忘了烦恼，耐心回满了', 'gold');
    updatePatience();
    updateCookButtons();
    return;
  }
  if (ready.dish === g.taboo) {
    // taboo: anger, -5 coins, ghost leaves
    S.coins = Math.max(0, S.coins - 5);
    S.nightCoins = Math.max(0, S.nightCoins - 5);
    S.angered++;
    applyMood('angry', 1500);
    sound.play('wail');
    toast('犯了忌讳！' + g.name + '大怒，倒贴 5 灵', 'bad');
    updateHUD();
    updateCookButtons();
    S.serving = true; // ghost is leaving — block cooking until the next one arrives
    afterGame(0.9, () => { if (S.customer === g) nextCustomer(); });
    return;
  }
  if (ready.dish !== g.order) {
    g.patience -= 20;
    sound.play('thud');
    toast(g.name + '摇摇头：不是这个', 'bad');
    updatePatience();
    updateCookButtons();
    return;
  }
  let gain = Math.round(dish.price * mult);
  let msg = '上菜成功 +' + gain + ' 灵';
  if (ready.dish === g.favorite) {
    const tip = Math.round(dish.price * 0.5 * (1 + 0.25 * upgLevel('cat')));
    gain += tip;
    const frag = earnFragment(g.type);
    applyMood('delighted', 1200);
    sound.play('ding');
    msg += '（最爱！打赏 +' + tip + ' 灵，残片 +1）';
    toast(msg, 'gold');
    if (frag) toast('残片 +1 · ' + frag.by + '讲起了往事', 'gold');
    else toast('它已经把故事都讲给你听了', 'gold');
  } else {
    sound.play('coin');
    toast(msg, 'good');
  }
  S.coins += gain;
  S.nightCoins += gain;
  S.served++;
  S.nightServed++;
  updateHUD();
  updateCookButtons();
  S.serving = true; // ghost is leaving — block cooking until the next one arrives
  afterGame(0.7, () => { if (S.customer === g) nextCustomer(); });
}

// ---------- night flow ----------
function resetRun() {
  S.coins = 0;
  S.fragments = 0;
  S.collected = [];
  S.served = 0;
  S.nightServed = 0;
  S.angered = 0;
  S.upgrades = {};
  S.mood = 'patient';
  S.moodLockUntil = 0;
  S.timeScale = 1;
  S.bot = null;
  S.botReport = null;
  S.delayed = [];
}
function startNight(night) {
  S.night = night;
  S.nightCoins = 0;
  S.nightServed = 0;
  S.nightSpawns = 0;
  S.nightWalkouts = 0;
  S.timeLeft = NIGHT_LENGTH;
  S.gameTime = 0;
  S.delayed = [];
  S.paused = false;
  S.serving = false;
  S.customer = null;
  S.queue = [];
  S.cooking = null;
  S.ready = [];
  S.dishReady = null;
  S.mengpoStock = mengpoStockMax();
  S.spawnTimer = 2;
  S.phase = 'playing';
  $('title-screen').classList.add('hidden');
  $('night-screen').classList.add('hidden');
  $('shop-screen').classList.add('hidden');
  $('win-screen').classList.add('hidden');
  $('lose-screen').classList.add('hidden');
  $('frag-screen').classList.add('hidden');
  hideCookPanel();
  market.setGhost(null);
  market.setNight(night);
  renderDishButtons();
  updateHUD();
  renderCustomer();
}
function endNight() {
  S.phase = 'nightEnd';
  S.cooking = null;
  S.ready = [];
  S.dishReady = null;
  S.customer = null;
  S.queue = [];
  S.delayed = [];
  market.setGhost(null);
  hideCookPanel();
  $('customer-card').classList.add('hidden');
  const goal = goalFor(S.night);
  const cleared = S.nightCoins >= goal;
  sound.play('jingle');
  if (S.bot && S.bot.active) {
    S.bot.nights.push({
      night: S.night, goal, income: S.nightCoins, cleared,
      served: S.nightServed, angered: S.angered, fragments: S.fragments,
      spawns: S.nightSpawns, walkouts: S.nightWalkouts,
    });
  }
  if (S.night >= 7) {
    if (cleared) showWin();
    else showLose();
    return;
  }
  if (cleared) { showShop(); return; }
  // failed a normal night: retry it (M1 behaviour)
  $('night-title').textContent = '打烊了';
  $('night-summary').textContent =
    '第' + CN_NUM[S.night - 1] + '晚 · 收入 ' + S.nightCoins + ' 灵（目标 ' + goal + ' 灵）\n' +
    '招待了 ' + S.served + ' 位客人 · 收集 ' + S.fragments + ' 个故事残片\n' +
    '累计 ' + S.coins + ' 灵\n没达标，再试一晚。';
  $('again-btn').textContent = '再来一晚';
  $('again-btn').dataset.next = String(S.night);
  $('night-screen').classList.remove('hidden');
}
function showShop() {
  S.phase = 'shop';
  $('shop-summary').textContent =
    '第' + CN_NUM[S.night - 1] + '晚完成 · 收入 ' + S.nightCoins + ' 灵（目标 ' + goalFor(S.night) + ' 灵）';
  renderShop();
  $('shop-screen').classList.remove('hidden');
}
function renderShop() {
  $('shop-coins').textContent = '可用灵钱：' + S.coins + ' 灵';
  $('next-night-btn').textContent = '开始第' + CN_NUM[S.night] + '晚';
  const grid = $('shop-grid');
  grid.innerHTML = '';
  for (const u of Object.values(UPGRADES)) {
    const level = upgLevel(u.id);
    const maxed = level >= u.max;
    const cost = u.base * (level + 1);
    const card = document.createElement('div');
    card.className = 'upg-card';
    const pips = '●'.repeat(level) + '○'.repeat(u.max - level);
    card.innerHTML =
      '<div class="upg-name">' + u.name + ' <span class="upg-level">' + pips + '</span></div>' +
      '<div class="upg-desc">' + u.desc + '</div>' +
      '<button class="upg-buy" data-upg="' + u.id + '"' +
      (maxed || S.coins < cost ? ' disabled' : '') + '>' +
      (maxed ? '已满级' : '买 ' + cost + ' 灵') + '</button>';
    grid.appendChild(card);
  }
}
function buyUpgrade(id) {
  const u = UPGRADES[id];
  if (!u) return;
  const level = upgLevel(id);
  if (level >= u.max) return;
  const cost = u.base * (level + 1);
  if (S.coins < cost) return;
  S.coins -= cost;
  S.upgrades[id] = level + 1;
  sound.play('coin');
  toast(u.name + '升到 ' + (level + 1) + ' 级！', 'gold');
  updateHUD();
  renderShop();
}
function showWin() {
  S.phase = 'win';
  $('win-stats').textContent =
    '七晚打烊 · 累计 ' + S.coins + ' 灵 · 招待 ' + S.served + ' 位客人 · 收集 ' + S.fragments + ' 个故事残片';
  $('win-secret').textContent =
    (S.collected.length >= TOTAL_FRAGMENTS
      ? '十个残片集齐了，你听完了每一个鬼的故事。\n' : '') + SECRET;
  sound.play('fanfare');
  $('win-screen').classList.remove('hidden');
}
function showLose() {
  S.phase = 'lose';
  $('lose-summary').textContent =
    '第七晚 · 收入 ' + S.nightCoins + ' 灵（目标 ' + goalFor(7) + ' 灵）\n' +
    '鬼节的灯灭了，市集散了……再试一次？';
  sound.play('wail');
  $('lose-screen').classList.remove('hidden');
}
function updateHUD() {
  $('night-label').textContent = '第' + CN_NUM[Math.min(S.night, 7) - 1] + '晚';
  $('goal-label').textContent = '目标 ' + goalFor(S.night) + ' 灵';
  $('coins-label').textContent = S.coins + ' 灵';
  $('frag-label').textContent = '残片 ' + S.fragments + '/' + TOTAL_FRAGMENTS;
  $('timer-label').textContent = fmtTime(S.timeLeft);
}

// ---------- main loop ----------
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000) * (S.timeScale || 1);
  lastT = now;
  const t = now / 1000;
  if (S.phase === 'playing' && !S.paused) {
    S.gameTime += dt;
    // game-time delayed callbacks (serve → next customer, taboo → leave)
    for (let i = S.delayed.length - 1; i >= 0; i--) {
      if (S.gameTime >= S.delayed[i].at) {
        const fn = S.delayed.splice(i, 1)[0].fn;
        try { fn(); } catch (e) { /* delayed fns must never break the loop */ }
      }
    }
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; updateHUD(); endNight(); }
    else {
      // spawn
      S.spawnTimer -= dt;
      if (S.spawnTimer <= 0) {
        S.spawnTimer = spawnIntervalFor(S.night);
        if (!S.customer || S.queue.length < MAX_QUEUE) spawnGhost();
      }
      // patience drain: active customer + waiting queue (M2: queue drains too)
      if (S.customer) {
        S.customer.patience -= drainFor(S.night) * dt;
        updatePatience();
        if (S.customer.patience <= 0) {
          const g = S.customer;
          toast(g.name + '等得不耐烦，走了', 'bad');
          S.nightWalkouts++;
          sound.play('wail');
          if (S.cooking) { clearDipTimer(); S.cooking = null; hideCookPanel(); }
          S.ready = [];
          syncReady();
          nextCustomer();
        }
      }
      for (let i = S.queue.length - 1; i >= 0; i--) {
        const q = S.queue[i];
        q.patience -= drainFor(S.night) * dt;
        if (q.patience <= 0) {
          S.queue.splice(i, 1);
          S.nightWalkouts++;
          toast(q.name + '等得不耐烦，走了', 'bad');
        }
      }
      // cooking needle + live perfect zone (per-dish mode)
      if (S.cooking) {
        const c = S.cooking;
        c.elapsed += dt;
        const zp = $('zone-perfect');
        if (c.mode === 'moving') {
          // perfect zone drifts ±18 around the centre
          const w = c.zoneW;
          const center = 50 + Math.sin(c.elapsed * 1.4) * 18;
          c.zoneLo = Math.max(2, Math.min(98 - w, center - w / 2));
          zp.style.left = c.zoneLo + '%';
        } else if (c.mode === 'shrink') {
          // perfect zone shrinks over time — stop while it is still wide
          const baseW = perfectZone().w;
          c.zoneW = Math.max(6, baseW - c.elapsed * 2.5);
          c.zoneLo = 50 - c.zoneW / 2;
          zp.style.left = c.zoneLo + '%';
          zp.style.width = c.zoneW + '%';
        }
        if (c.mode === 'stir') {
          // no auto sweep: the needle decays unless the player stirs the bar
          if (!c.frozen) {
            c.needle = Math.max(0, c.needle - 30 * dt);
            $('needle').style.left = c.needle.toFixed(1) + '%';
          }
        } else if (!c.frozen) {
          c.needle += c.dir * c.speed * dt;
          if (c.needle >= 100) { c.needle = 100; c.dir = -1; }
          if (c.needle <= 0) { c.needle = 0; c.dir = 1; }
          $('needle').style.left = c.needle.toFixed(1) + '%';
        }
      }
      updateHUD();
    }
  }
  if (S.bot && S.bot.active && !S.paused) botTick();
  market.tick(dt, t);
  requestAnimationFrame(loop);
}

// ---------- bot autopilot (test-only balance validation) ----------
// Plays a full run with a reasonable strategy: react 0.5–1.5 game-s after a
// customer arrives, hit perfect with perfectProb (else an ok spot), calm a
// very impatient ghost with 孟婆汤 when stock allows, buy upgrades by
// priority between nights. Runs in-page (zero input latency) at timeScale.
// Reports per-night income vs goal so the goals can be tuned honestly.
function startBot(opts) {
  opts = opts || {};
  S.bot = {
    active: true,
    perfectProb: opts.perfectProb != null ? opts.perfectProb : 0.85,
    reactMin: opts.reactMin != null ? opts.reactMin : 0.5,
    reactMax: opts.reactMax != null ? opts.reactMax : 1.5,
    reactAt: 0,
    lastSeq: 0,
    nights: [],
  };
  S.botReport = null;
  S.gameTime = 0;
  if (opts.timeScale) S.timeScale = opts.timeScale;
  return true;
}
function botTick() {
  const b = S.bot;
  if (!b || !b.active) return;
  if (S.phase === 'win' || S.phase === 'lose') {
    b.active = false;
    S.botReport = {
      win: S.phase === 'win',
      coins: S.coins, served: S.served, angered: S.angered,
      fragments: S.fragments, nights: b.nights,
    };
    return;
  }
  if (S.phase === 'shop') {
    // buy upgrades by priority, one level each round-robin, while affordable
    const prio = ['stove', 'pot', 'cat', 'lantern', 'burner', 'banner'];
    let bought = true;
    while (bought) {
      bought = false;
      for (const id of prio) {
        const u = UPGRADES[id];
        const lv = upgLevel(id);
        if (lv >= u.max) continue;
        const cost = u.base * (lv + 1);
        if (S.coins >= cost) { buyUpgrade(id); bought = true; }
      }
    }
    startNight(S.night + 1);
    return;
  }
  if (S.phase === 'nightEnd') {
    startNight(S.night); // failed a normal night — retry it
    return;
  }
  if (S.phase !== 'playing') return;
  const g = S.customer;
  if (!g) return;
  if (g.seq !== b.lastSeq) {
    b.lastSeq = g.seq;
    b.reactAt = S.gameTime + b.reactMin + Math.random() * (b.reactMax - b.reactMin);
  }
  if (S.gameTime < b.reactAt) return;
  if (!S.cooking && S.ready.length === 0
    && g.patience < 12 && g.order !== 'mengpo' && S.mengpoStock > 0) {
    startCook('mengpo'); // calm the ghost before it walks out
  }
  if (S.cooking) {
    // the bot sets the needle directly (like the test handle): for stir mode
    // this skips the human tapping — the bot measures the economy ceiling,
    // not the tapping skill. (M3: the old stir-by-+14/frame path wasted
    // ~5 game-s per mengpo cook, and a calm cook usually lost the ghost
    // mid-stir, so the bot was measuring its own slowness, not the game.)
    const c = S.cooking;
    const zLo = c.zoneLo, zHi = c.zoneLo + c.zoneW;
    let target;
    if (Math.random() < b.perfectProb) target = (zLo + zHi) / 2;
    else target = 25 + Math.random() * 50;
    c.needle = Math.max(0, Math.min(100, target));
    c.frozen = true;
    stopCook();
    return;
  }
  if (S.ready.length > 0) { serveDish(); return; }
  if (S.ready.length < readyCapacity()) startCook(g.order);
}

// ---------- story-fragment viewer ----------
function renderFragments() {
  $('frag-progress').textContent = '已收集 ' + S.collected.length + ' / ' + TOTAL_FRAGMENTS + ' 个残片';
  const list = $('frag-list');
  list.innerHTML = '';
  for (const gid of FRAGMENT_ORDER) {
    const type = GHOST_TYPES.find((x) => x.id === gid);
    FRAGMENTS[gid].forEach((text, i) => {
      const id = gid + '-' + i;
      const got = S.collected.includes(id);
      const div = document.createElement('div');
      div.className = 'frag-item' + (got ? '' : ' missing');
      div.innerHTML = got
        ? '<div class="frag-by">' + type.name + ' · 残片 ' + (i + 1) + '</div><div class="frag-text">“' + text + '”</div>'
        : '<div class="frag-by">' + type.name + ' · 残片 ' + (i + 1) + '</div><div class="frag-text">？？？（请它吃最爱吃的菜，它才会讲给你听）</div>';
      list.appendChild(div);
    });
  }
  $('frag-teaser').textContent = S.collected.length >= TOTAL_FRAGMENTS
    ? '十个残片集齐了——你听完了每一个鬼的故事。鬼节之夜，秘密自会揭开。'
    : '集齐 10 个残片，鬼节之夜揭开市集的秘密。';
}
let fragReturnPhase = null;
function openFragments() {
  renderFragments();
  if (S.phase === 'playing') { S.paused = true; fragReturnPhase = 'playing'; }
  $('frag-screen').classList.remove('hidden');
}
function closeFragments() {
  $('frag-screen').classList.add('hidden');
  if (fragReturnPhase === 'playing') { S.paused = false; fragReturnPhase = null; }
}

// ---------- wiring ----------
renderDishButtons();
$('start-btn').addEventListener('click', () => { sound.play('click'); resetRun(); startNight(1); });
$('again-btn').addEventListener('click', () => { sound.play('click'); startNight(parseInt($('again-btn').dataset.next || '1', 10)); });
$('next-night-btn').addEventListener('click', () => { sound.play('click'); startNight(S.night + 1); });
$('shop-grid').addEventListener('click', (e) => {
  const b = e.target.closest('[data-upg]');
  if (b) buyUpgrade(b.dataset.upg);
});
$('win-restart-btn').addEventListener('click', () => { sound.play('click'); resetRun(); startNight(1); });
$('lose-retry-btn').addEventListener('click', () => { sound.play('click'); startNight(7); });
$('lose-restart-btn').addEventListener('click', () => { sound.play('click'); resetRun(); startNight(1); });
$('serve-btn').addEventListener('click', serveDish);
// 出锅按钮按菜品模式分流：
// hold — 按住定住指针，松手出锅；doubletap — 第一点蘸糖定住，第二点出锅；
// 其余模式 — 点一下直接出锅。
const stopBtn = $('stop-cook');
stopBtn.addEventListener('pointerdown', () => {
  if (!S.cooking) return;
  if (S.cooking.mode === 'hold') {
    S.cooking.frozen = true;
    $('needle').style.left = S.cooking.needle.toFixed(1) + '%';
  }
});
stopBtn.addEventListener('pointerup', () => {
  if (!S.cooking) return;
  if (S.cooking.mode === 'hold') stopCook();
});
stopBtn.addEventListener('click', () => {
  if (!S.cooking) return;
  const mode = S.cooking.mode;
  if (mode === 'hold') return; // handled by pointerup
  if (mode === 'doubletap') {
    if (!S.cooking.dipped) {
      // first tap: dip the skewer — freeze the needle, auto-stop in 2.0 s
      S.cooking.dipped = true;
      S.cooking.frozen = true;
      S.cooking.dipTimer = setTimeout(() => { if (S.cooking) stopCook(); }, 2000);
    } else {
      stopCook();
    }
    return;
  }
  stopCook();
});
// 孟婆汤：点计时条搅汤
$('timing-bar').addEventListener('click', () => {
  if (!S.cooking || S.cooking.mode !== 'stir') return;
  S.cooking.needle = Math.min(100, S.cooking.needle + 14);
  $('needle').style.left = S.cooking.needle.toFixed(1) + '%';
  sound.play('click');
});
// 故事残片册：HUD、夜晚结算、胜利画面都能打开；游玩中打开会暂停
$('frag-btn').addEventListener('click', openFragments);
$('frag-close-btn').addEventListener('click', closeFragments);
$('night-frag-btn').addEventListener('click', openFragments);
$('win-frag-btn').addEventListener('click', openFragments);
// 静音开关（状态存 localStorage）
const muteBtn = $('mute-btn');
muteBtn.textContent = sound.muted ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => {
  const m = sound.toggleMute();
  muteBtn.textContent = m ? '🔇' : '🔊';
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && S.cooking) { e.preventDefault(); stopCook(); }
});

// debug / test handle (state only, no credentials)
window.__game = {
  state: S,
  dishes: DISHES,
  upgrades: UPGRADES,
  fragments: FRAGMENTS,
  totalFragments: TOTAL_FRAGMENTS,
  sound,
  goalFor,
  spawnIntervalFor,
  perfectZone,
  webglOK: market.webglOK,
  spawnGhost: (id) => spawnGhost(id),
  forceTabooOrder() {
    if (!S.customer) return false;
    if (!S.customer.taboo) { // swap in a fox ghost (has a taboo)
      S.customer = null; market.setGhost(null);
      activateCustomer(makeGhost('fox'));
    }
    S.customer.order = S.customer.taboo;
    renderCustomer();
    return true;
  },
  setTimeLeft(s) { S.timeLeft = s; },
  setPatience(v) { if (S.customer) { S.customer.patience = v; updatePatience(); } },
  addCoins(n) { S.coins += n; S.nightCoins += n; updateHUD(); },
  setOrder(dishId) {
    if (!S.customer || !DISHES[dishId]) return false;
    S.customer.order = dishId;
    renderCustomer();
    return true;
  },
  jumpToNight(n) { startNight(n); },
  // test only: park the needle in the green zone and stop the sweep
  setNeedle(v) {
    if (S.cooking) {
      S.cooking.needle = v; S.cooking.frozen = true;
      $('needle').style.left = v + '%';
    }
  },
  // test only: current live perfect zone (drifts/shrinks per dish mode)
  zoneNow() {
    if (!S.cooking) return null;
    return { lo: S.cooking.zoneLo, w: S.cooking.zoneW };
  },
  // test only: stir the soup once (mengpo mode)
  stir() {
    if (S.cooking && S.cooking.mode === 'stir') {
      S.cooking.needle = Math.min(100, S.cooking.needle + 14);
      $('needle').style.left = S.cooking.needle.toFixed(1) + '%';
    }
  },
  // test only: game-time fast-forward (bot playthrough)
  setTimeScale(k) { S.timeScale = k; },
  startBot: (opts) => startBot(opts),
};

updateHUD();
requestAnimationFrame(loop);
