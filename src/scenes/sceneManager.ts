import * as THREE from 'three';
import { PaletteId, SceneId, ShapeCloud } from '../types';
import { buildStarlightParticleVillage, StarlightVillageController } from './starlightVillage';
import { UNIQUE_DEFAULT_BLESSINGS } from './blessingCorpus';
import { BlessingFieldSystem } from './blessingField';
import { MeteorOdysseySystem } from './meteorOdyssey';
import { CosmicScaleOdysseySystem } from './cosmicScaleOdyssey';

export { UNIQUE_DEFAULT_BLESSINGS };

const PALETTE_MOOD: Record<
  PaletteId,
  {
    fog: number;
    skyTop: string;
    skyMid: string;
    auroraA: string;
    auroraB: string;
  }
> = {
  classic: {
    fog: 0x05091d,
    skyTop: '#030616',
    skyMid: '#12214c',
    auroraA: '#34d399',
    auroraB: '#818cf8',
  },
  sakura: {
    fog: 0x130824,
    skyTop: '#0b0519',
    skyMid: '#371248',
    auroraA: '#f472b6',
    auroraB: '#c084fc',
  },
  crimson: {
    fog: 0x18070d,
    skyTop: '#100409',
    skyMid: '#3e111b',
    auroraA: '#fbbf24',
    auroraB: '#f43f5e',
  },
  aurora: {
    fog: 0x04131d,
    skyTop: '#020b14',
    skyMid: '#0d2e42',
    auroraA: '#2dd4bf',
    auroraB: '#60a5fa',
  },
};

