import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { MaggieMusicBox } from './audio.js?v=20261211c';
import { SHELDON_PARTICLES } from './sheldon_particles.js';
import { HELLO_KITTY_PARTICLES } from './hello_kitty_particles.js';

// ==================== 1. SCENE, CAMERA & REFINED POST-PROCESSING ====================
const IS_MOBILE = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || Math.min(window.innerWidth, window.innerHeight) < 680;
const IS_WECHAT = /MicroMessenger/i.test(navigator.userAgent);
const MAX_PR = IS_MOBILE ? 1.5 : 2.0;

function getLayoutMetrics() {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  if (aspect >= 0.95) {
    return {
      isPortrait: false,
      fov: 42,
      heroZ: 46.5,
      heroY: 2.2,
      targetY: 1.6,
      startZ: 25.0,
      leoX: -16.2,
      leoY: 10.2,
      sheldonX: 10.6,
      sheldonY: -1.6,
      sheldonZ: 3.4,
      sheldonScale: 1.0,
      guardianX: 10.6,
      guardianY: -1.5,
      guardianZ: 3.5,
      guardianScale: 1.0
    };
  }
  const s = Math.max(0.42, Math.min(1.0, aspect / 0.95));
  return {
    isPortrait: true,
    fov: 46,
    heroZ: Math.min(82, 46.5 / Math.pow(s, 0.78)),
    heroY: 1.8,
    targetY: 1.1,
    startZ: 38.0,
    leoX: -8.6,
    leoY: 12.8,
    sheldonX: 5.5,
    sheldonY: -1.8,
    sheldonZ: 4.4,
    sheldonScale: 0.78,
    guardianX: 5.5,
    guardianY: -1.7,
    guardianZ: 4.5,
    guardianScale: 0.76
  };
}

let layout = getLayoutMetrics();

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x03050d, 0.0088);

const camera = new THREE.PerspectiveCamera(layout.fov, window.innerWidth / window.innerHeight, 0.1, 340);
camera.position.set(0, layout.heroY, layout.heroZ);

const renderer = new THREE.WebGLRenderer({
  antialias: !IS_MOBILE,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PR));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enablePan = false;
controls.minDistance = 16;
controls.maxDistance = IS_MOBILE ? 112 : 68;
controls.maxPolarAngle = Math.PI * 0.56;
controls.minPolarAngle = Math.PI * 0.18;
controls.target.set(0, layout.targetY, 0);

// Disciplined luxury Bloom: crisp pinpoints & starlight glow while preserving deep emerald depth
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.46,
  0.38,
  0.70
);
composer.addPass(bloomPass);

const musicBox = new MaggieMusicBox();
const worldGroup = new THREE.Group();
scene.add(worldGroup);

// ==================== 2. STATE ====================
const state = {
  started: false,
  animActive: false,
  animTime: 0,
  bigBangSoundPlayed: false,
  nebulaMeteorPlayed: false,
  atomPulsePlayed: false,
  heartPulsePlayed: false,
  midRipplePlayed: false,
  midRipple2Played: false,
  midRipple3Played: false,
  midRipple4Played: false,
  kittyRipplePlayed: false,
  crownFlashPlayed: false,
  echoPulsePlayed: false,
  musicBoxSwitched: false,
  showcaseCamCurve: null,
  showcaseTargetCurve: null,
  hudShown: false,
  userInteracted: false,
  bazingaPulse: 99.0,
  fishBoost: 0.0,
  crownBoost: 0.0,
  sheldonPinned: false,
  sheldonTarget: 0.0,
  sheldonReveal: 0.0,
  sheldonAutoHideAt: 0,
  sheldonKnockPulse: 0.0,
  sheldonBoltFlash: 0.0,
  guardianTarget: 0.0,
  guardianReveal: 0.0,
  guardianMorph: 0.0,
  guardianMorphTarget: 0.0,
  guardianPulse: 0.0,
  guardianTwirl: 0.0,
  guardianHover: 0.0,
  guardianLookX: 0.0,
  guardianMsgIdx: 0
};

controls.addEventListener('start', () => {
  if (state.started) state.userInteracted = true;
});

// ==================== 3. PROCEDURAL STAR FLARE TEXTURES ====================
function createStarSpriteTexture(withRays = true) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 1, 128, 128, 124);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.14, 'rgba(255,244,210,0.82)');
  g.addColorStop(0.42, 'rgba(235,196,118,0.16)');
  g.addColorStop(1.0, 'rgba(235,196,118,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  if (withRays) {
    ctx.save();
    ctx.translate(128, 128);
    ctx.globalCompositeOperation = 'lighter';
    const ray = (len, w, a, rot) => {
      ctx.save();
      ctx.rotate(rot);
      const rg = ctx.createLinearGradient(-len, 0, len, 0);
      rg.addColorStop(0, 'rgba(255,255,255,0)');
      rg.addColorStop(0.5, `rgba(255,250,235,${a})`);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(-len, -w / 2, len * 2, w);
      ctx.restore();
    };
    ray(122, 2.8, 0.9, 0);
    ray(122, 2.8, 0.9, Math.PI / 2);
    ray(64, 1.5, 0.4, Math.PI / 4);
    ray(64, 1.5, 0.4, -Math.PI / 4);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const softDotTex = createStarSpriteTexture(false);
const starFlareTex = createStarSpriteTexture(true);

// ==================== 4. DISTANT NIGHT SKY, SHOOTING STARS & FINE SNOW ====================
const BG_STARS = 1800;
const bgGeo = new THREE.BufferGeometry();
const bgPos = new Float32Array(BG_STARS * 3);
const bgPhase = new Float32Array(BG_STARS);
for (let i = 0; i < BG_STARS; i++) {
  const th = Math.random() * Math.PI * 2;
  const ph = Math.acos(2 * Math.random() - 1);
  const r = 75 + Math.random() * 115;
  bgPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
  bgPos[i * 3 + 1] = r * Math.cos(ph);
  bgPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  bgPhase[i] = Math.random() * Math.PI * 2;
}
bgGeo.setAttribute('position', new THREE.BufferAttribute(bgPos, 3));
bgGeo.setAttribute('aPhase', new THREE.BufferAttribute(bgPhase, 1));
const bgUniforms = { uTime: { value: 0 }, uPR: { value: Math.min(window.devicePixelRatio, 2) } };
scene.add(
  new THREE.Points(
    bgGeo,
    new THREE.ShaderMaterial({
      uniforms: bgUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        uniform float uPR;
        varying float vA;
        void main() {
          vA = 0.25 + 0.50 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 6.2831));
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((135.0 * uPR) / max(-mv.z, 1.0), 1.0, 3.2);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float c = exp(-d * d * 24.0);
          gl_FragColor = vec4(vec3(0.96, 0.94, 0.88) * c, c * vA);
        }
      `
    })
  )
);

// ==================== 4B. PURE-PARTICLE CALLIGRAPHIC LEO (♌) & RAZOR-FINE STARDUST METEOR SHOWER ====================
// 1. Sample a real, perfectly proportioned serif calligraphic "♌" from an offscreen canvas into tiny twinkling stardust!
function createStardustLeoGlyph() {
  const W = 256, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  // Crisp authentic typographic zodiac glyph ♌ (zero lopsided hand-coded curves!)
  ctx.fillStyle = '#ffffff';
  ctx.font = '300 170px "Apple Symbols", "Segoe UI Symbol", "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('\u264C\uFE0E', W / 2, H / 2 + 8);

  const imgData = ctx.getImageData(0, 0, W, H).data;
  const lit = [];
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const a = imgData[(y * W + x) * 4];
      if (a > 70) lit.push([x, y, a / 255]);
    }
  }

  const pts = [];
  const col = [];
  const sz = [];
  const ph = [];
  const cGold = new THREE.Color('#f7d98e');
  const cPearl = new THREE.Color('#fff8e6');
  const cBlue = new THREE.Color('#a8e2ff');

  const targetCount = 620;
  const scale = 5.4;
  for (let i = 0; i < targetCount && lit.length > 0; i++) {
    const [px, py, br] = lit[Math.floor(Math.random() * lit.length)];
    const x = ((px + (Math.random() - 0.5) * 1.5) / W - 0.5) * scale;
    const y = (0.5 - (py + (Math.random() - 0.5) * 1.5) / H) * scale;
    const z = (Math.random() - 0.5) * 0.22;
    pts.push(x, y, z);
    const r = Math.random();
    const cl = r < 0.65 ? cGold : (r < 0.90 ? cPearl : cBlue);
    col.push(cl.r, cl.g, cl.b);
    sz.push((0.18 + br * 0.16) * (0.75 + Math.random() * 0.5));
    ph.push(Math.random() * 6.2831);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sz, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPR: { value: Math.min(window.devicePixelRatio, 2) },
    uAlpha: { value: 0 }
  };

  const mesh = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPR;
        uniform float uAlpha;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.8 + aPhase) * 0.025;
          p.y += cos(uTime * 0.7 + aPhase) * 0.025;
          float tw = 0.62 + 0.38 * sin(uTime * (1.6 + fract(aPhase) * 2.2) + aPhase * 6.2831);
          vColor = aColor * (1.18 * tw);
          vAlpha = uAlpha * (0.50 + 0.45 * tw);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uAlpha > 0.01 ? clamp((aSize * 64.0 * uPR) / max(-mv.z, 1.0), 1.1, 4.8) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = exp(-d * d * 36.0);
          gl_FragColor = vec4(vColor * m, m * vAlpha);
        }
      `
    })
  );
  mesh.position.set(layout.leoX, layout.leoY, -18);
  scene.add(mesh);
  return { mesh, uniforms };
}

const leoGlyph = createStardustLeoGlyph();
const LEO_RADIANT_WORLD = new THREE.Vector3(layout.leoX + 0.6, layout.leoY + 0.4, -18);

// 2. True Shed-and-Drift Pure-Particle Leonid Meteor Shower (glinting comet head + crisp inner tail + drifting stardust embers left suspended in the sky!)
const meteors = [];
let meteorCooldown = 0.5;

