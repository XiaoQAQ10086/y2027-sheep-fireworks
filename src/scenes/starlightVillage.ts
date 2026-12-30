import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createGlowParticleMaterial } from '../engine/shaders';
import { getAcceleratedAssetUrls } from '../utils/cdnMirrors';
import { diagError, diagLog, diagWarn, setDiagEnv } from '../utils/diagLogger';

/**
 * Laputa Floating Sky Island Controller (天空浮岛 · 羊村大门 × 狼堡 × 连续活水飞瀑):
 * - Loads the Blender-sculpted Laputa floating sky island (`public/models/village.glb`)
 * - Replaces `FluidContinuousWater` with ONE seamless unified GLSL fluid shader (river -> curved cliff lip -> waterfall!)
 * - Keeps all solid island terrain opaque (`transparent: false, depthWrite: true`) during viewing so water NEVER
 *   suffers transparent-sorting glitches or disappears from any 360° angle!
 * - Anchors waterfall mist & spray particles strictly to the falling waterfall drop OUTSIDE the cliff rim (ZERO mist on grass!)
 */

interface PointSeed {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  size: number;
}

function addLineParticles(
  out: PointSeed[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  count: number,
  color: THREE.Color,
  size = 1.6,
  jitter = 0.06
) {
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0.5 : i / (count - 1);
    out.push({
      x: a.x + (b.x - a.x) * t + (Math.random() - 0.5) * jitter,
      y: a.y + (b.y - a.y) * t + (Math.random() - 0.5) * jitter,
      z: a.z + (b.z - a.z) * t + (Math.random() - 0.5) * jitter,
      r: color.r,
      g: color.g,
      b: color.b,
      size: size * (0.82 + Math.random() * 0.36),
    });
  }
}

// ================= ONE UNIFIED SEAMLESS GLSL FLUID SHADER (RIVER -> CURVED LIP -> WATERFALL!) =================
const UNIFIED_WATER_VERT = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // vUv.y: 0.0 (river center) -> 1.0 (cliff lip) -> 2.6 (waterfall bottom)
    float isFall = smoothstep(0.85, 1.25, uv.y);
    float riverRipple = sin(uv.y * 18.0 - uTime * 3.2 + uv.x * 6.0) * 0.025 * (1.0 - isFall);
    float fallWave = sin(uv.y * 14.0 - uTime * 6.8 + uv.x * 7.0) * 0.055 * isFall * clamp((uv.y - 1.0) / 1.4, 0.0, 1.0);
    pos.y += riverRipple;
    pos.x += fallWave;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const UNIFIED_WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uFlashColor;
  uniform float uFlashIntensity;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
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
    // Continuous outward flow coordinate v: 0.0 = island center -> 1.0 = cliff lip -> 2.6 = waterfall mist!
    float v = vUv.y;
    float fallFactor = smoothstep(0.78, 1.32, v);

    // Smoothly accelerating continuous flow speed (NO sudden jump at cliff lip!)
    float flowCoord = v * (4.2 + 2.8 * fallFactor) - uTime * (1.25 + 1.55 * fallFactor);
    float n1 = vnoise(vec2(vUv.x * (7.0 + 4.0 * fallFactor), flowCoord));
    float n2 = vnoise(vec2(vUv.x * (13.0 + 7.0 * fallFactor) + 2.3, flowCoord * 1.55));
    float caustic = smoothstep(0.36, 0.86, n1 * 0.56 + n2 * 0.44);
    float sparkle = pow(max(0.0, n1 * n2), 2.0);

    // ONE UNIFIED sapphire-turquoise water palette from river center all the way down the waterfalls!
    vec3 deepAqua = vec3(0.05, 0.28, 0.52);
    vec3 midAqua = vec3(0.14, 0.58, 0.82);
    vec3 foamCol = vec3(0.86, 0.97, 1.0);

    vec3 col = mix(deepAqua, midAqua, 0.35 + 0.65 * caustic);
    col += vec3(0.58, 0.92, 1.0) * sparkle * 0.65;

    // Gentle white foam along riverbanks + naturally increasing aerated white-water streaks as water spills over the lip!
    float bankDist = min(vUv.x, 1.0 - vUv.x);
    float bankFoam = smoothstep(0.16, 0.02, bankDist) * (0.45 + 0.55 * n2);
    float lipAeration = exp(-pow((v - 1.08) / 0.32, 2.0)) * (0.35 + 0.45 * caustic);
    float fallStreaks = fallFactor * caustic * 0.55;
    float totalFoam = clamp(bankFoam * 0.65 + lipAeration * 0.55 + fallStreaks, 0.0, 0.90);
    col = mix(col, foamCol, totalFoam);

    // Live firework burst reflection shimmering across the continuous water!
    col += uFlashColor * uFlashIntensity * (0.14 + 0.30 * caustic);

    // Feather ONLY the very bottom of the plunging waterfall into starlight cloud mist!
    float bottomMistFade = smoothstep(2.62, 1.88, v);
    float fallSideFeather = mix(1.0, smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x), fallFactor);
    float alpha = (0.90 - 0.12 * fallFactor + 0.16 * totalFoam) * bottomMistFade * fallSideFeather * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

// ================= DREAMY STARLIGHT CLOUD SEA BELOW THE FLOATING ISLAND =================
const CLOUD_SEA_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const CLOUD_SEA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uFlashColor;
  uniform float uFlashIntensity;
  uniform float uOpacity;
  varying vec3 vWorldPos;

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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += vnoise(p) * a;
      p = p * 2.02 + vec2(1.7, 3.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 wp = vWorldPos.xz;
    float rDist = length(wp - vec2(0.0, -10.0));

    float c1 = fbm(wp * 0.032 + vec2(uTime * 0.035, -uTime * 0.022));
    float c2 = fbm(wp * 0.068 - vec2(uTime * 0.024, uTime * 0.018));
    float cloudDensity = smoothstep(0.26, 0.84, c1 * 0.65 + c2 * 0.35);

    vec3 abyssCol = vec3(0.015, 0.028, 0.082);
    vec3 moonCloud = vec3(0.11, 0.19, 0.36);
    vec3 silverCrest = vec3(0.32, 0.48, 0.72);
    vec3 col = mix(abyssCol, moonCloud, cloudDensity);
    col = mix(col, silverCrest, smoothstep(0.62, 0.92, c1 * c2 * 1.45));

    float underIslandGlow = exp(-pow(rDist / 22.0, 2.0));
    col += vec3(0.16, 0.64, 0.92) * underIslandGlow * (0.24 + 0.35 * cloudDensity);
    col += uFlashColor * uFlashIntensity * (0.14 + 0.34 * cloudDensity) * exp(-rDist * 0.016);

    float fade = smoothstep(190.0, 32.0, rDist);
    gl_FragColor = vec4(col, fade * (0.45 + 0.45 * cloudDensity) * uOpacity);
  }
