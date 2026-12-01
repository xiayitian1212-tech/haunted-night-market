// 怪谈夜市 — WebAudio 合成音效（无外部音频文件，全部现算现播）
// 每次调用都 try/catch 包住：无声卡 / headless 下 AudioContext 被挂起时
// 绝不能抛错影响游戏。静音状态存在 localStorage。
export function createSound() {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('hnm-muted') === '1'; } catch (e) { /* no storage */ }

  function ac() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx.state === 'running' ? ctx : null;
    } catch (e) { return null; }
  }

  // 单个正弦/三角波音符，可滑音
  function tone(freq, dur, type, vol, when, slideTo) {
    const c = ac();
    if (!c) return;
    try {
      const t0 = c.currentTime + (when || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    } catch (e) { /* never throw */ }
  }

  // 噪声：煎炸的滋滋声（带通滤波白噪声 + 随机爆裂）
  function noise(dur, filterFreq, vol) {
    const c = ac();
    if (!c) return;
    try {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = filterFreq || 4200;
      bp.Q.value = 0.8;
      const g = c.createGain();
      g.gain.value = vol || 0.1;
      src.connect(bp).connect(g).connect(c.destination);
      src.start();
    } catch (e) { /* never throw */ }
  }

  const PLAY = {
    click() { tone(660, 0.05, 'square', 0.04); },
    sizzle() { noise(0.5, 4200, 0.09); },
    coin() { tone(880, 0.09, 'sine', 0.12); tone(1318, 0.14, 'sine', 0.12, 0.07); },
    ding() { // 最爱上菜：三连音更亮
      tone(1046, 0.1, 'sine', 0.13);
      tone(1318, 0.1, 'sine', 0.13, 0.08);
      tone(1760, 0.2, 'sine', 0.13, 0.16);
    },
    thud() { tone(160, 0.12, 'sine', 0.12, 0, 90); }, // 上错菜的闷响
    wail() { // 鬼怒 / 鬼走：下滑的哀鸣
      tone(620, 0.7, 'sine', 0.13, 0, 170);
      tone(622, 0.7, 'sine', 0.07, 0.02, 175);
    },
    jingle() { // 打烊小调
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.11, i * 0.13));
    },
    fanfare() { // 胜利：鬼节大合奏
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.14));
    },
  };

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('hnm-muted', muted ? '1' : '0'); } catch (e) { /* no storage */ }
      return muted;
    },
    play(name) {
      if (muted) return;
      try { if (PLAY[name]) PLAY[name](); } catch (e) { /* never throw */ }
    },
  };
}