function launchLeonidMeteor(isHero = false) {
  const coreCount = isHero ? 64 : 44;
  const emberCount = isHero ? 220 : 145;
  const totalCount = coreCount + emberCount;

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(totalCount * 3);
  const col = new Float32Array(totalCount * 3);
  const size = new Float32Array(totalCount);
  const alpha = new Float32Array(totalCount);
  const kind = new Float32Array(totalCount); // 0 = head star-glint, 1 = inner comet tail, 2 = shed drifting stardust ember
  const phase = new Float32Array(totalCount);

  const cHead = new THREE.Color('#ffffff');
  const cWarm = new THREE.Color('#ffe08c');
  const cGold = new THREE.Color('#f6b856');
  const cIce = new THREE.Color('#9ce6ff');
  const cRose = new THREE.Color('#ffd0bc');
  const rollTint = Math.random();
  const tailTint = rollTint < 0.56 ? cWarm : (rollTint < 0.86 ? cIce : cRose);
  const tmp = new THREE.Color();

  const angle = -0.18 - Math.random() * 0.44;
  const dir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), (Math.random() - 0.5) * 0.05).normalize();
  const radialOffset = 1.6 + Math.random() * 17.0;
  const start = LEO_RADIANT_WORLD.clone().addScaledVector(dir, radialOffset);
  start.x += (Math.random() - 0.5) * 10.0;
  start.y += (Math.random() - 0.5) * 6.5;
  start.z = -17.0 - Math.random() * 10.0;

  // Perpendicular basis for organic outward stardust dispersion
  const perp = new THREE.Vector3(-dir.y, dir.x, 0).normalize();

  const travelDist = (isHero ? 36 : 26) + Math.random() * 12;
  const flightDuration = (isHero ? 1.65 : 1.25) + Math.random() * 0.42;
  const innerTailLen = (isHero ? 6.2 : 4.4) + Math.random() * 1.4;

  const coreBaseAlpha = new Float32Array(coreCount);
  const coreJitter = new Float32Array(coreCount * 3);

  // 1) Radiant comet head + crisp inner stardust spine
  for (let k = 0; k < coreCount; k++) {
    const frac = k / (coreCount - 1);
    const f = 1.0 - frac;
    phase[k] = Math.random() * 6.2831;
    if (k === 0) {
      kind[k] = 0.0;
      col[k * 3] = 1.0; col[k * 3 + 1] = 0.99; col[k * 3 + 2] = 0.95;
      size[k] = isHero ? 2.5 : 1.95;
      coreBaseAlpha[k] = 1.0;
      coreJitter[k * 3] = 0; coreJitter[k * 3 + 1] = 0; coreJitter[k * 3 + 2] = 0;
    } else {
      kind[k] = 1.0;
      tmp.lerpColors(tailTint, cHead, Math.pow(f, 1.8));
      col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b;
      size[k] = (isHero ? 0.88 : 0.68) * (0.28 + Math.pow(f, 1.35) * 0.80) * (0.75 + Math.random() * 0.5);
      coreBaseAlpha[k] = Math.pow(f, 1.4) * 0.95;
      const spread = (0.04 + Math.pow(frac, 1.3) * (isHero ? 0.34 : 0.24));
      coreJitter[k * 3] = (Math.random() - 0.5) * spread;
      coreJitter[k * 3 + 1] = (Math.random() - 0.5) * spread;
      coreJitter[k * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    alpha[k] = 0;
  }

  // 2) True shed-and-drift stardust embers left twinkling & floating along the flight path!
  const emitDist = new Float32Array(emberCount);
  const emitPos = new Float32Array(emberCount * 3);
  const emberVel = new Float32Array(emberCount * 3);
  const emberLife = new Float32Array(emberCount);
  const emberAge = new Float32Array(emberCount); // -1 = not yet emitted

  for (let s = 0; s < emberCount; s++) {
    const idx = coreCount + s;
    const ef = 0.02 + Math.random() * 0.94;
    const d0 = ef * travelDist;
    emitDist[s] = d0;
    emberAge[s] = -1.0;
    emberLife[s] = (isHero ? 0.72 : 0.55) + Math.random() * (isHero ? 0.88 : 0.62);

    const lateral = (Math.random() - 0.5) * (isHero ? 0.42 : 0.30);
    emitPos[s * 3]     = start.x + dir.x * d0 + perp.x * lateral + (Math.random() - 0.5) * 0.14;
    emitPos[s * 3 + 1] = start.y + dir.y * d0 + perp.y * lateral + (Math.random() - 0.5) * 0.14;
    emitPos[s * 3 + 2] = start.z + dir.z * d0 + (Math.random() - 0.5) * 0.24;

    // Gentle outward burst + slight trailing inertia + drifting fairy-dust float
    const outSpeed = (Math.random() - 0.5) * (isHero ? 2.4 : 1.75);
    const dragSpeed = (0.3 + Math.random() * 1.4);
    emberVel[s * 3]     = perp.x * outSpeed + dir.x * dragSpeed + (Math.random() - 0.5) * 0.55;
    emberVel[s * 3 + 1] = perp.y * outSpeed + dir.y * dragSpeed - (0.15 + Math.random() * 0.55);
    emberVel[s * 3 + 2] = (Math.random() - 0.5) * 0.9;

    kind[idx] = 2.0;
    phase[idx] = Math.random() * 6.2831;
    const brightSpark = Math.random() < 0.24;
    if (brightSpark) {
      tmp.lerpColors(cHead, tailTint, 0.35);
      size[idx] = (isHero ? 1.15 : 0.92) * (0.85 + Math.random() * 0.45);
    } else {
      tmp.lerpColors(tailTint, cGold, Math.random() * 0.55);
      size[idx] = (isHero ? 0.68 : 0.54) * (0.60 + Math.random() * 0.75);
    }
    col[idx * 3] = tmp.r; col[idx * 3 + 1] = tmp.g; col[idx * 3 + 2] = tmp.b;
    alpha[idx] = 0;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPR: { value: Math.min(window.devicePixelRatio, 2) }
  };

  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aKind;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPR;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vKind;
        void main() {
          float tw = aKind > 1.5
            ? (0.35 + 0.65 * sin(uTime * (9.0 + fract(aPhase) * 9.0) + aPhase * 6.2831))
            : (aKind > 0.5 ? (0.72 + 0.28 * sin(uTime * 12.0 + aPhase * 6.2831)) : 1.0);
          vColor = aColor * (aKind < 0.5 ? 1.9 : 1.55);
          vAlpha = aAlpha * tw;
          vKind = aKind;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float px = (aSize * 215.0 * uPR) / max(-mv.z, 1.0);
          float maxPx = aKind < 0.5 ? 18.0 : (aKind < 1.5 ? 6.8 : 6.4);
          gl_PointSize = vAlpha > 0.01 ? clamp(px, 1.4, maxPx) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vKind;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float m;
          if (vKind < 0.5) {
            // Radiant comet head with crisp pinprick core, silky halo & 4-ray star glint
            float core = exp(-d * d * 55.0);
            float halo = exp(-d * d * 11.0) * 0.42;
            float rayH = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 6.5) * 0.55;
            float rayV = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 6.5) * 0.55;
            m = core + halo + rayH + rayV;
          } else if (vKind < 1.5) {
            // Crisp sparkling inner stardust particles (NOT blurred into a solid line!)
            m = exp(-d * d * 44.0);
          } else {
            // Crisp diamond-pinpoint drifting stardust embers
            float core = exp(-d * d * 50.0);
            float glint = exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 22.0) * 0.45;
            m = core + glint;
          }
          gl_FragColor = vec4(vColor * m, clamp(m * vAlpha, 0.0, 1.0));
        }
      `
    })
  );
  scene.add(pts);

  meteors.push({
    pts,
    geo,
    uniforms,
    coreCount,
    emberCount,
    coreBaseAlpha,
    coreJitter,
    emitDist,
    emitPos,
    emberVel,
    emberLife,
    emberAge,
    start,
    dir,
    travelDist,
    flightDuration,
    totalDuration: flightDuration + (isHero ? 1.55 : 1.18),
    innerTailLen,
    age: 0
  });
}

function launchShootingStar() {
  launchLeonidMeteor(true);
  setTimeout(() => launchLeonidMeteor(false), 260);
  setTimeout(() => launchLeonidMeteor(false), 540);
}

// Fine drifting snowflakes (adaptive for mobile GPUs)
const SNOW_COUNT = IS_MOBILE ? 750 : 1600;
const snowGeo = new THREE.BufferGeometry();
const snowPos = new Float32Array(SNOW_COUNT * 3);
const snowSpeed = new Float32Array(SNOW_COUNT);
const snowPhase = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 72;
  snowPos[i * 3 + 1] = (Math.random() - 0.5) * 48;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 72;
  snowSpeed[i] = 0.45 + Math.random() * 0.9;
  snowPhase[i] = Math.random() * Math.PI * 2;
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
scene.add(
  new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      size: 0.24,
      map: softDotTex,
      color: 0xf7f4ec,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  )
);

// ==================== 5. EXQUISITE ALPINE CHRISTMAS TREE GEOMETRY ====================
const TREE_H = 22.0;
const TREE_BASE_Y = -10.8;
const TREE_BASE_R = 7.4;

function treeRadius(h) {
  const taper = Math.pow(Math.max(0, 1.0 - h), 1.12);
  const skirt = 1.0 + 0.08 * Math.exp(-h * 11.0);
  return TREE_BASE_R * taper * skirt;
}

function randomBigBangPos() {
  const u = Math.random();
  const v = Math.random();
  const theta = u * Math.PI * 2;
  const phi = Math.acos(2 * v - 1);
  const r = 6.0 + Math.pow(Math.random(), 0.55) * 19.0;
  return new THREE.Vector3(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi) * 0.85,
    r * Math.sin(phi) * Math.sin(theta)
  );
}

// Iconic 3D TBBT Bohr Atom Stardust Sculpture (Nucleus + 3 Tilted Elliptical Electron Orbitals)
function randomBohrAtomPos(idx) {
  if (Math.random() < 0.22) {
    const u = Math.random();
    const v = Math.random();
    const th = u * Math.PI * 2;
    const ph = Math.acos(2 * v - 1);
    const rad = Math.pow(Math.random(), 0.48) * 2.45;
    return new THREE.Vector3(
      rad * Math.sin(ph) * Math.cos(th),
      0.8 + rad * Math.cos(ph),
      rad * Math.sin(ph) * Math.sin(th)
    );
  }
  const ringIdx = idx % 3;
  const rx = 12.6;
  const ry = 4.45;
  const isElectronCluster = Math.random() < 0.11;
  const theta = isElectronCluster
    ? (ringIdx * 2.0944 + (Math.random() - 0.5) * 0.26)
    : Math.random() * Math.PI * 2;
  const tube = isElectronCluster ? (0.45 + Math.random() * 0.48) : (0.10 + Math.random() * 0.34);
  const ta = Math.random() * Math.PI * 2;
  const lx = Math.cos(theta) * rx + Math.cos(ta) * tube;
  const ly = Math.sin(theta) * ry + Math.sin(ta) * tube;
  const lz = (Math.random() - 0.5) * (isElectronCluster ? 0.92 : 0.42);

  const rotZ = (ringIdx * Math.PI) / 3;
  const cz = Math.cos(rotZ), sz = Math.sin(rotZ);
  const rx1 = lx * cz - ly * sz;
  const ry1 = lx * sz + ly * cz;
  const rz1 = lz;

  const tiltX = 0.34;
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
  return new THREE.Vector3(
    rx1,
    0.8 + ry1 * cx - rz1 * sx,
    ry1 * sx + rz1 * cx
  );
}

// Sculptural 3D Crystal Stardust Heart (for Maggie — arc-length uniform sampling: ZERO clumping, fits 100% in frame!)
const HEART_ARC_SAMPLES = 1024;
const heartCurvePts = [];
const heartCumLen = new Float32Array(HEART_ARC_SAMPLES + 1);
for (let i = 0; i <= HEART_ARC_SAMPLES; i++) {
  const t = (i / HEART_ARC_SAMPLES) * Math.PI * 2;
  // Graceful, plump-lobed romantic heart silhouette (slightly sleeker waist & softer cleft)
  const hx = 16.0 * Math.pow(Math.sin(t), 3);
  const hy = 13.0 * Math.cos(t) - 4.8 * Math.cos(2 * t) - 2.0 * Math.cos(3 * t) - 0.85 * Math.cos(4 * t);
  heartCurvePts.push([hx, hy]);
  if (i > 0) {
    const dx = hx - heartCurvePts[i - 1][0];
    const dy = hy - heartCurvePts[i - 1][1];
    heartCumLen[i] = heartCumLen[i - 1] + Math.hypot(dx, dy);
  }
}
const HEART_TOTAL_LEN = heartCumLen[HEART_ARC_SAMPLES];

function sampleUniformHeartT() {
  const target = Math.random() * HEART_TOTAL_LEN;
  let lo = 0, hi = HEART_ARC_SAMPLES;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (heartCumLen[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return (lo / HEART_ARC_SAMPLES) * Math.PI * 2;
}

function randomHeart3DPos() {
  const t = sampleUniformHeartT();
  // 42% crisp gleaming contour rim + 58% area-uniform 3D pillow surface (ZERO vertical clumping!)
  const isRim = Math.random() < 0.42;
  const shell = isRim ? (0.955 + Math.random() * 0.045) : Math.pow(Math.random(), 0.46);
  const hx = 16.0 * Math.pow(Math.sin(t), 3);
  const hy = 13.0 * Math.cos(t) - 4.8 * Math.cos(2 * t) - 2.0 * Math.cos(3 * t) - 0.85 * Math.cos(4 * t);
  // Smooth 3D inflated pillow thickness (hollow crystal shell feel so it glows softly in 3D!)
  const dome = Math.sqrt(Math.max(0.0, 1.0 - shell * shell * 0.94));
  const signZ = Math.random() < 0.5 ? 1 : -1;
  const hz = isRim
    ? (Math.random() - 0.5) * 0.65
    : signZ * (0.68 + Math.random() * 0.32) * 4.4 * dome;
  // Compact luxury framing scale so both upper lobes & bottom tip fit 100% inside the screen with clean margins!
  const scale = 0.43;
  return new THREE.Vector3(
    hx * shell * scale,
    2.1 + hy * shell * scale,
    hz * scale
  );
}

// ==================== 6. LAYER 1: VELVETY EMERALD & GILDED PINE SILHOUETTE (160,000 DESKTOP / 48,000 MOBILE) ====================
const PINE_COUNT = IS_MOBILE ? 48000 : 160000;
const pineGeo = new THREE.BufferGeometry();
const pineTreePos = new Float32Array(PINE_COUNT * 3);
const pineBangPos = new Float32Array(PINE_COUNT * 3);
const pineAtomPos = new Float32Array(PINE_COUNT * 3);
const pineHeartPos = new Float32Array(PINE_COUNT * 3);
const pineCol = new Float32Array(PINE_COUNT * 3);
const pineHeight = new Float32Array(PINE_COUNT);
const pineSize = new Float32Array(PINE_COUNT);
const pinePhase = new Float32Array(PINE_COUNT);

const cDeepSpruce = new THREE.Color('#062419');
const cRichEmerald = new THREE.Color('#0f4d36');
const cSoftPine = new THREE.Color('#1d6e4e');
const cGildedTip = new THREE.Color('#d9b76c');
const cFrostWhite = new THREE.Color('#e8e4d8');
const tmpCol = new THREE.Color();

for (let i = 0; i < PINE_COUNT; i++) {
  const tierCount = 20;
  const u = 1.0 - Math.pow(1.0 - Math.random() * 0.996, 0.58);
  const tIdx = Math.floor(u * tierCount);
  const tFrac = (u * tierCount) - tIdx;
  const h = (tIdx + Math.pow(tFrac, 0.72)) / tierCount;

  const envR = treeRadius(h);
  const branches = Math.max(5, Math.round(6 + (1.0 - h) * 11));
  const bId = Math.floor(Math.random() * branches);
  const twist = tIdx * 1.25;

  const isBough = Math.random() < 0.87;
  let angle, r, yDrop, radialNorm;

  if (isBough) {
    const armCenter = (bId / branches) * Math.PI * 2 + twist;
    const armP = Math.pow(Math.random(), 0.56);
    const fan = (0.35 - 0.17 * armP) * (1.0 - h * 0.32);
    angle = armCenter + (Math.random() - 0.5) * fan * 2.0;
    const tierSkirt = 0.85 + 0.24 * Math.pow(1.0 - tFrac, 1.35);
    r = envR * tierSkirt * (0.16 + 0.86 * armP);
    radialNorm = Math.min(1.0, armP);
    yDrop = -Math.pow(armP, 1.75) * (1.15 * (1.0 - h * 0.62))
            + Math.pow(Math.max(0, armP - 0.80), 2.0) * 1.45;
  } else {
    angle = Math.random() * Math.PI * 2;
    radialNorm = 0.06 + Math.random() * 0.55;
    r = envR * radialNorm;
    yDrop = (Math.random() - 0.5) * 0.5;
  }

  const y = TREE_BASE_Y + h * TREE_H + yDrop;
  const bp = randomBigBangPos();
  const ap = randomBohrAtomPos(i);
  const hp = randomHeart3DPos();
  const i3 = i * 3;
  pineTreePos[i3] = Math.cos(angle) * r;
  pineTreePos[i3 + 1] = y;
  pineTreePos[i3 + 2] = Math.sin(angle) * r;

  pineBangPos[i3] = bp.x;
  pineBangPos[i3 + 1] = bp.y;
  pineBangPos[i3 + 2] = bp.z;

  pineAtomPos[i3] = ap.x;
  pineAtomPos[i3 + 1] = ap.y;
  pineAtomPos[i3 + 2] = ap.z;

  pineHeartPos[i3] = hp.x;
  pineHeartPos[i3 + 1] = hp.y;
  pineHeartPos[i3 + 2] = hp.z;

  if (radialNorm < 0.45) {
    tmpCol.lerpColors(cDeepSpruce, cRichEmerald, radialNorm / 0.45);
  } else if (radialNorm < 0.84) {
    tmpCol.lerpColors(cRichEmerald, cSoftPine, (radialNorm - 0.45) / 0.39);
  } else {
    tmpCol.lerpColors(cSoftPine, Math.random() < 0.72 ? cGildedTip : cFrostWhite, (radialNorm - 0.84) / 0.16);
  }
  pineCol[i3] = tmpCol.r;
  pineCol[i3 + 1] = tmpCol.g;
  pineCol[i3 + 2] = tmpCol.b;

  pineHeight[i] = THREE.MathUtils.clamp((y - TREE_BASE_Y) / TREE_H, 0, 1);
  pineSize[i] = (0.24 + Math.random() * 0.34) * (IS_MOBILE ? 1.32 : 1.0);
  pinePhase[i] = Math.random() * Math.PI * 2;
}

pineGeo.setAttribute('position', new THREE.BufferAttribute(pineTreePos, 3));
pineGeo.setAttribute('aBangPos', new THREE.BufferAttribute(pineBangPos, 3));
pineGeo.setAttribute('aAtomPos', new THREE.BufferAttribute(pineAtomPos, 3));
pineGeo.setAttribute('aHeartPos', new THREE.BufferAttribute(pineHeartPos, 3));
pineGeo.setAttribute('aColor', new THREE.BufferAttribute(pineCol, 3));
pineGeo.setAttribute('aHeight', new THREE.BufferAttribute(pineHeight, 1));
pineGeo.setAttribute('aSize', new THREE.BufferAttribute(pineSize, 1));
pineGeo.setAttribute('aPhase', new THREE.BufferAttribute(pinePhase, 1));

const treeUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, MAX_PR) },
  uImplode: { value: 0 },
  uBangExpand: { value: 0 },
  uNebulaSwirl: { value: 0 },
  uAtomMorph: { value: 0 },
  uHeartMorph: { value: 0 },
  uTreeGather: { value: 0 },
  uFaceCamY: { value: 0 },
  uBeat: { value: 0 },
  uBazinga: { value: 99.0 }
};

worldGroup.add(
  new THREE.Points(
    pineGeo,
    new THREE.ShaderMaterial({
      uniforms: treeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aBangPos;
        attribute vec3 aAtomPos;
        attribute vec3 aHeartPos;
        attribute vec3 aColor;
        attribute float aHeight;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uPR;
        uniform float uImplode;
        uniform float uBangExpand;
        uniform float uNebulaSwirl;
        uniform float uAtomMorph;
        uniform float uHeartMorph;
        uniform float uTreeGather;
        uniform float uFaceCamY;
        uniform float uBeat;
        uniform float uBazinga;

        varying vec3 vColor;
        varying float vAlpha;

        vec3 rotY(vec3 p, float a) {
          float s = sin(a), c = cos(a);
          return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
        }

        vec3 rotX(vec3 p, float a) {
          float s = sin(a), c = cos(a);
          return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
        }

        void main() {
          vec3 bangTint = mix(vec3(0.99, 0.85, 0.56), vec3(0.64, 0.90, 1.0), fract(aPhase * 3.1));

          if (uBangExpand <= 0.0005) {
            // ACT 1: 178,000 Stardust Particles Spiraling Inward into the White-Hot Singularity (pulsing to the guitar!)
            float imp = clamp(uImplode, 0.0, 1.0);
            float pull = 1.0 - pow(imp, 1.65);
            vec3 pIn = rotY(aBangPos * (pull * 1.24 * (1.0 + uBeat * 0.06)), imp * 5.2 + aPhase * 0.35);
            vColor = mix(bangTint, vec3(1.0, 0.97, 0.88), imp * imp) * (1.0 + uBeat * 0.25);
            vAlpha = smoothstep(0.0, 0.16, imp) * (0.16 + 0.48 * imp * imp);
            vec4 mvIn = modelViewMatrix * vec4(pIn, 1.0);
            gl_Position = projectionMatrix * mvIn;
            float ptIn = (aSize * (0.55 + 0.45 * imp + uBeat * 0.28) * 48.0 * uPR) / max(-mvIn.z, 1.0);
            gl_PointSize = imp > 0.005 ? clamp(ptIn, 1.0, 8.2) : 0.0;
            return;
          }

          float expEase = 1.0 - pow(1.0 - clamp(uBangExpand, 0.0, 1.0), 3.0);
          vec3 bangCloud = rotY(aBangPos * expEase, uTime * 0.14 + (1.0 - expEase) * 2.4);

          // ACT 2: Swirling Tilted Multi-Arm Spiral Galaxy Nebula
          float sw = clamp(uNebulaSwirl, 0.0, 1.0);
          float radXZ = length(bangCloud.xz);
          float armAngle = atan(bangCloud.z, bangCloud.x);
          float spiralLift = sin(armAngle * 2.0 + radXZ * 0.35) * 0.85;
          vec3 galaxy = vec3(bangCloud.x * 1.22, bangCloud.y * 0.18 + spiralLift * 0.55, bangCloud.z * 1.22);
          galaxy = rotY(galaxy, radXZ * 0.30 + uTime * 0.58);
          galaxy = rotX(galaxy, 0.44);
          vec3 nebulaPos = mix(bangCloud, galaxy, sw);

          // ACT 3: Iconic TBBT 3D Stardust Bohr Atom (facing straight toward the viewer, pulsing to every drumbeat!)
          float am = clamp(uAtomMorph, 0.0, 1.0);
          float amEase = am * am * (3.0 - 2.0 * am);
          float atomBreath = 1.0 + uBeat * 0.065;
          vec3 atomSpin = rotY(vec3(aAtomPos.x * atomBreath, 0.8 + (aAtomPos.y - 0.8) * atomBreath, aAtomPos.z * atomBreath), uFaceCamY + sin(uTime * 0.9) * 0.28);
          vec3 atomPos = mix(nebulaPos, atomSpin, amEase);

          // ACT 4: Sculptural 3D Rose-Gold & Ruby Crystal Stardust Heart (dead-center, cleanly framed, beating to the music!)
          float hm = clamp(uHeartMorph, 0.0, 1.0);
          float hmEase = hm * hm * (3.0 - 2.0 * hm);
          float beat = 1.0 + 0.045 * pow(max(0.0, sin(uTime * 3.8)), 4.0) + uBeat * 0.085;
          vec3 heartSpin = rotY(vec3(aHeartPos.x * beat, 2.1 + (aHeartPos.y - 2.1) * beat, aHeartPos.z * beat), uFaceCamY + sin(uTime * 1.4) * 0.14);
          vec3 cosmicPos = mix(atomPos, heartSpin, hmEase);

          // ACT 5: Heart Uncoiling Upward Tier-by-Tier into the 20-Tier Alpine Christmas Tree
          float localGather = clamp((uTreeGather * 1.68 - aHeight * 0.68), 0.0, 1.0);
          float gEase = localGather * localGather * (3.0 - 2.0 * localGather);

          vec3 pos = mix(cosmicPos, position, gEase);
          pos = rotY(pos, sin(gEase * 3.14159265) * (3.7 + fract(aPhase) * 1.8));
          pos.xz *= (1.0 + uBeat * 0.022 * (1.0 - gEase * 0.45));

          pos.x += sin(uTime * 0.8 + aPhase + pos.y * 0.25) * 0.026 * gEase;
          pos.z += cos(uTime * 0.7 + aPhase) * 0.026 * gEase;

          float bazY = -12.0 + uBazinga * 22.0;
          float bazWave = exp(-pow((pos.y - bazY) * 0.55, 2.0)) * (1.0 - smoothstep(1.1, 1.8, uBazinga));

          vec3 atomTint = length(aAtomPos - vec3(0.0, 0.8, 0.0)) < 2.8
            ? vec3(1.0, 0.93, 0.72)
            : mix(vec3(0.68, 0.92, 1.0), vec3(1.0, 0.86, 0.56), fract(aPhase * 2.3));
          // Lush velvet ruby-rose interior -> gleaming champagne-gold & pearl-blush outer rim!
          float heartRad = clamp(length(vec2(aHeartPos.x, aHeartPos.y - 2.1)) / 6.2, 0.0, 1.0);
          vec3 heartInner = mix(vec3(0.92, 0.24, 0.44), vec3(1.0, 0.52, 0.68), fract(aPhase * 2.3));
          vec3 heartRim = mix(vec3(1.0, 0.86, 0.74), vec3(1.0, 0.95, 0.88), fract(aPhase * 3.7));
          vec3 heartTint = mix(heartInner, heartRim, smoothstep(0.55, 0.98, heartRad));
          vec3 preTreeCol = mix(bangTint, atomTint, amEase);
          preTreeCol = mix(preTreeCol, heartTint, hmEase);
          vec3 col = mix(preTreeCol, aColor, smoothstep(0.18, 0.92, gEase));
          col = mix(col, vec3(0.99, 0.90, 0.66), bazWave * 0.72 + uBeat * 0.14);

          vColor = col * (1.0 + uBeat * 0.18 + hmEase * 0.16);
          vAlpha = smoothstep(0.0, 0.12, uBangExpand) * (0.36 + 0.16 * amEase + 0.34 * hmEase + 0.36 * gEase);

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = (aSize * (0.68 + 0.30 * gEase + bazWave * 0.35 + uBeat * 0.22) * 52.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = clamp(pt, 1.0, 11.2);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float soft = pow(max(0.0, 1.0 - d * 2.0), 1.85);
          gl_FragColor = vec4(vColor, soft * vAlpha);
        }
      `
    })
  )
);

// ==================== 7. LAYER 2: WARM CANDLELIGHT FAIRY LIGHTS (18,000 DESKTOP / 6,200 MOBILE) ====================
const FAIRY_COUNT = IS_MOBILE ? 6200 : 18000;
const fairyGeo = new THREE.BufferGeometry();
const fairyTreePos = new Float32Array(FAIRY_COUNT * 3);
const fairyBangPos = new Float32Array(FAIRY_COUNT * 3);
const fairyAtomPos = new Float32Array(FAIRY_COUNT * 3);
const fairyHeartPos = new Float32Array(FAIRY_COUNT * 3);
const fairyCol = new Float32Array(FAIRY_COUNT * 3);
const fairyHeight = new Float32Array(FAIRY_COUNT);
const fairySize = new Float32Array(FAIRY_COUNT);
const fairyPhase = new Float32Array(FAIRY_COUNT);

const fairyPalette = [
  new THREE.Color('#ffe4a0'),
  new THREE.Color('#fff7e2'),
  new THREE.Color('#ffd07b'),
  new THREE.Color('#9ce0ff'),
  new THREE.Color('#ff6174')
];

for (let i = 0; i < FAIRY_COUNT; i++) {
  const h = 0.03 + Math.pow(Math.random(), 0.72) * 0.94;
  const angle = Math.random() * Math.PI * 2;
  const r = treeRadius(h) * (0.84 + Math.random() * 0.20);
  const y = TREE_BASE_Y + h * TREE_H + (Math.random() - 0.5) * 0.4;
  const bp = randomBigBangPos();
  const ap = randomBohrAtomPos(i);
  const hp = randomHeart3DPos();
  const i3 = i * 3;
  fairyTreePos[i3] = Math.cos(angle) * r;
  fairyTreePos[i3 + 1] = y;
  fairyTreePos[i3 + 2] = Math.sin(angle) * r;
  fairyBangPos[i3] = bp.x;
  fairyBangPos[i3 + 1] = bp.y;
  fairyBangPos[i3 + 2] = bp.z;
  fairyAtomPos[i3] = ap.x;
  fairyAtomPos[i3 + 1] = ap.y;
  fairyAtomPos[i3 + 2] = ap.z;
  fairyHeartPos[i3] = hp.x;
  fairyHeartPos[i3 + 1] = hp.y;
  fairyHeartPos[i3 + 2] = hp.z;

  const roll = Math.random();
  const col = roll < 0.48 ? fairyPalette[0]
            : (roll < 0.76 ? fairyPalette[1]
            : (roll < 0.89 ? fairyPalette[2]
            : (roll < 0.95 ? fairyPalette[3] : fairyPalette[4])));
  fairyCol[i3] = col.r; fairyCol[i3 + 1] = col.g; fairyCol[i3 + 2] = col.b;
  fairyHeight[i] = h;
  fairySize[i] = (0.29 + Math.random() * 0.56) * (IS_MOBILE ? 1.22 : 1.0);
  fairyPhase[i] = Math.random() * Math.PI * 2;
}

fairyGeo.setAttribute('position', new THREE.BufferAttribute(fairyTreePos, 3));
fairyGeo.setAttribute('aBangPos', new THREE.BufferAttribute(fairyBangPos, 3));
fairyGeo.setAttribute('aAtomPos', new THREE.BufferAttribute(fairyAtomPos, 3));
fairyGeo.setAttribute('aHeartPos', new THREE.BufferAttribute(fairyHeartPos, 3));
fairyGeo.setAttribute('aColor', new THREE.BufferAttribute(fairyCol, 3));
fairyGeo.setAttribute('aHeight', new THREE.BufferAttribute(fairyHeight, 1));
fairyGeo.setAttribute('aSize', new THREE.BufferAttribute(fairySize, 1));
fairyGeo.setAttribute('aPhase', new THREE.BufferAttribute(fairyPhase, 1));