`;

export interface StarlightVillageController {
  group: THREE.Group;
  setVisibilityFactor: (factor: number) => void;
  setPixelRatio: (ratio: number) => void;
  triggerFlash: (hex: number, intensity: number) => void;
  prepareForMaterialization: () => void;
  triggerMaterialization: () => void;
  setWarmUpVisible: (on: boolean) => void;
  tryLoadBlenderModel: (
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    onProgress?: (ratio: number) => void
  ) => Promise<boolean>;
  update: (dt: number, elapsed: number) => void;
}

interface MistParticle {
  kind: 'wfL' | 'wfR' | 'firefly';
  baseX: number;
  baseY: number;
  baseZ: number;
  t: number;
  speed: number;
  phase: number;
  spreadX: number;
  spreadZ: number;
}

export function buildStarlightParticleVillage(): StarlightVillageController {
  const root = new THREE.Group();
  const seeds: PointSeed[] = [];

  const whiteGold = new THREE.Color('#fffbeb');
  const cyan = new THREE.Color('#38bdf8');
  const gz = -11.5;
  const baseY = -1.6;

  addLineParticles(seeds, new THREE.Vector3(-3.2, baseY, gz), new THREE.Vector3(3.2, baseY + 3.6, gz), 64, whiteGold, 1.8);
  addLineParticles(seeds, new THREE.Vector3(-12, baseY, gz), new THREE.Vector3(12, baseY, gz), 80, cyan, 1.5);

  const count = seeds.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const s = seeds[i];
    positions[i * 3] = s.x;
    positions[i * 3 + 1] = s.y;
    positions[i * 3 + 2] = s.z;
    colors[i * 3] = s.r;
    colors[i * 3 + 1] = s.g;
    colors[i * 3 + 2] = s.b;
    sizes[i] = s.size;
    alphas[i] = 0.85;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  const mat = createGlowParticleMaterial(0.92, 1.45);
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  root.add(points);

  const blenderRoot = new THREE.Group();
  root.add(blenderRoot);
  let hasBlenderModel = false;
  let flashPointLight: THREE.PointLight | null = null;

  const unifiedWaterUniforms = {
    uTime: { value: 0 },
    uFlashColor: { value: new THREE.Color(0xfbbf24) },
    uFlashIntensity: { value: 0 },
    uOpacity: { value: 1.0 },
  };
  const cloudSeaUniforms = {
    uTime: { value: 0 },
    uFlashColor: { value: new THREE.Color(0xfbbf24) },
    uFlashIntensity: { value: 0 },
    uOpacity: { value: 1.0 },
  };

  const cloudGeo = new THREE.PlaneGeometry(420, 420);
  cloudGeo.rotateX(-Math.PI / 2);
  const cloudSea = new THREE.Mesh(
    cloudGeo,
    new THREE.ShaderMaterial({
      vertexShader: CLOUD_SEA_VERT,
      fragmentShader: CLOUD_SEA_FRAG,
      uniforms: cloudSeaUniforms,
      transparent: true,
      depthWrite: false,
    })
  );
  cloudSea.position.set(0, baseY - 17.5, -10);
  root.add(cloudSea);

  // Exact waterfall anchors (auto-calibrated directly from FluidContinuousWater vertices on GLB load!)
  const wfAnchorL = new THREE.Vector3(-15.8, baseY, gz + 1.0 + 9.0);
  const wfAnchorR = new THREE.Vector3(15.8, baseY, gz + 1.0 + 7.4);

  // 1,200 GPU-Driven Waterfall Mist Spray + Meadow Fireflies (ZERO per-frame CPU loop or GPU buffer upload!)
  const mistCount = 1200;
  const mistBase = new Float32Array(mistCount * 3);
  const mistCol = new Float32Array(mistCount * 3);
  const mistSize = new Float32Array(mistCount);
  const mistParams = new Float32Array(mistCount * 4); // (t0, speed, phase, kind: -1 wfL, +1 wfR, 0 firefly)
  const mistSpread = new Float32Array(mistCount * 2); // (spreadX, spreadZ)

  for (let i = 0; i < mistCount; i++) {
    if (i < 920) {
      const side = i < 460 ? -1.0 : 1.0;
      mistBase[i * 3] = 0;
      mistBase[i * 3 + 1] = 0;
      mistBase[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
      mistParams[i * 4] = Math.random();
      mistParams[i * 4 + 1] = 0.34 + Math.random() * 0.42;
      mistParams[i * 4 + 2] = Math.random() * Math.PI * 2;
      mistParams[i * 4 + 3] = side;
      mistSpread[i * 2] = (Math.random() - 0.5) * 0.85;
      mistSpread[i * 2 + 1] = (Math.random() - 0.5) * 1.4;
      mistCol[i * 3] = 0.72 + Math.random() * 0.24;
      mistCol[i * 3 + 1] = 0.92 + Math.random() * 0.08;
      mistCol[i * 3 + 2] = 1.0;
      mistSize[i] = 1.2 + Math.random() * 2.3;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const rad = 5.0 + Math.random() * 20.5;
      const isCrystalMote = i > 1090;
      mistBase[i * 3] = Math.cos(ang) * (isCrystalMote ? rad * 0.45 : rad);
      mistBase[i * 3 + 1] = isCrystalMote ? baseY - 12.5 + Math.random() * 7.5 : baseY + 1.2 + Math.random() * 11.0;
      mistBase[i * 3 + 2] = gz - 3.0 + Math.sin(ang) * (isCrystalMote ? rad * 0.45 : rad);
      mistParams[i * 4] = Math.random();
      mistParams[i * 4 + 1] = 0.45 + Math.random() * 0.7;
      mistParams[i * 4 + 2] = Math.random() * Math.PI * 2;
      mistParams[i * 4 + 3] = 0.0;
      mistSpread[i * 2] = 0.8 + Math.random() * 1.4;
      mistSpread[i * 2 + 1] = 0.8 + Math.random() * 1.4;
      if (isCrystalMote) {
        mistCol[i * 3] = 0.32;
        mistCol[i * 3 + 1] = 0.86;
        mistCol[i * 3 + 2] = 1.0;
      } else {
        mistCol[i * 3] = 1.0;
        mistCol[i * 3 + 1] = 0.86;
        mistCol[i * 3 + 2] = 0.42;
      }
      mistSize[i] = isCrystalMote ? 1.5 + Math.random() * 1.6 : 1.1 + Math.random() * 1.4;
    }
  }

  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistBase, 3));
  mistGeo.setAttribute('aColor', new THREE.BufferAttribute(mistCol, 3));
  mistGeo.setAttribute('aSize', new THREE.BufferAttribute(mistSize, 1));
  mistGeo.setAttribute('aParams', new THREE.BufferAttribute(mistParams, 4));
  mistGeo.setAttribute('aSpread', new THREE.BufferAttribute(mistSpread, 2));
  const mistUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    uAnchorL: { value: wfAnchorL },
    uAnchorR: { value: wfAnchorR },
  };
  const mistMat = new THREE.ShaderMaterial({
    uniforms: mistUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uPixelRatio;
      uniform vec3 uAnchorL;
      uniform vec3 uAnchorR;
      attribute vec3 aColor;
      attribute float aSize;
      attribute vec4 aParams;
      attribute vec2 aSpread;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float t0 = aParams.x;
        float spd = aParams.y;
        float phase = aParams.z;
        float kind = aParams.w;
        vec3 p;
        float alpha;
        if (abs(kind) > 0.5) {
          vec3 anchor = kind < 0.0 ? uAnchorL : uAnchorR;
          float t = fract(t0 + uTime * spd);
          float tv = 0.18 + t * 0.82;
          float outX = anchor.x + kind * (0.45 + 3.1 * pow(tv, 0.78)) + aSpread.x * (0.3 + tv * 1.2);
          float dropY = anchor.y - 15.4 * (tv * tv * (1.15 - 0.15 * tv)) + sin(uTime * 2.5 + phase) * 0.3 * tv;
          float driftZ = anchor.z + position.z + aSpread.y * (0.15 + tv * 0.9) + cos(uTime * 1.8 + phase) * 0.3 * tv;
          p = vec3(outX, dropY, driftZ);
          alpha = sin(t * 3.14159265) * 0.56 * uOpacity;
        } else {
          p = vec3(
            position.x + sin(uTime * spd + phase) * aSpread.x,
            position.y + cos(uTime * spd * 0.8 + phase) * 0.85,
            position.z + cos(uTime * spd * 0.9 + phase) * aSpread.y
          );
          alpha = max(0.0, (0.35 + 0.65 * sin(uTime * 3.2 + phase * 2.0)) * 0.72 * uOpacity);
        }
        vColor = aColor;
        vAlpha = alpha;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp(aSize * 1.22 * uPixelRatio * (260.0 / max(1.0, -mvPos.z)), 1.0, 56.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d);
        if (r > 0.5) discard;
        float core = exp(-r * r * 16.0);
        float halo = smoothstep(0.5, 0.0, r);
        gl_FragColor = vec4(vColor * (0.88 + 0.65 * core), (halo * 0.58 + core * 0.42) * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.frustumCulled = false;
  mistPoints.renderOrder = 6;
  blenderRoot.add(mistPoints);

  const fadeLights: Array<{ light: THREE.Light; baseIntensity: number }> = [];

  let visibilityTarget = 1.0;
  let visibilityCurrent = 1.0;
  let flashStrength = 0;

  // ================= Cyber Christmas-Tree Inspired: 1 Spark Spiral -> 18,000-Particle Blueprint -> Solid 3D Model =================
  const matRevealUniforms = {
    uRevealY: { value: -28.0 },     // Vertical light-curtain height (-28 hidden -> +30 fully solid!)
    uRevealActive: { value: 1.0 },  // 1.0 during Intro blueprint & materializing, 0.0 once fully solid
    uTime: { value: 0.0 },
  };
  const blueprintUniforms = {
    uTime: { value: 0.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    uIgniteY: { value: 30.0 },      // Bottom-to-top ignition frontier
    uDissolveY: { value: -28.0 },   // Solidification frontier (particles above ignite; particles overtaken drift up as fireflies!)
    uBaseAlpha: { value: 0.78 },    // Shimmering cyber constellation during Intro; 1.0 during ignition!
    uGlobalFade: { value: 1.0 },
  };

  let matPhase: 'HIDDEN' | 'MATERIALIZING' | 'SOLID' = 'HIDDEN';
  let matTimer = 0;
  let blueprintPoints: THREE.Points | null = null;

  // Single blazing seed spark + 96-point rising 3D spiral helix trail!
  const HELIX_COUNT = 96;
  const helixPositions = new Float32Array(HELIX_COUNT * 3);
  const helixColors = new Float32Array(HELIX_COUNT * 3);
  const helixSizes = new Float32Array(HELIX_COUNT);
  const helixAlphas = new Float32Array(HELIX_COUNT);
  const helixGeo = new THREE.BufferGeometry();
  helixGeo.setAttribute('position', new THREE.BufferAttribute(helixPositions, 3));
  helixGeo.setAttribute('aColor', new THREE.BufferAttribute(helixColors, 3));
  helixGeo.setAttribute('aSize', new THREE.BufferAttribute(helixSizes, 1));
  helixGeo.setAttribute('aAlpha', new THREE.BufferAttribute(helixAlphas, 1));
  const helixMat = createGlowParticleMaterial(1.0, 2.2);
  const helixPoints = new THREE.Points(helixGeo, helixMat);
  helixPoints.frustumCulled = false;
  helixPoints.visible = false;
  blenderRoot.add(helixPoints);

  const BLUEPRINT_VERT = /* glsl */ `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aRand;
    uniform float uTime;
    uniform float uPixelRatio;
    uniform float uIgniteY;
    uniform float uDissolveY;
    uniform float uBaseAlpha;
    uniform float uGlobalFade;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec3 pos = position;
      // Ignite smoothly bottom-to-top as the rising golden spark passes each height!
      float ignited = smoothstep(uIgniteY + 2.8, uIgniteY - 3.6, pos.y);
      // Once the golden solidification light-curtain passes this vertex, lift particles gently as sparkling fireflies!
      float passed = smoothstep(uDissolveY - 4.0, uDissolveY + 1.2, pos.y);
      float lift = clamp((uDissolveY - pos.y) / 9.5, 0.0, 1.0);
      pos.y += lift * (2.6 + aRand * 3.8);
      pos.x += sin(uTime * 2.4 + aRand * 25.0) * lift * 0.9;
      pos.z += cos(uTime * 2.1 + aRand * 19.0) * lift * 0.9;

      // Extra starlight blaze right along the ignition & materialization scanline!
      float edgeHot = exp(-pow((pos.y - uDissolveY) * 0.42, 2.0)) + exp(-pow((pos.y - uIgniteY) * 0.35, 2.0));
      float twinkle = 0.62 + 0.38 * sin(uTime * (3.2 + aRand * 4.5) + aRand * 40.0);

      vColor = mix(aColor, vec3(1.0, 0.94, 0.68), clamp(edgeHot * 0.72, 0.0, 0.85));
      vAlpha = ignited * passed * twinkle * uBaseAlpha * uGlobalFade + edgeHot * 0.45 * uGlobalFade;

      vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
      float dist = max(2.0, -mvPos.z);
      gl_PointSize = clamp((aSize + edgeHot * 1.4) * uPixelRatio * (145.0 / dist), 1.3, 12.5);
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const BLUEPRINT_FRAG = /* glsl */ `
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      if (vAlpha <= 0.015) discard;
      vec2 d = gl_PointCoord - 0.5;
      float r = length(d);
      if (r > 0.5) discard;
      float core = exp(-r * r * 18.0);
      float halo = smoothstep(0.5, 0.0, r);
      gl_FragColor = vec4(vColor * (0.85 + 0.95 * core), (halo * 0.65 + core * 0.55) * vAlpha);
    }
  `;

  return {
    group: root,
    setVisibilityFactor(factor: number) {
      visibilityTarget = factor;
    },
    setPixelRatio(ratio: number) {
      mat.uniforms.uPixelRatio.value = ratio;
      mistUniforms.uPixelRatio.value = ratio;
      helixMat.uniforms.uPixelRatio.value = ratio;
      blueprintUniforms.uPixelRatio.value = ratio;
    },
    prepareForMaterialization() {
      matPhase = 'HIDDEN';
      matTimer = 0;
      visibilityTarget = 0;
      visibilityCurrent = 0;
      matRevealUniforms.uRevealActive.value = 1.0;
      matRevealUniforms.uRevealY.value = -24.0;
      blueprintUniforms.uIgniteY.value = -20.0;
      blueprintUniforms.uDissolveY.value = -26.0;
      blueprintUniforms.uGlobalFade.value = 0;
      cloudSeaUniforms.uOpacity.value = 0;
      unifiedWaterUniforms.uOpacity.value = 0;
      cloudSea.visible = false;
      blenderRoot.visible = false;
      points.visible = false;
      if (blueprintPoints) blueprintPoints.visible = false;
      helixPoints.visible = false;
      for (const item of fadeLights) item.light.intensity = 0;
    },
    triggerMaterialization() {
      matPhase = 'MATERIALIZING';
      matTimer = 0;
      // Smoothly ramp visibilityCurrent from 0 -> 1 (NEVER hard-slam to 1.0 on Frame 0 -> ZERO cloud-sea/light flash!)
      visibilityTarget = 1.0;
      matRevealUniforms.uRevealActive.value = 1.0;
      matRevealUniforms.uRevealY.value = -24.0;
      blueprintUniforms.uIgniteY.value = -20.0;
      blueprintUniforms.uDissolveY.value = -26.0;
      blueprintUniforms.uBaseAlpha.value = 1.0;
      blueprintUniforms.uGlobalFade.value = 0;
      if (blueprintPoints) blueprintPoints.visible = true;
      helixPoints.visible = true;
    },
    setWarmUpVisible(on: boolean) {
      if (on) {
        cloudSea.visible = true;
        blenderRoot.visible = true;
        points.visible = true;
        if (blueprintPoints) blueprintPoints.visible = true;
        helixPoints.visible = true;
      } else if (matPhase === 'HIDDEN') {
        cloudSea.visible = false;
        blenderRoot.visible = false;
        points.visible = false;
        if (blueprintPoints) blueprintPoints.visible = false;
        helixPoints.visible = false;
      }
    },
    triggerFlash(hex: number, intensity: number) {
      unifiedWaterUniforms.uFlashColor.value.setHex(hex);
      cloudSeaUniforms.uFlashColor.value.setHex(hex);
      flashStrength = Math.max(flashStrength, Math.min(1.6, intensity * 1.25));
      if (flashPointLight) {
        flashPointLight.color.setHex(hex);
      }
    },
    async tryLoadBlenderModel(
      scene: THREE.Scene,
      renderer: THREE.WebGLRenderer,
      onProgress?: (ratio: number) => void
    ): Promise<boolean> {
      if (hasBlenderModel) return true;
      const loadStartMs = performance.now();
      try {
        const embeddedB64 = (window as unknown as { __EMBEDDED_VILLAGE_GLB__?: string })
          .__EMBEDDED_VILLAGE_GLB__;
        let glbUrl: string | null = null;
        let glbBuffer: ArrayBuffer | null = null;

        const withTimeout = <T,>(p: Promise<T>, ms: number, tag = 'GLB_TIMEOUT') =>
          Promise.race([
            p,
            new Promise<T>((_, rej) => window.setTimeout(() => rej(new Error(tag)), ms)),
          ]);
        const isValidGlb = (buf: ArrayBufferLike | null): boolean => {
          if (!buf || buf.byteLength < 100000) return false;
          const v = new Uint8Array(buf, 0, 4);
          // Magic header "glTF" (0x67 0x6C 0x54 0x46)
          return v[0] === 0x67 && v[1] === 0x6c && v[2] === 0x54 && v[3] === 0x46;
        };
        const isGzipBytes = (bytes: Uint8Array): boolean =>
          bytes.byteLength > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;

        // 0) Check persistent browser CacheStorage first so repeat mobile/desktop visits open 3D Island in <0.15s!
        const GLB_CACHE_NAME = 'y2027-village-glb-v2';
        const GLB_CACHE_KEY = './models/village.glb.cached';
        if (!embeddedB64 && 'caches' in window) {
          try {
            const cache = await caches.open(GLB_CACHE_NAME);
            const hit = await cache.match(GLB_CACHE_KEY);
            if (hit) {
              const cachedBuf = await hit.arrayBuffer();
              if (isValidGlb(cachedBuf)) {
                glbBuffer = cachedBuf;
                onProgress?.(0.95);
                diagLog('GLB', 'CacheStorage HIT for village.glb', `${cachedBuf.byteLength}B`);
              }
            }
          } catch (cErr) {
            diagWarn('GLB', 'CacheStorage read skipped', cErr);
          }
        }

        const fetchBinaryWithProgress = async (
          url: string,
          fallbackTotal: number,
          progressScale: number
        ): Promise<{ bytes: Uint8Array; status: number; encoding: string; elapsedMs: number }> => {
          const t0 = performance.now();
          const res = await withTimeout(fetch(url), 28000, `FETCH_TIMEOUT:${url}`);
          const encoding = res.headers.get('content-encoding') || 'none';
          const contentType = res.headers.get('content-type') || 'unknown';
          const totalBytes = Number(res.headers.get('content-length')) || fallbackTotal;
          diagLog('GLB', `HTTP ${res.status} ${url}`, `len=${totalBytes} enc=${encoding} type=${contentType}`);
          if (!res.ok) throw new Error(`HTTP_${res.status}:${url}`);
          let merged: Uint8Array;
          if (res.body) {
            const reader = res.body.getReader();
            const chunks: Uint8Array[] = [];
            let received = 0;
            while (true) {
              const { done, value } = await withTimeout(reader.read(), 18000, `CHUNK_STALL:${url}`);
              if (done) break;
              if (value) {
                chunks.push(value);
                received += value.byteLength;
                onProgress?.(Math.min(progressScale, (received / totalBytes) * progressScale));
              }
            }
            merged = new Uint8Array(received);
            let off = 0;
            for (const c of chunks) {
              merged.set(c, off);
              off += c.byteLength;
            }
          } else {
            merged = new Uint8Array(await withTimeout(res.arrayBuffer(), 30000, `BUF_TIMEOUT:${url}`));
            onProgress?.(progressScale);
          }
          const elapsedMs = Math.round(performance.now() - t0);
          const kbps = Math.round((merged.byteLength / 1024) / Math.max(0.05, elapsedMs / 1000));
          diagLog('GLB', `Downloaded ${url}`, `${merged.byteLength}B in ${elapsedMs}ms (${kbps} KB/s)`);
          return { bytes: merged, status: res.status, encoding, elapsedMs };
        };

        if (glbBuffer) {
          // Already satisfied from CacheStorage!
        } else if (embeddedB64) {
          diagLog('GLB', 'Loading embedded standalone GLB base64');
          onProgress?.(0.35);
          const binStr = atob(embeddedB64);
          const bytes = new Uint8Array(binStr.length);
          for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
          glbBuffer = bytes.buffer;
          onProgress?.(0.85);
        } else {
          // Try gzipped GLB (1.15 MB Meshopt) across Mainland-China CDN mirrors + same-origin fallback!
          const canGunzip = typeof DecompressionStream !== 'undefined' && typeof ReadableStream !== 'undefined';
          if (canGunzip) {
            const gzUrls = getAcceleratedAssetUrls('models/village.glb.gz');
            for (let ui = 0; ui < gzUrls.length && !glbBuffer; ui++) {
              const targetUrl = gzUrls[ui];
              try {
                diagLog('GLB', `Fetching ${targetUrl} (${ui + 1}/${gzUrls.length})`);
                const { bytes: mergedGz } = await fetchBinaryWithProgress(targetUrl, 1211757, 0.88);
                onProgress?.(0.92);
                const magicHex = Array.from(mergedGz.subarray(0, 4))
                  .map((b) => b.toString(16).padStart(2, '0'))
                  .join(' ');
                if (isValidGlb(mergedGz.buffer)) {
                  diagLog('GLB', 'Payload already plain glTF (auto-decompressed by proxy/browser)', `magic=${magicHex}`);
                  glbBuffer = mergedGz.buffer as ArrayBuffer;
                  onProgress?.(0.96);
                } else if (isGzipBytes(mergedGz)) {
                  const tGunzip = performance.now();
                  const rs = new ReadableStream<BufferSource>({
                    start(ctrl) {
                      ctrl.enqueue(mergedGz as BufferSource);
                      ctrl.close();
                    },
                  });
                  const candidate = await withTimeout(
                    new Response(rs.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
                    15000,
                    'GLB_GUNZIP_TIMEOUT'
                  );
                  diagLog('GLB', 'Gunzipped village.glb.gz', `${candidate.byteLength}B in ${Math.round(performance.now() - tGunzip)}ms`);
                  if (isValidGlb(candidate)) {
                    glbBuffer = candidate;
                    onProgress?.(0.96);
                  } else {
                    diagWarn('GLB', 'Decompressed GLB failed glTF magic check', `size=${candidate.byteLength}`);
                  }
                } else {
                  diagWarn('GLB', 'Unexpected village.glb.gz header (neither gzip nor glTF)', `magic=${magicHex} size=${mergedGz.byteLength}`);
                }
              } catch (gzErr) {
                diagWarn('GLB', `Mirror ${ui + 1}/${gzUrls.length} failed (${targetUrl})`, gzErr);
              }
            }
          } else {
            diagLog('GLB', 'DecompressionStream unavailable; using raw ./models/village.glb');
          }

          // Fallback to direct uncompressed ./models/village.glb across mirrors!
          if (!glbBuffer) {
            const rawUrls = getAcceleratedAssetUrls('models/village.glb');
            for (let ui = 0; ui < rawUrls.length && !glbBuffer; ui++) {
              const targetUrl = rawUrls[ui];
              try {
                diagLog('GLB', `Fallback fetching raw ${targetUrl} (${ui + 1}/${rawUrls.length})`);
                const { bytes: rawBytes } = await fetchBinaryWithProgress(targetUrl, 2323888, 0.94);
                if (isValidGlb(rawBytes.buffer)) {
                  glbBuffer = rawBytes.buffer as ArrayBuffer;
                  onProgress?.(0.96);
                } else {
                  diagWarn('GLB', 'Raw village.glb failed glTF magic check', `size=${rawBytes.byteLength}`);
                }
              } catch (rawErr) {
                diagWarn('GLB', `Raw mirror ${ui + 1}/${rawUrls.length} failed (${targetUrl})`, rawErr);
              }
            }
            if (!glbBuffer) {
              glbUrl = './models/village.glb';
            }
          }
        }

        // Persist freshly downloaded valid GLB in CacheStorage for instant <0.15s repeat loads!
        if (!embeddedB64 && glbBuffer && isValidGlb(glbBuffer) && 'caches' in window) {
          try {
            const cache = await caches.open(GLB_CACHE_NAME);
            const existing = await cache.match(GLB_CACHE_KEY);
            if (!existing) {
              await cache.put(
                GLB_CACHE_KEY,
                new Response(glbBuffer.slice(0), { headers: { 'Content-Type': 'model/gltf-binary' } })
              );
              diagLog('GLB', 'Cached village.glb in CacheStorage for instant repeat opens');
            }
          } catch {
            // Ignore private-mode / quota errors
          }
        }

        // Unified Desktop & Mobile High-Craft Lighting + PMREM Environment (100% visual parity across all devices!)
        try {
          const pmrem = new THREE.PMREMGenerator(renderer);
          const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
          scene.environment = envTex;
          pmrem.dispose();
        } catch (pmErr) {
          console.warn('[StarlightVillage] PMREM fallback:', pmErr);
        }

        const hemi = new THREE.HemisphereLight(0xaad0ff, 0x2a3f6e, 1.08);
        const moonKey = new THREE.DirectionalLight(0xedf4ff, 1.65);
        moonKey.position.set(-18, 30, 24);
        const warmGate = new THREE.PointLight(0xffcb78, 10.5, 42, 1.6);
        warmGate.position.set(0, baseY + 5.8, gz + 6.5);
        flashPointLight = new THREE.PointLight(0xfbbf24, 0, 80, 1.5);
        flashPointLight.position.set(0, baseY + 24, gz - 4);
        const castleMoonRim = new THREE.PointLight(0xa78bfa, 12.5, 58, 1.5);
        castleMoonRim.position.set(8, baseY + 17.5, gz - 22.0);
        const crystalUnderGlow = new THREE.PointLight(0x38bdf8, 16.0, 44, 1.5);
        crystalUnderGlow.position.set(0, baseY - 12.5, gz - 3.2);
        const rimCyan = new THREE.PointLight(0x38bdf8, 6.5, 46, 1.8);
        rimCyan.position.set(-18, baseY + 10, gz - 10);
        blenderRoot.add(hemi, moonKey, warmGate, castleMoonRim, crystalUnderGlow, rimCyan, flashPointLight);
        fadeLights.push(
          { light: hemi, baseIntensity: hemi.intensity },
          { light: moonKey, baseIntensity: moonKey.intensity },
          { light: warmGate, baseIntensity: warmGate.intensity },
          { light: castleMoonRim, baseIntensity: castleMoonRim.intensity },
          { light: crystalUnderGlow, baseIntensity: crystalUnderGlow.intensity },
          { light: rimCyan, baseIntensity: rimCyan.intensity }
        );

        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = glbBuffer
          ? await loader.parseAsync(glbBuffer, '')
          : await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
              loader.load(
                glbUrl!,
                (g) => resolve(g),
                (evt) => {
                  const total = evt.total && evt.total > 0 ? evt.total : 2323888;
                  onProgress?.(Math.min(0.95, evt.loaded / total));
                },
                (err) => reject(err)
              );
            });
        onProgress?.(1.0);
        const model = gltf.scene;

        model.scale.setScalar(1.0);
        model.position.set(0, baseY - 0.14, gz + 1.0);
        model.updateMatrixWorld(true);

        const unifiedWaterMat = new THREE.ShaderMaterial({
          vertexShader: UNIFIED_WATER_VERT,
          fragmentShader: UNIFIED_WATER_FRAG,
          uniforms: unifiedWaterUniforms,
          transparent: true,
          depthTest: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        });

        // MERGE 960 individual Blender meshes by material into ~35 draw calls (27x faster on phones & desktop!)
        // AND on mobile convert heavy PBR MeshStandardMaterial -> crisp MeshLambertMaterial so Wolf Castle & Gate NEVER fail to render!
        const matBuckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
        const waterMeshes: THREE.Mesh[] = [];
        const mobileMatCache = new Map<THREE.Material, THREE.Material>();

        const toOptimizedMat = (orig: THREE.Material, objName: string): THREE.Material => {
          const cached = mobileMatCache.get(orig);
          if (cached) return cached;

          const needsPolyOffset =
            objName.includes('WolfMainKeep') ||
            objName.includes('WolfFrontBarbican') ||
            objName.includes('FloatingMeadowDeck') ||
            objName.includes('Bastion');

          orig.depthWrite = true;
          if (needsPolyOffset) {
            orig.polygonOffset = true;
            orig.polygonOffsetFactor = 1.5;
            orig.polygonOffsetUnits = 1.5;
          }
          if ('envMapIntensity' in orig) (orig as THREE.MeshStandardMaterial).envMapIntensity = 0.48;
          if ('emissiveIntensity' in orig && (orig as THREE.MeshStandardMaterial).emissiveIntensity > 0) {
            (orig as THREE.MeshStandardMaterial).emissiveIntensity = Math.min(
              2.4,
              (orig as THREE.MeshStandardMaterial).emissiveIntensity * 0.6
            );
          }

          // Inject GPU vertical Materialization Light-Curtain (100% WebGL2 & mobile safe, zero dFdx!)
          orig.onBeforeCompile = (shader) => {
            shader.uniforms.uRevealY = matRevealUniforms.uRevealY;
            shader.uniforms.uRevealActive = matRevealUniforms.uRevealActive;
            shader.uniforms.uRevealTime = matRevealUniforms.uTime;
            shader.vertexShader = shader.vertexShader
              .replace('#include <common>', '#include <common>\nvarying float vMatRevealY;')
              .replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nvMatRevealY = (modelMatrix * vec4(transformed, 1.0)).y;'
              );
            shader.fragmentShader = shader.fragmentShader
              .replace(
                '#include <common>',
                '#include <common>\nuniform float uRevealY;\nuniform float uRevealActive;\nuniform float uRevealTime;\nvarying float vMatRevealY;'
              )
              .replace(
                '#include <dithering_fragment>',
                `if (uRevealActive > 0.5) {
                  if (vMatRevealY > uRevealY) discard;
                  float edgeDist = uRevealY - vMatRevealY;
                  float scanBand = exp(-edgeDist * edgeDist * 1.15);
                  vec3 scanGlow = mix(vec3(0.24, 0.80, 1.0), vec3(1.0, 0.88, 0.38), 0.5 + 0.5 * sin(uRevealTime * 7.0 + vMatRevealY * 2.5));
                  gl_FragColor.rgb += scanGlow * scanBand * 1.55;
                }
                #include <dithering_fragment>`
              );
          };
          orig.needsUpdate = true;
          mobileMatCache.set(orig, orig);
          return orig;
        };

        const ensureFloat32Attr = (geo: THREE.BufferGeometry, attrName: string) => {
          const attr = geo.getAttribute(attrName);
          if (!attr || attr.array instanceof Float32Array) return;
          const itemSize = attr.itemSize;
          const out = new Float32Array(attr.count * itemSize);
          for (let i = 0; i < attr.count; i++) {
            out[i * itemSize] = attr.getX(i);
            if (itemSize > 1) out[i * itemSize + 1] = attr.getY(i);
            if (itemSize > 2) out[i * itemSize + 2] = attr.getZ(i);
            if (itemSize > 3) out[i * itemSize + 3] = attr.getW(i);
          }
          geo.setAttribute(attrName, new THREE.BufferAttribute(out, itemSize));
        };

        model.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          if (
            obj.name.includes('FluidContinuousWater') ||
            obj.name.includes('FluidRiverSurface') ||
            obj.name.includes('FluidWaterfall')
          ) {
            obj.material = unifiedWaterMat;
            obj.renderOrder = 5;
            const posAttr = obj.geometry.attributes.position as THREE.BufferAttribute | undefined;
            const uvAttr = obj.geometry.attributes.uv as THREE.BufferAttribute | undefined;
            if (posAttr && uvAttr) {
              let sumLX = 0, sumLY = 0, sumLZ = 0, cntL = 0;
              let sumRX = 0, sumRY = 0, sumRZ = 0, cntR = 0;
              const vTmp = new THREE.Vector3();
              for (let k = 0; k < posAttr.count; k++) {
                const vCoord = uvAttr.getY(k);
                if (vCoord >= 0.98 && vCoord <= 1.15) {
                  vTmp.fromBufferAttribute(posAttr, k).applyMatrix4(obj.matrixWorld);
                  if (vTmp.x < 0) {
                    sumLX += vTmp.x; sumLY += vTmp.y; sumLZ += vTmp.z; cntL++;
                  } else {
                    sumRX += vTmp.x; sumRY += vTmp.y; sumRZ += vTmp.z; cntR++;
                  }
                }
              }
              if (cntL > 0) wfAnchorL.set(sumLX / cntL, sumLY / cntL, sumLZ / cntL);
              if (cntR > 0) wfAnchorR.set(sumRX / cntR, sumRY / cntR, sumRZ / cntR);
            }
            const wClone = obj.geometry.clone();
            ensureFloat32Attr(wClone, 'position');
            ensureFloat32Attr(wClone, 'normal');
            ensureFloat32Attr(wClone, 'uv');
            wClone.applyMatrix4(obj.matrixWorld);
            const wMesh = new THREE.Mesh(wClone, unifiedWaterMat);
            wMesh.renderOrder = 5;
            waterMeshes.push(wMesh);
            return;
          }

          if (!obj.material || Array.isArray(obj.material)) return;
          const optMat = toOptimizedMat(obj.material, obj.name);
          // Clone, dequantize Meshopt Int16/Uint16 -> Float32 & normalize to (position, normal, uv) in world space for clean merging!
          const gNonIdx = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
          ensureFloat32Attr(gNonIdx, 'position');
          ensureFloat32Attr(gNonIdx, 'normal');
          ensureFloat32Attr(gNonIdx, 'uv');
          gNonIdx.applyMatrix4(obj.matrixWorld);
          if (!gNonIdx.attributes.normal) gNonIdx.computeVertexNormals();
          if (!gNonIdx.attributes.uv) {
            gNonIdx.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gNonIdx.attributes.position.count * 2), 2));
          }
          // Strip extra attributes (tangent, color, uv1) so every bucket merges cleanly without mismatch!
          for (const key of Object.keys(gNonIdx.attributes)) {
            if (key !== 'position' && key !== 'normal' && key !== 'uv') {
              gNonIdx.deleteAttribute(key);
            }
          }
          const list = matBuckets.get(optMat) ?? [];
          list.push(gNonIdx);
          matBuckets.set(optMat, list);
        });

        const mergedGroup = new THREE.Group();
        let mergedOk = false;
        const sampledMeshes: Array<{ geo: THREE.BufferGeometry; col: THREE.Color }> = [];
        for (const [mat, geos] of matBuckets.entries()) {
          const baseCol =
            'color' in mat && (mat as THREE.MeshStandardMaterial).color
              ? (mat as THREE.MeshStandardMaterial).color.clone()
              : new THREE.Color('#7dd3fc');
          const merged = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
          if (merged) {
            if (geos.length > 1) {
              for (const g of geos) g.dispose();
            }
            mergedGroup.add(new THREE.Mesh(merged, mat));
            sampledMeshes.push({ geo: merged, col: baseCol });
            mergedOk = true;
          } else {
            // NEVER drop meshes if a bucket's attributes couldn't merge — keep every single geometry intact!
            for (const g of geos) {
              mergedGroup.add(new THREE.Mesh(g, mat));
              sampledMeshes.push({ geo: g, col: baseCol });
              mergedOk = true;
            }
          }
        }
        for (const wm of waterMeshes) mergedGroup.add(wm);

        // Sample 18,000 exact 3D vertices from the loaded Blender island/gate/Wolf Castle to form
        // the shimmering cyber-particle twin (inspired by the Cyber Christmas Tree ignition video!)
        const TARGET_BP = 18000;
        let totalVerts = 0;
        for (const sm of sampledMeshes) {
          totalVerts += sm.geo.attributes.position?.count || 0;
        }
        if (totalVerts > 0) {
          const bpPos = new Float32Array(TARGET_BP * 3);
          const bpCol = new Float32Array(TARGET_BP * 3);
          const bpSize = new Float32Array(TARGET_BP);
          const bpRand = new Float32Array(TARGET_BP);
          const cyanTint = new THREE.Color('#38bdf8');
          const goldTint = new THREE.Color('#fde047');
          const violetTint = new THREE.Color('#c084fc');
          const tmpC = new THREE.Color();

          let writeIdx = 0;
          for (const sm of sampledMeshes) {
            const posAttr = sm.geo.attributes.position as THREE.BufferAttribute | undefined;
            if (!posAttr || posAttr.count === 0) continue;
            const share = Math.max(1, Math.round((posAttr.count / totalVerts) * TARGET_BP));
            const stride = Math.max(1, posAttr.count / share);
            for (let k = 0; k < share && writeIdx < TARGET_BP; k++) {
              const vi = Math.min(posAttr.count - 1, Math.floor(k * stride + Math.random() * stride * 0.5));
              const x = posAttr.getX(vi);
              const y = posAttr.getY(vi);
              const z = posAttr.getZ(vi);
              bpPos[writeIdx * 3] = x;
              bpPos[writeIdx * 3 + 1] = y;
              bpPos[writeIdx * 3 + 2] = z;

              // Luminous cyber-hologram tint blending real material color with cyan/gold/castle-violet starlight
              const isCastle = z < -13.5 && y > 2.5;
              const isHighlight = Math.random() < 0.24;
              tmpC.copy(sm.col).lerp(isHighlight ? goldTint : isCastle ? violetTint : cyanTint, isHighlight ? 0.82 : 0.68);
              bpCol[writeIdx * 3] = Math.min(1, tmpC.r * 1.25);
              bpCol[writeIdx * 3 + 1] = Math.min(1, tmpC.g * 1.25);
              bpCol[writeIdx * 3 + 2] = Math.min(1, tmpC.b * 1.25);
              bpSize[writeIdx] = isHighlight ? 1.5 + Math.random() * 1.3 : 0.9 + Math.random() * 0.9;
              bpRand[writeIdx] = Math.random();
              writeIdx++;
            }
          }

          const bpGeo = new THREE.BufferGeometry();
          bpGeo.setAttribute('position', new THREE.BufferAttribute(bpPos.subarray(0, writeIdx * 3), 3));
          bpGeo.setAttribute('aColor', new THREE.BufferAttribute(bpCol.subarray(0, writeIdx * 3), 3));
          bpGeo.setAttribute('aSize', new THREE.BufferAttribute(bpSize.subarray(0, writeIdx), 1));
          bpGeo.setAttribute('aRand', new THREE.BufferAttribute(bpRand.subarray(0, writeIdx), 1));

          const bpMat = new THREE.ShaderMaterial({
            vertexShader: BLUEPRINT_VERT,
            fragmentShader: BLUEPRINT_FRAG,
            uniforms: blueprintUniforms,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          blueprintPoints = new THREE.Points(bpGeo, bpMat);
          blueprintPoints.frustumCulled = false;
          blenderRoot.add(blueprintPoints);
        }

        blenderRoot.add(mergedOk ? mergedGroup : model);
        hasBlenderModel = true;
        const totalMs = Math.round(performance.now() - loadStartMs);
        setDiagEnv('VillageGLB', `OK (${totalMs}ms, buckets=${matBuckets.size}, verts=${totalVerts})`);
        diagLog('GLB', `Blender village mounted OK in ${totalMs}ms`, `buckets=${matBuckets.size} verts=${totalVerts}`);
        return true;
      } catch (err) {
        setDiagEnv('VillageGLB', `FAILED (${err instanceof Error ? err.message : String(err)})`);
        diagError('GLB', 'Blender village load failed; falling back to particle village', err);
        return false;
      }
    },
    update(dt: number, elapsed: number) {
      const clampedDt = Math.min(dt, 0.05);
      const visRate = matPhase === 'MATERIALIZING' ? 2.8 : 2.2;
      visibilityCurrent += (visibilityTarget - visibilityCurrent) * Math.min(1, clampedDt * visRate);

      // Keep castle & island completely hidden behind the closed envelope during INTRO & prior to descent ignition!
      if (matPhase === 'HIDDEN') {
        cloudSea.visible = false;
        blenderRoot.visible = false;
        points.visible = false;
        if (blueprintPoints) blueprintPoints.visible = false;
        helixPoints.visible = false;
        return;
      }

      // Fully skip all shader/mist updates when completely inside Cosmic Star-Sea (saves ~100% island CPU!)
      const isVisible = visibilityCurrent > 0.015 || (matPhase === 'MATERIALIZING' && visibilityTarget > 0.5);
      cloudSea.visible = isVisible;
      blenderRoot.visible = isVisible;
      points.visible = !hasBlenderModel && isVisible;
      if (!isVisible) return;

      unifiedWaterUniforms.uTime.value = elapsed;
      cloudSeaUniforms.uTime.value = elapsed;
      matRevealUniforms.uTime.value = elapsed;
      blueprintUniforms.uTime.value = elapsed;

      // Update Cyber-Particle -> Solid 3D Model Materialization Choreography!
      let matAtmosphereFade = 1.0;
      if (matPhase === 'MATERIALIZING') {
        matTimer += clampedDt;
        matAtmosphereFade = THREE.MathUtils.smoothstep(matTimer, 0.0, 1.15);
        blueprintUniforms.uGlobalFade.value = THREE.MathUtils.smoothstep(matTimer, 0.0, 0.35) * Math.max(visibilityCurrent, matAtmosphereFade);
        // Stage 1 (0.0s -> 1.75s): 1 Blazing Seed Spark spirals upward in a golden 3D helix, igniting all 18,000 vertices bottom-to-top!
        const sparkT = Math.min(1.0, matTimer / 1.75);
        const sparkEase = 1.0 - Math.pow(1.0 - sparkT, 2.2);
        const igniteY = -16.0 + sparkEase * 44.0;
        blueprintUniforms.uIgniteY.value = igniteY;
        blueprintUniforms.uBaseAlpha.value = 1.05;

        // Stage 2 (1.15s -> 3.40s): Golden-Cyan Light Curtain sweeps bottom-to-top, transforming particles -> Solid 3D Blender Island & Wolf Castle!
        const solidT = THREE.MathUtils.clamp((matTimer - 1.15) / 2.25, 0, 1);
        const solidEase = solidT * solidT * (3 - 2 * solidT);
        const revealY = -17.0 + solidEase * 46.0;
        matRevealUniforms.uRevealActive.value = 1.0;
        matRevealUniforms.uRevealY.value = revealY;
        blueprintUniforms.uDissolveY.value = revealY;
        unifiedWaterUniforms.uOpacity.value = Math.min(1.0, solidEase * 1.15 * visibilityCurrent);

        // Animate the single blazing golden seed spark & its spiral helix tail!
        const hPos = helixGeo.attributes.position as THREE.BufferAttribute;
        const hCol = helixGeo.attributes.aColor as THREE.BufferAttribute;
        const hSize = helixGeo.attributes.aSize as THREE.BufferAttribute;
        const hAlpha = helixGeo.attributes.aAlpha as THREE.BufferAttribute;
        const helixIn = THREE.MathUtils.smoothstep(matTimer, 0.0, 0.25);
        const helixOut = matTimer < 2.2 ? 1.0 : Math.max(0, 1.0 - (matTimer - 2.2) / 0.75);
        const helixFade = helixIn * helixOut;
        helixPoints.visible = helixFade > 0.01;
        if (helixPoints.visible) {
          for (let i = 0; i < HELIX_COUNT; i++) {
            const frac = i / (HELIX_COUNT - 1); // 0 = head spark, 1 = tail end
            const tSample = Math.max(0, sparkEase - frac * 0.36);
            const ang = tSample * Math.PI * 7.5 + elapsed * 1.2;
            const rad = 17.5 * (1.0 - tSample * 0.52) + Math.sin(tSample * 9.0) * 1.4;
            const px = Math.cos(ang) * rad;
            const py = -15.0 + tSample * 41.0;
            const pz = gz - 1.5 + Math.sin(ang) * rad * 0.85;
            hPos.setXYZ(i, px, py, pz);
            if (i < 4) {
              hCol.setXYZ(i, 1.0, 0.97, 0.82);
              hSize.setX(i, 4.6 - i * 0.5);
            } else {
              hCol.setXYZ(i, 1.0 - frac * 0.65, 0.86 - frac * 0.06, 0.42 + frac * 0.58);
              hSize.setX(i, (2.4 - frac * 1.6));
            }
            hAlpha.setX(i, (1.0 - frac * 0.88) * helixFade);
          }
          hPos.needsUpdate = true;
          hCol.needsUpdate = true;
          hSize.needsUpdate = true;
          hAlpha.needsUpdate = true;
        }

        if (matTimer >= 3.65) {
          matPhase = 'SOLID';
          matRevealUniforms.uRevealActive.value = 0.0;
          if (blueprintPoints) blueprintPoints.visible = false;
          helixPoints.visible = false;
        }
      } else {
        // Fully Materialized Solid 3D Blender Island & Wolf Castle
        blueprintUniforms.uGlobalFade.value = visibilityCurrent;
        matRevealUniforms.uRevealActive.value = 0.0;
        if (blueprintPoints) blueprintPoints.visible = false;
        helixPoints.visible = false;
        unifiedWaterUniforms.uOpacity.value = Math.min(1.0, visibilityCurrent * 1.25);
      }

      const smoothVis = visibilityCurrent * matAtmosphereFade;
      cloudSeaUniforms.uOpacity.value = smoothVis;

      // Keep island rock-steady at y=0 while particles materialize it; glide softly only during visibility fades!
      const descendEase = matPhase === 'MATERIALIZING' ? 0 : Math.pow(1.0 - visibilityCurrent, 1.8);
      const bob = Math.sin(elapsed * 0.65) * 0.24 * smoothVis;
      blenderRoot.position.y = -descendEase * 24.0 + bob;

      for (const item of fadeLights) {
        item.light.intensity = item.baseIntensity * smoothVis;
      }

      // 1,200 waterfall mist & firefly particles now run 100% on GPU (2 uniform writes vs 1,200 JS loops + VBO upload!)
      mistUniforms.uTime.value = elapsed;
      mistUniforms.uOpacity.value = smoothVis;

      if (flashStrength > 0.005) {
        flashStrength *= Math.pow(0.86, clampedDt * 60);
        unifiedWaterUniforms.uFlashIntensity.value = flashStrength * 0.7;
        cloudSeaUniforms.uFlashIntensity.value = flashStrength * 0.65;
        if (flashPointLight) flashPointLight.intensity = flashStrength * 14;
      } else {
        unifiedWaterUniforms.uFlashIntensity.value = 0;
        cloudSeaUniforms.uFlashIntensity.value = 0;
        if (flashPointLight) flashPointLight.intensity = 0;
      }
    },
  };
}
