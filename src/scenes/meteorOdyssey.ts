import * as THREE from 'three';
import { createGlowParticleMaterial } from '../engine/shaders';
import { COSMIC_SCALE_STAGES, CosmicScaleOdysseySystem } from './cosmicScaleOdyssey';
import { loadAcceleratedImage } from '../utils/cdnMirrors';

/**
 * Scene 3:「御星巡游 · 奶龙流星宇宙 (Meteor Odyssey)」
 * - Makoto-Shinkai style 4-layer crystal-core + plasma bow-shock + 54-segment iridescent silk ribbon comet!
 * - All 26 studio-cutout Nailongs — including 12 LIVE ANIMATED GIF SPRITE SHEETS playing smoothly in 3D space!
 * - True 3D Dual-Ring Holographic Starlight Portal + Custom GLSL Quantum Stardust Pixel-Dissolve Shader
 *   (ZERO fake flat dots hovering in front of a picture when camera moves!)
 * - Effortless Cinema Autopilot + 🖐 Open-Palm Relative 4-Way Joystick (corrected L/R + dramatic Up/Down climb/dive!)
 *   + ✊ Fist Warp Boost + 👌 OK Slow-Mo Orbit!
 * - Automatically transitions into Scene 4 (Cosmic Scale Odyssey) once all 26 Nailongs have been showcased!
 */

interface NailongSpec {
  id: string;
  label: string;
  src: string;
  accentHex: number;
  cols: number;
  rows: number;
  frames: number;
  fps: number;
  aspect?: number;
}