worldGroup.add(
  new THREE.Points(
    fairyGeo,
    new THREE.ShaderMaterial({
      uniforms: treeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aBangPos;
        attribute vec3 aAtomPos;
        attribute vec3 aHeartPos;
        attribute vec3 aColor;
        attribute float aHeight;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uPR;
        uniform float uImplode;
        uniform float uBangExpand;
        uniform float uNebulaSwirl;
        uniform float uAtomMorph;
        uniform float uHeartMorph;
        uniform float uTreeGather;
        uniform float uFaceCamY;
        uniform float uBeat;
        uniform float uBazinga;

        varying vec3 vColor;
        varying float vAlpha;

        vec3 rotY(vec3 p, float a) {
          float s = sin(a), c = cos(a);
          return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
        }

        vec3 rotX(vec3 p, float a) {
          float s = sin(a), c = cos(a);
          return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
        }

        void main() {
          if (uBangExpand <= 0.0005) {
            float imp = clamp(uImplode, 0.0, 1.0);
            float pull = 1.0 - pow(imp, 1.75);
            vec3 pIn = rotY(aBangPos * (pull * 1.28), imp * 4.9 + aPhase * 0.4);
            vColor = mix(aColor, vec3(1.0, 0.96, 0.85), imp * 0.65) * 1.08;
            vAlpha = smoothstep(0.0, 0.25, imp) * (0.20 + 0.56 * imp * imp);
            vec4 mvIn = modelViewMatrix * vec4(pIn, 1.0);
            gl_Position = projectionMatrix * mvIn;
            float ptIn = (aSize * (0.65 + 0.45 * imp) * 44.0 * uPR) / max(-mvIn.z, 1.0);
            gl_PointSize = imp > 0.005 ? clamp(ptIn, 1.0, 11.0) : 0.0;
            return;
          }

          float expEase = 1.0 - pow(1.0 - clamp(uBangExpand, 0.0, 1.0), 3.0);
          vec3 bangCloud = rotY(aBangPos * expEase, uTime * 0.18 + (1.0 - expEase) * 2.2);

          float sw = clamp(uNebulaSwirl, 0.0, 1.0);
          float radXZ = length(bangCloud.xz);
          vec3 galaxy = vec3(bangCloud.x * 1.24, bangCloud.y * 0.20 + cos(radXZ * 0.42 + aPhase) * 0.65, bangCloud.z * 1.24);
          galaxy = rotY(galaxy, radXZ * 0.32 + uTime * 0.62);
          galaxy = rotX(galaxy, 0.44);
          vec3 nebulaPos = mix(bangCloud, galaxy, sw);

          float am = clamp(uAtomMorph, 0.0, 1.0);
          float amEase = am * am * (3.0 - 2.0 * am);
          float atomBreath = 1.0 + uBeat * 0.065;
          vec3 atomSpin = rotY(vec3(aAtomPos.x * atomBreath, 0.8 + (aAtomPos.y - 0.8) * atomBreath, aAtomPos.z * atomBreath), uFaceCamY + sin(uTime * 0.9) * 0.28);
          vec3 atomPos = mix(nebulaPos, atomSpin, amEase);

          float hm = clamp(uHeartMorph, 0.0, 1.0);
          float hmEase = hm * hm * (3.0 - 2.0 * hm);
          float beat = 1.0 + 0.045 * pow(max(0.0, sin(uTime * 3.8)), 4.0) + uBeat * 0.085;
          vec3 heartSpin = rotY(vec3(aHeartPos.x * beat, 2.1 + (aHeartPos.y - 2.1) * beat, aHeartPos.z * beat), uFaceCamY + sin(uTime * 1.4) * 0.14);
          vec3 cosmicPos = mix(atomPos, heartSpin, hmEase);

          float localG = clamp((uTreeGather * 1.68 - aHeight * 0.68), 0.0, 1.0);
          float gEase = localG * localG * (3.0 - 2.0 * localG);

          vec3 pos = mix(cosmicPos, position, gEase);
          pos = rotY(pos, sin(gEase * 3.14159265) * 3.8);
          pos.xz *= (1.0 + uBeat * 0.025 * (1.0 - gEase * 0.45));

          float tw = 0.42 + 0.58 * sin(uTime * (1.8 + fract(aPhase) * 3.2) + aPhase * 6.2831);
          float bazY = -12.0 + uBazinga * 22.0;
          float baz = exp(-pow((pos.y - bazY) * 0.5, 2.0)) * (1.0 - smoothstep(1.1, 1.8, uBazinga));

          vec3 col = mix(aColor, mix(vec3(1.0, 0.56, 0.72), vec3(1.0, 0.92, 0.80), fract(aPhase * 2.1)), hmEase * 0.78);
          vColor = col * (0.96 * tw + baz * 1.8 + uBeat * 0.48 + hmEase * 0.25);
          vAlpha = smoothstep(0.0, 0.12, uBangExpand) * (0.30 + 0.46 * tw + uBeat * 0.22);

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = (aSize * (0.74 + baz * 0.7 + uBeat * 0.35) * 45.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = clamp(pt, 1.0, 15.5);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float core = exp(-d * d * 48.0);
          float halo = pow(max(0.0, 1.0 - d * 2.0), 3.0) * 0.42;
          float sx = exp(-abs(uv.y) * 36.0) * exp(-abs(uv.x) * 5.2);
          float sy = exp(-abs(uv.x) * 36.0) * exp(-abs(uv.y) * 5.2);
          float m = core + halo + (sx + sy) * 0.65;
          gl_FragColor = vec4(vColor * m, m * vAlpha);
        }
      `
    })
  )
);

// ==================== 8. LAYER 3: TBBT LUMINOUS DNA DOUBLE-HELIX GARLAND (20,032 PARTICLES) ====================
function dnaStrandPos(t, strand) {
  const turns = 4.6;
  const baseAngle = t * Math.PI * 2 * turns;
  const rCenter = treeRadius(t) + 0.42;
  const yCenter = TREE_BASE_Y + t * TREE_H;

  const helixFreq = 26.0;
  const helixPhase = t * Math.PI * 2 * helixFreq + strand * Math.PI;
  const helixAmp = 0.24 * (1.0 - t * 0.55);

  const r = rCenter + Math.cos(helixPhase) * helixAmp;
  const y = yCenter + Math.sin(helixPhase) * helixAmp;
  return new THREE.Vector3(Math.cos(baseAngle) * r, y, Math.sin(baseAngle) * r);
}

const DNA_STRAND_PTS = IS_MOBILE ? 5600 : 16000;
const DNA_RUNGS = IS_MOBILE ? 88 : 168;
const PTS_PER_RUNG = IS_MOBILE ? 14 : 24;
const DNA_TOTAL = DNA_STRAND_PTS + DNA_RUNGS * PTS_PER_RUNG;

const dnaGeo = new THREE.BufferGeometry();
const dnaPos = new Float32Array(DNA_TOTAL * 3);
const dnaCol = new Float32Array(DNA_TOTAL * 3);
const dnaProg = new Float32Array(DNA_TOTAL);
const dnaSize = new Float32Array(DNA_TOTAL);

const cGoldStrand = new THREE.Color('#ffe091');
const cBlueStrand = new THREE.Color('#9be4ff');
const cRungPearl = new THREE.Color('#fff5dc');

let dIdx = 0;
for (let i = 0; i < DNA_STRAND_PTS; i++) {
  const strand = i % 2;
  const t = Math.floor(i / 2) / (DNA_STRAND_PTS / 2);
  const p = dnaStrandPos(t, strand);
  const i3 = dIdx * 3;
  dnaPos[i3] = p.x + (Math.random() - 0.5) * 0.04;
  dnaPos[i3 + 1] = p.y + (Math.random() - 0.5) * 0.04;
  dnaPos[i3 + 2] = p.z + (Math.random() - 0.5) * 0.04;
  const c = strand === 0 ? cGoldStrand : cBlueStrand;
  dnaCol[i3] = c.r; dnaCol[i3 + 1] = c.g; dnaCol[i3 + 2] = c.b;
  dnaProg[dIdx] = t;
  dnaSize[dIdx] = 0.52 + Math.random() * 0.32;
  dIdx++;
}

for (let r = 0; r < DNA_RUNGS; r++) {
  const t = (r + 0.5) / DNA_RUNGS;
  const pA = dnaStrandPos(t, 0);
  const pB = dnaStrandPos(t, 1);
  for (let k = 0; k < PTS_PER_RUNG; k++) {
    const f = k / (PTS_PER_RUNG - 1);
    const i3 = dIdx * 3;
    dnaPos[i3] = THREE.MathUtils.lerp(pA.x, pB.x, f);
    dnaPos[i3 + 1] = THREE.MathUtils.lerp(pA.y, pB.y, f);
    dnaPos[i3 + 2] = THREE.MathUtils.lerp(pA.z, pB.z, f);
    dnaCol[i3] = cRungPearl.r; dnaCol[i3 + 1] = cRungPearl.g; dnaCol[i3 + 2] = cRungPearl.b;
    dnaProg[dIdx] = t;
    dnaSize[dIdx] = 0.36;
    dIdx++;
  }
}

dnaGeo.setAttribute('position', new THREE.BufferAttribute(dnaPos, 3));
dnaGeo.setAttribute('aColor', new THREE.BufferAttribute(dnaCol, 3));
dnaGeo.setAttribute('aProg', new THREE.BufferAttribute(dnaProg, 1));
dnaGeo.setAttribute('aSize', new THREE.BufferAttribute(dnaSize, 1));

const dnaUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, 2) },
  uDnaDraw: { value: 0 },
  uBazinga: { value: 99.0 }
};

worldGroup.add(
  new THREE.Points(
    dnaGeo,
    new THREE.ShaderMaterial({
      uniforms: dnaUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aProg;
        attribute float aSize;

        uniform float uTime;
        uniform float uPR;
        uniform float uDnaDraw;
        uniform float uBazinga;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float drawn = smoothstep(aProg - 0.03, aProg + 0.02, uDnaDraw);
          float head = exp(-pow((uDnaDraw - aProg) * 18.0, 2.0)) * step(aProg, uDnaDraw + 0.04) * (1.0 - smoothstep(1.0, 1.14, uDnaDraw));
          float flow = fract(aProg - uTime * 0.14);
          float comet = exp(-pow((flow - 0.2) * 8.5, 2.0));
          float baz = exp(-pow((aProg - uBazinga * 0.95) * 14.0, 2.0)) * (1.0 - smoothstep(0.95, 1.35, uBazinga));

          vColor = aColor * (1.05 + comet * 0.85 + head * 2.8 + baz * 2.6);
          vAlpha = drawn * (0.60 + comet * 0.38 + head * 0.65 + baz * 0.6);

          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = (aSize * (0.94 + comet * 0.45 + head * 1.15 + baz * 0.9) * 48.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = drawn > 0.01 ? clamp(pt, 1.0, 18.0) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float m = exp(-d * d * 36.0) + pow(max(0.0, 1.0 - d * 2.0), 2.6) * 0.38;
          gl_FragColor = vec4(vColor * m, m * vAlpha);
        }
      `
    })
  )
);

// ==================== 8B. LAYER 4: RISING CHAMPAGNE & FROST MICRO-STARDUST AURA ====================
const AURA_COUNT = IS_MOBILE ? 2800 : 9000;
const auraGeo = new THREE.BufferGeometry();
const auraPos = new Float32Array(AURA_COUNT * 3);
const auraSeed = new Float32Array(AURA_COUNT * 3); // x=baseAngle, y=startH, z=speed
const auraCol = new Float32Array(AURA_COUNT * 3);

const cAuraGold = new THREE.Color('#ffe8a8');
const cAuraPearl = new THREE.Color('#fff9ec');
const cAuraIce = new THREE.Color('#b6ecff');
for (let i = 0; i < AURA_COUNT; i++) {
  const i3 = i * 3;
  auraSeed[i3] = Math.random() * Math.PI * 2;
  auraSeed[i3 + 1] = Math.random();
  auraSeed[i3 + 2] = 0.035 + Math.random() * 0.055;
  auraPos[i3] = 0; auraPos[i3 + 1] = 0; auraPos[i3 + 2] = 0;
  const r = Math.random();
  const c = r < 0.56 ? cAuraGold : (r < 0.85 ? cAuraPearl : cAuraIce);
  auraCol[i3] = c.r; auraCol[i3 + 1] = c.g; auraCol[i3 + 2] = c.b;
}
auraGeo.setAttribute('position', new THREE.BufferAttribute(auraPos, 3));
auraGeo.setAttribute('aSeed', new THREE.BufferAttribute(auraSeed, 3));
auraGeo.setAttribute('aColor', new THREE.BufferAttribute(auraCol, 3));

const auraUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, 2) },
  uReveal: { value: 0 }
};

worldGroup.add(
  new THREE.Points(
    auraGeo,
    new THREE.ShaderMaterial({
      uniforms: auraUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPR;
        uniform float uReveal;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float h = fract(aSeed.y + uTime * aSeed.z);
          float taper = pow(max(0.0, 1.0 - h), 1.12);
          float baseR = 7.4 * taper * (1.0 + 0.08 * exp(-h * 11.0));
          float r = baseR * (0.96 + 0.24 * fract(aSeed.x * 7.3)) + 0.28;
          float ang = aSeed.x + uTime * (0.14 + aSeed.z * 1.4) + h * 1.6;
          vec3 p = vec3(cos(ang) * r, -10.8 + h * 22.0, sin(ang) * r);
          float edgeFade = smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(0.84, 1.0, h));
          float tw = 0.45 + 0.55 * sin(uTime * (3.2 + fract(aSeed.x) * 4.0) + aSeed.x * 6.2831);
          vColor = aColor * (1.2 * tw);
          vAlpha = uReveal * edgeFade * (0.28 + 0.48 * tw);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = ((0.22 + fract(aSeed.y * 13.7) * 0.26) * 56.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = vAlpha > 0.01 ? clamp(pt, 1.0, 5.2) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = exp(-d * d * 40.0);
          gl_FragColor = vec4(vColor * m, m * vAlpha);
        }
      `
    })
  )
);

// ==================== 9. LAYER 4: 100% PURE-PARTICLE 3D FACETED GOLD STAR + SOFT STARDUST ELECTRONS ====================
const APEX_Y = TREE_BASE_Y + TREE_H + 1.15;
const atomCrownGroup = new THREE.Group();
atomCrownGroup.position.set(0, APEX_Y, 0);
atomCrownGroup.scale.setScalar(0.001);
worldGroup.add(atomCrownGroup);

// Build a true 3D 20-facet pyramidal 5-point Christmas Star entirely from ~1,900 shaded fine particles!
function create3DParticleStar(outerR = 1.26, innerR = 0.48, depth = 0.48, points = 5) {
  const ring = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    ring.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const frontPeak = new THREE.Vector3(0, 0, depth);
  const backPeak = new THREE.Vector3(0, 0, -depth);
  const keyDir = new THREE.Vector3(0.45, 0.72, 0.55).normalize();

  const pos = [];
  const col = [];
  const sz = [];
  const ph = [];

  const cShadow = new THREE.Color('#b5822b');
  const cMidGold = new THREE.Color('#f0c86e');
  const cBrightIvory = new THREE.Color('#fff6dc');
  const tmpC = new THREE.Color();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const norm = new THREE.Vector3();

  const addTriFace = (a, b, c, count) => {
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    norm.crossVectors(ab, ac).normalize();
    // Authentic 3D directional facet shading so every ridge & slope reads unmistakably 3D!
    const ndl = Math.max(0, norm.dot(keyDir)) * 0.75 + 0.25;
    if (ndl < 0.55) tmpC.lerpColors(cShadow, cMidGold, ndl / 0.55);
    else tmpC.lerpColors(cMidGold, cBrightIvory, (ndl - 0.55) / 0.45);

    for (let k = 0; k < count; k++) {
      let r1 = Math.random(), r2 = Math.random();
      if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      const px = a.x + r1 * ab.x + r2 * ac.x;
      const py = a.y + r1 * ab.y + r2 * ac.y;
      const pz = a.z + r1 * ab.z + r2 * ac.z;
      pos.push(px, py, pz);
      col.push(tmpC.r, tmpC.g, tmpC.b);
      sz.push(0.28 + Math.random() * 0.20);
      ph.push(Math.random() * 6.2831);
    }
  };

  const addRidge = (a, b, steps, brightCol, pointSize) => {
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      pos.push(
        THREE.MathUtils.lerp(a.x, b.x, f),
        THREE.MathUtils.lerp(a.y, b.y, f),
        THREE.MathUtils.lerp(a.z, b.z, f)
      );
      col.push(brightCol.r, brightCol.g, brightCol.b);
      sz.push(pointSize);
      ph.push(Math.random() * 6.2831);
    }
  };

  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % n];
    // 20 crisp 3D triangular facets
    addTriFace(frontPeak, p1, p2, 62);
    addTriFace(backPeak, p2, p1, 62);
    // Crisp gleaming golden ridge lines defining the 3D star silhouette & bevels!
    addRidge(p1, p2, 16, cBrightIvory, 0.34);
    addRidge(frontPeak, p1, 14, i % 2 === 0 ? cBrightIvory : cMidGold, 0.32);
    addRidge(backPeak, p1, 12, cMidGold, 0.28);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sz, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(ph, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPR: { value: Math.min(window.devicePixelRatio, 2) },
    uBoost: { value: 0 }
  };

  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPR;
        uniform float uBoost;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float tw = 0.86 + 0.14 * sin(uTime * 3.0 + aPhase * 6.2831);
          vColor = aColor * (tw + uBoost * 0.45);
          vAlpha = 0.92;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = (aSize * (1.0 + uBoost * 0.2) * 56.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = clamp(pt, 1.2, 6.2);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = 1.0 - smoothstep(0.14, 0.5, d);
          gl_FragColor = vec4(vColor, m * vAlpha);
        }
      `
    })
  );
  return { pts, uniforms };
}

const star3D = create3DParticleStar(1.26, 0.48, 0.48, 5);
const star3DMesh = star3D.pts;
atomCrownGroup.add(star3DMesh);

// Whisper-soft warm aura behind the particle star (zero glare!)
const nucleusFlare = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: softDotTex,
    color: 0xe6c478,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
nucleusFlare.scale.set(2.4, 2.4, 1);
atomCrownGroup.add(nucleusFlare);