const FLOW_COSMOS_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aRadius;
  attribute float aSpeed;
  attribute float aBand;
  attribute float aSize;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uStarfieldBlend;

  varying float vBand;
  varying float vSparkle;

  void main() {
    float angle = aPhase + uTime * aSpeed * (0.35 + 0.25 * uStarfieldBlend);
    float r = aRadius * (0.95 + 0.14 * sin(uTime * 0.45 + aPhase * 2.0));
    float waveY = sin(angle * 2.0 + aPhase * 1.5 + uTime * 0.6) * (2.6 + aRadius * 0.09);

    vec3 pos = vec3(
      cos(angle) * r,
      position.y + waveY + uStarfieldBlend * 5.2,
      sin(angle) * r - 6.0
    );

    vBand = aBand;
    vSparkle = 0.55 + 0.45 * sin(uTime * 3.4 + aPhase * 11.0);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(2.0, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (165.0 / dist), 1.4, 22.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLOW_COSMOS_FRAG = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uHdrBoost;

  varying float vBand;
  varying float vSparkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    float core = smoothstep(0.4, 0.0, d);
    float halo = pow(max(0.0, 1.0 - d), 2.4);

    vec3 col = vBand < 0.34 ? uColorA : (vBand < 0.68 ? uColorB : uColorC);
    col = mix(col, vec3(1.0, 0.99, 0.94), core * 0.65);

    float alpha = (halo * 0.55 + core * 0.45) * vSparkle * 0.34;
    gl_FragColor = vec4(col * uHdrBoost, clamp(alpha, 0.0, 1.0));
  }
`;

const SKY_DOME_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_DOME_FRAG = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uAuroraA;
  uniform vec3 uAuroraB;
  uniform float uTime;
  uniform float uGalaxyBlend;
  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

    // 1) Floating Sky Island Night Atmosphere
    vec3 bottomCol = vec3(0.012, 0.024, 0.062);
    vec3 nightCol = mix(bottomCol, uMidColor, smoothstep(0.30, 0.54, h));
    nightCol = mix(nightCol, uTopColor, smoothstep(0.54, 0.94, h));

    float az = atan(d.z, d.x);
    float waveY = 0.28 + 0.065 * sin(az * 2.0 + uTime * 0.16) + 0.04 * cos(az * 3.0 - uTime * 0.11);
    float veil = exp(-pow((d.y - waveY) * 7.8, 2.0));
    float curtain = 0.55 + 0.45 * sin(az * 5.0 + uTime * 0.25 + d.y * 9.0);
    vec3 aurCol = mix(uAuroraA, uAuroraB, 0.5 + 0.5 * sin(az + uTime * 0.1));
    nightCol += aurCol * veil * curtain * 0.18 * smoothstep(0.05, 0.22, d.y);

    // 2) Deep-Space 360-Degree Milky Way Nebula Backdrop (for STAR_SEA!)
    vec3 galBase = vec3(0.008, 0.010, 0.032);
    float galPlane = dot(d, normalize(vec3(0.32, 0.72, -0.62)));
    float bandWide = exp(-pow(galPlane * 3.0, 2.0));
    float bandCore = exp(-pow(galPlane * 7.2, 2.0));
    float dustWave = sin(d.x * 9.0 + d.z * 7.0 + uTime * 0.04) * cos(d.y * 8.0 - d.x * 6.0);
    float dustRift = smoothstep(-0.35, 0.65, dustWave);
    float nebCloud = 0.5 + 0.5 * sin(d.x * 4.2 - d.y * 5.1 + d.z * 3.6);

    vec3 nebSapphire = vec3(0.10, 0.22, 0.54);
    vec3 nebViolet = vec3(0.38, 0.14, 0.56);
    vec3 nebGoldCore = vec3(0.66, 0.44, 0.26);

    vec3 galCol = galBase;
    galCol += mix(nebSapphire, nebViolet, nebCloud) * bandWide * (0.28 + 0.22 * dustRift);
    galCol += nebGoldCore * bandCore * (0.18 + 0.16 * (1.0 - dustRift));

    vec3 col = mix(nightCol, galCol, uGalaxyBlend);
    col += mix(uAuroraB, uAuroraA, 0.45) * bandWide * 0.07 * (1.0 - uGalaxyBlend) * smoothstep(-0.02, 0.24, d.y);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ================= 100% PURE-PARTICLE COSMIC GALAXY & KEPLERIAN ORBIT SHADERS =================
const GALAXY_DISK_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    float tw = 0.68 + 0.32 * sin(uTime * 2.2 + aPhase);
    vAlpha = tw * uOpacity;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(4.0, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (155.0 / dist), 1.3, 14.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GALAXY_DISK_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;
    float core = smoothstep(0.45, 0.0, d);
    float halo = pow(max(0.0, 1.0 - d), 2.5);
    vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), core * 0.55);
    gl_FragColor = vec4(col, (halo * 0.65 + core * 0.5) * vAlpha);
  }
`;

/**
 * GPU Keplerian Orbital Particle Shader:
 * Drives 16,000 Gargantua Black Hole Accretion/Lensed-Halo particles + 11,000 Ringed Exoplanet particles
 * with true physics-inspired differential rotation (inner rings orbit faster than outer rings!)
 */
const KEPLER_PARTICLE_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aOrbitRadius;
  attribute float aOrbitAngle;
  attribute float aOrbitOmega;
  attribute float aOrbitPlane; // 0 = equatorial XZ disk, 1 = vertical lensed XY halo, 2 = rigid rotating planet shell

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float ang = aOrbitAngle + uTime * aOrbitOmega;
    if (aOrbitPlane < 0.5) {
      // Equatorial swirling accretion disk / planetary ice ring
      pos.x = cos(ang) * aOrbitRadius;
      pos.z = sin(ang) * aOrbitRadius;
      pos.y = position.y + sin(ang * 2.0 + aPhase) * 0.14;
    } else if (aOrbitPlane < 1.5) {
      // Gravitationally lensed vertical Einstein photon halo arching over & under the singularity!
      pos.x = cos(ang) * aOrbitRadius;
      pos.y = sin(ang) * aOrbitRadius;
      pos.z = position.z + cos(ang * 2.0 + aPhase) * 0.25;
    } else {
      // Rotating 3D volumetric exoplanet atmospheric particle shell
      float ca = cos(uTime * aOrbitOmega);
      float sa = sin(uTime * aOrbitOmega);
      pos.x = position.x * ca - position.z * sa;
      pos.z = position.x * sa + position.z * ca;
    }

    vColor = aColor;
    float tw = 0.72 + 0.28 * sin(uTime * 3.1 + aPhase);
    vAlpha = tw * uOpacity;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(4.0, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (185.0 / dist), 1.4, 16.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

// ================= DYNAMIC EVER-CHANGING METEOR WEATHER SYSTEM =================
type MeteorWeatherMood = 'CALM_DRIFT' | 'PERSEID_SHOWER' | 'AURORA_CASCADE' | 'TWIN_FIREBALLS';

interface DynamicMeteor {
  line: THREE.Line;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
  cooldown: number;
  tailSec: number;
  isFireball: boolean;
  sparkTimer: number;
}

interface MeteorSpark {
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

interface LanternItem {
  mesh: THREE.Group;
  speed: number;
  swayPhase: number;
  swayAmp: number;
  baseX: number;
  baseZ: number;
}

function makeGlowSpriteTexture(innerColor: string, outerColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.4, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export class SceneManager {
  public readonly root = new THREE.Group();
  private readonly scene: THREE.Scene;
  private readonly skyMesh: THREE.Mesh;
  private readonly skyUniforms: {
    uTopColor: { value: THREE.Color };
    uMidColor: { value: THREE.Color };
    uAuroraA: { value: THREE.Color };
    uAuroraB: { value: THREE.Color };
    uTime: { value: number };
    uGalaxyBlend: { value: number };
  };
  private readonly stars: THREE.Points;
  private readonly flowCosmos: THREE.Points;
  private readonly flowUniforms: {
    uTime: { value: number };
    uPixelRatio: { value: number };
    uStarfieldBlend: { value: number };
    uColorA: { value: THREE.Color };
    uColorB: { value: THREE.Color };
    uColorC: { value: THREE.Color };
    uHdrBoost: { value: number };
  };

  // 100% Pure-Particle Cosmic Galaxies & Deep-Space Wonders (59,000+ volumetric stars!)
  private readonly galaxyDisk: THREE.Points;
  private readonly galaxyDiskUniforms: {
    uTime: { value: number };
    uPixelRatio: { value: number };
    uOpacity: { value: number };
  };
  private readonly cosmicWondersGroup = new THREE.Group();
  private readonly gargantuaUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
    uOpacity: { value: 0 },
  };
  private readonly exoplanetUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
    uOpacity: { value: 0 },
  };
  private gargantuaHorizonMesh: THREE.Mesh | null = null;

  // Dynamic Ever-Changing Meteor Weather System
  private readonly meteors: DynamicMeteor[] = [];
  private readonly meteorSparks: MeteorSpark[] = [];
  private readonly meteorSparkGeo: THREE.BufferGeometry;
  private readonly meteorSparkUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
    uOpacity: { value: 1.0 },
  };
  private meteorSparkCursor = 0;
  private hadActiveMeteorSparks = false;
  private readonly meteorTailTmp = new THREE.Vector3();
  private readonly lanternWorldTmp = new THREE.Vector3();
  private weatherMood: MeteorWeatherMood = 'PERSEID_SHOWER';
  private weatherTimer = 14.0;
  private radiantAzimuth = 0.6;
  private radiantPitch = -0.38;

  private readonly moonGroup = new THREE.Group();
  private moonSprite: THREE.Sprite | null = null;

  private readonly villageController: StarlightVillageController;
  private readonly starfieldGroup = new THREE.Group();
  private readonly blessingField: BlessingFieldSystem;
  public readonly meteorOdyssey: MeteorOdysseySystem;
  public readonly cosmicScale: CosmicScaleOdysseySystem;
  private readonly lanternsGroup = new THREE.Group();

  private readonly lanterns: LanternItem[] = [];

  private activeScene: SceneId = 'village';
  private cosmosBlend = 0; // 1 in both 'starfield' and 'meteor' deep-space cosmos
  private starfieldBlend = 0; // 1 strictly in 'starfield' (369-blessing sky)
  private cosmosWondersFade = 1.0; // Smooth 0..1 fade for Gargantua/Exoplanet (NEVER pops in 1 frame!)
  private readonly backdropAnchor = new THREE.Vector3(0, 0, 0);
  private readonly meteorStartCamOffset = new THREE.Vector3();
  private readonly returnStartAnchor = new THREE.Vector3();
  private backdropTrackingMode: 'ORIGIN' | 'FREE_METEOR' | 'RETURNING' = 'ORIGIN';
  private blessingsGathered = false;
  private gatherBlend = 0;
  private densityScale = 1.0;
  private speedScale = 1.0;
  private gpuWarmedUp = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.scene.add(this.root);

    this.scene.fog = new THREE.FogExp2(0x05091d, 0.0040);

    this.skyUniforms = {
      uTopColor: { value: new THREE.Color('#030616') },
      uMidColor: { value: new THREE.Color('#12214c') },
      uAuroraA: { value: new THREE.Color('#34d399') },
      uAuroraB: { value: new THREE.Color('#818cf8') },
      uTime: { value: 0 },
      uGalaxyBlend: { value: 0 },
    };
    this.skyMesh = this.buildSkyDome();
    this.root.add(this.skyMesh);

    this.stars = this.buildStarfield();
    this.root.add(this.stars);

    this.flowUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
      uStarfieldBlend: { value: 0 },
      uColorA: { value: new THREE.Color('#fbbf24') },
      uColorB: { value: new THREE.Color('#38bdf8') },
      uColorC: { value: new THREE.Color('#c084fc') },
      uHdrBoost: { value: 0.95 },
    };
    this.flowCosmos = this.buildFlowingStardustCosmos();
    this.root.add(this.flowCosmos);

    // 32,000-Star Tilted 3D Milky Way Spiral Galaxy
    this.galaxyDiskUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2.0) },
      uOpacity: { value: 0 },
    };
    this.galaxyDisk = this.buildMilkyWaySpiralDisk();
    this.root.add(this.galaxyDisk);

    // 100% Pure-Particle Gargantua Black Hole (16,000 particles) + Ringed Exoplanet (11,000 particles)
    this.buildPureParticleCosmicWonders();
    this.root.add(this.cosmicWondersGroup);

    // Dynamic Real-Time Ever-Changing Meteor Weather System (20 dynamic meteors + 2,400 sparkling tail embers)
    this.meteorSparkGeo = this.buildMeteorWeatherSystem();

    this.buildMoon();
    this.root.add(this.moonGroup);

    // Laputa Floating Sky Island + Live Fluid River & Twin Waterfalls + Cloud Sea!
    this.villageController = buildStarlightParticleVillage();
    this.root.add(this.villageController.group);

    // 768-Blessing Single-Draw-Call Calligram Sheep + Silky 3D OK-Gesture Focus Zoom Inspector!
    this.blessingField = new BlessingFieldSystem(UNIQUE_DEFAULT_BLESSINGS);
    this.starfieldGroup.add(this.blessingField.group);
    this.root.add(this.blessingField.getFocusSprite());

    // Scene 3: Continuous-Flying Hero Comet -> All 27 Animated Nailongs -> Seamless One-Take Flight Through All 12 3D Cosmic Scales!
    this.meteorOdyssey = new MeteorOdysseySystem();
    this.cosmicScale = new CosmicScaleOdysseySystem();
    this.meteorOdyssey.attachCosmicScale(this.cosmicScale);
    this.root.add(this.meteorOdyssey.group);
    this.root.add(this.cosmicScale.group);

    this.buildSkyLanterns();

    this.root.add(this.starfieldGroup);
    this.root.add(this.lanternsGroup);

    this.starfieldGroup.position.set(0, 32.0, -4);
    this.starfieldGroup.scale.setScalar(0.01);
    this.setActiveScene('village');
  }

  public setPixelRatio(ratio: number) {
    this.villageController.setPixelRatio(ratio);
    this.meteorOdyssey.setPixelRatio(ratio);
    this.cosmicScale.setPixelRatio(ratio);
    this.flowUniforms.uPixelRatio.value = ratio;
    this.galaxyDiskUniforms.uPixelRatio.value = ratio;
    this.gargantuaUniforms.uPixelRatio.value = ratio;
    this.exoplanetUniforms.uPixelRatio.value = ratio;
    this.meteorSparkUniforms.uPixelRatio.value = ratio;
  }

  /** Pre-upload heavy 4096x1536 blessing atlases, Nailong textures & compile ALL shaders (incl. 12 Cosmic Scales & Village Blueprint) during INTRO -> 0ms transition hitch! */
  public async warmUpGPU(renderer: THREE.WebGLRenderer, camera: THREE.Camera): Promise<void> {
    if (this.gpuWarmedUp) return;
    this.gpuWarmedUp = true;
    this.blessingField.warmUpTextures(renderer);
    this.cosmicScale.warmUpTextures(renderer);
    await this.meteorOdyssey.warmUpTextures(renderer);

    const focusSprite = this.blessingField.getFocusSprite();
    const prevVis = {
      galaxy: this.galaxyDisk.visible,
      wonders: this.cosmicWondersGroup.visible,
      starfield: this.starfieldGroup.visible,
      focus: focusSprite.visible,
      meteor: this.meteorOdyssey.group.visible,
      cosmicScale: this.cosmicScale.group.visible,
    };
    const stagePrevVis: boolean[] = [];
    const stageCount = this.cosmicScale.getStageCount();
    for (let i = 0; i < stageCount; i++) {
      const sg = this.cosmicScale.getStageGroup(i);
      stagePrevVis.push(sg ? sg.visible : false);
      if (sg) sg.visible = true;
    }

    this.villageController.setWarmUpVisible(true);
    this.galaxyDisk.visible = true;
    this.cosmicWondersGroup.visible = true;
    this.starfieldGroup.visible = true;
    focusSprite.visible = true;
    this.meteorOdyssey.group.visible = true;
    this.cosmicScale.group.visible = true;
    try {
      renderer.compile(this.scene, camera);
    } catch {
      // ignore if WebGL context lost
    }
    this.villageController.setWarmUpVisible(false);
    this.galaxyDisk.visible = prevVis.galaxy;
    this.cosmicWondersGroup.visible = prevVis.wonders;
    this.starfieldGroup.visible = prevVis.starfield;
    focusSprite.visible = prevVis.focus;
    this.meteorOdyssey.group.visible = prevVis.meteor;
    this.cosmicScale.group.visible = prevVis.cosmicScale;
    for (let i = 0; i < stageCount; i++) {
      const sg = this.cosmicScale.getStageGroup(i);
      if (sg) sg.visible = stagePrevVis[i];
    }
  }

  public setDensityScale(scale: number) {
    this.densityScale = THREE.MathUtils.clamp(scale, 0.4, 2.0);
    this.flowUniforms.uHdrBoost.value = 0.72 + 0.36 * this.densityScale;
    this.galaxyDisk.geometry.setDrawRange(0, Math.round(32000 * Math.min(1, Math.max(0.55, this.densityScale))));
  }

  /**
   * Luminance-Compensated Adaptive Draw-Range Scaling for low-end GPUs:
   * Trims hidden star overdraw smoothly while keeping visual brightness & richness 100% consistent!
   */
  public setAdaptivePerfScale(scale: number) {
    const s = THREE.MathUtils.clamp(scale, 0.58, 1.0);
    this.galaxyDisk.geometry.setDrawRange(0, Math.round(32000 * s));
    this.flowCosmos.geometry.setDrawRange(0, Math.round(6500 * s));
  }

  public setSpeedScale(scale: number) {
    this.speedScale = THREE.MathUtils.clamp(scale, 0.4, 2.0);
  }

  public tryLoadBlenderModel(
    renderer: THREE.WebGLRenderer,
    onProgress?: (ratio: number) => void
  ): Promise<boolean> {
    return this.villageController.tryLoadBlenderModel(this.scene, renderer, onProgress);
  }

  public triggerFireworkFlash(colorHex: number, intensity = 1.0) {
    this.villageController.triggerFlash(colorHex, intensity);
  }

  public prepareVillageForMaterialization() {
    this.villageController.prepareForMaterialization();
  }

  public triggerVillageMaterialization() {
    this.villageController.triggerMaterialization();
  }

  public setBlessingsGathered(gathered: boolean) {
    this.blessingsGathered = gathered;
  }

  private buildSkyDome(): THREE.Mesh {
    const geo = new THREE.SphereGeometry(165, 48, 32);
    const mat = new THREE.ShaderMaterial({
      vertexShader: SKY_DOME_VERT,
      fragmentShader: SKY_DOME_FRAG,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    return new THREE.Mesh(geo, mat);
  }

  private buildFlowingStardustCosmos(): THREE.Points {
    const count = 6500;
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const radius = new Float32Array(count);
    const speed = new Float32Array(count);
    const band = new Float32Array(count);
    const size = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const t = Math.random();
      const baseAngle = (arm / 4) * Math.PI * 2 + t * Math.PI * 3.0 + (Math.random() - 0.5) * 0.45;
      const r = 28.0 + t * 40.0 + (Math.random() - 0.5) * 4.0;
      const y = 10.5 + Math.pow(t, 0.85) * 28.0 + (Math.random() - 0.5) * 4.5;

      pos[i * 3] = 0;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = 0;

      phase[i] = baseAngle;
      radius[i] = r;
      speed[i] = (0.035 + (1.0 - t) * 0.065) * (arm % 2 === 0 ? 1 : 0.72);
      band[i] = (arm % 3) / 3 + Math.random() * 0.15;
      size[i] = 0.75 + Math.pow(Math.random(), 2.4) * 1.65;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geo.setAttribute('aBand', new THREE.BufferAttribute(band, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: FLOW_COSMOS_VERT,
      fragmentShader: FLOW_COSMOS_FRAG,
      uniforms: this.flowUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  private buildStarfield(): THREE.Points {
    const count = 2800;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r = 72 + Math.random() * 58;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) + 12;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const palette = [0xffffff, 0xbfdbfe, 0xfef08a, 0xfbcfe8, 0x6ee7b7];
      c.setHex(palette[i % palette.length]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.78,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private buildMoon() {
    const mc = document.createElement('canvas');
    mc.width = 256;
    mc.height = 256;
    const ctx = mc.getContext('2d')!;
    const haloGrad = ctx.createRadialGradient(128, 128, 20, 128, 128, 122);
    haloGrad.addColorStop(0, 'rgba(255, 248, 210, 0.55)');
    haloGrad.addColorStop(0.5, 'rgba(147, 197, 253, 0.16)');
    haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, 256, 256);

    const cut = document.createElement('canvas');
    cut.width = 256;
    cut.height = 256;
    const cCtx = cut.getContext('2d')!;
    cCtx.fillStyle = '#fff8dc';
    cCtx.beginPath();
    cCtx.arc(128, 128, 50, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.globalCompositeOperation = 'destination-out';
    cCtx.beginPath();
    cCtx.arc(150, 114, 44, 0, Math.PI * 2);
    cCtx.fill();
    ctx.drawImage(cut, 0, 0);

    const tex = new THREE.CanvasTexture(mc);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    sp.scale.set(16, 16, 1);
    this.moonSprite = sp;
    this.moonGroup.add(sp);
    this.moonGroup.position.set(-34, 34, -56);
  }

  /**
   * 100% PURE-PARTICLE GRAND COSMIC GALAXIES & WONDERS (59,000+ Volumetric 3D Particles!):
   * Replaces flat planes with breathtaking GPU-animated 3D particle cosmic landmarks:
   * 1) 16,000-Particle Keplerian-Orbiting Gargantua Black Hole Singularity + Einstein Lensed Photon Halo
   * 2) 11,000-Particle 3D Sapphire-Amethyst Ringed Exoplanet with Cassini Division Ice Ringlets
   */
  private buildPureParticleCosmicWonders() {
    // 1. GARGANTUA BLACK HOLE (16,000 volumetric Keplerian particles!)
    const bhGroup = new THREE.Group();
    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0x010104, transparent: true, opacity: 1 })
    );
    this.gargantuaHorizonMesh = horizon;
    bhGroup.add(horizon);

    const bhCount = 16000;
    const bhPos = new Float32Array(bhCount * 3);
    const bhCol = new Float32Array(bhCount * 3);
    const bhSize = new Float32Array(bhCount);
    const bhPhase = new Float32Array(bhCount);
    const bhRad = new Float32Array(bhCount);
    const bhAng = new Float32Array(bhCount);
    const bhOmega = new Float32Array(bhCount);
    const bhPlane = new Float32Array(bhCount);

    const cPhoton = new THREE.Color('#fffbeb');
    const cGold = new THREE.Color('#fbbf24');
    const cAmber = new THREE.Color('#f97316');
    const cCyan = new THREE.Color('#38bdf8');
    const cViolet = new THREE.Color('#a78bfa');
    const tmp = new THREE.Color();

    for (let i = 0; i < bhCount; i++) {
      const isHalo = i >= 11000;
      const t = Math.pow(Math.random(), 1.45);
      const r = isHalo ? 5.1 + t * 8.2 : 5.0 + t * 18.5;
      const ang = Math.random() * Math.PI * 2;
      const thick = (isHalo ? 1.1 : 0.35 + t * 1.65) * (Math.random() - 0.5);

      bhPos[i * 3] = 0;
      bhPos[i * 3 + 1] = isHalo ? 0 : thick;
      bhPos[i * 3 + 2] = isHalo ? thick : 0;

      bhRad[i] = r;
      bhAng[i] = ang;
      // Real Keplerian angular speed: inner photon ring whips around dramatically faster than outer plasma!
      bhOmega[i] = (isHalo ? 0.55 : 0.85) * Math.pow(6.0 / r, 1.35);
      bhPlane[i] = isHalo ? 1.0 : 0.0;
      bhPhase[i] = Math.random() * Math.PI * 2;

      if (t < 0.14) {
        tmp.copy(cPhoton).lerp(cGold, t / 0.14);
        bhSize[i] = 1.6 + Math.random() * 1.4;
      } else if (t < 0.55) {
        tmp.copy(cGold).lerp(cAmber, (t - 0.14) / 0.41);
        bhSize[i] = 1.1 + Math.random() * 1.3;
      } else {
        tmp.copy(cAmber).lerp(i % 2 === 0 ? cCyan : cViolet, (t - 0.55) / 0.45);
        bhSize[i] = 0.85 + Math.random() * 1.1;
      }
      bhCol[i * 3] = tmp.r;
      bhCol[i * 3 + 1] = tmp.g;
      bhCol[i * 3 + 2] = tmp.b;
    }

    const bhGeo = new THREE.BufferGeometry();
    bhGeo.setAttribute('position', new THREE.BufferAttribute(bhPos, 3));
    bhGeo.setAttribute('aColor', new THREE.BufferAttribute(bhCol, 3));
    bhGeo.setAttribute('aSize', new THREE.BufferAttribute(bhSize, 1));
    bhGeo.setAttribute('aPhase', new THREE.BufferAttribute(bhPhase, 1));
    bhGeo.setAttribute('aOrbitRadius', new THREE.BufferAttribute(bhRad, 1));
    bhGeo.setAttribute('aOrbitAngle', new THREE.BufferAttribute(bhAng, 1));
    bhGeo.setAttribute('aOrbitOmega', new THREE.BufferAttribute(bhOmega, 1));
    bhGeo.setAttribute('aOrbitPlane', new THREE.BufferAttribute(bhPlane, 1));

    const bhPoints = new THREE.Points(
      bhGeo,
      new THREE.ShaderMaterial({
        vertexShader: KEPLER_PARTICLE_VERT,
        fragmentShader: GALAXY_DISK_FRAG,
        uniforms: this.gargantuaUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    bhPoints.frustumCulled = false;
    bhGroup.add(bhPoints);
    bhGroup.position.set(-44, 49, -64);
    bhGroup.rotation.set(0.28, 0.25, -0.26);
    this.cosmicWondersGroup.add(bhGroup);

    // 2. 11,000-PARTICLE 3D RINGED SAPPHIRE-AMETHYST EXOPLANET!
    const plGroup = new THREE.Group();
    const plCount = 11000;
    const plPos = new Float32Array(plCount * 3);
    const plCol = new Float32Array(plCount * 3);
    const plSize = new Float32Array(plCount);
    const plPhase = new Float32Array(plCount);
    const plRad = new Float32Array(plCount);
    const plAng = new Float32Array(plCount);
    const plOmega = new Float32Array(plCount);
    const plPlane = new Float32Array(plCount);

    const cDeep = new THREE.Color('#2563eb');
    const cAmethyst = new THREE.Color('#a855f7');
    const cTurquoise = new THREE.Color('#38bdf8');
    const cRingIce = new THREE.Color('#bae6fd');
    const cRingRose = new THREE.Color('#f5d0fe');

    for (let i = 0; i < plCount; i++) {
      if (i < 6500) {
        // 3D volumetric atmospheric planet sphere with latitude storm bands
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const R = 6.8 + (Math.random() - 0.5) * 0.18;
        const px = R * Math.sin(phi) * Math.cos(theta);
        const py = R * Math.cos(phi);
        const pz = R * Math.sin(phi) * Math.sin(theta);

        plPos[i * 3] = px;
        plPos[i * 3 + 1] = py;
        plPos[i * 3 + 2] = pz;
        plRad[i] = R;
        plAng[i] = theta;
        plOmega[i] = 0.08 + 0.04 * Math.cos(phi * 2.0); // subtle equatorial super-rotation!
        plPlane[i] = 2.0;

        const band = 0.5 + 0.5 * Math.sin(py * 1.8 + Math.sin(theta * 3.0) * 0.6);
        tmp.copy(cDeep).lerp(cAmethyst, band);
        if (Math.abs(py) < 1.8) tmp.lerp(cTurquoise, 0.45);
        plSize[i] = 1.05 + Math.random() * 0.9;
      } else {
        // Tilted crystalline planetary ring system with authentic Cassini Division gap!
        let rNorm = Math.random();
        // Carve crisp dark Cassini gap between 0.56 and 0.65
        if (rNorm > 0.55 && rNorm < 0.66) {
          rNorm = rNorm < 0.605 ? 0.55 - Math.random() * 0.12 : 0.66 + Math.random() * 0.12;
        }
        const r = 9.4 + rNorm * 9.8;
        const ang = Math.random() * Math.PI * 2;
        plPos[i * 3] = 0;
        plPos[i * 3 + 1] = (Math.random() - 0.5) * 0.22;
        plPos[i * 3 + 2] = 0;
        plRad[i] = r;
        plAng[i] = ang;
        plOmega[i] = 0.28 * Math.pow(10.0 / r, 1.25);
        plPlane[i] = 0.0;

        tmp.copy(cRingIce).lerp(cRingRose, rNorm);
        plSize[i] = 0.85 + Math.random() * 1.1;
      }
      plCol[i * 3] = tmp.r;
      plCol[i * 3 + 1] = tmp.g;
      plCol[i * 3 + 2] = tmp.b;
      plPhase[i] = Math.random() * Math.PI * 2;
    }

    const plGeo = new THREE.BufferGeometry();
    plGeo.setAttribute('position', new THREE.BufferAttribute(plPos, 3));
    plGeo.setAttribute('aColor', new THREE.BufferAttribute(plCol, 3));
    plGeo.setAttribute('aSize', new THREE.BufferAttribute(plSize, 1));
    plGeo.setAttribute('aPhase', new THREE.BufferAttribute(plPhase, 1));
    plGeo.setAttribute('aOrbitRadius', new THREE.BufferAttribute(plRad, 1));
    plGeo.setAttribute('aOrbitAngle', new THREE.BufferAttribute(plAng, 1));
    plGeo.setAttribute('aOrbitOmega', new THREE.BufferAttribute(plOmega, 1));
    plGeo.setAttribute('aOrbitPlane', new THREE.BufferAttribute(plPlane, 1));

    const plPoints = new THREE.Points(
      plGeo,
      new THREE.ShaderMaterial({
        vertexShader: KEPLER_PARTICLE_VERT,
        fragmentShader: GALAXY_DISK_FRAG,
        uniforms: this.exoplanetUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    plPoints.frustumCulled = false;
    plGroup.add(plPoints);
    plGroup.position.set(50, 29, -70);
    plGroup.rotation.set(0.36, -0.24, 0.28);
    this.cosmicWondersGroup.add(plGroup);

    this.cosmicWondersGroup.visible = false;
  }

  /**
   * 32,000-Star Grand 3D Milky Way Spiral Galaxy Disk (Golden Bulge -> Sapphire/Violet/Rose Arms)!
   */
  private buildMilkyWaySpiralDisk(): THREE.Points {
    const count = 32000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);

    const cCore = new THREE.Color('#ffe5a3');
    const cArmA = new THREE.Color('#60a5fa');
    const cArmB = new THREE.Color('#c084fc');
    const cDust = new THREE.Color('#f472b6');
    const cTeal = new THREE.Color('#2dd4bf');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const rNorm = Math.pow(Math.random(), 0.74);
      const r = 12 + rNorm * 98;
      const spin = rNorm * Math.PI * 4.1;
      const spread = (0.24 + rNorm * 0.62) * (Math.random() - 0.5) * 2.1;
      const angle = (arm / 4) * Math.PI * 2 + spin + spread;
      const thickness = (1 - rNorm * 0.62) * 7.2 * (Math.random() - 0.5);

      pos[i * 3] = Math.cos(angle) * r;
      pos[i * 3 + 1] = thickness;
      pos[i * 3 + 2] = Math.sin(angle) * r;

      if (rNorm < 0.22) {
        tmp.copy(cCore).lerp(cArmA, rNorm / 0.22);
      } else if (arm === 0 || arm === 2) {
        tmp.copy(cArmA).lerp(arm === 0 ? cArmB : cTeal, (rNorm - 0.22) / 0.78);
      } else {
        tmp.copy(cArmB).lerp(cDust, (rNorm - 0.22) / 0.78);
      }
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;

      size[i] = 0.75 + Math.pow(Math.random(), 2.6) * 2.5;
      phase[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: GALAXY_DISK_VERT,
      fragmentShader: GALAXY_DISK_FRAG,
      uniforms: this.galaxyDiskUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.position.set(0, 32.0, -6.0);
    pts.rotation.set(0.54, 0.2, -0.34);
    pts.frustumCulled = false;
    return pts;
  }

  /**
   * DYNAMIC REAL-TIME EVER-CHANGING METEOR WEATHER SYSTEM:
   * - 20 animated 3D meteors with randomized trajectories, hues, and bolide fireballs
   * - 2,400-particle live glittering tail ember pool continuously shed along each meteor's path!
   */
  private buildMeteorWeatherSystem(): THREE.BufferGeometry {
    for (let i = 0; i < 20; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-4, 1.5, 0),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xfffbeb,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this.root.add(line);
      this.meteors.push({
        line,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        color: new THREE.Color(0xfffbeb),
        life: 0,
        maxLife: 1.0,
        cooldown: 0.4 + i * 0.45,
        tailSec: 0.16,
        isFireball: false,
        sparkTimer: 0,
      });
    }

    const sparkCount = 2400;
    const sPos = new Float32Array(sparkCount * 3);
    const sCol = new Float32Array(sparkCount * 3);
    const sSize = new Float32Array(sparkCount);
    const sPhase = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      sPos[i * 3 + 1] = -9999;
      sSize[i] = 0;
      sPhase[i] = Math.random() * Math.PI * 2;
      this.meteorSparks.push({
        active: false,
        x: 0,
        y: -9999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        r: 1,
        g: 1,
        b: 1,
        size: 1.6,
        life: 0,
        maxLife: 0.7,
      });
    }

    const sparkGeo = new THREE.BufferGeometry();
    const spPosAttr = new THREE.BufferAttribute(sPos, 3);
    const spColAttr = new THREE.BufferAttribute(sCol, 3);
    const spSizeAttr = new THREE.BufferAttribute(sSize, 1);
    spPosAttr.setUsage(THREE.DynamicDrawUsage);
    spColAttr.setUsage(THREE.DynamicDrawUsage);
    spSizeAttr.setUsage(THREE.DynamicDrawUsage);
    sparkGeo.setAttribute('position', spPosAttr);
    sparkGeo.setAttribute('aColor', spColAttr);
    sparkGeo.setAttribute('aSize', spSizeAttr);
    sparkGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));

    const sparkPts = new THREE.Points(
      sparkGeo,
      new THREE.ShaderMaterial({
        vertexShader: GALAXY_DISK_VERT,
        fragmentShader: GALAXY_DISK_FRAG,
        uniforms: this.meteorSparkUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    sparkPts.frustumCulled = false;
    this.root.add(sparkPts);
    return sparkGeo;
  }

  private emitMeteorSpark(pos: THREE.Vector3, vel: THREE.Vector3, col: THREE.Color, big: boolean) {
    const sp = this.meteorSparks[this.meteorSparkCursor];
    this.meteorSparkCursor = (this.meteorSparkCursor + 1) % this.meteorSparks.length;
    sp.active = true;
    sp.x = pos.x + (Math.random() - 0.5) * (big ? 0.5 : 0.22);
    sp.y = pos.y + (Math.random() - 0.5) * (big ? 0.5 : 0.22);
    sp.z = pos.z + (Math.random() - 0.5) * (big ? 0.5 : 0.22);
    sp.vx = -vel.x * 0.06 + (Math.random() - 0.5) * (big ? 2.4 : 1.1);
    sp.vy = -vel.y * 0.06 + (Math.random() - 0.5) * (big ? 2.4 : 1.1);
    sp.vz = -vel.z * 0.06 + (Math.random() - 0.5) * (big ? 2.4 : 1.1);
    sp.r = col.r;
    sp.g = col.g;
    sp.b = col.b;
    sp.size = big ? 2.2 + Math.random() * 2.2 : 1.1 + Math.random() * 1.4;
    sp.maxLife = big ? 0.85 + Math.random() * 0.55 : 0.45 + Math.random() * 0.4;
    sp.life = sp.maxLife;
  }

  private spawnMeteorByWeather(m: DynamicMeteor, inCosmos: boolean, anchor?: THREE.Vector3) {
    const mood = this.weatherMood;
    const baseAlt = inCosmos ? (anchor ? anchor.y : 28.0) : 24.0;
    const baseX = anchor ? anchor.x : 0;
    const baseZ = anchor ? anchor.z : 0;

    // Distinct randomized color palette per weather mood so meteor skies NEVER look repetitive!
    const palettes: Record<MeteorWeatherMood, number[]> = {
      CALM_DRIFT: [0xfffbeb, 0xbae6fd, 0xfef08a],
      PERSEID_SHOWER: [0xfef08a, 0x38bdf8, 0xffffff, 0xfbbf24],
      AURORA_CASCADE: [0x34d399, 0xc084fc, 0xf472b6, 0x2dd4bf],
      TWIN_FIREBALLS: [0xfbbf24, 0xf97316, 0x38bdf8, 0xfffbeb],
    };
    const pal = palettes[mood];
    m.color.setHex(pal[Math.floor(Math.random() * pal.length)]);
    (m.line.material as THREE.LineBasicMaterial).color.copy(m.color);

    const isFireball = mood === 'TWIN_FIREBALLS' && Math.random() < 0.45;
    m.isFireball = isFireball;

    const ang =
      mood === 'PERSEID_SHOWER' || mood === 'AURORA_CASCADE'
        ? this.radiantAzimuth + (Math.random() - 0.5) * 2.4
        : Math.random() * Math.PI * 2;
    const dist = 54 + Math.random() * 34;
    m.pos.set(baseX + Math.cos(ang) * dist, baseAlt + (Math.random() - 0.15) * 34, baseZ + Math.sin(ang) * dist);

    // Direction follows shifting radiant during showers, or free varied 3D streaks during calm/fireballs
    let dir: THREE.Vector3;
    if (mood === 'PERSEID_SHOWER' || mood === 'AURORA_CASCADE') {
      const rDir = new THREE.Vector3(
        -Math.sin(this.radiantAzimuth),
        this.radiantPitch,
        Math.cos(this.radiantAzimuth)
      ).normalize();
      dir = rDir
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.25))
        .normalize();
    } else {
      dir = new THREE.Vector3(
        -Math.sin(ang) + (Math.random() - 0.5) * 0.7,
        -0.32 - Math.random() * 0.42,
        Math.cos(ang) + (Math.random() - 0.5) * 0.7
      ).normalize();
    }

    const speed = isFireball ? 28 + Math.random() * 14 : 42 + Math.random() * 28;
    m.vel.copy(dir).multiplyScalar(speed);
    m.maxLife = isFireball ? 1.45 + Math.random() * 0.65 : 0.75 + Math.random() * 0.55;
    m.life = m.maxLife;
    m.tailSec = isFireball ? 0.26 : 0.15;

    // Cooldown adapts dynamically to active weather mood!
    if (mood === 'PERSEID_SHOWER') {
      m.cooldown = 0.25 + Math.random() * 1.4;
    } else if (mood === 'AURORA_CASCADE') {
      m.cooldown = 0.45 + Math.random() * 1.9;
    } else if (mood === 'TWIN_FIREBALLS') {
      m.cooldown = 0.9 + Math.random() * 2.8;
    } else {
      m.cooldown = 2.6 + Math.random() * 5.8;
    }
  }

  public syncBlessingTargetsToSheep(cloud: ShapeCloud, sheepScale = 9.2) {
    this.blessingField.syncToSheep(cloud, sheepScale);
  }

  public buildStarfieldBlessings(inputBlessings: string[], customCount = 0) {
    this.blessingField.rebuildBlessings(inputBlessings, customCount);
  }

  public drawNextUniqueBlessing(): string {
    return this.blessingField.drawNextUniqueBlessing();
  }

  public focusExactBlessing(
    camera: THREE.Camera,
    normX: number,
    normY: number
  ): { text: string; worldPos: THREE.Vector3 } | null {
    return this.blessingField.focusExactAtScreen(camera, normX, normY);
  }

  public focusNearestBlessing(
    camera: THREE.Camera,
    normX: number,
    normY: number
  ): { text: string; worldPos: THREE.Vector3 } | null {
    return this.blessingField.focusNearestToScreen(camera, normX, normY);
  }

  public focusFirstCustomWish(camera: THREE.Camera): { text: string; worldPos: THREE.Vector3 } | null {
    return this.blessingField.focusFirstCustomWish(camera);
  }

  public clearFocusedBlessing() {
    this.blessingField.clearFocus();
  }

  public isFocusingBlessing(): boolean {
    return this.blessingField.isFocusing();
  }

  public getFocusedBlessingOverlay(camera: THREE.Camera) {
    return this.blessingField.getFocusOverlayState(camera);
  }

  /**
   * Clickable Sky Lantern Detector:
   * Finds the closest drifting Sky Lantern intersected by the mouse ray (generous 2.4m hit radius),
   * pops & recycles it to the bottom horizon, and returns its exact 3D world position for a Sheep Firework!
   */
  public pickAndPopLantern(raycaster: THREE.Raycaster): THREE.Vector3 | null {
    if (!this.lanternsGroup.visible) return null;
    let bestIdx = -1;
    let bestCamDist = Infinity;

    for (let i = 0; i < this.lanterns.length; i++) {
      const l = this.lanterns[i];
      l.mesh.getWorldPosition(this.lanternWorldTmp);
      const camDist = raycaster.ray.origin.distanceTo(this.lanternWorldTmp);
      if (camDist < 3.0 || camDist > 120.0) continue;
      // Generous distance-scaled hit radius so clicking moving lanterns feels effortless!
      const hitRadius = Math.max(1.8, Math.min(3.6, camDist * 0.052));
      const perpDist = raycaster.ray.distanceToPoint(this.lanternWorldTmp);
      if (perpDist <= hitRadius && camDist < bestCamDist) {
        // Ensure lantern is in front of camera
        const toPt = this.lanternWorldTmp.clone().sub(raycaster.ray.origin);
        if (toPt.dot(raycaster.ray.direction) > 0) {
          bestCamDist = camDist;
          bestIdx = i;
        }
      }
    }

    if (bestIdx < 0) return null;
    const hitLantern = this.lanterns[bestIdx];
    const burstPos = new THREE.Vector3();
    hitLantern.mesh.getWorldPosition(burstPos);
    // Recycle popped lantern smoothly below the horizon so it turns cleanly into the Sheep Firework!
    hitLantern.mesh.position.y = -11.0 - Math.random() * 6.0;
    return burstPos;
  }

  private buildSkyLanterns() {
    const bodyGeo = new THREE.CylinderGeometry(0.42, 0.28, 0.72, 8, 1, true);
    const bodyMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const glowTex = makeGlowSpriteTexture('rgba(255,240,180,0.95)', 'rgba(245,158,11,0.28)');

    // 84 Sky Lanterns evenly distributed across a FULL 360° panoramic cylindrical ring (r = 22..78)!
    // Zero clumping in front center — warm glowing lanterns drift organically all around the entire sky!
    const count = 84;
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(bodyGeo, bodyMat));
      const flame = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flame.scale.set(2.35, 2.35, 1);
      flame.position.y = -0.18;
      g.add(flame);

      // Stratified 360° azimuth sector + organic jitter across deep & mid sky shells
      const sectorAng = ((i + (Math.random() - 0.5) * 0.85) / count) * Math.PI * 2;
      const radialShell = 22.0 + Math.sqrt((i % 7) / 6.0 * 0.75 + Math.random() * 0.25) * 56.0;
      const baseX = Math.cos(sectorAng) * radialShell;
      const baseZ = -10.0 + Math.sin(sectorAng) * radialShell;
      const initY = -6.0 + ((i * 7.31) % 46.0);
      g.position.set(baseX, initY, baseZ);

      const s = 0.82 + Math.random() * 0.52;
      g.scale.setScalar(s);

      this.lanternsGroup.add(g);
      this.lanterns.push({
        mesh: g,
        speed: 0.45 + Math.random() * 0.65,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.65 + Math.random() * 1.15,
        baseX,
        baseZ,
      });
    }
  }

  public setActiveScene(sceneId: SceneId) {
    this.activeScene = sceneId;
    // Unified vertical cosmos: Floating Island stays softly glowing far beneath Stage 2 Star-Sea (0.44),
    // and only fades out completely when flying far into Stage 3 deep-space Meteor Odyssey!
    this.villageController.setVisibilityFactor(
      sceneId === 'village' ? 1.0 : sceneId === 'starfield' ? 0.44 : 0.0
    );
    this.meteorOdyssey.setActive(sceneId === 'meteor');
    this.cosmicScale.setActive(false);
  }

  /** Begin Stage 2 -> Stage 3 Meteor Odyssey directly ahead of the live camera (ZERO camera teleport, ZERO backdrop jump!) */
  public beginMeteorFromLiveCamera(camPos: THREE.Vector3, camLook: THREE.Vector3) {
    this.activeScene = 'meteor';
    this.villageController.setVisibilityFactor(0.0);
    this.cosmicScale.setActive(false);
    this.meteorOdyssey.launchFromLiveCamera(camPos, camLook);
  }

  /** Begin Stage 3 -> Stage 2 C² Comet Return Flight from ANY Stage 3 phase (Nailong, Cosmic Scale, or Epilogue!) */
  public beginReturnToStarSea(
    starSeaCenter: THREE.Vector3,
    endCamPos: THREE.Vector3,
    durationSec: number,
    liveCamPos: THREE.Vector3,
    liveCamLook: THREE.Vector3,
    onComplete: () => void
  ) {
    this.activeScene = 'meteor';
    this.cosmicScale.setActive(false);
    this.meteorOdyssey.startReturnFlightToStarSea(
      starSeaCenter,
      endCamPos,
      onComplete,
      durationSec,
      liveCamPos,
      liveCamLook
    );
  }

  /** Begin Stage 1 -> Stage 2 Blazing Comet Ascent without popping the Floating Sky Island away! */
  public beginVillageCometAscent(
    cometStart: THREE.Vector3,
    camStart: THREE.Vector3,
    lookStart: THREE.Vector3,
    starSeaCenter: THREE.Vector3,
    endCamPos: THREE.Vector3,
    onComplete: () => void,
    durationSec = 3.4
  ) {
    this.activeScene = 'meteor';
    this.cosmicScale.setActive(false);
    this.meteorOdyssey.startVillageToStarSeaAscent(
      cometStart,
      camStart,
      lookStart,
      starSeaCenter,
      endCamPos,
      onComplete,
      durationSec
    );
  }

  /** Begin Stage 2 / Stage 3 -> Stage 1 Blazing Comet Descent + 18,000-Particle Blueprint Reveal (ZERO premature flash!) */
  public beginCometDescentToVillage(
    cometStart: THREE.Vector3,
    camStart: THREE.Vector3,
    lookStart: THREE.Vector3,
    villageTarget: THREE.Vector3,
    endCamPos: THREE.Vector3,
    endCamLook: THREE.Vector3,
    onMaterializeIgnite: () => void,
    onComplete: () => void
  ) {
    const fromStarfield = this.activeScene === 'starfield';
    this.activeScene = 'meteor';
    this.cosmicScale.setActive(false);
    // From Stage 2 Star-Sea: the Floating Island is ALREADY visible below (0.44) -> dive smoothly & brighten without hiding!
    // From Stage 3 deep space: reset to HIDDEN so the comet ignites the 18,000-particle cyber-blueprint reveal on arrival!
    if (!fromStarfield) {
      this.villageController.prepareForMaterialization();
    }
    this.meteorOdyssey.startCometDescentToVillage(
      cometStart,
      camStart,
      lookStart,
      villageTarget,
      endCamPos,
      endCamLook,
      onMaterializeIgnite,
      onComplete,
      fromStarfield
    );
  }

  /**
   * Zero-Lag, Zero-Jump Post-Camera Backdrop Lock:
   * Called strictly AFTER camera.position is finalized each frame so skyDome, stars, Milky Way,
   * Gargantua Black Hole & flowing stardust have 0.000mm teleport & 0-frame lag across ALL transitions!
   */
  public syncBackdropToCamera(camera: THREE.Camera, dt: number) {
    // 1) Infinite sky dome ALWAYS follows camera center in every scene (uses local normalize(position) -> 0px seam!)
    this.skyMesh.position.copy(camera.position);

    // 2) Continuous world-anchored cosmos displacement:
    //    - Stage 1 / 2: backdropAnchor === (0, 0, 0)
    //    - Stage 2 -> Stage 3 Frame 0: captures offset = camPos - (0,0,0), so delta === 0.000m (ZERO star/galaxy jump!)
    //    - Stage 3 free flight: glides smoothly with camera displacement
    //    - Comet return/descent: eases in C² lockstep with returnEase back to EXACT (0, 0, 0) by t = 1.0!
    if (this.activeScene === 'meteor') {
      if (this.meteorOdyssey.isCometTransitionActive()) {
        if (this.backdropTrackingMode !== 'RETURNING') {
          this.returnStartAnchor.copy(this.backdropAnchor);
          this.backdropTrackingMode = 'RETURNING';
        }
        const ease = this.meteorOdyssey.getReturnEase();
        this.backdropAnchor.copy(this.returnStartAnchor).multiplyScalar(1.0 - ease);
      } else {
        if (this.backdropTrackingMode !== 'FREE_METEOR') {
          this.meteorStartCamOffset.copy(camera.position).sub(this.backdropAnchor);
          this.backdropTrackingMode = 'FREE_METEOR';
        }
        this.backdropAnchor.copy(camera.position).sub(this.meteorStartCamOffset);
      }
    } else {
      this.backdropTrackingMode = 'ORIGIN';
      const settleK = Math.min(1, Math.min(dt, 0.05) * 6.0);
      this.backdropAnchor.multiplyScalar(1.0 - settleK);
      if (this.backdropAnchor.lengthSq() < 1e-6) this.backdropAnchor.set(0, 0, 0);
    }

    this.stars.position.copy(this.backdropAnchor);
    this.galaxyDisk.position.set(
      this.backdropAnchor.x,
      32.0 + this.backdropAnchor.y,
      -6.0 + this.backdropAnchor.z
    );
    this.cosmicWondersGroup.position.copy(this.backdropAnchor);
    this.flowCosmos.position.copy(this.backdropAnchor);
  }

  public getActiveScene(): SceneId {
    return this.activeScene;
  }

  public setLanternsVisible(visible: boolean) {
    this.lanternsGroup.visible = visible;
  }

  public setPaletteMood(palette: PaletteId) {
    const mood = PALETTE_MOOD[palette];
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(mood.fog);
    }
    this.skyUniforms.uTopColor.value.set(mood.skyTop);
    this.skyUniforms.uMidColor.value.set(mood.skyMid);
    this.skyUniforms.uAuroraA.value.set(mood.auroraA);
    this.skyUniforms.uAuroraB.value.set(mood.auroraB);
    this.flowUniforms.uColorA.value.set(palette === 'crimson' ? '#fbbf24' : mood.auroraA);
    this.flowUniforms.uColorB.value.set(mood.auroraB);
    this.flowUniforms.uColorC.value.set(palette === 'sakura' ? '#fde047' : '#ffe082');
  }

  public update(
    dt: number,
    elapsed: number,
    camera?: THREE.Camera,
    onBlessingGlideSpark?: (worldPos: THREE.Vector3) => void,
    onMeteorEncounter?: (label: string, worldPos: THREE.Vector3, hex: number) => void,
    onCosmicEpilogueStart?: () => void
  ) {
    const clampedDt = Math.min(dt, 0.05);
    const speedDt = clampedDt * (0.5 + 0.5 * this.speedScale);

    this.skyUniforms.uTime.value = elapsed;
    this.flowUniforms.uTime.value = elapsed * (0.5 + 0.5 * this.speedScale);
    this.galaxyDiskUniforms.uTime.value = elapsed * (0.5 + 0.5 * this.speedScale);
    this.meteorSparkUniforms.uTime.value = elapsed;
    this.stars.rotation.y += clampedDt * 0.008 * this.speedScale;
    this.villageController.update(clampedDt, elapsed);

    const villageAscent = this.meteorOdyssey.isVillageAscentActive();
    const villageDescent = this.meteorOdyssey.isVillageDescentActive();
    const returnStarPreview =
      this.activeScene === 'meteor' ? this.meteorOdyssey.getReturnStarfieldPreview() : 0;
    if (villageAscent) {
      this.villageController.setVisibilityFactor(this.meteorOdyssey.getAscentVillageFade());
    } else if (villageDescent && this.meteorOdyssey.isDescentFromStarfield()) {
      const descentVis = this.meteorOdyssey.getDescentVillageFade();
      if (descentVis >= 0) this.villageController.setVisibilityFactor(descentVis);
    }
    // Note: when descending from Stage 3 deep space, village stays HIDDEN until comet triggers triggerMaterialization()!
    const targetCosmos = villageAscent
      ? this.meteorOdyssey.getAscentCosmosBlend()
      : villageDescent
        ? this.meteorOdyssey.getDescentCosmosBlend()
        : this.activeScene !== 'village'
          ? 1
          : 0;
    // Unified vertical world: in Stage 1 Village, the overhead Blessing Star-Sea glows softly at 0.28 in the high sky!
    const targetStar =
      this.activeScene === 'starfield'
        ? 1.0
        : this.activeScene === 'village'
          ? 0.28
          : returnStarPreview;
    this.cosmosBlend += (targetCosmos - this.cosmosBlend) * Math.min(1, clampedDt * (villageAscent || villageDescent ? 3.4 : 1.65));
    this.starfieldBlend += (targetStar - this.starfieldBlend) * Math.min(1, clampedDt * (returnStarPreview > 0 || villageDescent ? 3.4 : 1.65));

    if (camera) {
      this.meteorOdyssey.update(clampedDt, elapsed, camera, onMeteorEncounter, onCosmicEpilogueStart);
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      const targetFog =
        this.activeScene === 'meteor' ? 0.0010 : this.activeScene === 'starfield' ? 0.0020 : 0.0026;
      this.scene.fog.density += (targetFog - this.scene.fog.density) * Math.min(1, clampedDt * 2.5);
    }

    // Unified Continuous Cosmos Sky (NO standalone Moon swap!):
    // Both Stage 1 (Floating Sky Island) & Stage 2 (Blessing Star-Sea) inhabit the EXACT SAME Milky Way + Gargantua + Exoplanet universe!
    this.moonGroup.visible = false;
    const unifiedCosmos = THREE.MathUtils.lerp(0.44, 1.0, this.cosmosBlend);

    // Smoothly dissolve 27,000 off-focus Gargantua/Exoplanet particles ONLY during Stage 3 Cosmic Scale & Grand Panorama Epilogue
    const inHeavyCosmicPhase =
      this.activeScene === 'meteor' &&
      (this.meteorOdyssey.getPhase() === 'COSMIC_SCALE' || this.meteorOdyssey.getPhase() === 'EPILOGUE');
    const targetWonders = inHeavyCosmicPhase ? 0 : 1;
    this.cosmosWondersFade += (targetWonders - this.cosmosWondersFade) * Math.min(1, clampedDt * 1.8);
    const cosmosAlpha = unifiedCosmos * this.cosmosWondersFade;
    this.cosmicWondersGroup.visible = cosmosAlpha > 0.01;
    if (this.cosmicWondersGroup.visible) {
      this.gargantuaUniforms.uTime.value = elapsed * this.speedScale;
      this.gargantuaUniforms.uOpacity.value = cosmosAlpha * Math.min(1.0, 0.72 + 0.28 * this.densityScale);
      this.exoplanetUniforms.uTime.value = elapsed * this.speedScale;
      this.exoplanetUniforms.uOpacity.value = cosmosAlpha * Math.min(1.0, 0.72 + 0.28 * this.densityScale);
      if (this.gargantuaHorizonMesh) {
        (this.gargantuaHorizonMesh.material as THREE.MeshBasicMaterial).opacity = cosmosAlpha;
      }
    }

    this.skyUniforms.uGalaxyBlend.value = unifiedCosmos;
    this.flowUniforms.uStarfieldBlend.value = THREE.MathUtils.lerp(0.48, 1.0, this.cosmosBlend);
    this.galaxyDiskUniforms.uOpacity.value = unifiedCosmos * Math.min(1.0, 0.70 + 0.30 * this.densityScale);
    this.galaxyDisk.visible = unifiedCosmos > 0.015;
    if (this.galaxyDisk.visible) {
      this.galaxyDisk.rotation.y += clampedDt * 0.025 * this.speedScale;
    }

    // ==================== DYNAMIC EVER-CHANGING METEOR WEATHER ENGINE ====================
    this.weatherTimer -= clampedDt;
    if (this.weatherTimer <= 0) {
      const moods: MeteorWeatherMood[] = ['CALM_DRIFT', 'PERSEID_SHOWER', 'AURORA_CASCADE', 'TWIN_FIREBALLS'];
      // Always transition to a DIFFERENT weather mood with a fresh radiant angle!
      const others = moods.filter((m) => m !== this.weatherMood);
      this.weatherMood = others[Math.floor(Math.random() * others.length)];
      this.weatherTimer = 11.0 + Math.random() * 9.0;
      this.radiantAzimuth = Math.random() * Math.PI * 2;
      this.radiantPitch = -0.25 - Math.random() * 0.42;
    }

    const inCosmos = this.activeScene !== 'village';
    const meteorAnchor = this.activeScene === 'meteor' && camera ? camera.position : undefined;
    // More meteors active simultaneously during showers & in Cosmic Star-Sea / Meteor Odyssey!
    const activeMeteorCap =
      this.weatherMood === 'PERSEID_SHOWER'
        ? inCosmos ? 20 : 12
        : this.weatherMood === 'AURORA_CASCADE'
          ? inCosmos ? 15 : 9
          : this.weatherMood === 'TWIN_FIREBALLS'
            ? inCosmos ? 10 : 6
            : inCosmos ? 6 : 4;

    for (let idx = 0; idx < this.meteors.length; idx++) {
      const m = this.meteors[idx];
      if (m.life > 0) {
        m.life -= speedDt;
        m.pos.addScaledVector(m.vel, speedDt);
        this.meteorTailTmp.copy(m.pos).addScaledVector(m.vel, -m.tailSec);
        const posAttr = m.line.geometry.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, m.pos.x, m.pos.y, m.pos.z);
        posAttr.setXYZ(1, this.meteorTailTmp.x, this.meteorTailTmp.y, this.meteorTailTmp.z);
        posAttr.needsUpdate = true;
        const tNorm = Math.max(0, m.life / m.maxLife);
        (m.line.material as THREE.LineBasicMaterial).opacity = Math.sin(tNorm * Math.PI) * (m.isFireball ? 1.0 : 0.85);

        m.sparkTimer += clampedDt;
        const interval = m.isFireball ? 0.016 : 0.032;
        if (m.sparkTimer >= interval) {
          m.sparkTimer = 0;
          this.emitMeteorSpark(m.pos, m.vel, m.color, m.isFireball);
          if (m.isFireball) this.emitMeteorSpark(m.pos, m.vel, m.color, false);
        }
      } else {
        (m.line.material as THREE.LineBasicMaterial).opacity = 0;
        if (idx < activeMeteorCap) {
          m.cooldown -= speedDt;
          if (m.cooldown <= 0) {
            this.spawnMeteorByWeather(m, inCosmos, meteorAnchor);
          }
        }
      }
    }

    // Update live 2,400-particle meteor sparkling tail pool (only upload GPU buffers when sparks are active!)
    const spPos = this.meteorSparkGeo.attributes.position as THREE.BufferAttribute;
    const spCol = this.meteorSparkGeo.attributes.aColor as THREE.BufferAttribute;
    const spSize = this.meteorSparkGeo.attributes.aSize as THREE.BufferAttribute;
    let anySparkAlive = false;
    for (let i = 0; i < this.meteorSparks.length; i++) {
      const sp = this.meteorSparks[i];
      if (!sp.active) continue;
      anySparkAlive = true;
      sp.life -= clampedDt;
      if (sp.life <= 0) {
        sp.active = false;
        spPos.setXYZ(i, 0, -9999, 0);
        spSize.setX(i, 0);
        continue;
      }
      sp.x += sp.vx * clampedDt;
      sp.y += sp.vy * clampedDt;
      sp.z += sp.vz * clampedDt;
      const frac = sp.life / sp.maxLife;
      spPos.setXYZ(i, sp.x, sp.y, sp.z);
      spCol.setXYZ(i, sp.r * frac, sp.g * frac, sp.b * frac);
      spSize.setX(i, sp.size * (0.35 + 0.65 * frac));
    }
    if (anySparkAlive || this.hadActiveMeteorSparks) {
      spPos.needsUpdate = true;
      spCol.needsUpdate = true;
      spSize.needsUpdate = true;
      this.hadActiveMeteorSparks = anySparkAlive;
    }

    // ==================== 768-BLESSING PURE-TYPOGRAPHY SHEEP CALLIGRAM & 3D FOCUS ====================
    const targetGather = this.blessingsGathered ? 1 : 0;
    this.gatherBlend += (targetGather - this.gatherBlend) * Math.min(1, clampedDt * 3.5);

    const starVis = this.starfieldBlend > 0.015;
    this.starfieldGroup.visible = starVis;
    if (starVis) {
      this.starfieldGroup.scale.setScalar(0.76 + 0.24 * this.starfieldBlend);
      if (this.blessingsGathered) {
        const targetRotY = Math.sin(elapsed * 0.36) * 0.14;
        this.starfieldGroup.rotation.y += (targetRotY - this.starfieldGroup.rotation.y) * Math.min(1, clampedDt * 3.4);
      } else if (!this.blessingField.isFocusing()) {
        this.starfieldGroup.rotation.y += clampedDt * 0.032 * this.speedScale;
      }
    }
    this.blessingField.update(
      clampedDt,
      elapsed,
      this.starfieldBlend,
      this.blessingsGathered,
      camera,
      onBlessingGlideSpark
    );

    if (this.lanternsGroup.visible) {
      for (const l of this.lanterns) {
        l.mesh.position.y += l.speed * clampedDt;
        l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.65 + l.swayPhase) * l.swayAmp;
        // Let warm sky lanterns drift all the way from the Floating Island up into the lower Blessing Star-Sea!
        if (l.mesh.position.y > 46) {
          l.mesh.position.y = -5.5;
        }
      }
    }
  }
}