// Ordered to alternate hilarious animated GIFs & classic memes (including new bob-hair Nailong #27!)
export const NAILONG_SPECS: NailongSpec[] = [
  { id: 'nl_16_run',     label: '狂奔奶龙',           src: './nailong/nl_16_run.webp',     accentHex: 0xfb923c, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 0.686 },
  { id: 'nl_27_bobbaby', label: '乖巧波波头萌奶龙',   src: './nailong/nl_27_bobbaby.webp', accentHex: 0xfde047, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_08_exam',    label: '稳过考试学士奶龙',   src: './nailong/nl_08_exam.webp',    accentHex: 0xfde047, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_20_trio',    label: '三奶龙街舞团',       src: './nailong/nl_20_trio.webp',    accentHex: 0xfde047, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 1.095 },
  { id: 'nl_01_vest',    label: '干饭背心奶龙',       src: './nailong/nl_01_vest.webp',    accentHex: 0xfbbf24, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_19_rainbow', label: '喷彩虹奶龙',         src: './nailong/nl_19_rainbow.webp', accentHex: 0x34d399, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 1.0 },
  { id: 'nl_09_starry',  label: '星月夜飞天奶龙',     src: './nailong/nl_09_starry.webp',  accentHex: 0x60a5fa, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_25_party',   label: '派对蹦迪奶龙团',     src: './nailong/nl_25_party.webp',   accentHex: 0xf472b6, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 1.078 },
  { id: 'nl_02_agent',   label: '蓝西装特工奶龙',     src: './nailong/nl_02_agent.webp',   accentHex: 0x38bdf8, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_23_kungfu',  label: '金鸡独立奶龙',       src: './nailong/nl_23_kungfu.webp',  accentHex: 0xfbbf24, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 0.705 },
  { id: 'nl_03_aw',      label: 'AW电音口罩奶龙',     src: './nailong/nl_03_aw.webp',      accentHex: 0xa78bfa, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_17_fight',   label: '和想象敌人战斗奶龙', src: './nailong/nl_17_fight.webp',   accentHex: 0x93c5fd, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 1.302 },
  { id: 'nl_10_muscle',  label: '肌肉猛男奶龙',       src: './nailong/nl_10_muscle.webp',  accentHex: 0xfbbf24, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_18_bike',    label: '街头单车奶龙',       src: './nailong/nl_18_bike.webp',    accentHex: 0xfbbf24, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 0.75 },
  { id: 'nl_04_jutsu',   label: '结印法术奶龙',       src: './nailong/nl_04_jutsu.webp',   accentHex: 0xfb923c, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_24_dance',   label: '舞台热舞奶龙',       src: './nailong/nl_24_dance.webp',   accentHex: 0xc084fc, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 1.099 },
  { id: 'nl_11_heart',   label: '比心奶龙',           src: './nailong/nl_11_heart.webp',   accentHex: 0xf472b6, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_26_gun',     label: '突突小奶龙',         src: './nailong/nl_26_gun.webp',     accentHex: 0xfde047, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 1.084 },
  { id: 'nl_12_milk',    label: '喝野生蛋奶奶龙',     src: './nailong/nl_12_milk.webp',    accentHex: 0x38bdf8, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_22_maid',    label: '蓝发女仆奶龙',       src: './nailong/nl_22_maid.webp',    accentHex: 0x60a5fa, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 0.605 },
  { id: 'nl_05_rooster', label: '大公鸡奶龙',         src: './nailong/nl_05_rooster.webp', accentHex: 0xf43f5e, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_21_shy',     label: '害羞搓手奶龙',       src: './nailong/nl_21_shy.webp',     accentHex: 0xf9a8d4, cols: 4, rows: 2, frames: 8, fps: 10, aspect: 0.909 },
  { id: 'nl_06_ball',    label: '圆球小脚奶龙',       src: './nailong/nl_06_ball.webp',    accentHex: 0xfef08a, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_15_cute',    label: '捧脸卖萌奶龙',       src: './nailong/nl_15_cute.webp',    accentHex: 0xfef08a, cols: 2, rows: 1, frames: 2, fps: 4,  aspect: 1.043 },
  { id: 'nl_13_bob',     label: '波波头乖巧奶龙',     src: './nailong/nl_13_bob.webp',     accentHex: 0xfde68a, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_14_poop',    label: '黄金螺旋奶龙',       src: './nailong/nl_14_poop.webp',    accentHex: 0xf59e0b, cols: 1, rows: 1, frames: 1, fps: 1 },
  { id: 'nl_07_luxun',   label: '民国胡子奶龙',       src: './nailong/nl_07_luxun.webp',   accentHex: 0xe2e8f0, cols: 1, rows: 1, frames: 1, fps: 1 },
];

interface PreparedNailong {
  spec: NailongSpec;
  texture: THREE.Texture;
  aspect: number;
}

interface ActiveEncounter {
  group: THREE.Group;
  holoPlane: THREE.Mesh;
  holoMat: THREE.ShaderMaterial;
  portalOuter: THREE.Mesh;
  portalInner: THREE.Mesh;
  spec: NailongSpec;
  age: number;
  maxLife: number;
  worldPos: THREE.Vector3;
}

interface TailSpark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  size: number;
  life: number;
  maxLife: number;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return loadAcceleratedImage(src, 7000);
}

function makeSoftGlowTex(inner: string, mid: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.32, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeAnamorphicFlareTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  const hGrad = ctx.createLinearGradient(-124, 0, 124, 0);
  hGrad.addColorStop(0, 'rgba(56,189,248,0)');
  hGrad.addColorStop(0.32, 'rgba(125,211,252,0.34)');
  hGrad.addColorStop(0.5, 'rgba(255,253,242,0.88)');
  hGrad.addColorStop(0.68, 'rgba(125,211,252,0.34)');
  hGrad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 124, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const vGrad = ctx.createLinearGradient(0, -82, 0, 82);
  vGrad.addColorStop(0, 'rgba(251,191,36,0)');
  vGrad.addColorStop(0.35, 'rgba(253,224,71,0.28)');
  vGrad.addColorStop(0.5, 'rgba(255,251,235,0.78)');
  vGrad.addColorStop(0.65, 'rgba(253,224,71,0.28)');
  vGrad.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.6, 82, 0, 0, Math.PI * 2);
  ctx.fill();

  const coreG = ctx.createRadialGradient(0, 0, 1, 0, 0, 34);
  coreG.addColorStop(0, 'rgba(255,254,245,0.92)');
  coreG.addColorStop(0.28, 'rgba(253,224,71,0.42)');
  coreG.addColorStop(0.62, 'rgba(56,189,248,0.14)');
  coreG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreG;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const RIBBON_SEGMENTS = 54;

const COMET_RIBBON_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const COMET_RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uWarp;
  varying vec2 vUv;
  void main() {
    float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float coreLine = pow(max(0.0, edge), 2.1);
    float softEdge = pow(max(0.0, edge), 0.75);
    float along = pow(max(0.0, 1.0 - vUv.x), 1.45);
    float shimmer = 0.86 + 0.14 * sin(vUv.x * 26.0 - uTime * (9.0 + uWarp * 8.0));

    vec3 headGold = vec3(1.0, 0.91, 0.62);
    vec3 midCyan = vec3(0.28, 0.82, 1.0);
    vec3 tailViolet = vec3(0.76, 0.48, 0.98);

    vec3 col = mix(headGold, midCyan, smoothstep(0.04, 0.42, vUv.x));
    col = mix(col, tailViolet, smoothstep(0.42, 0.92, vUv.x));
    col += vec3(0.24, 0.22, 0.18) * coreLine * smoothstep(0.45, 0.0, vUv.x);

    float alpha = (softEdge * 0.46 + coreLine * 0.54) * along * shimmer * uOpacity * (0.76 + uWarp * 0.16);
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const BOW_SHOCK_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BOW_SHOCK_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.6);
    float tipGlow = smoothstep(0.0, 0.95, vUv.y);
    float rimFade = smoothstep(0.0, 0.35, vUv.y);
    float ripple = 0.88 + 0.12 * sin(vUv.y * 18.0 + uTime * 11.0);
    vec3 col = mix(vec3(0.25, 0.78, 1.0), vec3(1.0, 0.92, 0.68), tipGlow);
    float alpha = (0.18 + 0.62 * fresnel) * rimFade * ripple * uOpacity * 0.66;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Integrated Animated Sprite-Sheet + Quantum Stardust Pixel-Dissolve Hologram Shader!
 * - Zero fake separate dot layers: the animated Nailong ITSELF crystallizes pixel-by-pixel from sparkling gold/cyan energy!
 */
const HOLO_NAILONG_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HOLO_NAILONG_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uGrid;
  uniform float uFrame;
  uniform float uDissolve;   // 0.0 = fully solid animated Nailong, 1.0 = fully dissolved into stardust
  uniform float uOpacity;
  uniform float uTime;
  uniform vec3 uAccent;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float cols = uGrid.x;
    float rows = uGrid.y;
    float col = mod(uFrame, cols);
    float row = floor(uFrame / cols);
    // Inset cell slightly to eliminate atlas bleed between adjacent animation frames!
    vec2 insetUv = mix(vec2(0.008), vec2(0.992), vUv);
    // Three.js WebGL texture flipY=true: row 0 (top of image) is at v = 1 - 1/rows .. 1
    vec2 cellUv = vec2(
      (col + insetUv.x) / cols,
      1.0 - (row + 1.0 - insetUv.y) / rows
    );

    vec4 tex = texture2D(uMap, cellUv);
    if (tex.a < 0.04) discard;

    // Quantum stardust pixel-dissolve field (tight sparkling noise + radial wave)
    float radial = length(vUv - 0.5) * 1.25;
    float n = vnoise(vUv * 26.0 + vec2(0.0, -uTime * 1.4)) * 0.68 + hash21(floor(vUv * 72.0)) * 0.32;
    float field = clamp(n * 0.72 + (1.0 - radial) * 0.28, 0.0, 1.0);

    float cut = uDissolve * 1.12;
    if (field < cut - 0.10) discard;

    // Incandescent stardust crystallization edge band!
    float edgeSpark = smoothstep(cut - 0.10, cut + 0.08, field);
    float rimGlow = (1.0 - edgeSpark) * step(0.01, uDissolve);
    vec3 colOut = mix(tex.rgb, mix(uAccent, vec3(1.0, 0.96, 0.8), 0.55) * 1.65, rimGlow);

    // Subtle sci-fi hologram scan shimmer (very gentle so original colors stay 100% vivid!)
    float scan = 0.96 + 0.04 * sin(vUv.y * 140.0 - uTime * 7.0);
    colOut *= scan;

    float alpha = tex.a * edgeSpark * uOpacity;
    if (alpha < 0.015) discard;
    gl_FragColor = vec4(colOut, alpha);
  }
`;

export class MeteorOdysseySystem {
  public readonly group = new THREE.Group();
  private readonly assets: PreparedNailong[] = [];
  private readyPromise: Promise<void> | null = null;
  private allAssetsLoaded = false;

  public readonly meteorPos = new THREE.Vector3(0, 82, 0);
  private readonly cometVisualPos = new THREE.Vector3(0, 82, 0);
  private readonly meteorDir = new THREE.Vector3(0, 0, -1);
  private yaw = 0;
  private pitch = 0;
  private steerNormX = 0;
  private steerNormY = 0;
  private screenLateral = 0;
  private screenVertical = 0;
  private targetYawVel = 0;
  private targetPitchVel = 0;
  private currentRoll = 0;
  private warpBoost = 0;

  // Seamless One-Take Flight Phases:
  // 'NAILONG' (all 27) -> 'COSMIC_SCALE' (all 12 monumental 3D worlds)
  // -> 'EPILOGUE' (Grand Cosmic Panorama showcasing all cosmic scales simultaneously)
  // -> 'RETURN_FLIGHT' (Comet-POV curved warp dive straight back into Stage 2 Blessing Star-Sea!)
  private phase: 'NAILONG' | 'COSMIC_SCALE' | 'EPILOGUE' | 'RETURN_FLIGHT' = 'NAILONG';
  private epilogueTriggered = false;
  private epilogueElapsed = 0;
  private epilogueSpeedMul = 1.0;
  private cosmicScaleSystem: CosmicScaleOdysseySystem | null = null;
  private nextScaleIdx = 0;
  private activeScaleFlybys: Array<{
    stageIdx: number;
    group: THREE.Group;
    worldPos: THREE.Vector3;
    age: number;
    maxLife: number;
    baseScale: number;
  }> = [];

  // Grand Cosmic Panorama amphitheater (all iconic scales visible together behind Epilogue!)
  private panoramaItems: Array<{
    stageIdx: number;
    group: THREE.Group;
    offsetRight: number;
    offsetUp: number;
    offsetForward: number;
    baseScale: number;
  }> = [];
  private readonly panoramaCenter = new THREE.Vector3();
  private readonly panoramaForward = new THREE.Vector3(0, 0, -1);
  private readonly panoramaRight = new THREE.Vector3(1, 0, 0);
  private readonly panoramaUp = new THREE.Vector3(0, 1, 0);

  // Comet-POV Flight trajectory (Stage 1->2 Ascent, Stage 3->2 Return, Stage 2/3->1 Comet Descent!)
  private returnProgress = 0;
  private returnDuration = 3.6;
  private flightMode: 'NONE' | 'EPILOGUE_RETURN' | 'VILLAGE_ASCENT' | 'VILLAGE_DESCENT' = 'NONE';
  private cometAlreadyVisibleAtStart = false;
  private descentStartedFromStarfield = false;
  private materializeIgniteAt = 0.22;
  private materializeFired = false;
  private onMaterializeIgnite: (() => void) | null = null;
  private onReturnComplete: (() => void) | null = null;
  private readonly returnP0 = new THREE.Vector3();
  private readonly returnP1 = new THREE.Vector3();
  private readonly returnP2 = new THREE.Vector3();
  private readonly returnP3 = new THREE.Vector3(0, 32, -4);
  private readonly returnEndCamPos = new THREE.Vector3(0, 32.92, 23.98);
  private readonly returnEndLookPos = new THREE.Vector3(0, 32, -4);
  private readonly camP1 = new THREE.Vector3();
  private readonly camP2 = new THREE.Vector3();
  private readonly returnCamStart = new THREE.Vector3();
  private readonly returnLookStart = new THREE.Vector3();
  private readonly tmpBezierA = new THREE.Vector3();
  private readonly tmpBezierB = new THREE.Vector3();
  private readonly tmpBezierTan = new THREE.Vector3();
  private readonly holoWarmupMesh: THREE.Mesh;

  private readonly meteorHeadGroup = new THREE.Group();
  private readonly meteorCoreMesh: THREE.Mesh;
  private readonly bowShockMat: THREE.ShaderMaterial;
  private readonly flareSprite: THREE.Sprite;
  private readonly haloSprite: THREE.Sprite;
  private readonly meteorLight: THREE.PointLight;
  private readonly haloTex: THREE.CanvasTexture;
  private readonly flareTex: THREE.CanvasTexture;

  private readonly ribbonHistory: THREE.Vector3[] = [];
  private readonly ribbonGeo: THREE.BufferGeometry;
  private readonly ribbonMat: THREE.ShaderMaterial;
  private readonly ribbonPosAttr: THREE.BufferAttribute;
  private readonly tmpRibbonSide = new THREE.Vector3();
  private readonly tmpRibbonTan = new THREE.Vector3();
  private readonly tmpRibbonToCam = new THREE.Vector3();
  private readonly tmpHeadQuat = new THREE.Quaternion();
  private readonly unitY = new THREE.Vector3(0, 1, 0);

  private readonly tailSparks: TailSpark[] = [];
  private readonly tailGeo: THREE.BufferGeometry;
  private readonly tailMat: THREE.ShaderMaterial;
  private tailCursor = 0;
  private tailEmitAccum = 0;
  private hadActiveTailSparks = false;

  private readonly tunnelPoints: THREE.Points;
  private readonly tunnelGeo: THREE.BufferGeometry;
  private readonly tunnelMat: THREE.ShaderMaterial;
  private readonly tunnelUniforms = {
    uMeteorPos: { value: new THREE.Vector3(0, 82, 0) },
    uOpacity: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
  };

  private readonly encounters: ActiveEncounter[] = [];
  private nextNailongIdx = 0;
  private spawnedThisRun = 0;
  private spawnDistAccum = 0;
  private active = false;
  private fadeAlpha = 0;
  private lastSpawnedLabel = '';

  public readonly chaseCamPos = new THREE.Vector3(0, 84, 12);
  public readonly chaseCamLook = new THREE.Vector3(0, 82, -16);
  private readonly tmpForward = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();

  constructor() {
    this.group.visible = false;
    this.haloTex = makeSoftGlowTex('rgba(255,248,214,0.85)', 'rgba(56,189,248,0.28)');
    this.flareTex = makeAnamorphicFlareTex();

    // 1. Refined 4-Layer Makoto-Shinkai Comet Head
    this.meteorCoreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.94 })
    );

    const coneGeo = new THREE.ConeGeometry(0.42, 2.35, 20, 1, true);
    coneGeo.translate(0, -1.05, 0);
    this.bowShockMat = new THREE.ShaderMaterial({
      vertexShader: BOW_SHOCK_VERT,
      fragmentShader: BOW_SHOCK_FRAG,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const bowShockCone = new THREE.Mesh(coneGeo, this.bowShockMat);

    this.flareSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.flareTex,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.flareSprite.scale.set(4.0, 4.0, 1);

    this.haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.haloTex,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.haloSprite.scale.set(2.3, 2.3, 1);

    this.meteorLight = new THREE.PointLight(0xfde68a, 6.5, 28, 1.5);
    this.meteorHeadGroup.add(this.meteorCoreMesh, bowShockCone, this.flareSprite, this.haloSprite, this.meteorLight);
    this.meteorHeadGroup.position.copy(this.meteorPos);
    this.group.add(this.meteorHeadGroup);

    // 1b. Continuous Iridescent Silk Comet Tail Ribbon
    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      this.ribbonHistory.push(new THREE.Vector3(0, 82, i * 0.28));
    }
    const rPos = new Float32Array(RIBBON_SEGMENTS * 2 * 3);
    const rUv = new Float32Array(RIBBON_SEGMENTS * 2 * 2);
    const rIndices: number[] = [];
    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      const u = i / (RIBBON_SEGMENTS - 1);
      rUv[i * 4] = u;
      rUv[i * 4 + 1] = 0;
      rUv[i * 4 + 2] = u;
      rUv[i * 4 + 3] = 1;
      if (i < RIBBON_SEGMENTS - 1) {
        const a = i * 2;
        rIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    this.ribbonGeo = new THREE.BufferGeometry();
    this.ribbonPosAttr = new THREE.BufferAttribute(rPos, 3);
    this.ribbonPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.ribbonGeo.setAttribute('position', this.ribbonPosAttr);
    this.ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
    this.ribbonGeo.setIndex(rIndices);
    this.ribbonMat = new THREE.ShaderMaterial({
      vertexShader: COMET_RIBBON_VERT,
      fragmentShader: COMET_RIBBON_FRAG,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uWarp: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const ribbonMesh = new THREE.Mesh(this.ribbonGeo, this.ribbonMat);
    ribbonMesh.frustumCulled = false;
    this.group.add(ribbonMesh);

    // 2. 2,200-Particle Shedding Comet Tail Pool
    const tailCount = 2200;
    const tPos = new Float32Array(tailCount * 3);
    const tCol = new Float32Array(tailCount * 3);
    const tSize = new Float32Array(tailCount);
    const tAlpha = new Float32Array(tailCount);
    for (let i = 0; i < tailCount; i++) {
      tPos[i * 3 + 1] = -9999;
      this.tailSparks.push({
        active: false, x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0,
        r: 1, g: 0.9, b: 0.5, size: 1.4, life: 0, maxLife: 1.0,
      });
    }
    this.tailGeo = new THREE.BufferGeometry();
    const tailPosAttr = new THREE.BufferAttribute(tPos, 3);
    const tailColAttr = new THREE.BufferAttribute(tCol, 3);
    const tailSizeAttr = new THREE.BufferAttribute(tSize, 1);
    const tailAlphaAttr = new THREE.BufferAttribute(tAlpha, 1);
    tailPosAttr.setUsage(THREE.DynamicDrawUsage);
    tailColAttr.setUsage(THREE.DynamicDrawUsage);
    tailSizeAttr.setUsage(THREE.DynamicDrawUsage);
    tailAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.tailGeo.setAttribute('position', tailPosAttr);
    this.tailGeo.setAttribute('aColor', tailColAttr);
    this.tailGeo.setAttribute('aSize', tailSizeAttr);
    this.tailGeo.setAttribute('aAlpha', tailAlphaAttr);
    this.tailMat = createGlowParticleMaterial(0.76, 1.05);
    const tailPoints = new THREE.Points(this.tailGeo, this.tailMat);
    tailPoints.frustumCulled = false;
    this.group.add(tailPoints);

    // 3. 720 GPU-Driven Multi-Hue Warp Star-Tunnel (ZERO per-frame JS loop or GPU VBO upload!)
    const tunCount = 720;
    const tunOffsets = new Float32Array(tunCount * 3);
    const tunCol = new Float32Array(tunCount * 3);
    const tunSize = new Float32Array(tunCount);
    const starPalette = [
      new THREE.Color('#fffbeb'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#fbcfe8'),
      new THREE.Color('#fde047'),
      new THREE.Color('#a78bfa'),
    ];
    for (let i = 0; i < tunCount; i++) {
      tunOffsets[i * 3] = (Math.random() - 0.5) * 90;
      tunOffsets[i * 3 + 1] = (Math.random() - 0.5) * 70;
      tunOffsets[i * 3 + 2] = (Math.random() - 0.5) * 110;
      const c = starPalette[i % starPalette.length];
      tunCol[i * 3] = c.r; tunCol[i * 3 + 1] = c.g; tunCol[i * 3 + 2] = c.b;
      tunSize[i] = 1.4 + Math.random() * 2.2;
    }
    this.tunnelGeo = new THREE.BufferGeometry();
    this.tunnelGeo.setAttribute('position', new THREE.BufferAttribute(tunOffsets, 3));
    this.tunnelGeo.setAttribute('aColor', new THREE.BufferAttribute(tunCol, 3));
    this.tunnelGeo.setAttribute('aSize', new THREE.BufferAttribute(tunSize, 1));
    this.tunnelMat = new THREE.ShaderMaterial({
      uniforms: this.tunnelUniforms,
      vertexShader: /* glsl */ `
        uniform vec3 uMeteorPos;
        uniform float uPixelRatio;
        attribute vec3 aColor;
        attribute float aSize;
        varying vec3 vColor;
        void main() {
          vec3 box = vec3(90.0, 70.0, 110.0);
          vec3 halfBox = box * 0.5;
          vec3 wrapped = mod(position - uMeteorPos + halfBox, box) - halfBox + uMeteorPos;
          vColor = aColor;
          vec4 mvPos = modelViewMatrix * vec4(wrapped, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = clamp(aSize * 1.15 * uPixelRatio * (260.0 / max(1.0, -mvPos.z)), 1.0, 48.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r = length(d);
          if (r > 0.5) discard;
          float core = exp(-r * r * 18.0);
          float halo = smoothstep(0.5, 0.0, r);
          gl_FragColor = vec4(vColor * (0.92 + 0.65 * core), (halo * 0.55 + core * 0.45) * 0.82 * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.tunnelPoints = new THREE.Points(this.tunnelGeo, this.tunnelMat);
    this.tunnelPoints.frustumCulled = false;
    this.group.add(this.tunnelPoints);

    // Zero-size hidden warmup mesh so renderer.compile() compiles HOLO_NAILONG shader during INTRO (0ms hitch on Nailong #1!)
    const warmMat = new THREE.ShaderMaterial({
      vertexShader: HOLO_NAILONG_VERT,
      fragmentShader: HOLO_NAILONG_FRAG,
      uniforms: {
        uMap: { value: this.haloTex },
        uGrid: { value: new THREE.Vector2(1, 1) },
        uFrame: { value: 0 },
        uDissolve: { value: 1.0 },
        uOpacity: { value: 0.0 },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(0x38bdf8) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.holoWarmupMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.001, 0.001), warmMat);
    this.holoWarmupMesh.position.set(0, -9999, 0);
    this.holoWarmupMesh.frustumCulled = false;
    this.group.add(this.holoWarmupMesh);
  }

  /** Lazy-start preloading all 26 animated Nailong cutouts AFTER village.glb finishes so mobile loads 4x faster! */
  public startPreloading(): Promise<void> {
    if (!this.readyPromise) {
      this.readyPromise = this.loadAllNailongAssets();
    }
    return this.readyPromise;
  }

  private async loadAllNailongAssets(): Promise<void> {
    const embedded = (window as unknown as { __EMBEDDED_NAILONG_ASSETS__?: Record<string, string> })
      .__EMBEDDED_NAILONG_ASSETS__;
    // Load sequentially in small batches of 4 so mobile connections never choke!
    for (let start = 0; start < NAILONG_SPECS.length; start += 4) {
      const batch = NAILONG_SPECS.slice(start, start + 4);
      const loaded = await Promise.all(
        batch.map(async (spec) => {
          try {
            const src = embedded?.[spec.id] ?? spec.src;
            const img = await loadImg(src);
            const tex = new THREE.Texture(img);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.needsUpdate = true;
            const aspect = spec.aspect ?? (img.width / spec.cols) / Math.max(1, img.height / spec.rows);
            return { spec, texture: tex, aspect };
          } catch (err) {
            console.warn('[MeteorOdyssey] Failed to load', spec.id, err);
            return null;
          }
        })
      );
      for (const item of loaded) {
        if (item) this.assets.push(item);
      }
    }
    this.allAssetsLoaded = true;
  }

  public whenReady(): Promise<void> {
    return this.startPreloading();
  }

  public async warmUpTextures(renderer: THREE.WebGLRenderer): Promise<void> {
    await this.startPreloading();
    renderer.initTexture(this.haloTex);
    renderer.initTexture(this.flareTex);
    for (let i = 0; i < Math.min(8, this.assets.length); i++) {
      renderer.initTexture(this.assets[i].texture);
    }
  }

  public setPixelRatio(ratio: number) {
    this.tailMat.uniforms.uPixelRatio.value = ratio;
    this.tunnelUniforms.uPixelRatio.value = ratio;
  }

  public attachCosmicScale(scaleSys: CosmicScaleOdysseySystem) {
    this.cosmicScaleSystem = scaleSys;
  }

  /** Smoothly warp the SAME flying comet directly into the 12-stage Cosmic Scale corridor (zero cut!) */
  public jumpToCosmicScalePhase(onNotice?: (label: string, worldPos: THREE.Vector3, hex: number) => void) {
    this.phase = 'COSMIC_SCALE';
    this.epilogueTriggered = false;
    this.epilogueElapsed = 0;
    this.epilogueSpeedMul = 1.0;
    this.onReturnComplete = null;
    this.nextScaleIdx = 0;
    this.spawnDistAccum = 64; // Spawn Moon immediately ahead along the meteor's live flight vector!
    this.clearPanoramaItems();
    this.clearActiveScaleFlybys();
    onNotice?.('🪐 跃迁进入宇宙尺度长廊 · 月球 → 930 亿光年可观测宇宙', this.meteorPos.clone(), 0x38bdf8);
  }

  public getPhase(): 'NAILONG' | 'COSMIC_SCALE' | 'EPILOGUE' | 'RETURN_FLIGHT' {
    return this.phase;
  }

  public isReturningToStarSea(): boolean {
    return this.active && this.phase === 'RETURN_FLIGHT';
  }

  public isCometTransitionActive(): boolean {
    return this.active && this.phase === 'RETURN_FLIGHT';
  }

  /** C² quintic 0->1 progress of any active comet transition (keeps backdrop anchor mathematically lock-stepped!) */
  public getReturnEase(): number {
    if (!this.isCometTransitionActive()) return 0;
    const t = this.returnProgress;
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  public isVillageAscentActive(): boolean {
    return this.active && this.phase === 'RETURN_FLIGHT' && this.flightMode === 'VILLAGE_ASCENT';
  }

  public isVillageDescentActive(): boolean {
    return this.active && this.phase === 'RETURN_FLIGHT' && this.flightMode === 'VILLAGE_DESCENT';
  }

  /** Smooth 1.0 -> 0.44 soften for the Floating Sky Island below so it stays dreamily visible beneath Stage 2 Star-Sea! */
  public getAscentVillageFade(): number {
    if (!this.isVillageAscentActive()) return 0.44;
    return THREE.MathUtils.lerp(1.0, 0.44, THREE.MathUtils.smoothstep(this.returnProgress, 0.08, 0.72));
  }

  /** Smooth 0.44 -> 1.0 brighten when diving back to the already-visible Floating Sky Island from Stage 2 Star-Sea! */
  public getDescentVillageFade(): number {
    if (!this.isVillageDescentActive() || !this.descentStartedFromStarfield) return -1;
    return THREE.MathUtils.lerp(0.44, 1.0, THREE.MathUtils.smoothstep(this.returnProgress, 0.12, 0.78));
  }

  public isDescentFromStarfield(): boolean {
    return this.isVillageDescentActive() && this.descentStartedFromStarfield;
  }

  /** Smooth 0->1 sky-to-cosmos progression during Stage 1 -> Stage 2 comet ascent */
  public getAscentCosmosBlend(): number {
    if (!this.isVillageAscentActive()) return 1.0;
    return THREE.MathUtils.smoothstep(this.returnProgress, 0.10, 0.72);
  }

  /** Smooth 1->0 cosmos-to-village-night transition during Stage 2/3 -> Stage 1 comet descent */
  public getDescentCosmosBlend(): number {
    if (!this.isVillageDescentActive()) return 0;
    return 1.0 - THREE.MathUtils.smoothstep(this.returnProgress, 0.24, 0.86);
  }

  /** Smooth 1.0 -> 0.28 Star-Sea blessing soften during Stage 2 -> Stage 1 descent (or 0 -> 0.28 from Stage 3 deep space!) */
  public getDescentStarfieldFade(): number {
    if (!this.isVillageDescentActive()) return 0;
    if (this.descentStartedFromStarfield) {
      return THREE.MathUtils.lerp(1.0, 0.28, THREE.MathUtils.smoothstep(this.returnProgress, 0.12, 0.78));
    }
    return THREE.MathUtils.lerp(0.0, 0.28, THREE.MathUtils.smoothstep(this.returnProgress, 0.45, 0.92));
  }

  /** Smooth preview factor so Stage 2's Blessing Star-Sea flows continuously from Stage 1's 0.28 overhead river -> 1.0! */
  public getReturnStarfieldPreview(): number {
    if (!this.active || this.phase !== 'RETURN_FLIGHT') return 0;
    if (this.flightMode === 'VILLAGE_DESCENT') return this.getDescentStarfieldFade();
    if (this.flightMode === 'VILLAGE_ASCENT') {
      return THREE.MathUtils.lerp(0.28, 1.0, THREE.MathUtils.smoothstep(this.returnProgress, 0.12, 0.84));
    }
    return THREE.MathUtils.smoothstep(this.returnProgress, 0.26, 0.94);
  }

  /**
   * Unveil ALL iconic cosmic scales together in one sweeping 3D Grand Cosmic Panorama
   * behind the poetic epilogue (Observable Universe + Laniakea + Milky Way + Local Group + Solar System + Earth & Moon!)
   */
  private enterCosmicPanorama() {
    this.clearActiveScaleFlybys();
    this.clearPanoramaItems();
    this.epilogueElapsed = 0;

    this.panoramaForward.copy(this.meteorDir).normalize();
    this.panoramaRight.crossVectors(this.panoramaForward, THREE.Object3D.DEFAULT_UP).normalize();
    if (this.panoramaRight.lengthSq() < 0.01) this.panoramaRight.set(1, 0, 0);
    this.panoramaUp.crossVectors(this.panoramaRight, this.panoramaForward).normalize();
    this.panoramaCenter.copy(this.meteorPos).addScaledVector(this.panoramaForward, 36.0);

    if (!this.cosmicScaleSystem) return;
    const layout: Array<{ stageIdx: number; right: number; up: number; fwd: number; scale: number }> = [
      // 1) Center-Deep Majestic Dome: 93 Billion Light-Year Observable Universe + CMB + Cosmic Web
      { stageIdx: 11, right: 0.0, up: 1.8, fwd: 18.0, scale: 1.92 },
      // 2) Upper-Left Cosmic Rivers: Laniakea Supercluster
      { stageIdx: 9, right: -25.0, up: 10.5, fwd: 8.0, scale: 1.08 },
      // 3) Right Grand Spiral: Milky Way Galaxy
      { stageIdx: 6, right: 24.0, up: 5.5, fwd: 3.0, scale: 1.15 },
      // 4) Upper-Center-Right Deep Cluster: Virgo / Local Group
      { stageIdx: 7, right: 9.5, up: 13.0, fwd: 10.0, scale: 0.92 },
      // 5) Lower-Left Orbital Jewel: Solar System & Blazing Sun
      { stageIdx: 3, right: -17.5, up: -7.8, fwd: -6.5, scale: 0.78 },
      // 6) Foreground-Right Warm Home: Blue Marble Earth & Moon nestled inside 93B ly cosmos
      { stageIdx: 1, right: 14.2, up: -6.8, fwd: -11.5, scale: 0.76 },
      { stageIdx: 0, right: 19.8, up: -4.4, fwd: -13.0, scale: 0.40 },
    ];

    for (const item of layout) {
      const grp = this.cosmicScaleSystem.getStageGroup(item.stageIdx);
      if (!grp) continue;
      this.group.add(grp);
      grp.visible = true;
      grp.position
        .copy(this.panoramaCenter)
        .addScaledVector(this.panoramaRight, item.right)
        .addScaledVector(this.panoramaUp, item.up)
        .addScaledVector(this.panoramaForward, item.fwd);
      grp.scale.setScalar(0.02);
      this.panoramaItems.push({
        stageIdx: item.stageIdx,
        group: grp,
        offsetRight: item.right,
        offsetUp: item.up,
        offsetForward: item.fwd,
        baseScale: item.scale,
      });
    }
  }

  private clearPanoramaItems() {
    for (const item of this.panoramaItems) {
      item.group.visible = false;
      item.group.scale.setScalar(1);
      item.group.position.set(0, 0, 0);
      this.cosmicScaleSystem?.group.add(item.group);
    }
    this.panoramaItems = [];
  }

  /** Gracefully dissolve any visible Nailong portals & Cosmic Scale planets instead of deleting them in 1 frame! */
  private softDissolveActiveContent() {
    for (const enc of this.encounters) {
      if (enc.age < enc.maxLife - 0.85) enc.age = enc.maxLife - 0.85;
    }
    for (const f of this.activeScaleFlybys) {
      if (f.age < f.maxLife - 0.95) f.age = f.maxLife - 0.95;
    }
  }

  /**
   * Launch Stage 3 Meteor Odyssey directly in front of the live Stage 2 camera (ZERO camera teleport, ZERO sky jump!):
   * The golden comet awakens 11.4m ahead of your eyes and smoothly accelerates into the Nailong & Cosmic Scale corridor!
   */
  public launchFromLiveCamera(camPos: THREE.Vector3, camLook: THREE.Vector3) {
    void this.startPreloading();
    this.clearPanoramaItems();
    this.clearActiveScaleFlybys();
    this.clearEncounters();

    const fwd = this.tmpForward.copy(camLook).sub(camPos);
    if (fwd.lengthSq() < 1e-5) fwd.set(0, 0, -1);
    else fwd.normalize();

    this.yaw = Math.atan2(fwd.x, -fwd.z);
    this.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(fwd.y, -0.92, 0.92)), -0.42, 0.42);
    const cosP = Math.cos(this.pitch);
    this.meteorDir.set(Math.sin(this.yaw) * cosP, Math.sin(this.pitch), -Math.cos(this.yaw) * cosP).normalize();

    this.tmpRight.crossVectors(this.meteorDir, THREE.Object3D.DEFAULT_UP).normalize();
    if (this.tmpRight.lengthSq() < 0.01) this.tmpRight.set(1, 0, 0);
    this.tmpUp.crossVectors(this.tmpRight, this.meteorDir).normalize();

    // Place comet exactly where the third-person chase camera naturally frames it -> 0.000mm camera jump!
    this.meteorPos
      .copy(camPos)
      .addScaledVector(this.meteorDir, 11.4)
      .addScaledVector(this.tmpUp, -2.0);
    this.cometVisualPos.copy(this.meteorPos);

    this.chaseCamPos.copy(camPos);
    this.chaseCamLook.copy(camLook);

    for (let i = 0; i < this.ribbonHistory.length; i++) {
      this.ribbonHistory[i].copy(this.cometVisualPos).addScaledVector(this.meteorDir, -i * 0.14);
    }

    this.steerNormX = 0;
    this.steerNormY = 0;
    this.screenLateral = 0;
    this.screenVertical = 0;
    this.targetYawVel = 0;
    this.targetPitchVel = 0;
    this.currentRoll = 0;
    this.warpBoost = 0;
    this.phase = 'NAILONG';
    this.flightMode = 'NONE';
    this.cometAlreadyVisibleAtStart = false;
    this.materializeFired = false;
    this.onMaterializeIgnite = null;
    this.onReturnComplete = null;
    this.epilogueTriggered = false;
    this.epilogueElapsed = 0;
    this.epilogueSpeedMul = 1.0;
    this.nextNailongIdx = 0;
    this.spawnedThisRun = 0;
    this.nextScaleIdx = 0;
    this.spawnDistAccum = 11.5; // First Nailong arrives smoothly ~0.85s after departure!
    this.active = true;
    this.group.visible = true;
    this.fadeAlpha = 0.0; // Fades comet smoothly in from 0 -> 1 (ZERO Frame-0 pop!)
  }

  /**
   * Launch a silky C² Third-Person Comet-POV Return Flight from ANY Stage 3 phase (Nailong, Cosmic Scale, or Epilogue)
   * straight into Stage 2's Cosmic Blessing Star-Sea (ZERO hard cut, ZERO 1-frame delete, exact 0.000mm camera handoff!)
   */
  public startReturnFlightToStarSea(
    starSeaCenter: THREE.Vector3,
    endCamPos: THREE.Vector3,
    onComplete: () => void,
    durationSec = 3.5,
    liveCamPos?: THREE.Vector3,
    liveCamLook?: THREE.Vector3
  ) {
    this.softDissolveActiveContent();
    this.active = true;
    this.group.visible = true;
    this.cometAlreadyVisibleAtStart = this.fadeAlpha > 0.45;
    this.fadeAlpha = Math.max(this.fadeAlpha, 0.85);
    this.phase = 'RETURN_FLIGHT';
    this.flightMode = 'EPILOGUE_RETURN';
    this.materializeFired = false;
    this.onMaterializeIgnite = null;
    this.returnProgress = 0;
    this.returnDuration = durationSec;
    this.onReturnComplete = onComplete;
    this.warpBoost = 0;
    this.steerNormX = 0;
    this.steerNormY = 0;

    const effCamStart = liveCamPos ? liveCamPos.clone() : this.chaseCamPos.clone();
    const effLookStart = liveCamLook ? liveCamLook.clone() : this.chaseCamLook.clone();
    this.chaseCamPos.copy(effCamStart);
    this.chaseCamLook.copy(effLookStart);
    this.returnCamStart.copy(effCamStart);
    this.returnLookStart.copy(effLookStart);
    this.returnEndCamPos.copy(endCamPos);
    this.returnEndLookPos.copy(starSeaCenter);

    const liveFwd = this.tmpForward.copy(effLookStart).sub(effCamStart);
    if (liveFwd.lengthSq() < 1e-5) liveFwd.copy(this.meteorDir);
    else liveFwd.normalize();
    const liveRight = this.tmpRight.crossVectors(liveFwd, THREE.Object3D.DEFAULT_UP).normalize();
    if (liveRight.lengthSq() < 0.01) liveRight.set(1, 0, 0);
    const liveUp = this.tmpUp.crossVectors(liveRight, liveFwd).normalize();

    const camDist = effCamStart.distanceTo(endCamPos);
    const leadPush = Math.min(34.0, Math.max(12.0, camDist * 0.28));
    this.camP1
      .copy(effCamStart)
      .addScaledVector(liveFwd, leadPush)
      .addScaledVector(liveRight, 9.5)
      .addScaledVector(liveUp, 5.0);
    this.camP2.set(endCamPos.x - 7.5, endCamPos.y + 4.8, endCamPos.z + 20.0);

    this.returnP0.copy(this.cometVisualPos);
    this.returnP3.copy(starSeaCenter);
    const spanDist = Math.max(35, this.returnP0.distanceTo(this.returnP3));
    const toTarget = this.tmpLook.copy(this.returnP3).sub(this.returnP0).normalize();
    this.returnP1
      .copy(this.returnP0)
      .addScaledVector(liveRight, 11.0)
      .addScaledVector(liveUp, 6.0)
      .addScaledVector(toTarget, spanDist * 0.34);
    this.returnP2.set(starSeaCenter.x, starSeaCenter.y + 4.2, starSeaCenter.z + 28.0);
  }

  /**
   * Stage 1 (Floating Sky Island) -> Stage 2 (Cosmic Blessing Star-Sea) C² Blazing Comet Ascent:
   * Ignites our signature golden-cyan comet right ahead of the live camera & sweeps smoothly upward
   * on a C² quintic spline directly into the 369-blessing galaxy (ZERO hard cut, 0.000mm snap!)
   */
  public startVillageToStarSeaAscent(
    cometStart: THREE.Vector3,
    camStart: THREE.Vector3,
    lookStart: THREE.Vector3,
    starSeaCenter: THREE.Vector3,
    endCamPos: THREE.Vector3,
    onComplete: () => void,
    durationSec = 3.4
  ) {
    this.clearPanoramaItems();
    this.clearActiveScaleFlybys();
    this.clearEncounters();
    this.active = true;
    this.group.visible = true;
    this.cometAlreadyVisibleAtStart = false;
    this.fadeAlpha = 1.0;
    this.phase = 'RETURN_FLIGHT';
    this.flightMode = 'VILLAGE_ASCENT';
    this.materializeFired = false;
    this.onMaterializeIgnite = null;
    this.returnProgress = 0;
    this.returnDuration = durationSec;
    this.onReturnComplete = onComplete;
    this.warpBoost = 0;
    this.steerNormX = 0;
    this.steerNormY = 0;

    this.meteorPos.copy(cometStart);
    this.cometVisualPos.copy(cometStart);
    this.meteorDir.set(0.32, 0.68, -0.66).normalize();
    for (let i = 0; i < this.ribbonHistory.length; i++) {
      this.ribbonHistory[i].copy(cometStart);
    }

    this.returnP0.copy(cometStart);
    this.returnP1.set(cometStart.x + 14.0, cometStart.y + 11.5, cometStart.z - 8.0);
    this.returnP2.set(starSeaCenter.x - 4.0, starSeaCenter.y + 4.5, starSeaCenter.z + 26.0);
    this.returnP3.copy(starSeaCenter);

    // Smooth outward-lifting C² cubic Bezier camera crane from exact live camStart -> endCamPos!
    this.camP1.lerpVectors(camStart, endCamPos, 0.32).add(new THREE.Vector3(8.5, 4.5, 6.0));
    this.camP2.lerpVectors(camStart, endCamPos, 0.72).add(new THREE.Vector3(-4.5, 5.0, 9.0));

    this.chaseCamPos.copy(camStart);
    this.chaseCamLook.copy(lookStart);
    this.returnCamStart.copy(camStart);
    this.returnLookStart.copy(lookStart);
    this.returnEndCamPos.copy(endCamPos);
    this.returnEndLookPos.copy(starSeaCenter);
  }

  private clearEncounters() {
    for (const enc of this.encounters) {
      this.group.remove(enc.group);
      enc.holoPlane.geometry.dispose();
      enc.holoMat.dispose();
      enc.portalOuter.geometry.dispose();
      (enc.portalOuter.material as THREE.Material).dispose();
      enc.portalInner.geometry.dispose();
      (enc.portalInner.material as THREE.Material).dispose();
    }
    this.encounters.length = 0;
  }

  /**
   * Stage 2 / Stage 3 -> Stage 1 Fluid C² Orbital-Crane Comet Descent + Particle-to-Solid Village Reveal:
   * - ALWAYS starts from the EXACT live camera position (EVEN from 1,000m deep in Stage 3 -> ZERO Frame-0 teleport!)
   * - Any visible Nailongs / Cosmic Scale planets dissolve gracefully instead of vanishing in 1 frame!
   * - Comet swoops smoothly IN FRONT OF THE CAMERA around the Floating Sky Island & Wolf Castle,
   *   igniting the 18,000-particle cyber-blueprint materialization with ZERO cloud-sea flash!
   */
  public startCometDescentToVillage(
    cometStart: THREE.Vector3,
    camStart: THREE.Vector3,
    lookStart: THREE.Vector3,
    villageTarget: THREE.Vector3,
    endCamPos: THREE.Vector3,
    endCamLook: THREE.Vector3,
    onMaterializeIgnite: () => void,
    onComplete: () => void,
    fromStarfield = false
  ) {
    const wasLiveMeteor = this.active && this.fadeAlpha > 0.35;
    this.softDissolveActiveContent();

    this.active = true;
    this.group.visible = true;
    this.cometAlreadyVisibleAtStart = wasLiveMeteor;
    this.descentStartedFromStarfield = fromStarfield;
    this.fadeAlpha = 1.0;
    this.phase = 'RETURN_FLIGHT';
    this.flightMode = 'VILLAGE_DESCENT';
    this.materializeFired = false;
    this.onMaterializeIgnite = onMaterializeIgnite;
    this.returnProgress = 0;
    this.onReturnComplete = onComplete;
    this.warpBoost = 0;
    this.steerNormX = 0;
    this.steerNormY = 0;

    const camDist = camStart.distanceTo(endCamPos);
    const farDeepSpace = camDist > 95.0;
    this.returnDuration = farDeepSpace ? 2.95 : 2.55;
    this.materializeIgniteAt = farDeepSpace ? 0.34 : 0.22;

    if (farDeepSpace) {
      // Silky warp-home C² cubic Bezier from EXACT live deep-space camera -> graceful orbital arrival above Island!
      const liveFwd = this.tmpForward.copy(lookStart).sub(camStart);
      if (liveFwd.lengthSq() < 1e-5) liveFwd.set(0, 0, -1);
      else liveFwd.normalize();
      const lead = Math.min(44.0, camDist * 0.24);
      this.camP1.copy(camStart).addScaledVector(liveFwd, lead).add(new THREE.Vector3(10.0, 8.0, 0));
      this.camP2.set(endCamPos.x + 16.0, endCamPos.y + 18.0, endCamPos.z + 24.0);

      // Comet flies continuously from its live position straight through the warp dive & across the island!
      const cStart = wasLiveMeteor ? this.cometVisualPos.clone() : cometStart.clone();
      this.returnP0.copy(cStart);
      this.returnP1.copy(cStart).addScaledVector(liveFwd, lead * 0.85).add(new THREE.Vector3(-12.0, 6.0, 0));
      this.returnP2.set(-14.0, 15.5, -4.0);
      this.returnP3.set(villageTarget.x + 15.0, villageTarget.y + 13.5, villageTarget.z - 6.0);
      if (!wasLiveMeteor) {
        this.meteorPos.copy(this.returnP0);
        this.cometVisualPos.copy(this.returnP0);
        for (let i = 0; i < this.ribbonHistory.length; i++) this.ribbonHistory[i].copy(this.returnP0);
      }
    } else {
      // Smooth outward-curving orbital crane sweep from exact Stage 2 Star-Sea camera -> Stage 1 Island!
      this.camP1.lerpVectors(camStart, endCamPos, 0.34).add(new THREE.Vector3(9.5, 5.5, 9.5));
      this.camP2.lerpVectors(camStart, endCamPos, 0.70).add(new THREE.Vector3(7.5, 3.0, 8.5));

      this.returnP0.copy(cometStart);
      this.returnP1.set(-15.5, 19.5, -2.0);
      this.returnP2.set(9.5, 11.5, -5.5);
      this.returnP3.set(villageTarget.x + 15.0, villageTarget.y + 13.5, villageTarget.z - 6.0);
      this.meteorPos.copy(this.returnP0);
      this.cometVisualPos.copy(this.returnP0);
      this.meteorDir.copy(this.returnP1).sub(this.returnP0).normalize();
      for (let i = 0; i < this.ribbonHistory.length; i++) {
        this.ribbonHistory[i].copy(this.returnP0);
      }
    }

    this.chaseCamPos.copy(camStart);
    this.chaseCamLook.copy(lookStart);
    this.returnCamStart.copy(camStart);
    this.returnLookStart.copy(lookStart);
    this.returnEndCamPos.copy(endCamPos);
    this.returnEndLookPos.copy(endCamLook);
  }

  /**
   * Single-Active-Plaque & Planet-Passed Dismissal Policy:
   * - ONLY the latest active cosmic monument displays its 3D plaque (older flybys hide immediately -> ZERO overlap!)
   * - Smoothly vanishes as soon as the celestial body sweeps past the camera OR finishes its ~6.2s reading window!
   */
  private computePlaqueState(
    flyby: { worldPos: THREE.Vector3; age: number; maxLife: number },
    isLatest: boolean,
    camera: THREE.Camera
  ): { hidePlaque: boolean; plaqueOpacity: number } {
    if (!isLatest) return { hidePlaque: true, plaqueOpacity: 0 };
    camera.getWorldDirection(this.tmpBezierA);
    const distAhead = this.tmpBezierB.copy(flyby.worldPos).sub(camera.position).dot(this.tmpBezierA);
    const passedFade = THREE.MathUtils.smoothstep(distAhead, 2.5, 11.0);
    const ageIn = THREE.MathUtils.smoothstep(flyby.age, 0.25, 0.95);
    const ageOut = 1.0 - THREE.MathUtils.smoothstep(flyby.age, 5.4, 6.25);
    const plaqueOpacity = ageIn * ageOut * passedFade * this.fadeAlpha;
    return { hidePlaque: plaqueOpacity <= 0.012, plaqueOpacity };
  }

  /** Zero-lag post-camera-lookAt 3D plaque lock so descriptions stay rock-solid even during brisk turns */
  public syncPlaquesToCamera(camera: THREE.Camera, dt: number, elapsed: number) {
    if (!this.cosmicScaleSystem) return;
    if (!this.active || !this.group.visible || this.phase !== 'COSMIC_SCALE' || this.activeScaleFlybys.length === 0) {
      this.cosmicScaleSystem.clearPlaqueHud();
      return;
    }
    const lastIdx = this.activeScaleFlybys.length - 1;
    let anyVisible = false;
    for (let i = 0; i < this.activeScaleFlybys.length; i++) {
      const f = this.activeScaleFlybys[i];
      const state = this.computePlaqueState(f, i === lastIdx, camera);
      if (!state.hidePlaque) anyVisible = true;
      this.cosmicScaleSystem.syncInlinePlaqueToCamera(f.stageIdx, dt, elapsed, camera, state);
    }
    if (!anyVisible) {
      this.cosmicScaleSystem.clearPlaqueHud();
    }
  }

  private clearActiveScaleFlybys() {
    for (const f of this.activeScaleFlybys) {
      f.group.visible = false;
      f.group.scale.setScalar(1);
      f.group.position.set(0, 0, 0);
      this.cosmicScaleSystem?.group.add(f.group);
    }
    this.activeScaleFlybys = [];
    this.cosmicScaleSystem?.clearPlaqueHud();
  }

  public setActive(active: boolean) {
    if (active && !this.active) {
      void this.startPreloading();
      this.meteorPos.set(0, 82, 0);
      this.cometVisualPos.set(0, 82, 0);
      this.yaw = 0;
      this.pitch = 0;
      this.steerNormX = 0;
      this.steerNormY = 0;
      this.screenLateral = 0;
      this.screenVertical = 0;
      this.currentRoll = 0;
      this.phase = 'NAILONG';
      this.flightMode = 'NONE';
      this.materializeFired = false;
      this.onMaterializeIgnite = null;
      this.epilogueTriggered = false;
      this.epilogueElapsed = 0;
      this.epilogueSpeedMul = 1.0;
      this.onReturnComplete = null;
      this.nextNailongIdx = 0;
      this.spawnedThisRun = 0;
      this.nextScaleIdx = 0;
      this.clearPanoramaItems();
      this.clearActiveScaleFlybys();
      this.spawnDistAccum = 24;
      this.chaseCamPos.set(0, 84.5, 13.5);
      this.chaseCamLook.set(0, 82, -16);
      for (let i = 0; i < this.ribbonHistory.length; i++) {
        this.ribbonHistory[i].set(0, 82, i * 0.25);
      }
    }
    this.active = active;
    if (!active) {
      this.warpBoost = 0;
      this.flightMode = 'NONE';
      this.materializeFired = false;
      this.onMaterializeIgnite = null;
      this.onReturnComplete = null;
      this.clearPanoramaItems();
      this.clearActiveScaleFlybys();
      this.clearEncounters();
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public getProgressText(): string {
    const total = Math.max(1, this.assets.length || NAILONG_SPECS.length);
    return `${Math.min(this.spawnedThisRun, total)}/${total}`;
  }

  /**
   * 🖐 Direct 1:1 Screen-Position Flight Steering:
   * - steerX: -1 (screen LEFT) .. +1 (screen RIGHT) — comet visibly glides & curves to the EXACT side your hand is on!
   * - steerY: -1 (screen UP)   .. +1 (screen DOWN)  — comet visibly climbs UP / dives DOWN 1:1!
   */
  public setSteeringInput(steerX: number, steerY: number) {
    const shape = (v: number): number => {
      const dead = 0.09;
      const mag = Math.abs(v);
      if (mag <= dead) return 0;
      const norm = Math.min(1, (mag - dead) / (1 - dead));
      return Math.sign(v) * Math.pow(norm, 1.12);
    };
    const sx = shape(steerX);
    const sy = shape(steerY);
    this.steerNormX = sx;
    this.steerNormY = sy;
    // Gentle predictable banking turn (+sx turns corridor RIGHT in world +X) while screenLateral glides comet visibly RIGHT!
    this.targetYawVel = THREE.MathUtils.clamp(sx * 0.88, -0.95, 0.95);
    this.targetPitchVel = THREE.MathUtils.clamp(-sy * 0.92, -0.95, 0.95);
  }

  public setWarpBoost(boosting: boolean) {
    this.warpBoost = boosting ? 1.0 : 0.0;
  }

  public getLatestEncounterLabel(): string {
    return this.lastSpawnedLabel;
  }

  private emitTailSpark(pos: THREE.Vector3, dir: THREE.Vector3, isWarp: boolean) {
    const sp = this.tailSparks[this.tailCursor];
    this.tailCursor = (this.tailCursor + 1) % this.tailSparks.length;
    sp.active = true;
    const backOff = 0.45 + Math.random() * 0.55;
    sp.x = pos.x - dir.x * backOff + (Math.random() - 0.5) * 0.36;
    sp.y = pos.y - dir.y * backOff + (Math.random() - 0.5) * 0.36;
    sp.z = pos.z - dir.z * backOff + (Math.random() - 0.5) * 0.36;
    const backSpd = isWarp ? 6.8 : 2.6;
    sp.vx = -dir.x * backSpd + (Math.random() - 0.5) * 1.85;
    sp.vy = -dir.y * backSpd + (Math.random() - 0.5) * 1.85;
    sp.vz = -dir.z * backSpd + (Math.random() - 0.5) * 1.85;

    const pick = Math.random();
    if (pick < 0.36) {
      sp.r = 1.0; sp.g = 0.86; sp.b = 0.46;
    } else if (pick < 0.74) {
      sp.r = 0.32; sp.g = 0.80; sp.b = 1.0;
    } else {
      sp.r = 0.86; sp.g = 0.50; sp.b = 0.96;
    }
    sp.size = isWarp ? 1.15 + Math.random() * 1.35 : 0.85 + Math.random() * 1.15;
    sp.maxLife = isWarp ? 0.95 + Math.random() * 0.55 : 0.75 + Math.random() * 0.52;
    sp.life = sp.maxLife;
  }

  private spawnNextNailongEncounter(onSpawnCallback?: (label: string, worldPos: THREE.Vector3, hex: number) => void) {
    if (this.assets.length === 0) return;
    const asset = this.assets[this.nextNailongIdx % this.assets.length];
    const sideSign = this.nextNailongIdx % 2 === 0 ? 1 : -1;
    this.nextNailongIdx++;
    this.spawnedThisRun++;
    this.lastSpawnedLabel = asset.spec.label;

    const forward = this.meteorDir.clone().normalize();
    const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
    if (right.lengthSq() < 0.01) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    const spawnPos = this.meteorPos
      .clone()
      .addScaledVector(forward, 25.5)
      .addScaledVector(right, sideSign * (3.6 + Math.random() * 1.8))
      .addScaledVector(up, (Math.random() - 0.45) * 2.6);

    const encGroup = new THREE.Group();
    encGroup.position.copy(spawnPos);

    // 1) True 3D Dual-Axis Rotating Holographic Starlight Portal Rings (looks real 3D from EVERY camera angle!)
    const ringRadius = 5.4;
    const portalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius, 0.085, 12, 64),
      new THREE.MeshBasicMaterial({
        color: asset.spec.accentHex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const portalInner = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius * 0.86, 0.045, 10, 48),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    portalInner.rotation.x = Math.PI * 0.28;
    portalInner.rotation.y = Math.PI * 0.22;
    encGroup.add(portalOuter, portalInner);

    // 2) Integrated Animated Sprite-Sheet + Quantum Stardust Pixel-Dissolve Hologram Plane (ZERO fake detached dots!)
    const baseH = 8.4;
    const holoMat = new THREE.ShaderMaterial({
      vertexShader: HOLO_NAILONG_VERT,
      fragmentShader: HOLO_NAILONG_FRAG,
      uniforms: {
        uMap: { value: asset.texture },
        uGrid: { value: new THREE.Vector2(asset.spec.cols, asset.spec.rows) },
        uFrame: { value: 0 },
        uDissolve: { value: 1.0 },
        uOpacity: { value: 0.0 },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(asset.spec.accentHex) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const holoPlane = new THREE.Mesh(new THREE.PlaneGeometry(baseH * asset.aspect, baseH), holoMat);
    holoPlane.renderOrder = 10;
    encGroup.add(holoPlane);

    this.group.add(encGroup);
    this.encounters.push({
      group: encGroup,
      holoPlane,
      holoMat,
      portalOuter,
      portalInner,
      spec: asset.spec,
      age: 0,
      maxLife: 10.5,
      worldPos: spawnPos,
    });

    onSpawnCallback?.(`${asset.spec.label} (${this.getProgressText()})`, spawnPos, asset.spec.accentHex);
  }

  private spawnNextCosmicScaleFlyby(
    onSpawnCallback?: (label: string, worldPos: THREE.Vector3, hex: number) => void
  ) {
    if (!this.cosmicScaleSystem) return;
    const totalStages = this.cosmicScaleSystem.getStageCount();
    if (this.nextScaleIdx >= totalStages) return;
    const stageIdx = this.nextScaleIdx;
    this.nextScaleIdx++;

    const stageGroup = this.cosmicScaleSystem.getStageGroup(stageIdx);
    const info = COSMIC_SCALE_STAGES[stageIdx];
    if (!stageGroup || !info) return;

    // Remove if this stageIdx is already active from a wrap-around
    const existingIdx = this.activeScaleFlybys.findIndex((f) => f.stageIdx === stageIdx);
    if (existingIdx >= 0) this.activeScaleFlybys.splice(existingIdx, 1);

    const forward = this.meteorDir.clone().normalize();
    const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
    if (right.lengthSq() < 0.01) right.set(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    // Place the monumental 3D world 40m ahead & slightly LEFT so the right-hand frustum-locked
    // Liquid Glass introduction plaque sits comfortably beside it with balanced ~6.4s reading time!
    const spawnPos = this.meteorPos
      .clone()
      .addScaledVector(forward, 40.0)
      .addScaledVector(right, -4.4)
      .addScaledVector(up, 0.6);

    this.group.add(stageGroup);
    stageGroup.visible = true;
    stageGroup.position.copy(spawnPos);
    stageGroup.scale.setScalar(0.05);

    const baseScale = stageIdx <= 1 ? 1.12 : stageIdx === 2 ? 1.02 : 0.90;
    this.lastSpawnedLabel = `${info.title} · ${info.scaleBadge}`;
    this.activeScaleFlybys.push({
      stageIdx,
      group: stageGroup,
      worldPos: spawnPos,
      age: 0,
      maxLife: 7.6,
      baseScale,
    });

    onSpawnCallback?.(
      `🪐 ${String(stageIdx + 1).padStart(2, '0')}/${totalStages} ${info.title}（${info.scaleBadge}）`,
      spawnPos,
      new THREE.Color(info.accentHex).getHex()
    );
  }

  public update(
    dt: number,
    elapsed: number,
    camera: THREE.Camera,
    onEncounterSpawn?: (label: string, worldPos: THREE.Vector3, hex: number) => void,
    onCosmicEpilogueStart?: () => void
  ) {
    const clampedDt = Math.min(dt, 0.05);
    const targetAlpha = this.active ? 1 : 0;
    this.fadeAlpha += (targetAlpha - this.fadeAlpha) * Math.min(1, clampedDt * 2.4);

    this.group.visible = this.fadeAlpha > 0.015;
    if (!this.group.visible) return;

    const inEpilogue = this.phase === 'EPILOGUE';
    const inReturnFlight = this.phase === 'RETURN_FLIGHT';
    const targetSpdMul = inEpilogue ? 0.0 : 1.0;
    this.epilogueSpeedMul += (targetSpdMul - this.epilogueSpeedMul) * Math.min(1, clampedDt * 1.4);

    let stepDist = 0;

    if (inEpilogue) {
      // ==================== GRAND COSMIC PANORAMA FINALE ====================
      // Wide cinematic crane shot showcasing ALL iconic cosmic scales at once while the golden comet
      // sweeps a serene luminous silk arc across the lower universe foreground!
      this.epilogueElapsed += clampedDt;
      const tP = this.epilogueElapsed;

      const cometArcX = Math.sin(tP * 0.46) * 15.5;
      const cometArcY = -6.8 + Math.cos(tP * 0.46) * 2.2;
      const cometArcZ = -14.5 + Math.cos(tP * 0.46) * 4.5;
      const prevCometPos = this.tmpPos.copy(this.cometVisualPos);
      this.cometVisualPos
        .copy(this.panoramaCenter)
        .addScaledVector(this.panoramaRight, cometArcX)
        .addScaledVector(this.panoramaUp, cometArcY)
        .addScaledVector(this.panoramaForward, cometArcZ);
      this.meteorPos.copy(this.cometVisualPos);
      this.tmpLook.copy(this.cometVisualPos).sub(prevCometPos);
      if (this.tmpLook.lengthSq() > 1e-6) {
        this.meteorDir.copy(this.tmpLook).normalize();
      } else {
        this.meteorDir.copy(this.panoramaRight);
      }
      this.tmpForward.copy(this.meteorDir);
      this.tmpRight.crossVectors(this.tmpForward, THREE.Object3D.DEFAULT_UP).normalize();
      if (this.tmpRight.lengthSq() < 0.01) this.tmpRight.set(1, 0, 0);
      this.tmpUp.crossVectors(this.tmpRight, this.tmpForward).normalize();

      // Grand sweeping wide-angle panorama camera — scales pull-back on portrait phones so ALL 7 cosmic wonders stay framed!
      const perspCam = camera as THREE.PerspectiveCamera;
      const portraitPullMul = (perspCam.aspect || 1.77) < 0.85 ? 1.46 : 1.0;
      const cranePull = (36.0 + THREE.MathUtils.smoothstep(tP, 0, 3.5) * 8.0) * portraitPullMul;
      const craneOrbitX = Math.sin(tP * 0.17) * (portraitPullMul > 1 ? 5.2 : 8.5);
      const craneLiftY = 2.6 + Math.sin(tP * 0.13) * 1.8;
      const desiredCamPos = this.tmpPos
        .copy(this.panoramaCenter)
        .addScaledVector(this.panoramaForward, -cranePull)
        .addScaledVector(this.panoramaRight, craneOrbitX)
        .addScaledVector(this.panoramaUp, craneLiftY);
      const desiredLook = this.tmpLook
        .copy(this.panoramaCenter)
        .addScaledVector(this.panoramaUp, 0.8);

      const camK = Math.min(1, clampedDt * 1.65);
      this.chaseCamPos.lerp(desiredCamPos, camK);
      this.chaseCamLook.lerp(desiredLook, camK);

      // Animate all 7 panoramic cosmic monuments simultaneously with gentle breathing parallax (plaques hidden!)
      const panReveal = THREE.MathUtils.smoothstep(tP, 0.0, 2.4);
      for (let pi = 0; pi < this.panoramaItems.length; pi++) {
        const item = this.panoramaItems[pi];
        const breath = 1.0 + Math.sin(elapsed * 0.65 + pi * 1.1) * 0.025;
        item.group.scale.setScalar(Math.max(0.02, item.baseScale * panReveal * breath));
        this.cosmicScaleSystem?.animateStageInline(item.stageIdx, clampedDt, elapsed, camera, {
          hidePlaque: true,
        });
      }
    } else if (inReturnFlight) {
      // ==================== COMET-POV RETURN FLIGHT TO STAGE 2 BLESSING STAR-SEA ====================
      this.returnProgress = Math.min(1.0, this.returnProgress + clampedDt / this.returnDuration);
      const t = this.returnProgress;
      // Silky cinema ease-in-out curve
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const oneMinus = 1 - e;

      // Evaluate Cubic Bezier position B(e)
      const b0 = oneMinus * oneMinus * oneMinus;
      const b1 = 3 * oneMinus * oneMinus * e;
      const b2 = 3 * oneMinus * e * e;
      const b3 = e * e * e;
      this.cometVisualPos.set(
        b0 * this.returnP0.x + b1 * this.returnP1.x + b2 * this.returnP2.x + b3 * this.returnP3.x,
        b0 * this.returnP0.y + b1 * this.returnP1.y + b2 * this.returnP2.y + b3 * this.returnP3.y,
        b0 * this.returnP0.z + b1 * this.returnP1.z + b2 * this.returnP2.z + b3 * this.returnP3.z
      );
      this.meteorPos.copy(this.cometVisualPos);

      // Evaluate Bezier tangent B'(e) so comet nose & bow-shock point cleanly along flight path!
      const d0 = 3 * oneMinus * oneMinus;
      const d1 = 6 * oneMinus * e;
      const d2 = 3 * e * e;
      this.tmpBezierA.subVectors(this.returnP1, this.returnP0);
      this.tmpBezierB.subVectors(this.returnP2, this.returnP1);
      this.tmpBezierTan
        .copy(this.tmpBezierA)
        .multiplyScalar(d0)
        .addScaledVector(this.tmpBezierB, d1)
        .addScaledVector(this.tmpPos.subVectors(this.returnP3, this.returnP2), d2);
      if (this.tmpBezierTan.lengthSq() > 1e-5) {
        this.meteorDir.copy(this.tmpBezierTan).normalize();
      }
      this.tmpForward.copy(this.meteorDir);
      this.tmpRight.crossVectors(this.tmpForward, THREE.Object3D.DEFAULT_UP).normalize();
      if (this.tmpRight.lengthSq() < 0.01) this.tmpRight.set(1, 0, 0);
      this.tmpUp.crossVectors(this.tmpRight, this.tmpForward).normalize();

      // Dynamic warp surge peaks mid-flight, then eases gently upon arrival
      this.warpBoost = Math.sin(t * Math.PI) * (this.flightMode === 'VILLAGE_DESCENT' ? 0.48 : 0.88);

      // Unified C²-Continuous Quintic Cubic Bezier Camera Crane across ALL 3 comet transitions:
      // Exact 0 velocity & 0 acceleration at BOTH t=0 and t=1 -> ZERO trailing-lerp snap on landing!
      const camEase = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
      const cm = 1.0 - camEase;
      const c0 = cm * cm * cm;
      const c1 = 3 * cm * cm * camEase;
      const c2 = 3 * cm * camEase * camEase;
      const c3 = camEase * camEase * camEase;
      this.chaseCamPos.set(
        c0 * this.returnCamStart.x + c1 * this.camP1.x + c2 * this.camP2.x + c3 * this.returnEndCamPos.x,
        c0 * this.returnCamStart.y + c1 * this.camP1.y + c2 * this.camP2.y + c3 * this.returnEndCamPos.y,
        c0 * this.returnCamStart.z + c1 * this.camP1.z + c2 * this.camP2.z + c3 * this.returnEndCamPos.z
      );

      // Graceful mid-flight gaze subtly tracks the blazing comet then converges dead-on endLookPos at t=1.0!
      const gazeWeight = this.flightMode === 'VILLAGE_DESCENT' ? 0.22 : 0.34;
      const cometGaze = Math.sin(t * Math.PI) * Math.sin(t * Math.PI) * gazeWeight;
      this.chaseCamLook
        .lerpVectors(this.returnLookStart, this.returnEndLookPos, camEase)
        .lerp(this.cometVisualPos, cometGaze);

      if (this.flightMode === 'VILLAGE_DESCENT') {
        // Ignite the 18,000-particle cyber-blueprint materialization right as the comet streaks past the island!
        if (!this.materializeFired && t >= this.materializeIgniteAt) {
          this.materializeFired = true;
          this.onMaterializeIgnite?.();
        }
      }

      // Gracefully dissolve the Grand Cosmic Panorama behind the departing comet
      const panFade = 1.0 - THREE.MathUtils.smoothstep(t, 0.0, 0.46);
      if (panFade > 0.01) {
        for (const item of this.panoramaItems) {
          item.group.scale.setScalar(Math.max(0.02, item.baseScale * panFade));
          this.cosmicScaleSystem?.animateStageInline(item.stageIdx, clampedDt, elapsed, camera, {
            hidePlaque: true,
          });
        }
      } else if (this.panoramaItems.length > 0) {
        this.clearPanoramaItems();
      }

      // Trigger seamless handoff into Stage 2 Blessing Star-Sea right as comet arrives at heart of galaxy!
      if (this.returnProgress >= 1.0 && this.onReturnComplete) {
        const done = this.onReturnComplete;
        this.onReturnComplete = null;
        done();
      }
    } else {
      // ==================== NAILONG & COSMIC SCALE FLIGHT ====================
      // 1. Silky 1:1 Direct Screen-Follow Flight + Soft Gravitational Guidance in Cosmic Scale!
      const autoYawRate = Math.sin(elapsed * 0.34) * 0.14;
      const autoPitchTarget = Math.sin(elapsed * 0.27) * 0.09;

      let homingYawRate = 0;
      let homingPitchTarget: number | null = null;
      let readingDwellMul = 1.0;
      if (this.phase === 'COSMIC_SCALE' && this.activeScaleFlybys.length > 0) {
        const targetFlyby = this.activeScaleFlybys[this.activeScaleFlybys.length - 1];
        const toTarget = this.tmpLook.copy(targetFlyby.worldPos).sub(this.meteorPos);
        const horizDist = Math.hypot(toTarget.x, toTarget.z);
        const distAhead = toTarget.dot(this.meteorDir);
        // Balanced Reading-Window Slowdown: comfortable ~6.2s read per monument so the whole journey fits inside one song!
        if (distAhead > 7.5 && distAhead < 36.0 && targetFlyby.age < 6.0 && this.warpBoost < 0.2) {
          readingDwellMul = 0.72;
        }
        if (targetFlyby.age < 5.8 && horizDist > 6.5) {
          const desiredYaw = Math.atan2(toTarget.x, -toTarget.z);
          let yawErr = desiredYaw - this.yaw;
          while (yawErr > Math.PI) yawErr -= Math.PI * 2;
          while (yawErr < -Math.PI) yawErr += Math.PI * 2;
          homingYawRate = THREE.MathUtils.clamp(yawErr * 1.65, -1.1, 1.1);
          homingPitchTarget = THREE.MathUtils.clamp(Math.atan2(toTarget.y, horizDist), -0.42, 0.42);
        }
      }

      const steeringActive = Math.abs(this.steerNormX) > 0.02 || Math.abs(this.steerNormY) > 0.02;
      const yawRate =
        this.phase === 'COSMIC_SCALE'
          ? (steeringActive ? this.targetYawVel * 0.38 + homingYawRate * 0.85 : homingYawRate || autoYawRate * 0.42)
          : steeringActive
            ? this.targetYawVel
            : autoYawRate;
      this.yaw += yawRate * clampedDt;

      if (steeringActive) {
        const userPitch = THREE.MathUtils.clamp(-this.steerNormY * 0.52, -0.58, 0.58);
        const targetPitch =
          homingPitchTarget !== null ? userPitch * 0.45 + homingPitchTarget * 0.55 : userPitch;
        this.pitch += (targetPitch - this.pitch) * Math.min(1, clampedDt * 3.4);
      } else {
        const targetP = homingPitchTarget !== null ? homingPitchTarget : autoPitchTarget;
        this.pitch += (targetP - this.pitch) * Math.min(1, clampedDt * 2.0);
      }

      const desiredRoll = THREE.MathUtils.clamp(this.steerNormX * 0.42, -0.45, 0.45);
      this.currentRoll += (desiredRoll - this.currentRoll) * Math.min(1, clampedDt * 5.2);

      // Direction vector: at yaw=0, forward=(0,0,-1), right=(+1,0,0). Positive yaw -> +X = SCREEN RIGHT!
      const cosP = Math.cos(this.pitch);
      this.meteorDir.set(Math.sin(this.yaw) * cosP, Math.sin(this.pitch), -Math.cos(this.yaw) * cosP).normalize();

      this.tmpForward.copy(this.meteorDir);
      this.tmpRight.crossVectors(this.tmpForward, THREE.Object3D.DEFAULT_UP).normalize();
      if (this.tmpRight.lengthSq() < 0.01) this.tmpRight.set(1, 0, 0);
      this.tmpUp.crossVectors(this.tmpRight, this.tmpForward).normalize();

      const rawSpeed =
        (this.phase === 'COSMIC_SCALE' ? 8.4 * readingDwellMul : 13.8) +
        this.warpBoost * (this.phase === 'COSMIC_SCALE' ? 14.5 : 16.5);
      const speed = rawSpeed * this.epilogueSpeedMul;
      stepDist = speed * clampedDt;
      this.meteorPos.addScaledVector(this.meteorDir, stepDist);

      // Direct 1:1 visual screen-space glide: hand LEFT (-steerNormX) glides comet visibly SCREEN LEFT (-tmpRight)!
      const targetLat = this.steerNormX * 4.4;
      const targetVert = -this.steerNormY * 2.6;
      this.screenLateral += (targetLat - this.screenLateral) * Math.min(1, clampedDt * 6.5);
      this.screenVertical += (targetVert - this.screenVertical) * Math.min(1, clampedDt * 6.5);

      this.cometVisualPos
        .copy(this.meteorPos)
        .addScaledVector(this.tmpRight, this.screenLateral)
        .addScaledVector(this.tmpUp, this.screenVertical);

      // 2. Rock-Solid Third-Person Chase Camera
      const camBack = 11.4 + this.warpBoost * 2.4;
      const desiredCamPos = this.tmpPos
        .copy(this.meteorPos)
        .addScaledVector(this.tmpForward, -camBack)
        .addScaledVector(this.tmpUp, 2.0 + this.screenVertical * 0.25)
        .addScaledVector(this.tmpRight, this.screenLateral * 0.26);

      const desiredLook = this.tmpLook
        .copy(this.meteorPos)
        .addScaledVector(this.tmpForward, 18.0)
        .addScaledVector(this.tmpRight, this.screenLateral * 0.38)
        .addScaledVector(this.tmpUp, this.screenVertical * 0.38);

      const camK = Math.min(1, clampedDt * 5.8);
      this.chaseCamPos.lerp(desiredCamPos, camK);
      this.chaseCamLook.lerp(desiredLook, camK);
    }

    this.meteorHeadGroup.position.copy(this.cometVisualPos);

    this.tmpHeadQuat.setFromUnitVectors(this.unitY, this.meteorDir);
    this.meteorHeadGroup.quaternion.copy(this.tmpHeadQuat);
    this.meteorCoreMesh.rotation.y = elapsed * 3.8;
    this.meteorCoreMesh.rotation.z = elapsed * 2.4;

    const headFadeIn =
      inReturnFlight && !this.cometAlreadyVisibleAtStart
        ? THREE.MathUtils.smoothstep(this.returnProgress, 0.0, 0.14)
        : 1.0;
    const headFadeOut = inReturnFlight
      ? 1.0 - THREE.MathUtils.smoothstep(this.returnProgress, 0.72, 0.96)
      : 1.0;
    const headReturnFade = headFadeIn * headFadeOut;
    const pulse = 0.92 + 0.08 * Math.sin(elapsed * 8.5);
    (this.meteorCoreMesh.material as THREE.MeshBasicMaterial).opacity =
      0.94 * this.fadeAlpha * headReturnFade;
    this.bowShockMat.uniforms.uTime.value = elapsed;
    this.bowShockMat.uniforms.uOpacity.value = this.fadeAlpha * headReturnFade;
    (this.flareSprite.material as THREE.SpriteMaterial).opacity =
      (0.48 + this.warpBoost * 0.16) * pulse * this.fadeAlpha * headReturnFade;
    (this.haloSprite.material as THREE.SpriteMaterial).opacity =
      (0.28 + this.warpBoost * 0.12) * this.fadeAlpha * headReturnFade;
    this.meteorLight.intensity = (6.0 + this.warpBoost * 4.5) * this.fadeAlpha * headReturnFade;

    // 2b. Continuous Iridescent Silk Comet Tail Ribbon anchored to cometVisualPos (fades smoothly before landing!)
    for (let i = RIBBON_SEGMENTS - 1; i > 0; i--) {
      this.ribbonHistory[i].lerp(this.ribbonHistory[i - 1], Math.min(1, clampedDt * 34.0));
    }
    this.ribbonHistory[0].copy(this.cometVisualPos);

    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      const u = i / (RIBBON_SEGMENTS - 1);
      const p = this.ribbonHistory[i];
      if (i === 0) {
        this.tmpRibbonTan.copy(this.meteorDir);
      } else {
        this.tmpRibbonTan.subVectors(this.ribbonHistory[i - 1], p);
        if (this.tmpRibbonTan.lengthSq() < 1e-6) this.tmpRibbonTan.copy(this.meteorDir);
        else this.tmpRibbonTan.normalize();
      }
      this.tmpRibbonToCam.subVectors(this.chaseCamPos, p).normalize();
      this.tmpRibbonSide.crossVectors(this.tmpRibbonTan, this.tmpRibbonToCam);
      if (this.tmpRibbonSide.lengthSq() < 1e-6) this.tmpRibbonSide.copy(this.tmpRight);
      else this.tmpRibbonSide.normalize();

      const width = (0.34 + this.warpBoost * 0.12) * Math.sin(Math.min(1, u * 5.5) * Math.PI * 0.5) * Math.pow(1 - u, 0.85);
      const v0 = i * 2;
      this.ribbonPosAttr.setXYZ(v0, p.x + this.tmpRibbonSide.x * width, p.y + this.tmpRibbonSide.y * width, p.z + this.tmpRibbonSide.z * width);
      this.ribbonPosAttr.setXYZ(v0 + 1, p.x - this.tmpRibbonSide.x * width, p.y - this.tmpRibbonSide.y * width, p.z - this.tmpRibbonSide.z * width);
    }
    this.ribbonPosAttr.needsUpdate = true;
    this.ribbonMat.uniforms.uTime.value = elapsed;
    this.ribbonMat.uniforms.uOpacity.value = this.fadeAlpha * headReturnFade;
    this.ribbonMat.uniforms.uWarp.value = this.warpBoost;

    // 3. Emit fine jewel-like comet tail sparks (stops cleanly as comet fades into stardust!)
    if (headReturnFade > 0.08) {
      this.tailEmitAccum += clampedDt;
      const emitEvery = this.warpBoost > 0.3 ? 0.008 : 0.015;
      while (this.tailEmitAccum >= emitEvery) {
        this.tailEmitAccum -= emitEvery;
        this.emitTailSpark(this.cometVisualPos, this.meteorDir, this.warpBoost > 0.3);
      }
    }

    const tPos = this.tailGeo.attributes.position as THREE.BufferAttribute;
    const tCol = this.tailGeo.attributes.aColor as THREE.BufferAttribute;
    const tSize = this.tailGeo.attributes.aSize as THREE.BufferAttribute;
    const tAlpha = this.tailGeo.attributes.aAlpha as THREE.BufferAttribute;
    let anyTailAlive = false;
    for (let i = 0; i < this.tailSparks.length; i++) {
      const sp = this.tailSparks[i];
      if (!sp.active) continue;
      anyTailAlive = true;
      sp.life -= clampedDt;
      if (sp.life <= 0) {
        sp.active = false;
        tPos.setXYZ(i, 0, -9999, 0);
        tAlpha.setX(i, 0);
        continue;
      }
      sp.x += sp.vx * clampedDt;
      sp.y += sp.vy * clampedDt;
      sp.z += sp.vz * clampedDt;
      const frac = sp.life / sp.maxLife;
      tPos.setXYZ(i, sp.x, sp.y, sp.z);
      tCol.setXYZ(i, sp.r, sp.g, sp.b);
      tSize.setX(i, sp.size * (0.35 + 0.65 * frac));
      tAlpha.setX(i, frac * 0.64 * this.fadeAlpha * Math.max(0.15, headReturnFade));
    }
    if (anyTailAlive || this.hadActiveTailSparks) {
      tPos.needsUpdate = true;
      tCol.needsUpdate = true;
      tSize.needsUpdate = true;
      tAlpha.needsUpdate = true;
      this.hadActiveTailSparks = anyTailAlive;
    }

    // 4. GPU-Driven Endless 720-Star Cosmic Tunnel (ZERO JS loop, ZERO VBO upload!)
    this.tunnelUniforms.uMeteorPos.value.copy(this.meteorPos);
    this.tunnelUniforms.uOpacity.value = this.fadeAlpha * (inReturnFlight ? headReturnFade : 1.0);

    // 5. UNIFIED ONE-TAKE CONTINUOUS FLIGHT:
    //    Phase 1: All 27 animated Nailongs -> Phase 2: ZERO-CUT seamless flight straight through ALL 12 3D Cosmic Scales!
    this.spawnDistAccum += stepDist;
    if (this.active) {
      if (this.phase === 'NAILONG') {
        const spawnThreshold = this.warpBoost > 0.3 ? 16.5 : 23.0;
        const totalExpected = this.allAssetsLoaded ? this.assets.length : NAILONG_SPECS.length;
        if (this.assets.length > 0) {
          if (this.spawnedThisRun < this.assets.length) {
            if (this.spawnDistAccum >= spawnThreshold) {
              this.spawnDistAccum = 0;
              this.spawnNextNailongEncounter(onEncounterSpawn);
            }
          } else if (this.allAssetsLoaded && this.spawnedThisRun >= totalExpected) {
            // Snappy zero-dead-air handoff: launch Cosmic Scale corridor ~0.8s after passing the 27th Nailong!
            const latestEnc = this.encounters[this.encounters.length - 1];
            if (!latestEnc || latestEnc.age >= 2.6) {
              this.phase = 'COSMIC_SCALE';
              this.nextScaleIdx = 0;
              this.spawnDistAccum = 60;
              // Gently fast-forward any trailing behind-camera Nailong dissolve
              for (const enc of this.encounters) {
                if (enc.age < enc.maxLife - 1.4) enc.age = enc.maxLife - 1.4;
              }
              onEncounterSpawn?.(
                '🪐 27 只奶龙巡游圆满！流星即刻穿行【宇宙尺度长廊：月球 → 930 亿光年】',
                this.meteorPos.clone(),
                0x38bdf8
              );
            }
          }
        }
      } else if (this.phase === 'COSMIC_SCALE') {
        const totalStages = this.cosmicScaleSystem?.getStageCount() ?? COSMIC_SCALE_STAGES.length;
        const scaleThreshold = this.warpBoost > 0.3 ? 32.0 : 44.0;
        const latestFlyby = this.activeScaleFlybys[this.activeScaleFlybys.length - 1];
        // Wait cleanly until the current monument finishes its ~6.5s reading window & its plaque has faded out!
        const readyForNext =
          !latestFlyby ||
          (this.warpBoost > 0.3 ? latestFlyby.age >= 2.4 : latestFlyby.age >= 6.5);
        if (this.nextScaleIdx < totalStages) {
          if (readyForNext && (this.activeScaleFlybys.length === 0 || this.spawnDistAccum >= scaleThreshold)) {
            this.spawnDistAccum = 0;
            this.spawnNextCosmicScaleFlyby(onEncounterSpawn);
          }
        } else if (!this.epilogueTriggered && this.activeScaleFlybys.length === 0) {
          // All 12 Cosmic Scales (Moon -> 93 Billion Light-Years Observable Universe) complete!
          // Unveil the Grand Cosmic Panorama amphitheater behind the poetic epilogue!
          this.phase = 'EPILOGUE';
          this.epilogueTriggered = true;
          this.warpBoost = 0;
          this.enterCosmicPanorama();
          onCosmicEpilogueStart?.();
        }
      }
    }

    // 5b. Animate Active Inline 3D Cosmic Scale Monuments gliding past the flying comet!
    const lastFlybyIdx = this.activeScaleFlybys.length - 1;
    for (let i = this.activeScaleFlybys.length - 1; i >= 0; i--) {
      const f = this.activeScaleFlybys[i];
      f.age += clampedDt;
      if (f.age >= f.maxLife) {
        f.group.visible = false;
        f.group.scale.setScalar(1);
        f.group.position.set(0, 0, 0);
        this.cosmicScaleSystem?.group.add(f.group);
        this.activeScaleFlybys.splice(i, 1);
        continue;
      }
      // During early approach (age < 2.8s), softly magnetize the distant planet's corridor so user steering NEVER misses it!
      if (!inReturnFlight && f.age < 2.8) {
        const distNow = Math.max(18.0, f.worldPos.distanceTo(this.meteorPos));
        const idealPos = this.tmpPos
          .copy(this.meteorPos)
          .addScaledVector(this.tmpForward, distNow)
          .addScaledVector(this.tmpRight, -4.4)
          .addScaledVector(this.tmpUp, 0.6);
        f.worldPos.lerp(idealPos, Math.min(1, clampedDt * 1.65));
        f.group.position.copy(f.worldPos);
      }
      const inEase = THREE.MathUtils.smoothstep(f.age, 0.0, 1.2);
      const outEase = 1.0 - THREE.MathUtils.smoothstep(f.age, f.maxLife - 1.8, f.maxLife);
      f.group.scale.setScalar(Math.max(0.02, f.baseScale * inEase * outEase));
      // Skip duplicate plaque matrix calc here — post-lookAt syncPlaquesToCamera locks it once with zero lag!
      this.cosmicScaleSystem?.animateStageInline(f.stageIdx, clampedDt, elapsed, camera, {
        hidePlaque: inReturnFlight || i !== lastFlybyIdx,
        skipPlaqueSync: true,
      });
    }

    // 6. Animate Live 3D Hologram Nailong Portals & GIF Sprite Sheets!
    for (let i = this.encounters.length - 1; i >= 0; i--) {
      const enc = this.encounters[i];
      enc.age += clampedDt;
      if (enc.age >= enc.maxLife) {
        this.group.remove(enc.group);
        enc.holoPlane.geometry.dispose();
        enc.holoMat.dispose();
        enc.portalOuter.geometry.dispose();
        (enc.portalOuter.material as THREE.Material).dispose();
        enc.portalInner.geometry.dispose();
        (enc.portalInner.material as THREE.Material).dispose();
        this.encounters.splice(i, 1);
        continue;
      }

      // Smoothly orient hologram projection toward camera + spin true 3D portal rings!
      enc.holoPlane.quaternion.slerp(camera.quaternion, Math.min(1, clampedDt * 8.0));
      enc.portalOuter.rotation.z = elapsed * 0.65 + i;
      enc.portalOuter.rotation.y = Math.sin(elapsed * 0.5 + i) * 0.45;
      enc.portalInner.rotation.x = elapsed * 0.95;
      enc.portalInner.rotation.y = -elapsed * 0.72;
      enc.group.position.y = enc.worldPos.y + Math.sin(elapsed * 1.8 + i) * 0.32;

      // Advance live GIF animation frame seamlessly!
      if (enc.spec.frames > 1) {
        const frameIdx = Math.floor(enc.age * enc.spec.fps) % enc.spec.frames;
        enc.holoMat.uniforms.uFrame.value = frameIdx;
      }

      // Quantum Stardust Pixel-Dissolve In (0..1.0s) -> Crisp Animated Hold -> Dissolve Out (last 1.4s)
      const inDissolve = 1.0 - THREE.MathUtils.smoothstep(enc.age, 0.0, 0.95);
      const outDissolve = THREE.MathUtils.smoothstep(enc.age, enc.maxLife - 1.45, enc.maxLife);
      const dissolve = Math.max(inDissolve, outDissolve);

      const portalVis =
        THREE.MathUtils.smoothstep(enc.age, 0.0, 0.6) *
        (1.0 - THREE.MathUtils.smoothstep(enc.age, enc.maxLife - 1.4, enc.maxLife)) *
        this.fadeAlpha;

      enc.holoMat.uniforms.uDissolve.value = dissolve;
      enc.holoMat.uniforms.uOpacity.value = this.fadeAlpha;
      enc.holoMat.uniforms.uTime.value = elapsed;

      (enc.portalOuter.material as THREE.MeshBasicMaterial).opacity = portalVis * 0.52;
      (enc.portalInner.material as THREE.MeshBasicMaterial).opacity = portalVis * 0.38;
      const ringScale = 0.55 + 0.45 * THREE.MathUtils.smoothstep(enc.age, 0.0, 0.85);
      enc.portalOuter.scale.setScalar(ringScale);
      enc.portalInner.scale.setScalar(ringScale);
    }
  }
}