// Pure stardust orbiting electrons with fading comet tails — NO hard abrupt solid wire lines!
function createAtomicOrbital(rx, ry, tiltX, tiltY, tiltZ, electronColorHex, trailScale = 1.0) {
  const grp = new THREE.Group();
  grp.rotation.set(tiltX, tiltY, tiltZ);

  const tailLen = 22;
  const tailGeo = new THREE.BufferGeometry();
  const tailPos = new Float32Array(tailLen * 3);
  const tailAlpha = new Float32Array(tailLen);
  for (let k = 0; k < tailLen; k++) tailAlpha[k] = Math.pow(1.0 - k / (tailLen - 1), 2.1);
  tailGeo.setAttribute('position', new THREE.BufferAttribute(tailPos, 3));
  tailGeo.setAttribute('aFade', new THREE.BufferAttribute(tailAlpha, 1));

  const uniforms = {
    uColor: { value: new THREE.Color(electronColorHex) },
    uPR: { value: Math.min(window.devicePixelRatio, 2) },
    uScale: { value: trailScale }
  };

  const tailPts = new THREE.Points(
    tailGeo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aFade;
        uniform float uPR;
        uniform float uScale;
        varying float vFade;
        void main() {
          vFade = aFade;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(((0.22 + aFade * 0.72) * 52.0 * uScale * uPR) / max(-mv.z, 1.0), 1.2, 13.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = exp(-d * d * 34.0);
          gl_FragColor = vec4(uColor * (1.35 * m), m * vFade * 0.85);
        }
      `
    })
  );
  grp.add(tailPts);

  return {
    group: grp,
    uniforms,
    rx,
    ry,
    tailGeo,
    tailLen,
    update(angle) {
      const arr = this.tailGeo.attributes.position.array;
      for (let k = 0; k < this.tailLen; k++) {
        const a = angle - k * 0.062;
        arr[k * 3] = Math.cos(a) * this.rx;
        arr[k * 3 + 1] = Math.sin(a) * this.ry;
        arr[k * 3 + 2] = 0;
      }
      this.tailGeo.attributes.position.needsUpdate = true;
    }
  };
}

// 3 Pure-Stardust Bohr Electron Comets orbiting the 3D Particle Star (no hard lines!)
const crownOrbitals = [
  createAtomicOrbital(1.88, 0.72, 0.25, 0.0, 0.0, 0xfff3d0, 0.92),
  createAtomicOrbital(1.88, 0.72, 0.25, 0.0, Math.PI / 3, 0x9ce3ff, 0.88),
  createAtomicOrbital(1.88, 0.72, 0.25, 0.0, (2 * Math.PI) / 3, 0xffd796, 0.88)
];
crownOrbitals.forEach((o) => atomCrownGroup.add(o.group));

const wideOrbitGroup = new THREE.Group();
wideOrbitGroup.position.set(0, 0.4, 0);
wideOrbitGroup.scale.setScalar(0.001);
worldGroup.add(wideOrbitGroup);

// 2 Whisper-Soft Cosmic Stardust Comets gliding gently around the tree (zero wire lines!)
const wideOrbitals = [
  createAtomicOrbital(11.4, 4.2, 1.15, 0.25, 0.42, 0xfff3cf, 0.85),
  createAtomicOrbital(11.4, 4.2, 1.15, -0.30, -0.45, 0xa8e8ff, 0.82)
];
wideOrbitals.forEach((o) => wideOrbitGroup.add(o.group));

// ==================== 10. TWIN ETHEREAL 3D PARTICLE STARLIGHT FISH (FOR MAGGIE · 🐟) ====================
function createStarlightFish(primaryHex, secondaryHex, scale = 1.0, phaseOffset = 0) {
  const count = 1350;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const bodyT = new Float32Array(count);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);

  const cHead = new THREE.Color(primaryHex);
  const cTail = new THREE.Color(secondaryHex);
  const cTmp = new THREE.Color();
  const fishLen = 3.4 * scale;

  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    let t, x, y, z, s = 0.44;

    if (roll < 0.54) {
      // Sleek fusiform koi body
      t = Math.pow(Math.random(), 0.92) * 0.64;
      const profile = Math.sin(Math.pow(t / 0.64, 0.72) * Math.PI);
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.pow(Math.random(), 0.35);
      x = Math.cos(ang) * profile * 0.22 * scale * rad;
      y = Math.sin(ang) * profile * 0.34 * scale * rad;
      z = (0.42 - t) * fishLen;
      s = 0.42 + (1.0 - t) * 0.34;
    } else if (roll < 0.87) {
      // Long silky gossamer forked veil tail
      t = 0.60 + Math.random() * 0.40;
      const tailFrac = (t - 0.60) / 0.40;
      const forkDir = Math.random() > 0.5 ? 1 : -1;
      const spreadY = (0.10 + Math.pow(tailFrac, 0.82) * 0.92) * scale;
      y = forkDir * spreadY * (0.42 + Math.random() * 0.58);
      x = (Math.random() - 0.5) * 0.06 * scale;
      z = (0.42 - t) * fishLen;
      s = 0.32 + (1.0 - tailFrac) * 0.24;
    } else if (roll < 0.96) {
      // Sweeping translucent pectoral fins
      t = 0.18 + Math.random() * 0.24;
      const finFrac = (t - 0.18) / 0.24;
      const side = Math.random() > 0.5 ? 1 : -1;
      x = side * (0.18 + finFrac * 0.62) * scale;
      y = (-0.10 - finFrac * 0.16 + (Math.random() - 0.5) * 0.06) * scale;
      z = (0.42 - t) * fishLen;
      s = 0.32;
    } else {
      // Flowing dorsal veil fin
      t = 0.22 + Math.random() * 0.38;
      const dFrac = (t - 0.22) / 0.38;
      x = (Math.random() - 0.5) * 0.04 * scale;
      y = (0.26 + Math.sin(dFrac * Math.PI) * 0.36) * scale;
      z = (0.42 - t) * fishLen;
      s = 0.32;
    }

    const i3 = i * 3;
    pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
    bodyT[i] = t;
    cTmp.lerpColors(cHead, cTail, Math.min(1, t * 1.1));
    col[i3] = cTmp.r; col[i3 + 1] = cTmp.g; col[i3 + 2] = cTmp.b;
    size[i] = s;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aBodyT', new THREE.BufferAttribute(bodyT, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPR: { value: Math.min(window.devicePixelRatio, 2) },
    uAlpha: { value: 0 },
    uPhase: { value: phaseOffset }
  };

  const mesh = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aBodyT;
        attribute vec3 aColor;
        attribute float aSize;

        uniform float uTime;
        uniform float uPR;
        uniform float uAlpha;
        uniform float uPhase;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float wave = sin(uTime * 4.6 - aBodyT * 5.8 + uPhase);
          p.x += wave * pow(aBodyT, 1.45) * 0.68;
          p.y += cos(uTime * 2.3 - aBodyT * 3.0 + uPhase) * pow(aBodyT, 1.8) * 0.14;

          float shimmer = 0.72 + 0.28 * sin(uTime * 3.6 + aBodyT * 12.0 + uPhase);
          vColor = aColor * (1.22 * shimmer);
          vAlpha = uAlpha * (0.42 + 0.58 * (1.0 - aBodyT * 0.48));

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = (aSize * 48.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = uAlpha > 0.01 ? clamp(pt, 1.0, 14.0) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = exp(-d * d * 36.0) + pow(max(0.0, 1.0 - d * 2.0), 2.6) * 0.40;
          gl_FragColor = vec4(vColor * m, m * vAlpha);
        }
      `
    })
  );

  // Silky stardust bubble wake behind each fish
  const wakeLen = 38;
  const wakeGeo = new THREE.BufferGeometry();
  const wakePositions = new Float32Array(wakeLen * 3);
  const wakeFade = new Float32Array(wakeLen);
  for (let k = 0; k < wakeLen; k++) wakeFade[k] = Math.pow(1.0 - k / (wakeLen - 1), 2.1);
  wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakePositions, 3));
  wakeGeo.setAttribute('aFade', new THREE.BufferAttribute(wakeFade, 1));
  const wakeUniforms = {
    uColor: { value: new THREE.Color(secondaryHex) },
    uPR: { value: Math.min(window.devicePixelRatio, 2) },
    uAlpha: { value: 0 }
  };
  const wakePoints = new THREE.Points(
    wakeGeo,
    new THREE.ShaderMaterial({
      uniforms: wakeUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aFade;
        uniform float uPR;
        uniform float uAlpha;
        varying float vFade;
        void main() {
          vFade = aFade * uAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = vFade > 0.01 ? clamp(((0.22 + aFade * 0.68) * 50.0 * uPR) / max(-mv.z, 1.0), 1.0, 13.0) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = exp(-d * d * 32.0);
          gl_FragColor = vec4(uColor * (1.2 * m), m * vFade * 0.72);
        }
      `
    })
  );

  const group = new THREE.Group();
  group.add(mesh);
  worldGroup.add(group);
  worldGroup.add(wakePoints);

  return {
    group,
    uniforms,
    wakeUniforms,
    wakeGeo,
    wakeLen,
    history: [],
    updateOrbit(pathFn, u, time, alpha) {
      uniforms.uTime.value = time;
      uniforms.uAlpha.value = alpha;
      wakeUniforms.uAlpha.value = alpha;

      const cur = pathFn(u);
      const next = pathFn(u + 0.015);
      group.position.copy(cur);
      group.lookAt(worldGroup.localToWorld(next.clone()));

      this.history.unshift(cur.clone());
      if (this.history.length > this.wakeLen) this.history.pop();
      const arr = this.wakeGeo.attributes.position.array;
      for (let k = 0; k < this.wakeLen; k++) {
        const pt = this.history[Math.min(k, this.history.length - 1)] || cur;
        arr[k * 3] = pt.x + Math.sin(time * 3 + k) * 0.05;
        arr[k * 3 + 1] = pt.y + Math.cos(time * 2.5 + k) * 0.05;
        arr[k * 3 + 2] = pt.z;
      }
      this.wakeGeo.attributes.position.needsUpdate = true;
    }
  };
}

const goldenFish = createStarlightFish('#fff6d6', '#e5b858', 1.04, 0.0);
const sapphireFish = createStarlightFish('#e8f8ff', '#8cd8ff', 0.92, Math.PI);

// ==================== 11. 14,000-PARTICLE 3D COLOR-PRESERVED PIXAR SHELDON COOPER ====================
const sheldonGroup = new THREE.Group();
sheldonGroup.position.set(layout.sheldonX, layout.sheldonY, layout.sheldonZ);
sheldonGroup.scale.setScalar(layout.sheldonScale);
scene.add(sheldonGroup);

const S_COUNT = SHELDON_PARTICLES.length;
const sheldonGeo = new THREE.BufferGeometry();
const sTargetPos = new Float32Array(S_COUNT * 3);
const sScatterPos = new Float32Array(S_COUNT * 3);
const sColor = new Float32Array(S_COUNT * 3);
const sRole = new Float32Array(S_COUNT); // 0=portrait, 1=lightning bolt, 2=knocking hand
const sPhase = new Float32Array(S_COUNT);

for (let i = 0; i < S_COUNT; i++) {
  const [x, y, z, r, g, b, role] = SHELDON_PARTICLES[i];
  const i3 = i * 3;
  sTargetPos[i3] = x;
  sTargetPos[i3 + 1] = y;
  sTargetPos[i3 + 2] = z;

  const ang = Math.random() * Math.PI * 2;
  const rad = 2.0 + Math.random() * 8.0;
  sScatterPos[i3] = -10.6 + Math.cos(ang) * rad;
  sScatterPos[i3 + 1] = (Math.random() - 0.5) * 14.0;
  sScatterPos[i3 + 2] = -3.4 + Math.sin(ang) * rad;

  sColor[i3] = r;
  sColor[i3 + 1] = g;
  sColor[i3 + 2] = b;
  sRole[i] = role;
  sPhase[i] = Math.random() * Math.PI * 2;
}

sheldonGeo.setAttribute('position', new THREE.BufferAttribute(sTargetPos, 3));
sheldonGeo.setAttribute('aScatter', new THREE.BufferAttribute(sScatterPos, 3));
sheldonGeo.setAttribute('aColor', new THREE.BufferAttribute(sColor, 3));
sheldonGeo.setAttribute('aRole', new THREE.BufferAttribute(sRole, 1));
sheldonGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));

const sheldonUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, 2) },
  uReveal: { value: 0 },
  uKnockPulse: { value: 0 },
  uBoltFlash: { value: 0 }
};

const sheldonPoints = new THREE.Points(
  sheldonGeo,
  new THREE.ShaderMaterial({
    uniforms: sheldonUniforms,
    transparent: true,
    depthWrite: false,
    // NormalBlending preserves rich warm skin, eyes, crimson Flash shirt & golden lightning bolt without white blow-out!
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute float aRole;
      attribute float aPhase;

      uniform float uTime;
      uniform float uPR;
      uniform float uReveal;
      uniform float uKnockPulse;
      uniform float uBoltFlash;

      varying vec3 vColor;
      varying float vAlpha;

      vec3 rotY(vec3 p, float a) {
        float s = sin(a), c = cos(a);
        return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
      }

      void main() {
        float rev = clamp(uReveal, 0.0, 1.0);
        float localRev = clamp((rev * 1.32 - fract(aPhase) * 0.32), 0.0, 1.0);
        float ease = localRev * localRev * (3.0 - 2.0 * localRev);

        vec3 p = mix(aScatter, position, ease);
        float flight = sin(ease * 3.14159265);
        p = rotY(p, flight * (1.7 + fract(aPhase) * 1.0));
        p.y += flight * sin(aPhase * 3.0) * 1.1;

        // Subtle organic stardust living breath
        p.x += sin(uTime * 1.15 + aPhase + p.y * 0.4) * 0.018 * ease;
        p.y += cos(uTime * 0.95 + aPhase) * 0.018 * ease;

        // Seamless organic forearm-to-knuckle knocking motion (ZERO wrist seam or hard cut!)
        float armX = 1.0 - smoothstep(-2.25, -1.10, position.x);
        float armY = smoothstep(-4.60, -0.25, position.y);
        float handW = armX * armY;
        float knockSwing = sin(clamp(uKnockPulse, 0.0, 1.0) * 3.14159265);
        p.z += knockSwing * (0.48 * handW + 0.06);
        p.y += knockSwing * (0.09 * handW + 0.025);
        p.x += knockSwing * (0.06 * handW);
        float handGlow = knockSwing * handW;

        // Golden stardust while flying -> warm true Pixar colors once crystallized!
        vec3 dustGold = mix(vec3(1.0, 0.88, 0.56), vec3(0.68, 0.90, 1.0), fract(aPhase * 2.7));
        vec3 col = mix(dustGold, aColor, smoothstep(0.25, 0.95, ease));

        // Flash Lightning Bolt (role == 1) gleams extra warmly
        if (aRole > 0.5 && aRole < 1.5) {
          col = mix(col, vec3(1.0, 0.95, 0.72), 0.35 + uBoltFlash * 0.65);
        }
        col = mix(col, vec3(1.0, 0.95, 0.82), handGlow * 0.28);

        float tw = 0.90 + 0.10 * sin(uTime * 2.4 + aPhase * 6.2831);
        vColor = col * tw;
        vAlpha = smoothstep(0.0, 0.22, localRev) * (0.86 + 0.14 * ease);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        // Crisp tight point size for crystal-clear facial features & silky stardust texture
        float pt = ((0.38 + flight * 0.22 + handGlow * 0.12) * 58.0 * uPR) / max(-mv.z, 1.0);
        gl_PointSize = rev > 0.004 ? clamp(pt, 1.6, 8.2) : 0.0;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        // Clean round luminous stardust bead
        float m = 1.0 - smoothstep(0.12, 0.5, d);
        gl_FragColor = vec4(vColor, m * vAlpha);
      }
    `
  })
);
sheldonGroup.add(sheldonPoints);

// ==================== 11B. 36,000-PARTICLE HD LIVE MORPH: MAGGIE'S REAL PHOTO -> SOLO 3D PIXAR FIGURINE ====================
const guardianGroup = new THREE.Group();
guardianGroup.position.set(layout.guardianX, layout.guardianY, layout.guardianZ);
guardianGroup.scale.setScalar(layout.guardianScale);
scene.add(guardianGroup);

const guardianGeo = new THREE.BufferGeometry();
const guardianUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, MAX_PR) },
  uReveal: { value: 0 },
  uMorph: { value: 0 },
  uPulse: { value: 0 },
  uTwirl: { value: 0 },
  uHover: { value: 0 },
  uLookX: { value: 0 }
};

const guardianPoints = new THREE.Points(
  guardianGeo,
  new THREE.ShaderMaterial({
    uniforms: guardianUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aPhotoPos;
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute vec3 aPhotoColor;
      attribute float aRole;
      attribute float aPhase;
      attribute float aHNorm;

      uniform float uTime;
      uniform float uPR;
      uniform float uReveal;
      uniform float uMorph;
      uniform float uPulse;
      uniform float uTwirl;
      uniform float uHover;
      uniform float uLookX;

      varying vec3 vColor;
      varying float vAlpha;

      vec3 rotY(vec3 p, float a) {
        float s = sin(a), c = cos(a);
        return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
      }

      void main() {
        float rev = clamp(uReveal, 0.0, 1.0);
        float localRev = clamp((rev * 1.32 - fract(aPhase) * 0.32), 0.0, 1.0);
        float revEase = localRev * localRev * (3.0 - 2.0 * localRev);

        // Sweeping bottom-to-top golden transformation wave: Real Photo (0.0) -> 3D Figurine (1.0)!
        float localMorph = clamp(uMorph * 1.48 - aHNorm * 0.48, 0.0, 1.0);
        float mEase = localMorph * localMorph * (3.0 - 2.0 * localMorph);
        float morphArc = sin(mEase * 3.14159265);

        // Spatially matched photo -> 3D figurine position with graceful 3D stardust helix lift during morph!
        vec3 morphedPos = mix(aPhotoPos, position, mEase);
        morphedPos = rotY(morphedPos, morphArc * (1.85 + fract(aPhase) * 0.65));
        morphedPos.z += morphArc * (0.95 + 0.55 * sin(aPhase * 4.0));
        morphedPos.y += morphArc * 0.32;

        // Interactive 3D gaze follow + joyful 360° celebratory jump-twirl when Maggie clicks on her 3D figurine!
        float twirlP = clamp(uTwirl, 0.0, 1.0);
        float twirlEase = twirlP * twirlP * (3.0 - 2.0 * twirlP);
        float jumpY = sin(twirlP * 3.14159265) * 1.15;
        float gazeYaw = (sin(uTime * 0.95) * 0.16 + uLookX * 0.34) * mEase;
        morphedPos = rotY(morphedPos, gazeYaw + twirlEase * 6.2831853);
        morphedPos.y += jumpY * mEase;

        // Entry/Exit stardust gather from tree
        vec3 p = mix(aScatter, morphedPos, revEase);
        float flight = sin(revEase * 3.14159265);
        p = rotY(p, flight * (1.6 + fract(aPhase) * 1.0));
        p.y += flight * sin(aPhase * 3.0) * 1.0;

        // Gentle living breath + warm sparkle pulse on click/hover
        float pulseWave = sin(clamp(uPulse, 0.0, 1.0) * 3.14159265);
        p.x += sin(uTime * 1.1 + aPhase + p.y * 0.35) * 0.010 * revEase;
        p.y += cos(uTime * 0.95 + aPhase) * 0.012 * revEase + pulseWave * 0.14 * revEase;
        p.z += pulseWave * 0.16 * revEase;

        // Color transition: Photo True Colors -> Golden Stardust Wave Flash -> 3D Figurine True Colors!
        vec3 dustGold = mix(vec3(1.0, 0.88, 0.58), vec3(1.0, 0.78, 0.84), fract(aPhase * 2.5));
        vec3 baseCol = mix(aPhotoColor, aColor, smoothstep(0.15, 0.85, mEase));
        baseCol = mix(baseCol, dustGold, morphArc * 0.72);
        vec3 col = mix(dustGold, baseCol, smoothstep(0.24, 0.94, revEase));

        // 3D Figurine's glowing golden Christmas star & star hairpin gleam brighter on hover & click!
        float starBoost = 0.0;
        if (aRole > 0.5 && mEase > 0.45) {
          float sparkle = 0.5 + 0.5 * sin(uTime * 5.2 + aPhase * 6.2831);
          col = mix(col, vec3(1.0, 0.98, 0.82), (0.45 + sparkle * 0.38 + uHover * 0.32 + pulseWave * 0.55) * mEase);
          starBoost = (0.35 + uHover * 0.28 + pulseWave * 0.50) * mEase;
        } else {
          col = mix(col, vec3(1.0, 0.94, 0.84), pulseWave * 0.14 + uHover * 0.06);
        }

        float tw = 0.95 + 0.05 * sin(uTime * 2.2 + aPhase * 6.2831);
        vColor = col * (0.76 * tw);
        // Bright stardust during entry, exit & Photo->3D morph wave; ultra-soft shimmer once HD mesh settles!
        float activeBurst = max(flight, morphArc);
        float settleFade = mix(0.05, 0.92, smoothstep(0.02, 0.34, activeBurst));
        if (aRole > 0.5 && mEase > 0.5) settleFade = max(settleFade, 0.38);
        vAlpha = smoothstep(0.0, 0.22, localRev) * settleFade * (0.90 + 0.08 * revEase);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float pt = ((0.55 + activeBurst * 0.35 + starBoost * 0.25) * 66.0 * uPR) / max(-mv.z, 1.0);
        gl_PointSize = (rev > 0.004 && vAlpha > 0.01) ? clamp(pt, 1.4, 7.2) : 0.0;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float m = 1.0 - smoothstep(0.14, 0.5, d);
        gl_FragColor = vec4(vColor, m * vAlpha);
      }
    `
  })
);
guardianGroup.add(guardianPoints);

// ==================== 11C. HD DUAL-LAYER MESHES (RAZOR-SHARP PHOTO -> 3D SCULPTED RELIEF MAGGIE!) ====================
const texLoader = new THREE.TextureLoader();
const maggiePhotoTex = texLoader.load('./maggie_photo_hd.jpg?v=20261211j');
maggiePhotoTex.colorSpace = THREE.SRGBColorSpace;
const maggie3DTex = texLoader.load('./maggie_3d_hd.png?v=20261211j');
maggie3DTex.colorSpace = THREE.SRGBColorSpace;
const maggieDepthTex = texLoader.load('./maggie_depth.png?v=20261211j');

// Layer 1: Razor-Sharp HD Real Photo Card with Champagne-Gold Rounded Frame & Rising Stardust Dissolve Wave!
const maggiePhotoMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(7.38, 8.4, 1, 1),
  new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: maggiePhotoTex },
      uReveal: guardianUniforms.uReveal,
      uMorph: guardianUniforms.uMorph,
      uTime: guardianUniforms.uTime
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uReveal;
      uniform float uMorph;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float rev = smoothstep(0.58, 0.98, uReveal);
        if (rev <= 0.002) discard;

        // Crisp rounded-rectangle card mask with delicate glowing champagne-gold border
        vec2 p = abs(vUv * 2.0 - 1.0);
        vec2 c = max(vec2(0.0), p - vec2(0.80, 0.84)) / vec2(0.20, 0.16);
        float cornerD = length(c);
        if (cornerD > 1.0) discard;
        float edgeMask = 1.0 - smoothstep(0.92, 1.0, cornerD);
        float borderLine = smoothstep(0.84, 0.94, cornerD) + smoothstep(0.972, 0.992, p.x) + smoothstep(0.976, 0.994, p.y);
        borderLine = clamp(borderLine, 0.0, 1.0);

        // Rising golden morph dissolve wave (uMorph 0 -> 1 dissolves photo upward into 36K golden stardust!)
        float waveY = uMorph * 1.38 - 0.16;
        float keepPhoto = smoothstep(waveY - 0.10, waveY + 0.08, vUv.y);
        float burnEdge = exp(-pow((vUv.y - waveY) * 14.0, 2.0)) * step(0.005, uMorph) * (1.0 - smoothstep(0.92, 1.0, uMorph));
        if (keepPhoto <= 0.002 && burnEdge <= 0.01) discard;

        vec3 texCol = texture2D(uMap, vUv).rgb * 0.62;
        vec3 goldFrame = vec3(0.76, 0.62, 0.38) * (0.92 + 0.08 * sin(uTime * 2.5 + vUv.x * 6.0));
        vec3 col = mix(texCol, goldFrame, borderLine * 0.78);
        col += vec3(0.95, 0.78, 0.46) * burnEdge * 1.15;

        float alpha = rev * edgeMask * clamp(keepPhoto + burnEdge * 0.85, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `
  })
);
guardianGroup.add(maggiePhotoMesh);

