// 怪谈夜市 — three.js night-market scene (PS1-lantern style).
// Renderer lessons from the PS1 jam (320x240 RT + dither, vertex snap,
// fog = horizon) — the scene itself is new. No game rules in here.
import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Vertex snap: PS1 wobble (object-space quantize, 1/8 unit)
function snapMat(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed = floor(transformed * 8.0 + 0.5) / 8.0;');
  };
  return mat;
}

function canvasTexture(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  return t;
}

// Ghost visual variants (archetype -> colour + accessory)
export const GHOST_LOOKS = {
  scholar: { body: 0xdfe8f0, hat: true, ears: false, helmet: false, bun: false, horns: false },
  fox: { body: 0xf0c8d8, hat: false, ears: true, helmet: false, bun: false, horns: false },
  general: { body: 0xb8c0a8, hat: false, ears: false, helmet: true, bun: false, horns: false },
  lady: { body: 0xe87a7a, hat: false, ears: false, helmet: false, bun: true, horns: false },
  bone: { body: 0xe8e8d8, hat: false, ears: false, helmet: false, bun: false, horns: true },
};

export function initMarket(canvas) {
  let webglOK = true;
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  } catch (e) {
    webglOK = false;
  }
  if (!renderer || !renderer.getContext()) {
    webglOK = false;
  }
  if (!webglOK) {
    document.body.classList.add('no-webgl');
    return {
      webglOK: false,
      setGhost() {}, setMood() {}, setNight() {}, tick() {},
    };
  }

  renderer.setPixelRatio(1);
  renderer.setSize(window.innerWidth, window.innerHeight);

  // 320x240 render target + Bayer dither quad
  const RT = new THREE.WebGLRenderTarget(320, 240);
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: RT.texture } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D tDiffuse;
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float bayer = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y) * 2.0, 4.0);
        float d = (bayer == 0.0) ? 0.0 : (bayer == 1.0) ? 0.5 : (bayer == 2.0) ? 0.75 : 0.25;
        c = floor(c * 31.0 + d) / 31.0;
        // render target holds linear values; encode to sRGB for display
        c = pow(c, vec3(1.0 / 2.2));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x160d24);
  scene.fog = new THREE.Fog(0x241631, 18, 62);
  const camera = new THREE.PerspectiveCamera(55, 320 / 240, 0.1, 120);
  camera.position.set(0, 3.6, 12);
  camera.lookAt(0, 1.0, 0);

  scene.add(new THREE.HemisphereLight(0x8a6a9a, 0x1a1210, 1.3));
  const moon = new THREE.DirectionalLight(0x7a86c8, 1.1);
  moon.position.set(-12, 20, 8);
  scene.add(moon);
  const stallLamp = new THREE.PointLight(0xff9a40, 12, 16, 1.5);
  stallLamp.position.set(0, 4.2, 1.5);
  scene.add(stallLamp);

  const rng = mulberry32(20261130);
  const world = new THREE.Group();
  scene.add(world);

  // Ground: dark stone street
  {
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 60),
      snapMat(new THREE.MeshLambertMaterial({ color: 0x3d3040 })));
    g.rotation.x = -Math.PI / 2; g.position.set(0, 0, -12);
    world.add(g);
  }

  // Stall: counter + awning + shelf + steamers
  const stall = new THREE.Group();
  stall.position.set(0, 0, 0);
  {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.0, 1.4),
      snapMat(new THREE.MeshLambertMaterial({ color: 0x5a3a22 })));
    counter.position.set(0, 0.5, 0); stall.add(counter);
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.12, 1.7),
      snapMat(new THREE.MeshLambertMaterial({ color: 0x7a5230 })));
    top.position.set(0, 1.06, 0); stall.add(top);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.1, 2.2),
      snapMat(new THREE.MeshLambertMaterial({ color: 0x8a2020 })));
    awning.position.set(0, 3.1, 0.1); awning.rotation.x = 0.18; stall.add(awning);
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.9, 0.5),
      snapMat(new THREE.MeshLambertMaterial({ color: 0x4a2c1a })));
    shelf.position.set(0, 1.9, -0.9); stall.add(shelf);
    // steamer baskets on the counter
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.28, 8),
        snapMat(new THREE.MeshLambertMaterial({ color: 0x8a6a3a })));
      s.position.set(-1.3 + i * 0.9, 1.26, 0.1); stall.add(s);
    }
    // hanging lanterns from the awning (emissive)
    for (const x of [-1.9, 1.9]) {
      const l = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff5030 }));
      l.position.set(x, 2.6, 0.7); stall.add(l);
      const cord = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.35, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x201010 }));
      cord.position.set(x, 2.9, 0.7); stall.add(cord);
    }
  }
  world.add(stall);

  // Background buildings with lit windows
  const windowTex = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#241a30'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffc860';
    for (let y = 4; y < h - 4; y += 10) for (let x = 4; x < w - 4; x += 10) {
      if (rng() < 0.45) ctx.fillRect(x, y, 5, 6);
    }
  }, 64, 64);
  const bColors = [0x2e2138, 0x33262a, 0x262033, 0x2a2438];
  for (let i = 0; i < 9; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const w = 4 + rng() * 3, h = 4 + rng() * 5, d = 3 + rng() * 2;
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      snapMat(new THREE.MeshLambertMaterial({ color: bColors[(rng() * bColors.length) | 0] })));
    b.position.set(side * (7 + rng() * 5), h / 2, -8 - rng() * 14);
    world.add(b);
    // lit-window plane on the street-facing side
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.7, h * 0.55),
      new THREE.MeshBasicMaterial({ map: windowTex, transparent: true }));
    win.position.set(b.position.x - side * (d / 2 + 0.02), h * 0.45, b.position.z);
    win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    world.add(win);
    // roof
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(w * 0.72, 1.4, 4),
      snapMat(new THREE.MeshLambertMaterial({ color: 0x1a1420, flatShading: true })));
    roof.position.set(b.position.x, h + 0.7, b.position.z);
    roof.rotation.y = Math.PI / 4;
    world.add(roof);
  }

  // String lights across the street
  const bulbGeo = new THREE.SphereGeometry(0.09, 6, 5);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffc860 });
  for (let s = 0; s < 2; s++) {
    const z = -4 - s * 5;
    for (let i = 0; i <= 10; i++) {
      const x = -6 + i * 1.2;
      const y = 5.2 - Math.abs(x) * 0.08;
      const b = new THREE.Mesh(bulbGeo, bulbMat);
      b.position.set(x, y, z);
      world.add(b);
    }
  }

  // Moon
  {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 16),
      new THREE.MeshBasicMaterial({ color: 0xe8e0c8, fog: false }));
    m.position.set(-9, 13, -30);
    m.lookAt(camera.position);
    world.add(m);
  }

  // Ghost Festival lanterns (night 7 only)
  const festival = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xff3020 }));
    l.position.set(-4.8 + i * 2.4, 6.4 - Math.abs(i - 2) * 0.35, -2.5);
    festival.add(l);
  }
  festival.visible = false;
  world.add(festival);

  // Night depth: fog + background darken as the week goes on (dusk → deep night)
  const fogBase = new THREE.Color(0x241631);
  const fogDeep = new THREE.Color(0x100818);
  const bgBase = new THREE.Color(0x160d24);
  const bgDeep = new THREE.Color(0x0e0716);
  function setNight(n) {
    const t = Math.max(0, Math.min(1, (n - 1) / 6));
    scene.fog.color.copy(fogBase).lerp(fogDeep, t);
    scene.background.copy(bgBase).lerp(bgDeep, t);
    festival.visible = n >= 7;
  }

  // Drifting paper lanterns (animated)
  const drifters = [];
  for (let i = 0; i < 3; i++) {
    const l = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 6),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xff9040 : 0xff5030 }));
    l.position.set(-5 + i * 5, 4 + rng() * 2, -6 - rng() * 6);
    l.userData = { baseY: l.position.y, phase: rng() * 6.28, speed: 0.3 + rng() * 0.3 };
    world.add(l); drifters.push(l);
  }

  // Steam above the steamer
  const steam = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xcfc8d8, transparent: true, opacity: 0.35 }));
    s.position.set(-1.3 + (i % 2) * 0.9, 1.5, 0.1);
    s.userData = { off: i / 6 };
    world.add(s); steam.push(s);
  }

  // Ghost mesh (one active customer, rebuilt per archetype)
  let ghost = null;
  let ghostBaseY = 0.9;
  let ghostMats = []; // { mat, base: THREE.Color } — tintable on mood change
  let ghostEyes = []; // eye meshes — colour/scale change with mood
  let ghostEyeMat = null;
  let ghostMouths = null; // { line, smile, frown } — one visible at a time
  function buildGhost(look) {
    if (ghost) { world.remove(ghost); }
    ghostMats = [];
    ghostEyes = [];
    ghostMouths = null;
    const track = (mat) => { ghostMats.push({ mat, base: mat.color.clone() }); return mat; };
    ghost = new THREE.Group();
    // ghosts glow faintly so they never read as black silhouettes
    const glow = (mat) => { mat.emissive = new THREE.Color(mat.color); mat.emissiveIntensity = 0.3; return mat; };
    const bodyMat = track(glow(new THREE.MeshLambertMaterial({
      color: look.body, transparent: true, opacity: 0.92, flatShading: true })));
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.0, 8), snapMat(bodyMat));
    body.position.y = 1.0; ghost.add(body);
    const headMat = track(glow(new THREE.MeshLambertMaterial({
      color: look.body, transparent: true, opacity: 0.92, flatShading: true })));
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 8),
      snapMat(headMat));
    head.position.y = 2.2; ghost.add(head);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x14081a });
    ghostEyeMat = eyeMat;
    for (const ex of [-0.2, 0.2]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), eyeMat);
      eye.position.set(ex, 2.28, 0.48); ghost.add(eye); ghostEyes.push(eye);
    }
    // Mouth variants — only one visible per mood (line / smile / frown).
    // Torus arc: rotated so the opening faces up (smile) or down (frown).
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x14081a });
    const mouthLine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.03), mouthMat);
    mouthLine.position.set(0, 2.02, 0.5);
    const mouthSmile = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 6, 12, Math.PI), mouthMat);
    mouthSmile.position.set(0, 2.08, 0.5);
    mouthSmile.rotation.z = Math.PI; // arc opening up = smile
    const mouthFrown = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 6, 12, Math.PI), mouthMat);
    mouthFrown.position.set(0, 1.96, 0.5); // arc opening down = frown
    ghost.add(mouthLine); ghost.add(mouthSmile); ghost.add(mouthFrown);
    ghostMouths = { line: mouthLine, smile: mouthSmile, frown: mouthFrown };
    if (look.hat) { // scholar hat: flat disc + dome
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 0.06, 10),
        snapMat(track(new THREE.MeshLambertMaterial({ color: 0x2a2a3a }))));
      brim.position.y = 2.62; ghost.add(brim);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        snapMat(track(new THREE.MeshLambertMaterial({ color: 0x2a2a3a }))));
      dome.position.y = 2.64; ghost.add(dome);
    }
    if (look.ears) { // fox ears
      for (const ex of [-0.32, 0.32]) {
        const ear = new THREE.Mesh(
          new THREE.ConeGeometry(0.16, 0.5, 4),
          snapMat(track(new THREE.MeshLambertMaterial({ color: 0xe8a0b0, flatShading: true }))));
        ear.position.set(ex, 2.72, 0); ear.rotation.z = -ex * 0.6; ghost.add(ear);
      }
    }
    if (look.helmet) { // general helmet
      const helm = new THREE.Mesh(
        new THREE.ConeGeometry(0.5, 0.7, 6),
        snapMat(track(new THREE.MeshLambertMaterial({ color: 0x6a2020, flatShading: true }))));
      helm.position.y = 2.62; ghost.add(helm);
    }
    if (look.bun) { // lady hair bun + red ribbon
      const bun = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 8, 6),
        snapMat(track(new THREE.MeshLambertMaterial({ color: 0x1a1018 }))));
      bun.position.y = 2.72; ghost.add(bun);
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.08, 0.08),
        snapMat(track(new THREE.MeshBasicMaterial({ color: 0xff3020 }))));
      ribbon.position.y = 2.56; ghost.add(ribbon);
    }
    if (look.horns) { // bone spirit horns
      for (const ex of [-0.34, 0.34]) {
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(0.13, 0.5, 4),
          snapMat(track(new THREE.MeshLambertMaterial({ color: 0xf0ead0, flatShading: true }))));
        horn.position.set(ex, 2.72, 0); horn.rotation.z = -ex * 0.7; ghost.add(horn);
      }
    }
    ghost.position.set(0, ghostBaseY, 2.0);
    ghost.scale.setScalar(0.85);
    ghost.visible = false;
    world.add(ghost);
    return ghost;
  }

  // Moods: patient (calm) → impatient → angry → delighted.
  // Aliases kept for M1/M2 callers: 'normal' = patient, 'happy' = delighted.
  let mood = 'patient';
  const MOOD_STYLE = {
    patient: { tint: 0xffffff, eye: 0x14081a, eyeScaleY: 1, mouth: 'line', bob: 0.14, bobSpeed: 1.6 },
    impatient: { tint: 0xffb060, eye: 0xd86a20, eyeScaleY: 1, mouth: 'line', bob: 0.16, bobSpeed: 2.2 },
    angry: { tint: 0xff7070, eye: 0xff3020, eyeScaleY: 1, mouth: 'frown', bob: 0.12, bobSpeed: 3.2 },
    delighted: { tint: 0xffe080, eye: 0xffc860, eyeScaleY: 0.35, mouth: 'smile', bob: 0.24, bobSpeed: 2.4 },
  };
  function setMood(m) {
    if (m === 'normal') m = 'patient';
    if (m === 'happy') m = 'delighted';
    if (!MOOD_STYLE[m]) m = 'patient';
    mood = m;
    const st = MOOD_STYLE[m];
    const tint = new THREE.Color(st.tint);
    for (const { mat, base } of ghostMats) {
      mat.color.copy(base).multiply(tint);
    }
    if (ghostEyeMat) ghostEyeMat.color.setHex(st.eye);
    for (const e of ghostEyes) e.scale.y = st.eyeScaleY;
    if (ghostMouths) {
      for (const [k, mesh] of Object.entries(ghostMouths)) mesh.visible = (k === st.mouth);
    }
  }

  function setGhost(archetype) {
    if (!archetype) { if (ghost) ghost.visible = false; return; }
    const look = GHOST_LOOKS[archetype] || GHOST_LOOKS.scholar;
    buildGhost(look);
    ghost.visible = true;
    setMood('normal');
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  function render() {
    renderer.setRenderTarget(RT);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  }

  function tick(dt, t) {
    // gentle camera sway + ghost bob + drifting lanterns + steam
    camera.position.x = Math.sin(t * 0.12) * 0.18;
    camera.lookAt(0, 1.0, 0);
    if (ghost && ghost.visible) {
      const st = MOOD_STYLE[mood] || MOOD_STYLE.patient;
      ghost.position.y = ghostBaseY + Math.sin(t * st.bobSpeed) * st.bob;
      ghost.rotation.y = Math.sin(t * 0.5) * 0.12;
      // angry ghosts tremble
      ghost.rotation.z = mood === 'angry' ? Math.sin(t * 20) * 0.05 : 0;
    }
    for (const l of drifters) {
      l.position.y = l.userData.baseY + Math.sin(t * l.userData.speed + l.userData.phase) * 0.5;
      l.position.x += Math.sin(t * 0.2 + l.userData.phase) * 0.001;
    }
    for (const s of steam) {
      const p = (t * 0.25 + s.userData.off) % 1;
      s.position.y = 1.5 + p * 1.2;
      s.material.opacity = 0.35 * (1 - p);
      s.scale.setScalar(0.6 + p * 0.9);
    }
    stallLamp.intensity = 12 + Math.sin(t * 2.2) * 1.5; // lantern flicker
    render();
  }

  return { setGhost, setMood, setNight, tick, webglOK: true };
}