// Layer 2: Razor-Sharp HD Solo 3D Sculpted Relief Miniature Maggie (true depth-displaced 3D mesh!)
const maggie3DMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(4.0, 10.6, 80, 128),
  new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: maggie3DTex },
      uDepthMap: { value: maggieDepthTex },
      uReveal: guardianUniforms.uReveal,
      uMorph: guardianUniforms.uMorph,
      uTime: guardianUniforms.uTime,
      uPulse: guardianUniforms.uPulse,
      uTwirl: guardianUniforms.uTwirl,
      uHover: guardianUniforms.uHover,
      uLookX: guardianUniforms.uLookX
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform sampler2D uDepthMap;
      uniform float uTime;
      uniform float uMorph;
      uniform float uPulse;
      uniform float uTwirl;
      uniform float uLookX;
      varying vec2 vUv;
      varying float vDepth;

      vec3 rotY(vec3 p, float a) {
        float s = sin(a), c = cos(a);
        return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
      }

      void main() {
        vUv = uv;
        float depth = texture2D(uDepthMap, uv).r;
        vDepth = depth;
        vec3 p = position;
        // True sculptural 3D relief displacement (head, cheeks, hair waves, sweater & star bulge in 3D!)
        p.z += (depth - 0.35) * 1.45;

        // Interactive 3D gaze follow + joyful 360° celebratory jump-twirl!
        float mFull = smoothstep(0.35, 1.0, uMorph);
        float twirlP = clamp(uTwirl, 0.0, 1.0);
        float twirlEase = twirlP * twirlP * (3.0 - 2.0 * twirlP);
        float jumpY = sin(twirlP * 3.14159265) * 1.15;
        float gazeYaw = (sin(uTime * 0.95) * 0.16 + uLookX * 0.34) * mFull;
        p = rotY(p, gazeYaw + twirlEase * 6.2831853);
        p.y += jumpY * mFull + sin(uTime * 1.4) * 0.08;

        float pulseWave = sin(clamp(uPulse, 0.0, 1.0) * 3.14159265);
        p.y += pulseWave * 0.14;
        p.z += pulseWave * 0.16;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uReveal;
      uniform float uMorph;
      uniform float uTime;
      uniform float uPulse;
      uniform float uHover;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        float rev = smoothstep(0.55, 0.96, uReveal);
        if (rev <= 0.002 || uMorph <= 0.01) discard;

        vec4 tex = texture2D(uMap, vUv);
        if (tex.a <= 0.03) discard;

        // Materialize cleanly upward right behind the rising golden morph stardust wave!
        float waveY = uMorph * 1.38 - 0.24;
        float showFig = 1.0 - smoothstep(waveY - 0.08, waveY + 0.10, vUv.y);
        float rimGlow = exp(-pow((vUv.y - waveY) * 14.0, 2.0)) * (1.0 - smoothstep(0.92, 1.0, uMorph));
        if (showFig <= 0.002) discard;

        float pulseWave = sin(clamp(uPulse, 0.0, 1.0) * 3.14159265);
        // Balanced warm studio exposure below Bloom glare threshold (zero over-bright washout!)
        vec3 col = tex.rgb * (0.62 + uHover * 0.05 + pulseWave * 0.09);
        col += vec3(0.95, 0.80, 0.50) * (rimGlow * 1.05 + (1.0 - vDepth) * 0.05 * (uHover + pulseWave));

        gl_FragColor = vec4(col, tex.a * rev * showFig);
      }
    `
  })
);
guardianGroup.add(maggie3DMesh);

// Async binary loader for 36,000 HD paired Photo -> 3D Figurine particles (562KB, instant decode!)
(async function loadMaggieMorphBinary() {
  try {
    const res = await fetch('./maggie_morph.bin?v=20261211i');
    if (!res.ok) return;
    const ab = await res.arrayBuffer();
    const dv = new DataView(ab);
    const total = Math.floor(ab.byteLength / 16);
    const step = IS_MOBILE ? 2 : 1; // 36,000 HD on desktop, 18,000 crisp on mobile
    const count = Math.ceil(total / step);

    const gFigPos = new Float32Array(count * 3);
    const gPhotoPos = new Float32Array(count * 3);
    const gScatterPos = new Float32Array(count * 3);
    const gFigCol = new Float32Array(count * 3);
    const gPhotoCol = new Float32Array(count * 3);
    const gRole = new Float32Array(count);
    const gPhase = new Float32Array(count);
    const gHNorm = new Float32Array(count);

    let out = 0;
    for (let i = 0; i < total; i += step) {
      const off = i * 16;
      const px = dv.getInt16(off, true) / 1000;
      const py = dv.getInt16(off + 2, true) / 1000;
      const fx = dv.getInt16(off + 4, true) / 1000;
      const fy = dv.getInt16(off + 6, true) / 1000;
      const fz = dv.getInt16(off + 8, true) / 1000;
      const pr = dv.getUint8(off + 10) / 255;
      const pg = dv.getUint8(off + 11) / 255;
      const pb = dv.getUint8(off + 12) / 255;
      const fr = dv.getUint8(off + 13) / 255;
      const fg = dv.getUint8(off + 14) / 255;
      const fbRaw = dv.getUint8(off + 15);
      const role = fbRaw & 1;
      const fb = (fbRaw & 0xFE) / 255;

      const i3 = out * 3;
      gFigPos[i3] = fx; gFigPos[i3 + 1] = fy; gFigPos[i3 + 2] = fz;
      gPhotoPos[i3] = px; gPhotoPos[i3 + 1] = py; gPhotoPos[i3 + 2] = 0.0;

      const ang = Math.random() * Math.PI * 2;
      const rad = 2.0 + Math.random() * 8.5;
      gScatterPos[i3] = -10.6 + Math.cos(ang) * rad;
      gScatterPos[i3 + 1] = (Math.random() - 0.5) * 14.0;
      gScatterPos[i3 + 2] = -3.5 + Math.sin(ang) * rad;

      gFigCol[i3] = fr; gFigCol[i3 + 1] = fg; gFigCol[i3 + 2] = fb;
      gPhotoCol[i3] = pr; gPhotoCol[i3 + 1] = pg; gPhotoCol[i3 + 2] = pb;
      gRole[out] = role;
      gPhase[out] = Math.random() * Math.PI * 2;
      gHNorm[out] = THREE.MathUtils.clamp((py + 4.4) / 8.8, 0, 1);
      out++;
    }

    guardianGeo.setAttribute('position', new THREE.BufferAttribute(gFigPos, 3));
    guardianGeo.setAttribute('aPhotoPos', new THREE.BufferAttribute(gPhotoPos, 3));
    guardianGeo.setAttribute('aScatter', new THREE.BufferAttribute(gScatterPos, 3));
    guardianGeo.setAttribute('aColor', new THREE.BufferAttribute(gFigCol, 3));
    guardianGeo.setAttribute('aPhotoColor', new THREE.BufferAttribute(gPhotoCol, 3));
    guardianGeo.setAttribute('aRole', new THREE.BufferAttribute(gRole, 1));
    guardianGeo.setAttribute('aPhase', new THREE.BufferAttribute(gPhase, 1));
    guardianGeo.setAttribute('aHNorm', new THREE.BufferAttribute(gHNorm, 1));
    guardianGeo.computeBoundingSphere();
  } catch (_) {}
})();

// Two whisper-soft orbiting protective starlight motes circling gently around Maggie & her Guardian!
const guardianOrbitals = [
  createAtomicOrbital(4.55, 1.45, 0.45, 0.2, 0.22, 0xffe4a8, 0.72),
  createAtomicOrbital(4.35, 1.35, -0.38, -0.25, -0.30, 0xffd0dc, 0.68)
];
guardianOrbitals.forEach((o) => {
  o.group.scale.setScalar(0.001);
  guardianGroup.add(o.group);
});

// 3D Protective Golden Starlight Dome burst when Maggie clicks/interacts with her Guardian!
const guardianShields = [];
function spawnGuardianShield(origin, maxRadius = 5.4, count = 240) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const dirs = new Float32Array(count * 3);

  const cGold = new THREE.Color('#ffe6a6');
  const cBlush = new THREE.Color('#ffccd8');
  const cPearl = new THREE.Color('#fffaf0');
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const u = Math.random();
    const v = Math.random();
    const th = u * Math.PI * 2;
    const ph = Math.acos(2 * v - 1);
    // Elongated graceful vertical oval protective dome around the couple
    dirs[i3]     = Math.sin(ph) * Math.cos(th) * 0.88;
    dirs[i3 + 1] = Math.cos(ph) * 1.15;
    dirs[i3 + 2] = Math.sin(ph) * Math.sin(th) * 0.72;
    pos[i3] = origin.x; pos[i3 + 1] = origin.y; pos[i3 + 2] = origin.z;

    const r = Math.random();
    tmp.copy(r < 0.52 ? cGold : (r < 0.82 ? cBlush : cPearl));
    col[i3] = tmp.r; col[i3 + 1] = tmp.g; col[i3 + 2] = tmp.b;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.19,
    map: softDotTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  guardianShields.push({ pts, geo, mat, origin: origin.clone(), dirs, maxRadius, age: 0, life: 1.45 });
}

// ==================== 12. OPENING SINGULARITY, PURE PARTICLE KNOCK RINGS & STARDUST BASE ====================
const singularityStar = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: starFlareTex,
    color: 0xfff3d4,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
scene.add(singularityStar);

// Pure 3D Particle Expanding Knock Shockwave Rings (ZERO solid geometry rings!)
const knockParticleRings = [];
function spawnKnockRipple(origin = new THREE.Vector3(0, TREE_BASE_Y - 0.25, 0), maxRadius = 15.5, count = 420, verticalPlane = false) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const angles = new Float32Array(count);
  const radiiJitter = new Float32Array(count);
  const liftVel = new Float32Array(count);

  const cA = new THREE.Color('#ffe59e');
  const cB = new THREE.Color('#9be4ff');
  const cW = new THREE.Color('#fff9eb');

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
    angles[i] = a;
    radiiJitter[i] = 0.86 + Math.random() * 0.30;
    liftVel[i] = (Math.random() - 0.15) * (verticalPlane ? 0.6 : 1.35);

    const roll = Math.random();
    const c = roll < 0.58 ? cA : (roll < 0.84 ? cW : cB);
    const i3 = i * 3;
    col[i3] = c.r; col[i3 + 1] = c.g; col[i3 + 2] = c.b;
    pos[i3] = origin.x; pos[i3 + 1] = origin.y; pos[i3 + 2] = origin.z;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const mat = new THREE.PointsMaterial({
    size: verticalPlane ? 0.28 : 0.36,
    map: starFlareTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  knockParticleRings.push({
    pts, geo, mat, origin: origin.clone(), maxRadius, verticalPlane,
    angles, radiiJitter, liftVel, age: 0, life: verticalPlane ? 0.72 : 1.55
  });
}

const BASE_DUST = IS_MOBILE ? 2400 : 6000;
const baseDustGeo = new THREE.BufferGeometry();
const baseDustPos = new Float32Array(BASE_DUST * 3);
for (let i = 0; i < BASE_DUST; i++) {
  const t = i / BASE_DUST;
  const r = 0.9 + Math.pow(t, 0.76) * 12.2;
  const a = t * Math.PI * 20.0 + (Math.random() - 0.5) * 0.95;
  baseDustPos[i * 3] = Math.cos(a) * r;
  baseDustPos[i * 3 + 1] = TREE_BASE_Y - 0.5 + (Math.random() - 0.5) * 0.16;
  baseDustPos[i * 3 + 2] = Math.sin(a) * r;
}
baseDustGeo.setAttribute('position', new THREE.BufferAttribute(baseDustPos, 3));
const baseDustMat = new THREE.PointsMaterial({
  size: 0.18,
  map: softDotTex,
  color: 0xe8c478,
  transparent: true,
  opacity: 0,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const baseDust = new THREE.Points(baseDustGeo, baseDustMat);
worldGroup.add(baseDust);

// ==================== 12B. 12 HIGH-DENSITY SHADED 3D PARTICLE LUXURY GIFT BOXES (~14,000 FINE PARTICLES) ====================
// Harmonious emerald/ruby/champagne/ivory couture palette, per-face 3D shading, overhanging lids & sculptural lemniscate gold bows!
const giftBoxSpecs = [
  // Front-right cluster — each gift color also acts as a clickable interactive trigger!
  // Crimson (#9e1c34) -> KNOCK x3 | Emerald (#0f5c41) -> BAZINGA! | Champagne/Gold -> Sparkling Shooting Star & Replay
  { x:  4.2, z:  4.8, w: 2.15, h: 1.45, d: 1.85, rotY:  0.34, col: '#9e1c34', rib: '#ffe399', action: 'knock' },
  { x:  2.2, z:  5.8, w: 1.55, h: 1.15, d: 1.55, rotY: -0.25, col: '#e8d2a6', rib: '#c43248', action: 'bazinga' },
  { x:  4.9, z:  2.7, w: 1.45, h: 1.85, d: 1.45, rotY:  0.68, col: '#0f5c41', rib: '#ffe399', action: 'bazinga' },
  // Front-center & front-left cluster (framing Hello Kitty!)
  { x: -1.6, z:  5.9, w: 1.90, h: 1.35, d: 1.70, rotY:  0.22, col: '#0f5c41', rib: '#ffe399', action: 'bazinga' },
  { x: -0.1, z:  6.6, w: 1.15, h: 0.90, d: 1.15, rotY: -0.45, col: '#9e1c34', rib: '#ffe399', action: 'knock' },
  { x: -6.4, z:  2.8, w: 2.00, h: 1.50, d: 1.75, rotY: -0.48, col: '#9e1c34', rib: '#ffe399', action: 'knock' },
  { x: -5.4, z:  0.6, w: 1.40, h: 1.75, d: 1.40, rotY:  0.38, col: '#d9b56c', rib: '#fff6de', action: 'knock' },
  // Side & rear clusters
  { x:  6.4, z: -0.6, w: 2.05, h: 1.40, d: 1.80, rotY:  0.52, col: '#e8d2a6', rib: '#b88934', action: 'bazinga' },
  { x:  4.8, z: -4.4, w: 1.85, h: 1.65, d: 1.75, rotY: -0.36, col: '#9e1c34', rib: '#ffe399', action: 'knock' },
  { x:  1.1, z: -6.0, w: 2.20, h: 1.35, d: 1.80, rotY:  0.14, col: '#0f5c41', rib: '#ffe399', action: 'bazinga' },
  { x: -2.6, z: -5.7, w: 1.75, h: 1.55, d: 1.70, rotY: -0.28, col: '#e8d2a6', rib: '#9e1c34', action: 'knock' },
  { x: -5.6, z: -3.2, w: 1.95, h: 1.40, d: 1.75, rotY:  0.58, col: '#0f5c41', rib: '#ffe399', action: 'bazinga' }
];

// Invisible clickable hitboxes so clicking any Gift Box or Hello Kitty triggers the magic directly!
const interactiveHitboxes = [];
const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
giftBoxSpecs.forEach((spec) => {
  const hb = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 1.12, spec.h * 1.25, spec.d * 1.12), hitboxMat);
  hb.position.set(spec.x, TREE_BASE_Y - 0.54 + spec.h * 0.55, spec.z);
  hb.rotation.y = spec.rotY;
  hb.userData = { action: spec.action };
  worldGroup.add(hb);
  interactiveHitboxes.push(hb);
});

const giftPosList = [];
const giftScatterList = [];
const giftColList = [];
const giftSizeList = [];
const giftPhaseList = [];

giftBoxSpecs.forEach((spec, bIdx) => {
  const baseC = new THREE.Color(spec.col);
  const ribC = new THREE.Color(spec.rib);
  const ribBright = ribC.clone().lerp(new THREE.Color('#ffffff'), 0.35);
  const cosR = Math.cos(spec.rotY);
  const sinR = Math.sin(spec.rotY);
  const baseY = TREE_BASE_Y - 0.54;

  const pushPt = (lx, ly, lz, color, shade, size) => {
    const wx = spec.x + lx * cosR - lz * sinR;
    const wy = baseY + ly;
    const wz = spec.z + lx * sinR + lz * cosR;
    giftPosList.push(wx, wy, wz);
    const ang = Math.random() * Math.PI * 2;
    const rad = 2.5 + Math.random() * 10.5;
    giftScatterList.push(Math.cos(ang) * rad, baseY + Math.random() * 5.5, Math.sin(ang) * rad);
    giftColList.push(
      Math.min(1, color.r * shade),
      Math.min(1, color.g * shade),
      Math.min(1, color.b * shade)
    );
    giftSizeList.push(size);
    giftPhaseList.push(bIdx * 0.52 + Math.random() * 6.28);
  };

  const hw = spec.w / 2;
  const hd = spec.d / 2;
  const hh = spec.h;
  const lidY = hh * 0.78;
  const lidOver = 1.045; // Authentic overhanging box lid!
  const ribHalf = Math.min(spec.w, spec.d) * 0.085;
  const step = 0.145;    // Crisp uniform micro-grid spacing — zero patchy holes!

  const sampleQuad = (wSpan, hSpan, isTop, faceShade, mapFn) => {
    const nx = Math.max(4, Math.round(wSpan / step));
    const ny = Math.max(4, Math.round(hSpan / step));
    for (let ix = 0; ix <= nx; ix++) {
      for (let iy = 0; iy <= ny; iy++) {
        const u = (ix / nx) * 2 - 1;
        const v = (iy / ny);
        const jx = (Math.random() - 0.5) * 0.025;
        const jy = (Math.random() - 0.5) * 0.025;
        const [lx, ly, lz, onRibbon, isEdge] = mapFn(u, v, jx, jy);
        let col = onRibbon ? ribC : baseC;
        let sh = faceShade;
        // Subtle shadow crease right under the overhanging lid
        if (!isTop && Math.abs(ly - lidY) < 0.075 && !onRibbon) sh *= 0.52;
        if (isEdge && !onRibbon) {
          col = baseC.clone().lerp(ribC, 0.35);
          sh *= 1.15;
        }
        if (onRibbon) sh = Math.min(1.25, sh * 1.18);
        pushPt(lx, ly, lz, col, sh, onRibbon ? 0.36 : (isEdge ? 0.33 : 0.31));
      }
    }
  };

  // Front (+Z) & Back (-Z) faces
  [1, -1].forEach((dirZ) => {
    const shade = dirZ > 0 ? 0.96 : 0.62;
    sampleQuad(spec.w, hh, false, shade, (u, v, jx, jy) => {
      const ly = v * hh + jy;
      const expand = ly >= lidY ? lidOver : 1.0;
      const lx = u * hw * expand + jx;
      const lz = dirZ * hd * expand;
      const onRib = Math.abs(lx) <= ribHalf;
      const isEdge = Math.abs(u) > 0.95 || v > 0.95 || v < 0.04;
      return [lx, ly, lz + (onRib ? dirZ * 0.025 : 0), onRib, isEdge];
    });
  });

  // Right (+X) & Left (-X) faces
  [1, -1].forEach((dirX) => {
    const shade = dirX > 0 ? 0.84 : 0.56;
    sampleQuad(spec.d, hh, false, shade, (u, v, jx, jy) => {
      const ly = v * hh + jy;
      const expand = ly >= lidY ? lidOver : 1.0;
      const lz = u * hd * expand + jx;
      const lx = dirX * hw * expand;
      const onRib = Math.abs(lz) <= ribHalf;
      const isEdge = Math.abs(u) > 0.95 || v > 0.95 || v < 0.04;
      return [lx + (onRib ? dirX * 0.025 : 0), ly, lz, onRib, isEdge];
    });
  });

  // Top Lid Face (warmly lit by the glowing Christmas tree above!)
  sampleQuad(spec.w * lidOver, spec.d * lidOver, true, 1.12, (u, v, jx, jy) => {
    const lx = u * hw * lidOver + jx;
    const lz = (v * 2 - 1) * hd * lidOver + jy;
    const onRib = Math.abs(lx) <= ribHalf || Math.abs(lz) <= ribHalf;
    const isEdge = Math.abs(u) > 0.95 || v > 0.95 || v < 0.05;
    return [lx, hh + (onRib ? 0.028 : 0), lz, onRib, isEdge];
  });

  // Sculptural 3D Golden Ribbon Bow (true double figure-8 lemniscate loops + graceful curled tails!)
  const bowScale = Math.min(spec.w, spec.d) * 0.30;
  for (let loopIdx = 0; loopIdx < 2; loopIdx++) {
    const yaw = loopIdx === 0 ? 0.45 : -0.45 + Math.PI / 2;
    const cY = Math.cos(yaw), sY = Math.sin(yaw);
    for (let k = 0; k < 44; k++) {
      const th = (k / 44) * Math.PI * 2;
      // Lemniscate figure-8 bow curve arching gracefully upward
      const rFlat = Math.sin(th) * bowScale;
      const rSide = Math.sin(th * 2.0) * bowScale * 0.24;
      const archY = Math.pow(Math.abs(Math.sin(th)), 0.7) * bowScale * 0.52;
      const lx = rFlat * cY - rSide * sY;
      const lz = rFlat * sY + rSide * cY;
      const ly = hh + 0.04 + archY;
      pushPt(lx, ly, lz, ribBright, 1.18, 0.36);
    }
  }
  // Center bow knot jewel
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    pushPt(Math.cos(a) * 0.08, hh + 0.12, Math.sin(a) * 0.08, ribBright, 1.25, 0.38);
  }
});

const giftGeo = new THREE.BufferGeometry();
giftGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(giftPosList), 3));
giftGeo.setAttribute('aScatter', new THREE.BufferAttribute(new Float32Array(giftScatterList), 3));
giftGeo.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(giftColList), 3));
giftGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(giftSizeList), 1));
giftGeo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(giftPhaseList), 1));

const giftUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, 2) },
  uReveal: { value: 0 }
};

worldGroup.add(
  new THREE.Points(
    giftGeo,
    new THREE.ShaderMaterial({
      uniforms: giftUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aScatter;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uPR;
        uniform float uReveal;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float rev = clamp((uReveal * 1.4 - fract(aPhase) * 0.4), 0.0, 1.0);
          float ease = rev * rev * (3.0 - 2.0 * rev);
          vec3 p = mix(aScatter, position, ease);
          p.y += sin(ease * 3.14159) * 1.2;

          float tw = 0.90 + 0.10 * sin(uTime * 2.2 + aPhase * 4.0);
          vColor = mix(vec3(1.0, 0.90, 0.62), aColor, smoothstep(0.2, 0.92, ease)) * tw;
          vAlpha = smoothstep(0.0, 0.22, rev) * (0.86 + 0.14 * tw);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float pt = (aSize * 54.0 * uPR) / max(-mv.z, 1.0);
          gl_PointSize = rev > 0.005 ? clamp(pt, 1.2, 5.8) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float m = 1.0 - smoothstep(0.14, 0.5, d);
          gl_FragColor = vec4(vColor, m * vAlpha);
        }
      `
    })
  )
);

// ==================== 12C. 8,264-PARTICLE FESTIVE HELLO KITTY (DELICATE PETITE SCALE UNDER TREE) ====================
const kittyGroup = new THREE.Group();
// Petite adorable keepsake scale nestled warmly among the front-left gift boxes!
kittyGroup.position.set(-4.3, TREE_BASE_Y - 0.54, 5.2);
kittyGroup.scale.setScalar(0.62);
worldGroup.add(kittyGroup);

const K_COUNT = HELLO_KITTY_PARTICLES.length;
const kittyGeo = new THREE.BufferGeometry();
const kTargetPos = new Float32Array(K_COUNT * 3);
const kScatterPos = new Float32Array(K_COUNT * 3);
const kColor = new Float32Array(K_COUNT * 3);
const kPhase = new Float32Array(K_COUNT);

for (let i = 0; i < K_COUNT; i++) {
  const [x, y, z, r, g, b] = HELLO_KITTY_PARTICLES[i];
  const i3 = i * 3;
  kTargetPos[i3] = x;
  kTargetPos[i3 + 1] = y;
  kTargetPos[i3 + 2] = z;

  const ang = Math.random() * Math.PI * 2;
  const rad = 1.5 + Math.random() * 6.5;
  kScatterPos[i3] = Math.cos(ang) * rad;
  kScatterPos[i3 + 1] = Math.random() * 8.0;
  kScatterPos[i3 + 2] = Math.sin(ang) * rad;

  kColor[i3] = r;
  kColor[i3 + 1] = g;
  kColor[i3 + 2] = b;
  kPhase[i] = Math.random() * Math.PI * 2;
}

kittyGeo.setAttribute('position', new THREE.BufferAttribute(kTargetPos, 3));
kittyGeo.setAttribute('aScatter', new THREE.BufferAttribute(kScatterPos, 3));
kittyGeo.setAttribute('aColor', new THREE.BufferAttribute(kColor, 3));
kittyGeo.setAttribute('aPhase', new THREE.BufferAttribute(kPhase, 1));

const kittyUniforms = {
  uTime: { value: 0 },
  uPR: { value: Math.min(window.devicePixelRatio, 2) },
  uReveal: { value: 0 }
};

const kittyPoints = new THREE.Points(
  kittyGeo,
  new THREE.ShaderMaterial({
    uniforms: kittyUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aScatter;
      attribute vec3 aColor;
      attribute float aPhase;

      uniform float uTime;
      uniform float uPR;
      uniform float uReveal;

      varying vec3 vColor;
      varying float vAlpha;

      vec3 rotY(vec3 p, float a) {
        float s = sin(a), c = cos(a);
        return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c);
      }

      void main() {
        float rev = clamp((uReveal * 1.35 - fract(aPhase) * 0.35), 0.0, 1.0);
        float ease = rev * rev * (3.0 - 2.0 * rev);

        vec3 p = mix(aScatter, position, ease);
        float flight = sin(ease * 3.14159265);
        p = rotY(p, flight * 1.6);
        p.y += flight * 1.2;

        // Adorable gentle plush breathing
        p.y += sin(uTime * 1.8 + aPhase * 0.5) * 0.025 * ease;

        vec3 goldDust = vec3(1.0, 0.90, 0.64);
        vec3 col = mix(goldDust, aColor, smoothstep(0.22, 0.92, ease));
        float tw = 0.92 + 0.08 * sin(uTime * 2.2 + aPhase * 6.2831);

        vColor = col * tw;
        vAlpha = smoothstep(0.0, 0.22, rev) * (0.88 + 0.12 * ease);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float pt = ((0.27 + flight * 0.16) * 48.0 * uPR) / max(-mv.z, 1.0);
        gl_PointSize = rev > 0.005 ? clamp(pt, 1.1, 5.2) : 0.0;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float m = 1.0 - smoothstep(0.12, 0.5, d);
        gl_FragColor = vec4(vColor, m * vAlpha);
      }
    `
  })
);
kittyGroup.add(kittyPoints);

// Click Hello Kitty herself to toggle the "Soft Kitty" music box with a sparkle ripple!
const kittyHitbox = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 12), hitboxMat);
kittyHitbox.position.set(0, 2.7, 0);
kittyHitbox.userData = { action: 'kitty' };
kittyGroup.add(kittyHitbox);
interactiveHitboxes.push(kittyHitbox);

// Click directly on 3D Maggie & Her Guardian to trigger protective golden dome, palm sparks & heartfelt whispers!
const guardianHitbox = new THREE.Mesh(new THREE.BoxGeometry(7.2, 10.6, 3.6), hitboxMat);
guardianHitbox.position.set(0, 0, 0);
guardianHitbox.userData = { action: 'guardian' };
guardianGroup.add(guardianHitbox);
interactiveHitboxes.push(guardianHitbox);

// ==================== 12. INTERACTION: SHELDON TRIPLE-KNOCK + VOICE & BAZINGA ====================
const introCurtain = document.getElementById('intro-curtain');
const btnBegin = document.getElementById('btn-begin');
const prologueCaption = document.getElementById('prologue-caption');
const heroHeader = document.getElementById('hero-header');
const miniDock = document.getElementById('mini-dock');
const eventToast = document.getElementById('event-toast');
const guardianToast = document.getElementById('guardian-toast');
const btnGuardian = document.getElementById('btn-guardian');
const btnMusic = document.getElementById('btn-music');
const musicLabel = document.getElementById('music-label');
const deviceHint = document.getElementById('device-hint');

if (deviceHint) {
  if (IS_WECHAT) {
    deviceHint.textContent = 'Tip: Tap ⋯ → Open in Browser with sound on for full 3D audio';
    deviceHint.classList.add('wechat-tip');
  } else if (IS_MOBILE) {
    deviceHint.textContent = 'Sound on recommended · Even grander fullscreen on desktop';
  }
}

function summonSheldonForKnock(seconds = 6.2) {
  state.sheldonTarget = 1.0;
  state.sheldonAutoHideAt = performance.now() + seconds * 1000;
}

let toastTimer = null;
function showEventToast(text, duration = 1200) {
  eventToast.textContent = text;
  eventToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => eventToast.classList.remove('show'), duration);
}

const GUARDIAN_WHISPERS = [
  '“In every dimension, still the cutest. ✦”',
  '“My favorite star in the entire multiverse. ✦”',
  '“Tap me to replay the 2D → 3D magic! ✦”',
  '“Merry Christmas, dearest Maggie. ✦”'
];

let guardianToastTimer = null;
let morphTimeouts = [];
function showGuardianToast(text, duration = 2600) {
  if (!guardianToast) return;
  guardianToast.textContent = text;
  guardianToast.classList.add('show');
  clearTimeout(guardianToastTimer);
  guardianToastTimer = setTimeout(() => guardianToast.classList.remove('show'), duration);
}

// Run the full magical Real Photo -> Golden Stardust Wave -> 3D Miniature Maggie transformation!
function playMaggiePhotoTo3DMorph() {
  morphTimeouts.forEach(clearTimeout);
  morphTimeouts = [];
  state.guardianMorph = 0.0;
  state.guardianMorphTarget = 0.0;
  guardianUniforms.uMorph.value = 0.0;
  showGuardianToast('“From a favorite moment…”', 2400);

  // Hold Maggie's real photo cleanly so she sees herself, then sweep into 3D miniature!
  morphTimeouts.push(setTimeout(() => {
    if (state.guardianTarget < 0.5) return;
    state.guardianMorphTarget = 1.0;
    state.guardianPulse = 0.85;
    musicBox.playBazingaChime();
    const centerWorld = new THREE.Vector3(0, 0.2, 0.2).applyMatrix4(guardianGroup.matrixWorld);
    spawnGuardianShield(centerWorld, layout.isPortrait ? 4.2 : 5.2, 220);
  }, 2400));

  // Celebratory star flare right as the 3D figurine finishes crystallizing!
  morphTimeouts.push(setTimeout(() => {
    if (state.guardianTarget < 0.5) return;
    state.guardianPulse = 1.0;
    state.fishBoost = 0.7;
    const starWorld = new THREE.Vector3(-0.35, 1.05, 1.35).applyMatrix4(guardianGroup.matrixWorld);
    spawnHandKnockSparks(starWorld, 54);
    launchLeonidMeteor(true);
    showGuardianToast('“…into a little 3D star, just for Maggie. ✦”', 3200);
  }, 4700));
}

function interactMaggieGuardian() {
  if (state.guardianTarget < 0.5) return;
  // Cycle through 4 rich, playful interactive magic moves whenever Maggie clicks on her 3D miniature!
  const step = state.guardianMsgIdx % 4;
  state.guardianMsgIdx++;

  const centerWorld = new THREE.Vector3(0, 0.2, 0.2).applyMatrix4(guardianGroup.matrixWorld);
  const starWorld = new THREE.Vector3(-0.35, 1.05, 1.35).applyMatrix4(guardianGroup.matrixWorld);

  if (step === 0) {
    // Interaction 1: Joyful 360° Jump-Twirl + Star Wish Sparks + Shooting Star!
    state.guardianTwirl = 0.001;
    state.guardianPulse = 1.0;
    musicBox.playBazingaChime();
    spawnHandKnockSparks(starWorld, 68);
    spawnGuardianShield(centerWorld, layout.isPortrait ? 4.0 : 5.0, 200);
    launchLeonidMeteor(true);
    showGuardianToast('“Make a wish upon my Christmas star! ✦”', 2800);
  } else if (step === 1) {
    // Interaction 2: Casts Magic Starlight Across to Light Up the Entire Christmas Tree + Twin Starlight Fish!
    state.guardianPulse = 1.0;
    state.bazingaPulse = 0.0;
    state.crownBoost = 1.0;
    state.fishBoost = 1.0;
    musicBox.playBazingaChime();
    spawnHandKnockSparks(starWorld, 60);
    spawnKnockRipple();
    launchShootingStar();
    showGuardianToast('“Lighting up the whole tree for you! ✦”', 2800);
  } else if (step === 2) {
    // Interaction 3: Happy Twirl + Rose-Gold Starlight Dome Shower + Double Leonid Meteors!
    state.guardianTwirl = 0.001;
    state.guardianPulse = 1.0;
    musicBox.playBazingaChime();
    spawnGuardianShield(centerWorld, layout.isPortrait ? 4.6 : 5.8, 280);
    spawnHandKnockSparks(starWorld, 54);
    launchLeonidMeteor(true);
    setTimeout(() => launchLeonidMeteor(false), 320);
    showGuardianToast('“In every dimension, still my favorite. ✦”', 2800);
  } else {
    // Interaction 4: Replays the full live Real Photo -> 3D Miniature Stardust Morph!
    playMaggiePhotoTo3DMorph();
  }
}

function toggleMaggieGuardian() {
  morphTimeouts.forEach(clearTimeout);
  morphTimeouts = [];
  const turningOn = state.guardianTarget < 0.5;
  state.guardianTarget = turningOn ? 1.0 : 0.0;
  if (btnGuardian) btnGuardian.classList.toggle('active', turningOn);
  if (turningOn) {
    // Share the right-hand hero spotlight cleanly with Sheldon (auto-hide Sheldon if active)
    state.sheldonTarget = 0.0;
    state.sheldonAutoHideAt = 0;
    knockTimeouts.forEach(clearTimeout);
    knockTimeouts = [];
    eventToast.classList.remove('show');
    state.guardianMsgIdx = 0;
    playMaggiePhotoTo3DMorph();
  } else if (guardianToast) {
    guardianToast.classList.remove('show');
  }
}

// Delicate 3D radial stardust sparks bursting softly off Sheldon's knuckles on each knock (ZERO clunky yellow oval!)
const handKnockSparks = [];
function spawnHandKnockSparks(origin, count = 46) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);

  const cGold = new THREE.Color('#ffe8a6');
  const cPearl = new THREE.Color('#fffdf5');
  const cIce = new THREE.Color('#b0ecff');
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    pos[i3] = origin.x + (Math.random() - 0.5) * 0.25;
    pos[i3 + 1] = origin.y + (Math.random() - 0.5) * 0.25;
    pos[i3 + 2] = origin.z + (Math.random() - 0.5) * 0.15;

    const ang = Math.random() * Math.PI * 2;
    const elev = (Math.random() - 0.5) * 1.1;
    const spd = 1.6 + Math.random() * 3.4;
    vel[i3] = Math.cos(ang) * Math.cos(elev) * spd;
    vel[i3 + 1] = Math.sin(ang) * Math.cos(elev) * spd + 0.35;
    vel[i3 + 2] = Math.abs(Math.sin(elev)) * spd * 0.65 + 0.5;

    const r = Math.random();
    tmp.copy(r < 0.55 ? cGold : (r < 0.86 ? cPearl : cIce));
    col[i3] = tmp.r; col[i3 + 1] = tmp.g; col[i3 + 2] = tmp.b;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.16,
    map: softDotTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  handKnockSparks.push({ pts, geo, mat, vel, age: 0, life: 0.58 });
}

// Spawn delicate stardust sparks right off the front of Particle Sheldon's knuckles!
function pulseSheldonHand() {
  state.sheldonKnockPulse = 1.0;
  if (state.sheldonReveal > 0.35) {
    const handWorld = new THREE.Vector3(-2.85, -0.22, 1.95).applyMatrix4(sheldonGroup.matrixWorld);
    spawnHandKnockSparks(handWorld, 46);
  }
}

// Particle Sheldon ONLY appears during KNOCK x3, knocks with his raised hand, greets Maggie, then dissolves back into stardust!
let knockTimeouts = [];
function triggerSheldonKnock() {
  knockTimeouts.forEach(clearTimeout);
  knockTimeouts = [];
  // Share the right-hand hero spotlight cleanly with Maggie 3D (dissolve Maggie if currently shown)
  if (state.guardianTarget > 0.5) {
    morphTimeouts.forEach(clearTimeout);
    morphTimeouts = [];
    state.guardianTarget = 0.0;
    if (btnGuardian) btnGuardian.classList.remove('active');
    if (guardianToast) guardianToast.classList.remove('show');
  }
  summonSheldonForKnock(6.2);

  const rounds = [
    { knockAt: 420,  voiceAt: 920,  text: 'Knock, knock, knock… Maggie!', num: 1 },
    { knockAt: 1820, voiceAt: 2320, text: 'Knock, knock, knock… Maggie!', num: 2 },
    { knockAt: 3220, voiceAt: 3720, text: 'Merry Christmas, Maggie! ✦', num: 3 }
  ];

  rounds.forEach((r) => {
    knockTimeouts.push(setTimeout(() => {
      musicBox.playTripleKnock();
      spawnKnockRipple();
      pulseSheldonHand();
    }, r.knockAt));
    knockTimeouts.push(setTimeout(pulseSheldonHand, r.knockAt + 165));
    knockTimeouts.push(setTimeout(pulseSheldonHand, r.knockAt + 330));

    knockTimeouts.push(setTimeout(() => {
      if (r.num < 3) {
        musicBox.speakMaggie(r.num);
        showEventToast(r.text, 780);
      } else {
        musicBox.speakMerryChristmasMaggie();
        showEventToast(r.text, 2100);
        state.bazingaPulse = 0.0;
        state.sheldonBoltFlash = 1.2;
        state.fishBoost = 1.0;
        state.crownBoost = 1.0;
        launchShootingStar();
        setTimeout(() => musicBox.playBazingaChime(), 1350);
      }
    }, r.voiceAt));
  });
}

function triggerBazinga() {
  state.bazingaPulse = 0.0;
  state.crownBoost = 1.0;
  musicBox.speakBazinga();
  musicBox.playBazingaChime();
  spawnKnockRipple();
  launchShootingStar();
  showEventToast('Bazinga! ✦', 1450);
}

let lastCaptionText = '';
function setPrologueText(text) {
  if (text === lastCaptionText) return;
  lastCaptionText = text;
  if (!text) {
    prologueCaption.classList.remove('visible');
  } else {
    prologueCaption.textContent = text;
    prologueCaption.classList.add('visible');
  }
}

function startBigBangGenesis() {
  knockTimeouts.forEach(clearTimeout);

  state.animActive = true;
  state.animTime = 0;
  state.bigBangSoundPlayed = false;
  state.nebulaMeteorPlayed = false;
  state.atomPulsePlayed = false;
  state.heartPulsePlayed = false;
  state.midRipplePlayed = false;
  state.midRipple2Played = false;
  state.midRipple3Played = false;
  state.midRipple4Played = false;
  state.kittyRipplePlayed = false;
  state.crownFlashPlayed = false;
  state.echoPulsePlayed = false;
  state.musicBoxSwitched = false;
  state.showcaseCamCurve = null;
  state.showcaseTargetCurve = null;
  state.hudShown = false;
  state.userInteracted = false;
  state.sheldonTarget = 0;
  state.sheldonReveal = 0;
  state.sheldonAutoHideAt = 0;
  sheldonUniforms.uReveal.value = 0;
  morphTimeouts.forEach(clearTimeout);
  morphTimeouts = [];
  state.guardianTarget = 0;
  state.guardianReveal = 0;
  state.guardianMorph = 0;
  state.guardianMorphTarget = 0;
  state.guardianPulse = 0;
  state.guardianTwirl = 0;
  state.guardianHover = 0;
  guardianUniforms.uReveal.value = 0;
  guardianUniforms.uMorph.value = 0;
  guardianUniforms.uTwirl.value = 0;
  if (btnGuardian) btnGuardian.classList.remove('active');
  if (guardianToast) guardianToast.classList.remove('show');

  treeUniforms.uImplode.value = 0;
  treeUniforms.uBangExpand.value = 0;
  treeUniforms.uNebulaSwirl.value = 0;
  treeUniforms.uAtomMorph.value = 0;
  treeUniforms.uHeartMorph.value = 0;
  treeUniforms.uTreeGather.value = 0;
  dnaUniforms.uDnaDraw.value = 0;
  auraUniforms.uReveal.value = 0;
  atomCrownGroup.scale.setScalar(0.001);
  wideOrbitGroup.scale.setScalar(0.001);
  baseDustMat.opacity = 0;
  giftUniforms.uReveal.value = 0;
  kittyUniforms.uReveal.value = 0;

  heroHeader.classList.add('hud-hidden');
  miniDock.classList.add('hud-hidden');
  setPrologueText('');

  camera.position.set(0, 0.3, layout.startZ);
  controls.target.set(0, 0, 0);
  worldGroup.rotation.y = -1.2;

  // Kick off the high-energy Big Bang Theory rock opening BGM right from second 0!
  musicBox.startBigBangAnthem();
  btnMusic.classList.add('active');
  musicLabel.textContent = 'SOFT KITTY · ON';
}

btnBegin.addEventListener('click', () => {
  state.started = true;
  introCurtain.classList.add('fade-out');
  musicBox.ensureContext();
  startBigBangGenesis();
});

document.getElementById('btn-replay').addEventListener('click', startBigBangGenesis);
document.getElementById('btn-knock').addEventListener('click', triggerSheldonKnock);
if (btnGuardian) btnGuardian.addEventListener('click', toggleMaggieGuardian);
document.getElementById('btn-bazinga').addEventListener('click', triggerBazinga);

btnMusic.addEventListener('click', () => {
  const playing = musicBox.toggle();
  btnMusic.classList.toggle('active', playing);
  musicLabel.textContent = playing ? 'SOFT KITTY · ON' : 'SOFT KITTY';
});

// Direct 3D Click & Hover on Gift Boxes and Hello Kitty!
const clickRaycaster = new THREE.Raycaster();
const clickNDC = new THREE.Vector2(-99, -99);
let clickDown = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointermove', (e) => {
  clickNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  clickNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  state.guardianLookX = THREE.MathUtils.clamp(clickNDC.x, -1, 1);
  if (!state.started || state.animActive) {
    container.classList.remove('pointer-hover');
    state.guardianHover = 0;
    return;
  }
  clickRaycaster.setFromCamera(clickNDC, camera);
  const hits = clickRaycaster.intersectObjects(interactiveHitboxes, false).filter((h) =>
    h.object.userData.action !== 'guardian' || state.guardianReveal > 0.4
  );
  container.classList.toggle('pointer-hover', hits.length > 0);
  state.guardianHover = hits.some((h) => h.object.userData.action === 'guardian') ? 1.0 : 0.0;
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  clickDown = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!state.started || state.animActive) return;
  if (Math.hypot(e.clientX - clickDown.x, e.clientY - clickDown.y) > 8) return;
  clickNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  clickNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  clickRaycaster.setFromCamera(clickNDC, camera);
  const hits = clickRaycaster.intersectObjects(interactiveHitboxes, false).filter((h) =>
    h.object.userData.action !== 'guardian' || state.guardianReveal > 0.4
  );
  if (hits.length > 0) {
    const act = hits[0].object.userData.action;
    if (act === 'knock') {
      triggerSheldonKnock();
    } else if (act === 'guardian') {
      interactMaggieGuardian();
    } else if (act === 'bazinga') {
      triggerBazinga();
    } else if (act === 'kitty') {
      btnMusic.click();
      const kw = new THREE.Vector3();
      kittyGroup.getWorldPosition(kw);
      spawnKnockRipple(kw.clone().add(new THREE.Vector3(0, 1.4, 0)), 3.2, 120, false);
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (!state.started) return;
  if (e.key.toLowerCase() === 'r') startBigBangGenesis();
  if (e.key.toLowerCase() === 'k') triggerSheldonKnock();
  if (e.key.toLowerCase() === 'g') toggleMaggieGuardian();
  if (e.key.toLowerCase() === 'b' || e.key === ' ') { e.preventDefault(); triggerBazinga(); }
  if (e.key.toLowerCase() === 'm') btnMusic.click();
});

// ==================== 13. MAIN RENDER LOOP ====================
const clock = new THREE.Clock();
let swimPhase = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  bgUniforms.uTime.value = t;
  treeUniforms.uTime.value = t;
  dnaUniforms.uTime.value = t;
  auraUniforms.uTime.value = t;

  state.bazingaPulse += dt;
  state.fishBoost = Math.max(0, state.fishBoost - dt * 0.55);
  state.crownBoost = Math.max(0, state.crownBoost - dt * 0.75);
  treeUniforms.uBazinga.value = state.bazingaPulse;
  dnaUniforms.uBazinga.value = state.bazingaPulse;

  // Live Web Audio Beat Energy -> real-time particle sparkle & breathing synced to every drum hit!
  const rawBeat = state.animActive ? musicBox.getBeatEnergy() : 0.0;
  treeUniforms.uBeat.value += (rawBeat - treeUniforms.uBeat.value) * Math.min(1, dt * 14.0);

  let crownReveal = state.started ? 1.0 : 0.0;
  let fishAlpha = state.started ? 1.0 : 0.0;
  let leoAlpha = state.started ? 1.0 : 0.0;
  let auraReveal = state.started ? 1.0 : 0.0;
  let giftsReveal = state.started ? 1.0 : 0.0;
  let kittyReveal = state.started ? 1.0 : 0.0;

  if (state.animActive) {
    // Lock animation clock directly to the real AudioContext song timer so visuals NEVER drift off-beat!
    const audioElapsed = musicBox.getAnthemElapsed();
    if (audioElapsed !== null && audioElapsed < 43.4) {
      state.animTime = audioElapsed;
    } else {
      state.animTime += dt;
    }
    const g = state.animTime;

    // FRAME-ACCURATE MUSIC-VIDEO SYNC TO BARENAKED LADIES "THE BIG BANG THEORY THEME" (0.0s -> 44.2s):
    // 0.84s "Our whole universe was in a hot dense state"
    // 3.55s "Then nearly fourteen billion years ago expansion started. Wait..."
    // 6.50s FULL ROCK BAND DROP -> BIG BANG EXPLOSION!
    // 11.55s "We built a wall... Math, science, history..." -> GIANT 3D BOHR ATOM!
    // 15.80s -> 18.15s "That all started with the BIG BANG!!" -> 3D HEART + SHOCKWAVE BURST!
    // 19.20s Verse 2 Drop -> 213K 20-TIER CHRISTMAS TREE SPIRALING UP + DNA + GIFTS + KITTY + LEO!
    // 36.75s "Set in motion by the same BIG BANG!!" -> 3D STAR TOPPER IGNITION + SILKY FAST-SPIN FLY-AROUND!
    // 42.30s "It all started with the big BANG!!" -> PANORAMA LANDING + FINAL GOLDEN QUANTUM PULSE!
    // 43.00s Clean musical breath -> Smooth crossfade into peaceful "Soft Kitty × Silent Night" music box!
    if (g > 0.55 && g < 3.45) {
      setPrologueText('“Our whole universe was in a hot, dense state…”');
    } else if (g >= 3.55 && g < 6.42) {
      setPrologueText('“…then nearly fourteen billion years ago, expansion started. Wait…”');
    } else if (g >= 6.85 && g < 11.25) {
      setPrologueText('“…and starlight erupted into a swirling galaxy…”');
    } else if (g >= 11.65 && g < 15.60) {
      setPrologueText('“…atoms awakened, unraveling the mystery of space and time…”');
    } else if (g >= 15.85 && g < 19.00) {
      setPrologueText('“…and across the multiverse, one heart found its constant…”');
    } else if (g >= 19.45 && g < 25.20) {
      setPrologueText('“…spiraling upward into winter pine and candlelight…”');
    } else if (g >= 25.60 && g < 33.40) {
      setPrologueText('“…woven with golden stardust, warmth, and a touch of 4A magic…”');
    } else if (g >= 35.00 && g < 42.65) {
      setPrologueText('“…to build a universe of light, just for Maggie.”');
    } else {
      setPrologueText('');
    }

    if (g < 6.50) {
      // ACT 1 (0.0s - 6.50s): Acoustic Intro -> 178,000 Stardust Particles Collapsing into Singularity -> Freeze/Inhale on "Wait..." (6.15s - 6.50s)!
      const p = g / 6.50;
      treeUniforms.uImplode.value = p;
      treeUniforms.uBangExpand.value = 0;
      treeUniforms.uNebulaSwirl.value = 0;
      treeUniforms.uAtomMorph.value = 0;
      treeUniforms.uHeartMorph.value = 0;
      treeUniforms.uTreeGather.value = 0;
      dnaUniforms.uDnaDraw.value = 0;

      singularityStar.material.opacity = Math.min(1, p * 2.2);
      const inhale = g > 6.08 ? (1.0 - ((g - 6.08) / 0.42) * 0.72) : 1.0;
      const s = (2.1 + Math.sin(g * 6.5) * 0.45 + p * p * 6.2 + treeUniforms.uBeat.value * 1.4) * inhale;
      singularityStar.scale.set(s, s, 1);

      crownReveal = 0;
      fishAlpha = 0;
      leoAlpha = 0;
      auraReveal = 0;
      giftsReveal = 0;
      kittyReveal = 0;
    } else {
      treeUniforms.uImplode.value = 1.0;

      // ACT 2 (6.50s - 11.6s): EXACT FULL-BAND DROP ("The Earth began to cool!") -> Triple-Shockwave Big Bang + Spiral Galaxy!
      if (!state.bigBangSoundPlayed) {
        state.bigBangSoundPlayed = true;
        spawnKnockRipple(new THREE.Vector3(0, 0, 0), 23.0, 660, false);
        spawnKnockRipple(new THREE.Vector3(0, 0, 0), 19.0, 460, true);
        setTimeout(() => spawnKnockRipple(new THREE.Vector3(0, 0, 0), 15.5, 340, false), 260);
      }

      const bangP = THREE.MathUtils.clamp((g - 6.50) / 1.75, 0, 1);
      treeUniforms.uBangExpand.value = bangP;

      const swirlIn = THREE.MathUtils.smoothstep(g, 7.25, 8.95);
      const swirlOut = 1.0 - THREE.MathUtils.smoothstep(g, 11.15, 12.60);
      treeUniforms.uNebulaSwirl.value = swirlIn * swirlOut;

      if (g >= 8.55 && !state.nebulaMeteorPlayed) {
        state.nebulaMeteorPlayed = true;
        launchLeonidMeteor(true);
        setTimeout(() => launchLeonidMeteor(false), 320);
        setTimeout(() => launchLeonidMeteor(true), 760);
      }

      const flashFade = Math.max(0, 1.0 - (g - 6.50) / 1.15);
      singularityStar.material.opacity = flashFade;
      const fs = 7.6 + (1.0 - flashFade) * 23.0;
      singularityStar.scale.set(fs, fs, 1);

      // ACT 3 (11.55s - 15.8s): "We built the pyramids / Math, science, history..." -> Giant 3D Bohr Atom!
      const atomIn = THREE.MathUtils.smoothstep(g, 11.20, 12.60);
      const atomOut = 1.0 - THREE.MathUtils.smoothstep(g, 15.35, 16.65);
      treeUniforms.uAtomMorph.value = atomIn * atomOut;

      if (g >= 13.00 && !state.atomPulsePlayed) {
        state.atomPulsePlayed = true;
        spawnKnockRipple(new THREE.Vector3(0, 0.8, 0), 15.0, 460, true);
      }

      // ACT 4 (15.75s - 19.20s): "That all started with the BIG BANG!!" -> Front-Facing 3D Heart + Shockwave right on 18.15s "BANG!"
      const heartIn = THREE.MathUtils.smoothstep(g, 15.40, 16.70);
      const heartOut = 1.0 - THREE.MathUtils.smoothstep(g, 18.95, 20.80);
      treeUniforms.uHeartMorph.value = heartIn * heartOut;

      if (g >= 18.15 && !state.heartPulsePlayed) {
        state.heartPulsePlayed = true;
        spawnKnockRipple(new THREE.Vector3(0, 2.1, 0), 15.0, 520, true);
        spawnKnockRipple(new THREE.Vector3(0, 2.1, 0), 14.0, 420, false);
        launchLeonidMeteor(true);
        setTimeout(() => launchLeonidMeteor(false), 260);
        setTimeout(() => launchLeonidMeteor(true), 580);
      }

      // ACT 5 (19.20s - 29.8s): Verse 2 Drum Drop -> 3D Heart Uncoils into 20-Tier 213,000-Particle Alpine Christmas Tree!
      const gatherP = THREE.MathUtils.clamp((g - 19.20) / 10.6, 0, 1);
      treeUniforms.uTreeGather.value = gatherP;

      baseDustMat.opacity = THREE.MathUtils.clamp((g - 19.6) / 3.4, 0, 1) * 0.48;
      auraReveal = THREE.MathUtils.clamp((g - 22.8) / 4.2, 0, 1);

      if (g >= 20.8 && !state.midRipplePlayed) {
        state.midRipplePlayed = true;
        spawnKnockRipple(new THREE.Vector3(0, TREE_BASE_Y - 0.25, 0), 16.0, 500, false);
      }
      if (g >= 23.2 && !state.midRipple2Played) {
        state.midRipple2Played = true;
        spawnKnockRipple(new THREE.Vector3(0, -5.0, 0), 13.5, 380, false);
      }
      if (g >= 25.6 && !state.midRipple3Played) {
        state.midRipple3Played = true;
        spawnKnockRipple(new THREE.Vector3(0, 0.2, 0), 11.0, 320, false);
      }
      if (g >= 28.0 && !state.midRipple4Played) {
        state.midRipple4Played = true;
        spawnKnockRipple(new THREE.Vector3(0, 5.4, 0), 8.2, 260, false);
      }

      // ACT 6 (24.8s - 36.4s): 20,032-Particle DNA Double-Helix Climb + 12 Gifts + Hello Kitty + Leo Sky Awakening!
      const dnaP = THREE.MathUtils.clamp((g - 24.8) / 11.4, 0, 1);
      const dnaEase = dnaP < 0.5 ? 2 * dnaP * dnaP : 1 - Math.pow(-2 * dnaP + 2, 2) / 2;
      dnaUniforms.uDnaDraw.value = dnaEase * 1.15;

      giftsReveal = THREE.MathUtils.clamp((g - 27.4) / 3.8, 0, 1);
      kittyReveal = THREE.MathUtils.clamp((g - 30.4) / 3.2, 0, 1);

      if (g >= 31.2 && !state.kittyRipplePlayed) {
        state.kittyRipplePlayed = true;
        const kw = new THREE.Vector3();
        kittyGroup.getWorldPosition(kw);
        spawnKnockRipple(kw.clone().add(new THREE.Vector3(0, 0.8, 0)), 4.2, 180, false);
      }

      leoAlpha = THREE.MathUtils.clamp((g - 33.8) / 2.6, 0, 1);

      // ACT 7 (36.75s - 42.30s): "Set in motion by the same BIG BANG!!" -> 3D STAR TOPPER IGNITION + SILKY ONE-TAKE FLY-AROUND!
      const cP = THREE.MathUtils.clamp((g - 36.70) / 1.45, 0, 1);
      crownReveal = 1.0 - Math.pow(1.0 - cP, 3.0);
      fishAlpha = THREE.MathUtils.clamp((g - 36.85) / 1.8, 0, 1);

      if (g >= 36.75 && !state.crownFlashPlayed) {
        state.crownFlashPlayed = true;
        state.bazingaPulse = 0.0;
        state.crownBoost = 1.0;
        state.fishBoost = 0.95;
        spawnKnockRipple(new THREE.Vector3(0, APEX_Y, 0), 9.4, 340, true);
        spawnKnockRipple(new THREE.Vector3(0, APEX_Y, 0), 10.2, 340, false);
        launchShootingStar();
        setTimeout(() => launchLeonidMeteor(true), 680);
        setTimeout(() => launchLeonidMeteor(false), 1020);
        setTimeout(() => launchLeonidMeteor(true), 1450);
        setTimeout(() => launchLeonidMeteor(false), 1820);
        setTimeout(() => launchLeonidMeteor(true), 2250);
        setTimeout(() => launchLeonidMeteor(false), 2650);
      }

      // FINAL "IT ALL STARTED WITH THE BIG BANG!!" HIT AT 42.30s -> GRAND QUANTUM PULSE + PANORAMA LOCK!
      if (g >= 42.25 && !state.echoPulsePlayed) {
        state.echoPulsePlayed = true;
        state.bazingaPulse = 0.0;
        state.crownBoost = 1.0;
        spawnKnockRipple(new THREE.Vector3(0, TREE_BASE_Y - 0.25, 0), 18.5, 620, false);
        spawnKnockRipple(new THREE.Vector3(0, APEX_Y, 0), 9.2, 300, true);
        launchShootingStar();
      }

      // ACT 8 (43.0s - 44.4s): Clean musical breath after "BANG!!" -> Smooth crossfade into peaceful "Soft Kitty × Silent Night" Music Box!
      if (g >= 42.85 && !state.hudShown) {
        state.hudShown = true;
        heroHeader.classList.remove('hud-hidden');
        miniDock.classList.remove('hud-hidden');
      }
      if (g >= 43.05 && !state.musicBoxSwitched) {
        state.musicBoxSwitched = true;
        musicBox.start();
        btnMusic.classList.add('active');
        musicLabel.textContent = 'SOFT KITTY · ON';
      }
      if (g >= 44.3) {
        state.animActive = false;
      }
    }

    controls.maxPolarAngle = Math.PI * 0.66;

    if (!state.userInteracted) {
      if (g < 36.75) {
        const camP = THREE.MathUtils.clamp((g - 6.2) / 30.2, 0, 1);
        const camEase = camP < 0.5 ? 2 * camP * camP : 1 - Math.pow(-2 * camP + 2, 2) / 2;
        const arcAngle = Math.sin(camEase * Math.PI) * (layout.isPortrait ? 0.36 : 0.56);
        const dist = THREE.MathUtils.lerp(layout.startZ, layout.heroZ, Math.pow(camEase, 0.72));
        const desiredCam = new THREE.Vector3(
          Math.sin(arcAngle) * dist * 0.45,
          THREE.MathUtils.lerp(0.3, layout.heroY, camEase) + Math.sin(camEase * Math.PI) * 3.2,
          Math.cos(arcAngle * 0.48) * dist
        );
        camera.position.lerp(desiredCam, Math.min(1, dt * 1.8));
        controls.target.lerp(new THREE.Vector3(0, THREE.MathUtils.lerp(0.0, layout.targetY, camEase), 0), Math.min(1, dt * 2.0));
      } else {
        // ONE-TAKE SILKY DRONE FLY-AROUND (36.75s -> 42.30s): Launches right on "same BIG BANG!" and lands dead-center right on final "BIG BANG!!"
        if (!state.showcaseCamCurve) {
          const d = layout.heroZ;
          const m = layout.isPortrait ? 1.08 : 1.0;
          state.showcaseCamCurve = new THREE.CatmullRomCurve3(
            [
              camera.position.clone(),
              new THREE.Vector3( d * 0.56 * m, -3.4,  d * 0.56 * m),
              new THREE.Vector3(-d * 0.70 * m,  5.6,  d * 0.42 * m),
              new THREE.Vector3(-d * 0.42 * m, 20.8,  d * 0.64 * m),
              new THREE.Vector3( d * 0.44 * m,  7.6,  d * 0.90 * m),
              new THREE.Vector3( 0, layout.heroY, layout.heroZ)
            ],
            false,
            'centripetal'
          );
          state.showcaseTargetCurve = new THREE.CatmullRomCurve3(
            [
              controls.target.clone(),
              new THREE.Vector3(0,  3.1, 0),
              new THREE.Vector3(0,  1.2, 0),
              new THREE.Vector3(0, -1.0, 0),
              new THREE.Vector3(0,  1.1, 0),
              new THREE.Vector3(0, layout.targetY, 0)
            ],
            false,
            'centripetal'
          );
        }

        const p = THREE.MathUtils.clamp((g - 36.75) / 5.75, 0, 1);
        const u = p * p * p * (p * (p * 6.0 - 15.0) + 10.0);
        const desiredCam = state.showcaseCamCurve.getPoint(u);
        const desiredTarget = state.showcaseTargetCurve.getPoint(u);
        camera.position.lerp(desiredCam, Math.min(1, dt * 4.8));
        controls.target.lerp(desiredTarget, Math.min(1, dt * 5.0));
      }
    }
  } else if (!state.started) {
    controls.maxPolarAngle = Math.PI * 0.56;
    singularityStar.material.opacity = 0.65;
    const s = 3.2 + Math.sin(t * 2.4) * 0.35;
    singularityStar.scale.set(s, s, 1);
  } else {
    controls.maxPolarAngle = Math.PI * 0.56;
    singularityStar.material.opacity = 0;
  }

  auraUniforms.uReveal.value = auraReveal;

  // Dynamic Rotation synced to the music: lively on rock drop -> fast spin during 36.75s-42.6s fly-around -> serene regal spin!
  let rotSpeed = 0.095;
  if (state.animActive) {
    const g = state.animTime;
    if (g >= 36.75 && g < 43.0) {
      const sp = (g - 36.75) / 6.25;
      const bell = Math.pow(Math.sin(sp * Math.PI), 1.4);
      rotSpeed = 0.095 + 1.32 * bell;
    } else if (g >= 6.5 && g < 19.2) {
      rotSpeed = 0.26 + treeUniforms.uBeat.value * 0.14;
    } else if (g >= 19.2) {
      rotSpeed = 0.16 + treeUniforms.uBeat.value * 0.08;
    } else {
      rotSpeed = 0.12;
    }
  }
  worldGroup.rotation.y += dt * rotSpeed;
  treeUniforms.uFaceCamY.value = worldGroup.rotation.y - Math.atan2(camera.position.x, camera.position.z);
  baseDust.rotation.y = -t * 0.05;

  // Update 10 Pure-Particle Gift Boxes & 8,264-Particle Festive Hello Kitty under the tree!
  giftUniforms.uTime.value = t;
  giftUniforms.uReveal.value = giftsReveal;
  kittyUniforms.uTime.value = t;
  kittyUniforms.uReveal.value = kittyReveal;
  // Keep Hello Kitty gently facing the camera so her cute eyes & bow are always clearly visible as the tree rotates!
  kittyGroup.lookAt(camera.position.x, TREE_BASE_Y - 0.55, camera.position.z);

  // Pure-Particle 3D Faceted Gold Star + Pure-Stardust Orbiting Electrons
  const bazBoost = state.bazingaPulse < 1.8 ? (1.0 + (1.0 - state.bazingaPulse / 1.8) * 2.5) : 1.0;
  atomCrownGroup.scale.setScalar(Math.max(0.001, crownReveal * (1.0 + state.crownBoost * 0.14)));
  atomCrownGroup.position.y = APEX_Y + Math.sin(t * 1.9) * 0.12;
  atomCrownGroup.rotation.y = t * 0.28;
  star3DMesh.rotation.y = t * 0.78;
  star3DMesh.rotation.x = Math.sin(t * 0.9) * 0.12;
  star3D.uniforms.uTime.value = t;
  star3D.uniforms.uBoost.value = state.crownBoost * 0.7 + (bazBoost - 1.0) * 0.3;

  const flareS = (2.3 + Math.sin(t * 2.4) * 0.18 + (bazBoost - 1.0) * 0.45 + state.crownBoost * 0.6) * crownReveal;
  nucleusFlare.scale.set(flareS, flareS, 1);

  crownOrbitals.forEach((orb, idx) => orb.update(t * (2.2 + idx * 0.35) * bazBoost + idx * 2.1));
  wideOrbitGroup.scale.setScalar(Math.max(0.001, crownReveal));
  wideOrbitals.forEach((orb, idx) => orb.update(t * (0.48 + idx * 0.14) * bazBoost + idx * 3.14));

  // Twin Silky 3D Particle Starlight Fish gliding smoothly around Maggie's Christmas Tree!
  swimPhase += dt * (0.36 + state.fishBoost * 0.65);
  goldenFish.updateOrbit(
    (u) => new THREE.Vector3(
      Math.cos(u) * (9.0 + Math.sin(u * 2.0) * 1.0),
      Math.sin(u * 1.5) * 5.0 + 0.6,
      Math.sin(u) * (9.0 + Math.sin(u * 2.0) * 1.0)
    ),
    swimPhase,
    t,
    fishAlpha
  );
  sapphireFish.updateOrbit(
    (u) => new THREE.Vector3(
      Math.cos(u + Math.PI) * (10.0 + Math.cos(u * 2.0) * 0.9),
      Math.cos(u * 1.5) * 4.6 - 0.8,
      Math.sin(u + Math.PI) * (10.0 + Math.cos(u * 2.0) * 0.9)
    ),
    swimPhase * 0.92,
    t,
    fishAlpha
  );

  // Update 14,000-Particle Pixar-Style Sheldon Cooper (only visible during KNOCK x3)
  if (state.sheldonAutoHideAt > 0 && performance.now() > state.sheldonAutoHideAt) {
    state.sheldonTarget = 0.0;
    state.sheldonAutoHideAt = 0;
  }
  state.sheldonReveal += (state.sheldonTarget - state.sheldonReveal) * Math.min(1, dt * 3.4);
  state.sheldonKnockPulse = Math.max(0, state.sheldonKnockPulse - dt * 6.5);
  state.sheldonBoltFlash = Math.max(0, state.sheldonBoltFlash - dt * 1.1);

  sheldonUniforms.uTime.value = t;
  sheldonUniforms.uReveal.value = state.sheldonReveal;
  sheldonUniforms.uKnockPulse.value = state.sheldonKnockPulse;
  sheldonUniforms.uBoltFlash.value = state.sheldonBoltFlash;

  // Gently orient Particle Sheldon toward the viewer while preserving 3D holographic relief
  sheldonGroup.position.set(layout.sheldonX, layout.sheldonY + Math.sin(t * 1.1) * 0.22, layout.sheldonZ);
  sheldonGroup.scale.setScalar(layout.sheldonScale);
  sheldonGroup.lookAt(camera.position.x * 0.55, layout.sheldonY, camera.position.z);

  // Dynamically anchor Sheldon's speech bubble at the upper-right of Sheldon's head (never blocking the Christmas tree!)
  const speechAnchor = new THREE.Vector3(layout.isPortrait ? 0.6 : 3.0, 5.2, 0.8).applyMatrix4(sheldonGroup.matrixWorld);
  speechAnchor.project(camera);
  if (speechAnchor.z < 1.0) {
    const sx = (speechAnchor.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-speechAnchor.y * 0.5 + 0.5) * window.innerHeight;
    const minX = layout.isPortrait ? window.innerWidth * 0.36 : window.innerWidth * 0.60;
    const maxX = window.innerWidth - (layout.isPortrait ? 185 : 260);
    const clampedX = Math.max(minX, Math.min(maxX, sx));
    const clampedY = Math.max(108, Math.min(window.innerHeight - 140, sy));
    eventToast.style.left = `${clampedX}px`;
    eventToast.style.top = `${clampedY}px`;
  }

  // Update 15,000-Particle Live Photo -> 3D Miniature Maggie Morph (right-front spotlight, same side as Sheldon!)
  state.guardianReveal += (state.guardianTarget - state.guardianReveal) * Math.min(1, dt * 3.0);
  // Smooth, sumptuous 2.5-second morph wave from Real Photo (0) -> 3D Miniature Maggie (1)
  if (state.guardianMorph < state.guardianMorphTarget) {
    state.guardianMorph = Math.min(state.guardianMorphTarget, state.guardianMorph + dt * 0.42);
  } else if (state.guardianMorph > state.guardianMorphTarget) {
    state.guardianMorph = Math.max(state.guardianMorphTarget, state.guardianMorph - dt * 0.65);
  }
  if (state.guardianTwirl > 0) {
    state.guardianTwirl += dt * 1.15;
    if (state.guardianTwirl >= 1.0) state.guardianTwirl = 0.0;
  }
  state.guardianPulse = Math.max(0, state.guardianPulse - dt * 1.45);
  guardianUniforms.uTime.value = t;
  guardianUniforms.uReveal.value = state.guardianReveal;
  guardianUniforms.uMorph.value = state.guardianMorph;
  guardianUniforms.uPulse.value = state.guardianPulse;
  guardianUniforms.uTwirl.value = state.guardianTwirl;
  guardianUniforms.uHover.value += (state.guardianHover - guardianUniforms.uHover.value) * Math.min(1, dt * 8.0);
  guardianUniforms.uLookX.value += (state.guardianLookX - guardianUniforms.uLookX.value) * Math.min(1, dt * 5.0);

  guardianGroup.position.set(layout.guardianX, layout.guardianY + Math.sin(t * 1.0 + 1.2) * 0.20, layout.guardianZ);
  guardianGroup.scale.setScalar(layout.guardianScale);
  guardianGroup.lookAt(camera.position.x * 0.55, layout.guardianY, camera.position.z);

  const gOrbScale = Math.max(0.001, state.guardianReveal);
  guardianOrbitals.forEach((orb, idx) => {
    orb.group.scale.setScalar(gOrbScale);
    orb.update(t * (1.15 + idx * 0.3) * (1.0 + state.guardianPulse * 1.6) + idx * 3.14);
  });

  if (guardianToast && state.guardianReveal > 0.2) {
    const gAnchor = new THREE.Vector3(0.4, 5.8, 0.8).applyMatrix4(guardianGroup.matrixWorld);
    gAnchor.project(camera);
    if (gAnchor.z < 1.0) {
      const gx = (gAnchor.x * 0.5 + 0.5) * window.innerWidth;
      const gy = (-gAnchor.y * 0.5 + 0.5) * window.innerHeight;
      const minGX = layout.isPortrait ? window.innerWidth * 0.44 : window.innerWidth * 0.62;
      const maxGX = window.innerWidth - (layout.isPortrait ? 120 : 165);
      const clampedGX = Math.max(minGX, Math.min(maxGX, gx));
      const clampedGY = Math.max(106, Math.min(window.innerHeight - 150, gy));
      guardianToast.style.left = `${clampedGX}px`;
      guardianToast.style.top = `${clampedGY}px`;
    }
  }

  // Update 3D Protective Golden Starlight Dome Bursts around Maggie & Her Guardian
  for (let i = guardianShields.length - 1; i >= 0; i--) {
    const sh = guardianShields[i];
    sh.age += dt;
    const p = sh.age / sh.life;
    if (p >= 1) {
      scene.remove(sh.pts);
      sh.geo.dispose();
      sh.mat.dispose();
      guardianShields.splice(i, 1);
      continue;
    }
    const ease = 1.0 - Math.pow(1.0 - p, 2.6);
    const rad = 0.8 + ease * sh.maxRadius;
    const arr = sh.geo.attributes.position.array;
    const count = sh.dirs.length / 3;
    const spin = p * 0.85;
    const cs = Math.cos(spin), sn = Math.sin(spin);
    for (let j = 0; j < count; j++) {
      const j3 = j * 3;
      const dx = sh.dirs[j3] * cs - sh.dirs[j3 + 2] * sn;
      const dz = sh.dirs[j3] * sn + sh.dirs[j3 + 2] * cs;
      arr[j3]     = sh.origin.x + dx * rad;
      arr[j3 + 1] = sh.origin.y + sh.dirs[j3 + 1] * rad + p * 0.9;
      arr[j3 + 2] = sh.origin.z + dz * rad;
    }
    sh.geo.attributes.position.needsUpdate = true;
    sh.mat.opacity = Math.sin(Math.min(1, p * 4.0) * (Math.PI * 0.5)) * Math.pow(1.0 - p, 1.35) * 0.92;
  }

  // Update Pure 3D Particle Knock Shockwave Rings
  for (let i = knockParticleRings.length - 1; i >= 0; i--) {
    const kr = knockParticleRings[i];
    kr.age += dt;
    const p = kr.age / kr.life;
    if (p >= 1) {
      scene.remove(kr.pts);
      kr.geo.dispose();
      kr.mat.dispose();
      knockParticleRings.splice(i, 1);
      continue;
    }
    const ease = 1.0 - Math.pow(1.0 - p, 2.4);
    const baseR = (kr.verticalPlane ? 0.15 : 1.4) + ease * kr.maxRadius;
    const arr = kr.geo.attributes.position.array;
    const count = kr.angles.length;
    for (let j = 0; j < count; j++) {
      const a = kr.angles[j] + p * (kr.verticalPlane ? 0.9 : 0.45);
      const r = baseR * kr.radiiJitter[j];
      const j3 = j * 3;
      if (kr.verticalPlane) {
        arr[j3]     = kr.origin.x + Math.cos(a) * r;
        arr[j3 + 1] = kr.origin.y + Math.sin(a) * r;
        arr[j3 + 2] = kr.origin.z + kr.liftVel[j] * ease;
      } else {
        arr[j3]     = kr.origin.x + Math.cos(a) * r;
        arr[j3 + 1] = kr.origin.y + kr.liftVel[j] * ease + Math.sin(a * 4.0 + p * 6.0) * 0.14;
        arr[j3 + 2] = kr.origin.z + Math.sin(a) * r;
      }
    }
    kr.geo.attributes.position.needsUpdate = true;
    kr.mat.opacity = Math.pow(1.0 - p, 1.35) * 0.95;
  }

  // Update Delicate 3D Stardust Sparks off Sheldon's Knocking Knuckles
  for (let i = handKnockSparks.length - 1; i >= 0; i--) {
    const sp = handKnockSparks[i];
    sp.age += dt;
    const p = sp.age / sp.life;
    if (p >= 1) {
      scene.remove(sp.pts);
      sp.geo.dispose();
      sp.mat.dispose();
      handKnockSparks.splice(i, 1);
      continue;
    }
    const drag = Math.pow(1.0 - p, 1.6);
    const arr = sp.geo.attributes.position.array;
    const count = sp.vel.length / 3;
    for (let j = 0; j < count; j++) {
      const j3 = j * 3;
      arr[j3]     += sp.vel[j3] * dt * drag;
      arr[j3 + 1] += (sp.vel[j3 + 1] * drag - 0.65 * p) * dt;
      arr[j3 + 2] += sp.vel[j3 + 2] * dt * drag;
    }
    sp.geo.attributes.position.needsUpdate = true;
    sp.mat.opacity = Math.pow(1.0 - p, 1.55) * 0.90;
  }

  // Clear yet ethereal twinkling pure-stardust Leo (♌) glyph in the upper-left sky
  leoGlyph.uniforms.uTime.value = t;
  leoGlyph.uniforms.uAlpha.value = leoAlpha;

  // Crisp Pure-Stardust Meteor Shower drifting gracefully outward from Leo!
  meteorCooldown -= dt;
  if (meteorCooldown <= 0) {
    launchLeonidMeteor(Math.random() < 0.35);
    if (Math.random() < 0.38) {
      setTimeout(() => launchLeonidMeteor(false), 180 + Math.random() * 240);
    }
    meteorCooldown = 0.65 + Math.random() * 0.85;
  }

  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.age += dt;
    if (m.age >= m.totalDuration) {
      scene.remove(m.pts);
      m.geo.dispose();
      m.pts.material.dispose();
      meteors.splice(i, 1);
      continue;
    }

    const flightP = Math.min(1.0, m.age / m.flightDuration);
    const ease = 1.0 - Math.pow(1.0 - flightP, 1.35);
    const headDist = ease * m.travelDist;
    const headEnv = flightP < 1.0 ? Math.sin(flightP * Math.PI) : 0.0;

    const pArr = m.geo.attributes.position.array;
    const aArr = m.geo.attributes.aAlpha.array;

    // 1) Update radiant head + crisp inner stardust spine
    for (let k = 0; k < m.coreCount; k++) {
      const f = k / (m.coreCount - 1);
      const d = Math.max(0, headDist - f * m.innerTailLen);
      const k3 = k * 3;
      pArr[k3]     = m.start.x + m.dir.x * d + m.coreJitter[k3];
      pArr[k3 + 1] = m.start.y + m.dir.y * d + m.coreJitter[k3 + 1];
      pArr[k3 + 2] = m.start.z + m.dir.z * d + m.coreJitter[k3 + 2];
      aArr[k] = m.coreBaseAlpha[k] * headEnv;
    }

    // 2) Update shed-and-drift stardust embers suspended & floating in the meteor's wake!
    for (let s = 0; s < m.emberCount; s++) {
      const idx = m.coreCount + s;
      const idx3 = idx * 3;
      const s3 = s * 3;
      if (m.emberAge[s] < 0) {
        if (headDist >= m.emitDist[s] && flightP < 0.99) {
          m.emberAge[s] = 0.001;
        } else {
          aArr[idx] = 0;
          continue;
        }
      } else {
        m.emberAge[s] += dt;
      }

      const ea = m.emberAge[s];
      const ep = ea / m.emberLife[s];
      if (ep >= 1.0) {
        aArr[idx] = 0;
        continue;
      }

      // Gently disperse outward & drift softly downward like weightless magic stardust
      const drift = 1.0 - Math.pow(1.0 - ep, 1.8);
      pArr[idx3]     = m.emitPos[s3]     + m.emberVel[s3]     * drift * m.emberLife[s];
      pArr[idx3 + 1] = m.emitPos[s3 + 1] + m.emberVel[s3 + 1] * drift * m.emberLife[s] - 0.32 * ea * ea;
      pArr[idx3 + 2] = m.emitPos[s3 + 2] + m.emberVel[s3 + 2] * drift * m.emberLife[s];

      const fadeIn = Math.min(1.0, ea / 0.06);
      const fadeOut = Math.pow(1.0 - ep, 1.45);
      aArr[idx] = fadeIn * fadeOut * 0.96;
    }

    m.geo.attributes.position.needsUpdate = true;
    m.geo.attributes.aAlpha.needsUpdate = true;
    m.uniforms.uTime.value = t;
  }

  // Gentle falling winter snow
  const sArr = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW_COUNT; i++) {
    const i3 = i * 3;
    sArr[i3 + 1] -= snowSpeed[i] * dt;
    sArr[i3] += Math.sin(t * 0.55 + snowPhase[i]) * dt * 0.25;
    sArr[i3 + 2] += Math.cos(t * 0.48 + snowPhase[i]) * dt * 0.25;
    if (sArr[i3 + 1] < -20) {
      sArr[i3 + 1] = 24;
      sArr[i3] = (Math.random() - 0.5) * 72;
      sArr[i3 + 2] = (Math.random() - 0.5) * 72;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  controls.update();
  composer.render();
}

// ==================== 14. RESIZE & RUN ====================
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  layout = getLayoutMetrics();
  camera.fov = layout.fov;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  leoGlyph.mesh.position.set(layout.leoX, layout.leoY, -18);
  LEO_RADIANT_WORLD.set(layout.leoX + 0.6, layout.leoY + 0.4, -18);
  if (!state.animActive && !state.userInteracted) {
    camera.position.set(0, layout.heroY, layout.heroZ);
    controls.target.set(0, layout.targetY, 0);
  }
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
  const pr = Math.min(window.devicePixelRatio, MAX_PR);
  renderer.setPixelRatio(pr);
  bgUniforms.uPR.value = pr;
  treeUniforms.uPR.value = pr;
  dnaUniforms.uPR.value = pr;
  auraUniforms.uPR.value = pr;
  goldenFish.uniforms.uPR.value = pr;
  goldenFish.wakeUniforms.uPR.value = pr;
  sapphireFish.uniforms.uPR.value = pr;
  sapphireFish.wakeUniforms.uPR.value = pr;
  sheldonUniforms.uPR.value = pr;
  guardianUniforms.uPR.value = pr;
  giftUniforms.uPR.value = pr;
  kittyUniforms.uPR.value = pr;
  star3D.uniforms.uPR.value = pr;
  leoGlyph.uniforms.uPR.value = pr;
  crownOrbitals.forEach((o) => (o.uniforms.uPR.value = pr));
  wideOrbitals.forEach((o) => (o.uniforms.uPR.value = pr));
  guardianOrbitals.forEach((o) => (o.uniforms.uPR.value = pr));
});

animate();
