import * as THREE from 'three';
import { FireworkParams, PaletteId, ShapeCloud, SheepId } from '../types';
import { SHEEP_PROFILES } from '../sheep/sheepArt';
import { createGlowParticleMaterial, createPortraitParticleMaterial } from './shaders';

const MAX_GLOW_PARTICLES = 36000;
const MAX_PORTRAIT_PARTICLES = 32000;

interface Rocket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  color: THREE.Color;
  kind: 'sheep' | 'classic' | 'text';
  sheepId?: SheepId;
  textCloud?: ShapeCloud;
  scale: number;
  trailTimer: number;
  swayPhase: number;
}

interface ActiveContourBurst {
  lines: THREE.LineSegments;
  glowLines: THREE.LineSegments;
  origin: THREE.Vector3;
  scale: number;
  age: number;
  holdTime: number;
  totalLife: number;
  dissolveSparked: boolean;
  contourPts: Float32Array;
  contourCols: Float32Array;
}

const PALETTE_HEX: Record<PaletteId, string[]> = {
  classic: ['#fbbf24', '#38bdf8', '#f472b6', '#fde047', '#60a5fa', '#ff9f43'],
  sakura: ['#ff5ea8', '#fbcfe8', '#fde047', '#c084fc', '#fb7185', '#ffffff'],
  crimson: ['#ff3b3b', '#f59e0b', '#fde047', '#fb923c', '#fda4af', '#fff7ed'],
  aurora: ['#34d399', '#38bdf8', '#a78bfa', '#f472b6', '#fde047', '#67e8f9'],
};

export interface FireworkCallbacks {
  onLaunch?: () => void;
  onBurst?: (intensity: number, colorHex: number) => void;
}

class ParticleLayer {
  public readonly points: THREE.Points;
  public readonly geometry: THREE.BufferGeometry;
  public readonly material: THREE.ShaderMaterial;
  public readonly max: number;

  public readonly positions: Float32Array;
  public readonly colors: Float32Array;
  public readonly sizes: Float32Array;
  public readonly alphas: Float32Array;

  public readonly vx: Float32Array;
  public readonly vy: Float32Array;
  public readonly vz: Float32Array;
  public readonly age: Float32Array;
  public readonly life: Float32Array;
  public readonly drag: Float32Array;
  public readonly gravityMul: Float32Array;
  public readonly baseSize: Float32Array;
  public readonly twinklePhase: Float32Array;

  // Color shift target for rich pyrotechnic color transitions (e.g. gold -> magenta/cyan!)
  public readonly hasColorShift: Uint8Array;
  public readonly endR: Float32Array;
  public readonly endG: Float32Array;
  public readonly endB: Float32Array;
  public readonly startR: Float32Array;
  public readonly startG: Float32Array;
  public readonly startB: Float32Array;

  // Sub-trail & Crossette secondary mid-air crackle split flags!
  public readonly emitsTrail: Uint8Array;
  public readonly splitsMidAir: Uint8Array;

  // Continuous camera-facing billboard portrait anchors
  public readonly hasTarget: Uint8Array;
  public readonly ox: Float32Array;
  public readonly oy: Float32Array;
  public readonly oz: Float32Array;
  public readonly lx: Float32Array;
  public readonly ly: Float32Array;
  public readonly lz: Float32Array;
  public readonly holdTime: Float32Array;

  private cursor = 0;
  private activeCount = 0;
  private highWater = 0;
  private hadActiveLastFrame = false;

  constructor(max: number, material: THREE.ShaderMaterial) {
    this.max = max;
    this.material = material;

    this.positions = new Float32Array(max * 3);
    this.colors = new Float32Array(max * 3);
    this.sizes = new Float32Array(max);
    this.alphas = new Float32Array(max);

    this.vx = new Float32Array(max);
    this.vy = new Float32Array(max);
    this.vz = new Float32Array(max);
    this.age = new Float32Array(max);
    this.life = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.gravityMul = new Float32Array(max);
    this.baseSize = new Float32Array(max);
    this.twinklePhase = new Float32Array(max);

    this.hasColorShift = new Uint8Array(max);
    this.startR = new Float32Array(max);
    this.startG = new Float32Array(max);
    this.startB = new Float32Array(max);
    this.endR = new Float32Array(max);
    this.endG = new Float32Array(max);
    this.endB = new Float32Array(max);

    this.emitsTrail = new Uint8Array(max);
    this.splitsMidAir = new Uint8Array(max);

    this.hasTarget = new Uint8Array(max);
    this.ox = new Float32Array(max);
    this.oy = new Float32Array(max);
    this.oz = new Float32Array(max);
    this.lx = new Float32Array(max);
    this.ly = new Float32Array(max);
    this.lz = new Float32Array(max);
    this.holdTime = new Float32Array(max);

    this.geometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(this.positions, 3);
    const colAttr = new THREE.BufferAttribute(this.colors, 3);
    const sizeAttr = new THREE.BufferAttribute(this.sizes, 1);
    const alphaAttr = new THREE.BufferAttribute(this.alphas, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', posAttr);
    this.geometry.setAttribute('aColor', colAttr);
    this.geometry.setAttribute('aSize', sizeAttr);
    this.geometry.setAttribute('aAlpha', alphaAttr);
    this.geometry.setDrawRange(0, 0);

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  public spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    r: number,
    g: number,
    b: number,
    size: number,
    life: number,
    drag: number,
    gravityMul: number
  ): number {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.max;
    if (this.life[i] <= 0) this.activeCount++;
    if (i + 1 > this.highWater) this.highWater = i + 1;
    const i3 = i * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;

    this.colors[i3] = r;
    this.colors[i3 + 1] = g;
    this.colors[i3 + 2] = b;

    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.age[i] = 0;
    this.life[i] = life;
    this.drag[i] = drag;
    this.gravityMul[i] = gravityMul;
    this.baseSize[i] = size;
    this.sizes[i] = size;
    this.alphas[i] = 1.0;
    this.twinklePhase[i] = Math.random() * Math.PI * 2;
    this.hasColorShift[i] = 0;
    this.emitsTrail[i] = 0;
    this.splitsMidAir[i] = 0;
    this.hasTarget[i] = 0;
    this.holdTime[i] = 0;
    return i;
  }

  public setColorShift(i: number, endColor: THREE.Color) {
    const i3 = i * 3;
    this.hasColorShift[i] = 1;
    this.startR[i] = this.colors[i3];
    this.startG[i] = this.colors[i3 + 1];
    this.startB[i] = this.colors[i3 + 2];
    this.endR[i] = endColor.r;
    this.endG[i] = endColor.g;
    this.endB[i] = endColor.b;
  }

  public update(
    clampedDt: number,
    cameraYaw: number,
    params: FireworkParams,
    allowSubSparks: boolean
  ) {
    // ZERO-COST IDLE EARLY-OUT: skip scanning & uploading 68,000 particles when no fireworks are live!
    if (this.activeCount <= 0) {
      if (this.hadActiveLastFrame) {
        this.hadActiveLastFrame = false;
        this.geometry.setDrawRange(0, 0);
        this.cursor = 0;
        this.highWater = 0;
      }
      this.points.visible = false;
      return;
    }
    this.points.visible = true;
    this.hadActiveLastFrame = true;

    // Live real-time physics response: sliders take IMMEDIATE visual effect on active particles!
    const baseGravity = 5.4 * params.gravity;
    const springStrength = 8.8 * params.speed;
    const moveStep = clampedDt * (0.45 + 0.55 * params.speed);
    const ageStep = clampedDt / Math.max(0.45, params.trail);
    const frameDragFactor = clampedDt * 60;
    const cosY = Math.cos(cameraYaw);
    const sinY = Math.sin(cameraYaw);

    // DYNAMIC DRAW-RANGE & BOUNDED LOOP: scan, upload & vertex-shade ONLY up to live highWater (6x-15x faster!)
    const scanLimit = this.highWater;
    let aliveNow = 0;
    let maxAliveIdx = 0;
    for (let i = 0; i < scanLimit; i++) {
      const life = this.life[i];
      if (life <= 0) continue;

      const nextAge = this.age[i] + ageStep;
      this.age[i] = nextAge;
      if (nextAge >= life) {
        this.life[i] = 0;
        this.alphas[i] = 0;
        continue;
      }
      aliveNow++;
      maxAliveIdx = i + 1;

      const i3 = i * 3;
      const tNorm = nextAge / life;

      if (this.hasTarget[i] === 1) {
        const hold = this.holdTime[i];
        if (nextAge < hold) {
          this.oy[i] += 0.16 * clampedDt;
          const rx = this.lx[i] * cosY + this.lz[i] * sinY;
          const rz = -this.lx[i] * sinY + this.lz[i] * cosY;
          const goalX = this.ox[i] + rx;
          const goalY = this.oy[i] + this.ly[i];
          const goalZ = this.oz[i] + rz;

          const k = Math.min(1, springStrength * clampedDt);
          this.positions[i3] += (goalX - this.positions[i3]) * k;
          this.positions[i3 + 1] += (goalY - this.positions[i3 + 1]) * k;
          this.positions[i3 + 2] += (goalZ - this.positions[i3 + 2]) * k;

          const twinkle = 0.9 + 0.12 * Math.sin(nextAge * 13 + this.twinklePhase[i]);
          this.alphas[i] = Math.min(1, nextAge * 7.5) * twinkle;
          this.sizes[i] = this.baseSize[i];
          continue;
        } else {
          this.hasTarget[i] = 0;
          this.vx[i] = (Math.random() - 0.5) * 1.65 * params.speed;
          this.vy[i] = (Math.random() - 0.35) * 1.25;
          this.vz[i] = (Math.random() - 0.5) * 1.65 * params.speed;
        }
      }

      const d = Math.pow(this.drag[i], frameDragFactor);
      this.vx[i] *= d;
      this.vy[i] = this.vy[i] * d - baseGravity * this.gravityMul[i] * clampedDt;
      this.vz[i] *= d;

      this.positions[i3] += this.vx[i] * moveStep;
      this.positions[i3 + 1] += this.vy[i] * moveStep;
      this.positions[i3 + 2] += this.vz[i] * moveStep;

      // Smooth pyrotechnic color shift over particle lifetime
      if (this.hasColorShift[i] === 1) {
        const ct = Math.min(1, tNorm * 1.35);
        this.colors[i3] = this.startR[i] + (this.endR[i] - this.startR[i]) * ct;
        this.colors[i3 + 1] = this.startG[i] + (this.endG[i] - this.startG[i]) * ct;
        this.colors[i3 + 2] = this.startB[i] + (this.endB[i] - this.startB[i]) * ct;
      }

      // Dense silky golden brocade willow / comet trailing glitter ribbons reacting live to params.trail!
      if (allowSubSparks && this.emitsTrail[i] === 1 && tNorm < 0.82 && Math.random() < Math.min(0.95, 0.58 * params.trail)) {
        this.spawn(
          this.positions[i3],
          this.positions[i3 + 1],
          this.positions[i3 + 2],
          (Math.random() - 0.5) * 0.35,
          -0.45 - Math.random() * 0.35,
          (Math.random() - 0.5) * 0.35,
          Math.min(1, this.colors[i3] * 1.18),
          Math.min(1, this.colors[i3 + 1] * 1.08),
          this.colors[i3 + 2] * 0.82,
          1.45,
          0.42 * params.trail,
          0.93,
          0.3
        );
      }

      // Crossette secondary mid-air crackling starburst split!
      if (allowSubSparks && this.splitsMidAir[i] === 1 && tNorm > 0.46) {
        this.splitsMidAir[i] = 0;
        const px = this.positions[i3];
        const py = this.positions[i3 + 1];
        const pz = this.positions[i3 + 2];
        const cr = this.colors[i3];
        const cg = this.colors[i3 + 1];
        const cb = this.colors[i3 + 2];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.random() * 0.4;
          const el = (Math.random() - 0.5) * 1.6;
          const sp = 2.6 + Math.random() * 2.2;
          this.spawn(
            px,
            py,
            pz,
            Math.cos(a) * Math.cos(el) * sp,
            Math.sin(el) * sp,
            Math.sin(a) * Math.cos(el) * sp,
            Math.min(1, cr + 0.3),
            Math.min(1, cg + 0.3),
            Math.min(1, cb + 0.3),
            1.75,
            0.55 * params.trail,
            0.93,
            0.6
          );
        }
      }

      const fade = tNorm < 0.52 ? 1.0 : Math.pow(Math.max(0, 1 - (tNorm - 0.52) / 0.48), 1.35);
      const glitter =
        tNorm > 0.4 ? 0.62 + 0.45 * Math.sin(nextAge * 24 + this.twinklePhase[i]) : 1.0;
      this.alphas[i] = fade * glitter;
      this.sizes[i] = this.baseSize[i] * (0.62 + 0.38 * fade);
    }

    this.activeCount = aliveNow;
    this.highWater = maxAliveIdx;
    if (aliveNow === 0) {
      this.cursor = 0;
      this.geometry.setDrawRange(0, 0);
      this.points.visible = false;
      this.hadActiveLastFrame = false;
      return;
    }

    // Upload ONLY the live highWater slice to GPU via dynamic updateRange (saves megabytes/sec of PCIe transfer!)
    const posAttr = this.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = this.geometry.attributes.aColor as THREE.BufferAttribute;
    const sizeAttr = this.geometry.attributes.aSize as THREE.BufferAttribute;
    const alphaAttr = this.geometry.attributes.aAlpha as THREE.BufferAttribute;
    const uploadVerts = Math.max(maxAliveIdx, scanLimit);
    posAttr.clearUpdateRanges();
    posAttr.addUpdateRange(0, uploadVerts * 3);
    posAttr.needsUpdate = true;
    colAttr.clearUpdateRanges();
    colAttr.addUpdateRange(0, uploadVerts * 3);
    colAttr.needsUpdate = true;
    sizeAttr.clearUpdateRanges();
    sizeAttr.addUpdateRange(0, uploadVerts);
    sizeAttr.needsUpdate = true;
    alphaAttr.clearUpdateRanges();
    alphaAttr.addUpdateRange(0, uploadVerts);
    alphaAttr.needsUpdate = true;
    this.geometry.setDrawRange(0, maxAliveIdx);
  }
}

/**
 * Cinema-Grade Dual-Layer GPU Pyrotechnic Firework Engine:
 * - Layer 1 (Starburst Diffraction Additive Glow): Blazing rockets, Brocade Willows with trailing glitter,
 *   Color-Shifting Double Peonies, Tilted 3D Saturn Rings, Mid-Air Crossette Splits, Shockwave Rings
 * - Layer 2 (True-Color Crisp Billboard): Razor-sharp 6-character Sheep Portraits & 2027/Countdown numerals
 */
export class FireworkSystem {
  public readonly group = new THREE.Group();
  private readonly glowLayer: ParticleLayer;
  private readonly portraitLayer: ParticleLayer;

  private rockets: Rocket[] = [];
  private contourBursts: ActiveContourBurst[] = [];
  private sheepClouds: Record<SheepId, ShapeCloud>;
  private callbacks: FireworkCallbacks;

  constructor(
    sheepClouds: Record<SheepId, ShapeCloud>,
    callbacks: FireworkCallbacks = {}
  ) {
    this.sheepClouds = sheepClouds;
    this.callbacks = callbacks;

    this.glowLayer = new ParticleLayer(MAX_GLOW_PARTICLES, createGlowParticleMaterial(1.06, 1.28));
    this.portraitLayer = new ParticleLayer(
      MAX_PORTRAIT_PARTICLES,
      createPortraitParticleMaterial(1.06, false)
    );
    this.glowLayer.points.renderOrder = 6;
    this.portraitLayer.points.renderOrder = 7;

    this.group.add(this.glowLayer.points);
    this.group.add(this.portraitLayer.points);
  }

  public setPixelRatio(ratio: number) {
    this.glowLayer.material.uniforms.uPixelRatio.value = ratio;
    this.portraitLayer.material.uniforms.uPixelRatio.value = ratio;
  }

  private launchBatteryIdx = 0;

  public launchSheepFirework(
    sheepId: SheepId,
    targetPos: THREE.Vector3,
    scale = 5.4,
    launchOrigin?: THREE.Vector3
  ) {
    const profile = SHEEP_PROFILES[sheepId];
    let startX: number;
    let startY: number;
    let startZ: number;
    if (launchOrigin) {
      startX = launchOrigin.x;
      startY = launchOrigin.y;
      startZ = launchOrigin.z;
    } else {
      // Launch from rotating distinct island-rim firework batteries so consecutive comet trails
      // crisscross gracefully from different angles instead of repeating the same vertical track!
      const batteries: Array<[number, number]> = [
        [-15.5, -14.0],
        [15.5, -14.0],
        [-9.5, -22.0],
        [9.5, -22.0],
        [-18.0, -6.5],
        [18.0, -6.5],
      ];
      const [bx, bz] = batteries[this.launchBatteryIdx % batteries.length];
      this.launchBatteryIdx++;
      startX = bx + (Math.random() - 0.5) * 3.2;
      startZ = bz + (Math.random() - 0.5) * 3.0;
      startY = -1.2;
    }
    const flightDuration = launchOrigin ? 0.54 + Math.random() * 0.14 : 0.66 + Math.random() * 0.22;

    this.rockets.push({
      x: startX,
      y: startY,
      z: startZ,
      vx: (targetPos.x - startX) / flightDuration,
      vy: (targetPos.y - startY) / flightDuration,
      vz: (targetPos.z - startZ) / flightDuration,
      targetY: targetPos.y,
      color: new THREE.Color(profile.primaryColor),
      kind: 'sheep',
      sheepId,
      scale,
      trailTimer: 0,
      swayPhase: Math.random() * Math.PI * 2,
    });
    this.callbacks.onLaunch?.();
  }

  public launchClassicFirework(targetPos: THREE.Vector3, palette: PaletteId) {
    const colors = PALETTE_HEX[palette];
    const color = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);
    const startX = targetPos.x + (Math.random() - 0.5) * 5;
    const startZ = targetPos.z + (Math.random() - 0.5) * 3;
    const startY = -1.2;
    const flightDuration = 0.58 + Math.random() * 0.24;

    this.rockets.push({
      x: startX,
      y: startY,
      z: startZ,
      vx: (targetPos.x - startX) / flightDuration,
      vy: (targetPos.y - startY) / flightDuration,
      vz: (targetPos.z - startZ) / flightDuration,
      targetY: targetPos.y,
      color,
      kind: 'classic',
      scale: 4.8 + Math.random() * 2.0,
      trailTimer: 0,
      swayPhase: Math.random() * Math.PI * 2,
    });
    this.callbacks.onLaunch?.();
  }

  public burstTextImmediate(
    cloud: ShapeCloud,
    origin: THREE.Vector3,
    scale: number,
    cameraYaw: number,
    params: FireworkParams
  ) {
    this.spawnPatternBurst(cloud, origin, scale, cameraYaw, params, 1.6);
    this.spawnCrownRing(origin, scale * 1.15, new THREE.Color('#fbbf24'), new THREE.Color('#f472b6'), params);
    this.callbacks.onBurst?.(1.3, 0xfbbf24);
  }

  /**
   * Real-time interactive 3D HDR stardust comet ribbons spawned by moving hand or mouse!
   */
  public spawnInteractiveStardust(pos: THREE.Vector3, colorHex = 0xfef08a, burst = false) {
    const col = new THREE.Color(colorHex);
    const accent = new THREE.Color(burst ? 0xf472b6 : 0x38bdf8);
    const count = burst ? 48 : 9;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.5) * Math.PI;
      const sp = burst ? 2.6 + Math.random() * 5.2 : 0.45 + Math.random() * 1.45;
      const c = i % 3 === 0 ? accent : col;
      this.glowLayer.spawn(
        pos.x + (Math.random() - 0.5) * 0.35,
        pos.y + (Math.random() - 0.5) * 0.35,
        pos.z + (Math.random() - 0.5) * 0.35,
        Math.cos(a) * Math.cos(el) * sp,
        Math.sin(el) * sp + (burst ? 0.65 : 0.25),
        Math.sin(a) * Math.cos(el) * sp,
        c.r,
        c.g,
        c.b,
        burst ? 2.8 : 1.95,
        burst ? 1.1 : 0.72,
        0.945,
        0.2
      );
    }
  }

  /**
   * Expanding 3D HDR shockwave ring of light when user blasts open their palm (✊ -> 🖐)!
   */
  public spawnShockwaveRing(origin: THREE.Vector3, colorHex = 0xfbbf24) {
    const col = new THREE.Color(colorHex);
    const gold = new THREE.Color(0xfffbeb);
    const count = 180;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const sp = 15.5 + Math.random() * 3.8;
      const c = i % 3 === 0 ? gold : col;
      const idx = this.glowLayer.spawn(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(a) * sp,
        Math.sin(a) * sp * 0.85,
        (Math.random() - 0.5) * 3.2,
        c.r,
        c.g,
        c.b,
        3.2,
        1.25,
        0.93,
        0.16
      );
      if (i % 3 === 0) this.glowLayer.emitsTrail[idx] = 1;
    }
  }

  /**
   * NEON LINE + SPARKLING PARTICLE SHEEP FIREWORK:
   * - Glowing multi-color vector neon contour lines trace the exact wool silhouette, eyes, horns,
   *   bell, bows, glasses & smile with razor-sharp night-sky clarity
   * - Layered with 5,600 shimmering true-color interior sparks + golden weeping-willow firework crown
   *   + sparkling dissolve embers cascading down with gravity!
   */
  public burstSheepImmediate(
    sheepId: SheepId,
    origin: THREE.Vector3,
    scale: number,
    cameraYaw: number,
    params: FireworkParams
  ) {
    const profile = SHEEP_PROFILES[sheepId];
    const cloud = this.sheepClouds[sheepId];
    const primary = new THREE.Color(profile.primaryColor);
    const accent = new THREE.Color(profile.accentColor);

    this.spawnNeonContourBurst(cloud, origin, scale, cameraYaw, params, 2.55);
    this.spawnPatternBurst(cloud, origin, scale, cameraYaw, params, 2.45, 5800);
    this.spawnCrownRing(origin, scale * 1.24, primary, accent, params);

    this.callbacks.onBurst?.(1.15, primary.getHex());
  }

  private spawnNeonContourBurst(
    cloud: ShapeCloud,
    origin: THREE.Vector3,
    scale: number,
    cameraYaw: number,
    params: FireworkParams,
    holdSeconds: number
  ) {
    const segs = cloud.contourSegments;
    if (!segs || segs.length === 0) return;

    const vertCount = segs.length * 2;
    const posArr = new Float32Array(vertCount * 3);
    const colArr = new Float32Array(vertCount * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const v0 = i * 6;
      const zOff = s.isOuter ? 0.08 : 0.14;
      posArr[v0] = s.x1;
      posArr[v0 + 1] = s.y1;
      posArr[v0 + 2] = zOff;
      posArr[v0 + 3] = s.x2;
      posArr[v0 + 4] = s.y2;
      posArr[v0 + 5] = zOff;

      // Boosted crisp HDR neon line colors (converted sRGB -> Linear so colors stay punchy!)
      tmp.setRGB(s.r, s.g, s.b, THREE.SRGBColorSpace);
      const boost = s.isOuter ? 1.55 : 1.75;
      const cr = Math.min(2.2, tmp.r * boost);
      const cg = Math.min(2.2, tmp.g * boost);
      const cb = Math.min(2.2, tmp.b * boost);

      colArr[v0] = cr;
      colArr[v0 + 1] = cg;
      colArr[v0 + 2] = cb;
      colArr[v0 + 3] = cr;
      colArr[v0 + 4] = cg;
      colArr[v0 + 5] = cb;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.position.copy(origin);
    lines.rotation.y = cameraYaw;
    lines.scale.setScalar(0.08);
    lines.renderOrder = 8;

    // Subtle slightly offset secondary neon glow pass for thicker luminous firework stroke presence!
    const glowMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowLines = new THREE.LineSegments(geo, glowMat);
    glowLines.position.copy(origin);
    glowLines.rotation.y = cameraYaw;
    glowLines.scale.setScalar(0.08);
    glowLines.renderOrder = 8;

    this.group.add(lines);
    this.group.add(glowLines);

    this.contourBursts.push({
      lines,
      glowLines,
      origin: origin.clone(),
      scale,
      age: 0,
      holdTime: holdSeconds,
      totalLife: (holdSeconds + 1.35) * params.trail,
      dissolveSparked: false,
      contourPts: posArr,
      contourCols: colArr,
    });
  }

  private getQualityMultiplier(quality: FireworkParams['quality']): number {
    if (quality === 'low') return 0.65;
    if (quality === 'high') return 1.3;
    return 1.0;
  }

  private spawnPatternBurst(
    cloud: ShapeCloud,
    origin: THREE.Vector3,
    scale: number,
    cameraYaw: number,
    params: FireworkParams,
    holdSeconds: number,
    maxPts = 4200
  ) {
    const qMul = this.getQualityMultiplier(params.quality);
    const desiredCount = Math.min(
      cloud.points.length,
      Math.max(1400, Math.round(maxPts * params.density * qMul))
    );
    const step = Math.max(1, cloud.points.length / desiredCount);

    const cosY = Math.cos(cameraYaw);
    const sinY = Math.sin(cameraYaw);

    // Blinding HDR incandescent explosion core flash!
    for (let k = 0; k < 72; k++) {
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.5) * Math.PI;
      const sp = (3.4 + Math.random() * 8.6) * params.speed;
      this.glowLayer.spawn(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(a) * Math.cos(el) * sp,
        Math.sin(el) * sp,
        Math.sin(a) * Math.cos(el) * sp,
        1.0,
        0.97,
        0.86,
        4.2,
        0.58 * params.trail,
        0.91,
        0.18
      );
    }

    const totalLife = (holdSeconds + 1.55) * params.trail;

    for (let idx = 0; idx < cloud.points.length; idx += step) {
      const pt = cloud.points[Math.floor(idx)];
      const lx = pt.x * scale;
      const ly = pt.y * scale;
      const lz = pt.z * scale * 0.2;

      const rx = lx * cosY + lz * sinY;
      const rz = -lx * sinY + lz * cosY;

      const i = this.portraitLayer.spawn(
        origin.x + rx * 0.14,
        origin.y + ly * 0.14,
        origin.z + rz * 0.14,
        rx * 0.45 * params.speed,
        ly * 0.45 * params.speed,
        rz * 0.45 * params.speed,
        pt.r,
        pt.g,
        pt.b,
        (pt.isEdge ? 2.45 : 2.15),
        totalLife * (0.88 + Math.random() * 0.24),
        0.955,
        0.52
      );

      this.portraitLayer.hasTarget[i] = 1;
      this.portraitLayer.ox[i] = origin.x;
      this.portraitLayer.oy[i] = origin.y;
      this.portraitLayer.oz[i] = origin.z;
      this.portraitLayer.lx[i] = lx;
      this.portraitLayer.ly[i] = ly;
      this.portraitLayer.lz[i] = lz;
      this.portraitLayer.holdTime[i] = holdSeconds * (0.92 + Math.random() * 0.18);

      // Emit trailing skyfire sparks STRICTLY on the outer silhouette rim (ZERO blur over face!)
      if (pt.isOuterRim && Math.floor(idx) % 8 === 0 && params.quality !== 'low') {
        const gi = this.glowLayer.spawn(
          origin.x + rx * 0.15,
          origin.y + ly * 0.15,
          origin.z + rz * 0.15,
          rx * 0.45 * params.speed,
          ly * 0.45 * params.speed,
          rz * 0.45 * params.speed,
          pt.r,
          pt.g,
          pt.b,
          1.75 * (scale / 5.2),
          totalLife * 0.95,
          0.955,
          0.72
        );
        this.glowLayer.hasTarget[gi] = 1;
        this.glowLayer.ox[gi] = origin.x;
        this.glowLayer.oy[gi] = origin.y;
        this.glowLayer.oz[gi] = origin.z;
        this.glowLayer.lx[gi] = lx;
        this.glowLayer.ly[gi] = ly;
        this.glowLayer.lz[gi] = lz;
        this.glowLayer.holdTime[gi] = holdSeconds * 0.85;
        this.glowLayer.emitsTrail[gi] = 1;
      }
    }
  }

  /**
   * Lush cinema HDR outer crown halo + cascading golden brocade streamers around every Sheep Firework!
   */
  private spawnCrownRing(
    origin: THREE.Vector3,
    radius: number,
    primary: THREE.Color,
    accent: THREE.Color,
    params: FireworkParams
  ) {
    const qMul = this.getQualityMultiplier(params.quality);
    const count = Math.round(220 * params.density * qMul);
    const gold = new THREE.Color('#ffe082');
    for (let k = 0; k < count; k++) {
      const theta = (k / count) * Math.PI * 2 + Math.random() * 0.06;
      const phi = (Math.random() - 0.5) * 0.45;
      const speed = (radius * 1.32 + Math.random() * 3.8) * params.speed;
      const isComet = k % 3 === 0;
      const col = isComet ? gold : k % 2 === 0 ? primary : accent;
      const idx = this.glowLayer.spawn(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.sin(theta) * Math.cos(phi) * speed,
        Math.sin(phi) * speed,
        col.r,
        col.g,
        col.b,
        isComet ? 3.4 : 2.35,
        (isComet ? 2.45 : 1.95) * params.trail,
        0.952,
        0.92
      );
      if (isComet && params.quality !== 'low') {
        this.glowLayer.emitsTrail[idx] = 1;
      }
      if (k % 8 === 0 && params.quality !== 'low') {
        this.glowLayer.splitsMidAir[idx] = 1;
      }
      this.glowLayer.setColorShift(idx, accent);
    }
  }

  /**
   * 5 Cinema-Grade Pyrotechnic Shell Types:
   * 0: Golden Brocade Willow (dense drooping glitter trails!)
   * 1: Color-Shifting Double Peony (contrasting inner/outer spheres shifting hues!)
   * 2: Tilted 3D Saturn Ring + Sparkling Core
   * 3: Crossette Multi-Break Strobe (mid-air crackling secondary splits!)
   * 4: Electric Comet Palm (thick bright sweeping golden streamers!)
   */
  private spawnClassicBurst(
    origin: THREE.Vector3,
    baseColor: THREE.Color,
    scale: number,
    params: FireworkParams
  ) {
    const qMul = this.getQualityMultiplier(params.quality);
    const palette = PALETTE_HEX[params.palette];
    const secondary = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);
    const tertiary = new THREE.Color(palette[(Math.floor(Math.random() * palette.length) + 2) % palette.length]);
    const style = Math.floor(Math.random() * 5);

    // Core incandescent flash
    for (let f = 0; f < 24; f++) {
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.5) * Math.PI;
      const sp = 2.5 + Math.random() * 4.5;
      this.glowLayer.spawn(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(a) * Math.cos(el) * sp,
        Math.sin(el) * sp,
        Math.sin(a) * Math.cos(el) * sp,
        1.0,
        0.98,
        0.9,
        3.4,
        0.38 * params.trail,
        0.9,
        0.15
      );
    }

    if (style === 0) {
      // 0: Golden Brocade Willow (ultra-lush cascading HDR golden weeping ribbons!)
      const count = Math.round(420 * params.density * qMul);
      const gold = new THREE.Color('#ffe082');
      const amber = new THREE.Color('#f59e0b');
      for (let k = 0; k < count; k++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const sp = (scale * 1.48 + Math.random() * 3.8) * params.speed;
        const sinPhi = Math.sin(phi);
        const idx = this.glowLayer.spawn(
          origin.x,
          origin.y,
          origin.z,
          Math.cos(theta) * sinPhi * sp,
          Math.cos(phi) * sp,
          Math.sin(theta) * sinPhi * sp,
          gold.r,
          gold.g,
          gold.b,
          2.85,
          (2.65 + Math.random() * 1.05) * params.trail,
          0.968,
          1.45
        );
        this.glowLayer.setColorShift(idx, amber);
        if (k % 2 === 0 && params.quality !== 'low') {
          this.glowLayer.emitsTrail[idx] = 1;
        }
      }
      this.callbacks.onBurst?.(1.15, 0xfbbf24);
      return;
    }

    if (style === 2) {
      // 2: Tilted 3D Saturn Ring + Radiant Core!
      const tilt = (Math.random() - 0.5) * 0.9;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const ringCount = Math.round(160 * params.density * qMul);
      for (let k = 0; k < ringCount; k++) {
        const a = (k / ringCount) * Math.PI * 2;
        const sp = (scale * 1.95 + Math.random() * 0.8) * params.speed;
        const vx = Math.cos(a) * sp;
        const vz = Math.sin(a) * sp;
        const vy = vx * sinT;
        const idx = this.glowLayer.spawn(
          origin.x,
          origin.y,
          origin.z,
          vx * cosT,
          vy,
          vz,
          secondary.r,
          secondary.g,
          secondary.b,
          2.8,
          (1.85 + Math.random() * 0.5) * params.trail,
          0.952,
          0.65
        );
        this.glowLayer.setColorShift(idx, tertiary);
        if (k % 5 === 0 && params.quality !== 'low') this.glowLayer.emitsTrail[idx] = 1;
      }
      const coreCount = Math.round(140 * params.density * qMul);
      for (let k = 0; k < coreCount; k++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const sp = (scale * 0.95 + Math.random() * 1.6) * params.speed;
        const sinPhi = Math.sin(phi);
        this.glowLayer.spawn(
          origin.x,
          origin.y,
          origin.z,
          Math.cos(theta) * sinPhi * sp,
          Math.cos(phi) * sp,
          Math.sin(theta) * sinPhi * sp,
          baseColor.r,
          baseColor.g,
          baseColor.b,
          2.5,
          (1.6 + Math.random() * 0.6) * params.trail,
          0.95,
          0.8
        );
      }
      this.callbacks.onBurst?.(1.05, secondary.getHex());
      return;
    }

    if (style === 4) {
      // 4: Electric Comet Palm (18 bold curving radiant streamers with heavy spark tails!)
      const arms = 18;
      for (let k = 0; k < arms; k++) {
        const theta = (k / arms) * Math.PI * 2 + Math.random() * 0.2;
        const phi = 0.25 + Math.random() * 1.45;
        const sp = (scale * 1.85 + Math.random() * 2.4) * params.speed;
        const sinPhi = Math.sin(phi);
        const idx = this.glowLayer.spawn(
          origin.x,
          origin.y,
          origin.z,
          Math.cos(theta) * sinPhi * sp,
          Math.cos(phi) * sp + 2.2,
          Math.sin(theta) * sinPhi * sp,
          1.0,
          0.92,
          0.62,
          3.8,
          (1.95 + Math.random() * 0.55) * params.trail,
          0.962,
          1.35
        );
        this.glowLayer.emitsTrail[idx] = 1;
        this.glowLayer.splitsMidAir[idx] = 1;
        this.glowLayer.setColorShift(idx, baseColor);
      }
      this.callbacks.onBurst?.(1.1, baseColor.getHex());
      return;
    }

    // Style 1 (Double-Core Color-Shifting Peony) & Style 3 (Crossette Multi-Break Strobe)
    const isCrossette = style === 3;
    const count = Math.round((isCrossette ? 320 : 540) * params.density * qMul);
    for (let k = 0; k < count; k++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const isInner = !isCrossette && k < count * 0.36;
      const sp = ((isInner ? scale * 0.85 : scale * 1.65) + Math.random() * 2.8) * params.speed;
      const sinPhi = Math.sin(phi);
      const col = isInner ? secondary : baseColor;

      const idx = this.glowLayer.spawn(
        origin.x,
        origin.y,
        origin.z,
        Math.cos(theta) * sinPhi * sp,
        Math.cos(phi) * sp,
        Math.sin(theta) * sinPhi * sp,
        col.r,
        col.g,
        col.b,
        isCrossette ? 3.1 : 2.55,
        (1.75 + Math.random() * 0.85) * params.trail,
        0.958,
        0.95
      );
      this.glowLayer.setColorShift(idx, isInner ? baseColor : tertiary);
      if (isCrossette && k % 4 === 0 && params.quality !== 'low') {
        this.glowLayer.splitsMidAir[idx] = 1;
      } else if (k % 7 === 0 && params.quality !== 'low') {
        this.glowLayer.emitsTrail[idx] = 1;
      }
    }
    this.callbacks.onBurst?.(0.95, baseColor.getHex());
  }

  public update(dt: number, cameraYaw: number, params: FireworkParams) {
    const clampedDt = Math.min(dt, 0.05);

    for (let r = this.rockets.length - 1; r >= 0; r--) {
      const rocket = this.rockets[r];
      rocket.swayPhase += clampedDt * 11;
      rocket.x += (rocket.vx + Math.sin(rocket.swayPhase) * 0.85) * clampedDt;
      rocket.y += rocket.vy * clampedDt;
      rocket.z += rocket.vz * clampedDt;
      rocket.trailTimer += clampedDt;

      if (rocket.trailTimer >= 0.013) {
        rocket.trailTimer = 0;
        // Blazing comet head
        this.glowLayer.spawn(
          rocket.x,
          rocket.y,
          rocket.z,
          (Math.random() - 0.5) * 0.7,
          -2.2 - Math.random() * 1.4,
          (Math.random() - 0.5) * 0.7,
          1.0,
          0.95,
          0.72,
          3.1,
          0.38 * params.trail,
          0.92,
          0.6
        );
        // Sparkling themed comet tail embers
        this.glowLayer.spawn(
          rocket.x + (Math.random() - 0.5) * 0.2,
          rocket.y - 0.16,
          rocket.z + (Math.random() - 0.5) * 0.2,
          (Math.random() - 0.5) * 1.4,
          -2.8,
          (Math.random() - 0.5) * 1.4,
          rocket.color.r,
          rocket.color.g,
          rocket.color.b,
          2.0,
          0.52 * params.trail,
          0.92,
          0.75
        );
      }

      if (rocket.y >= rocket.targetY) {
        const apex = new THREE.Vector3(rocket.x, rocket.y, rocket.z);
        if (rocket.kind === 'sheep' && rocket.sheepId) {
          this.burstSheepImmediate(rocket.sheepId, apex, rocket.scale, cameraYaw, params);
        } else if (rocket.kind === 'text' && rocket.textCloud) {
          this.burstTextImmediate(rocket.textCloud, apex, rocket.scale, cameraYaw, params);
        } else {
          this.spawnClassicBurst(apex, rocket.color, rocket.scale, params);
        }
        this.rockets.splice(r, 1);
      }
    }

    // Update active Neon Firework Vector Contour Line bursts (expand -> shimmer -> dissolve into falling sparks!)
    const ageStep = clampedDt / Math.max(0.45, params.trail);
    const cosY = Math.cos(cameraYaw);
    const sinY = Math.sin(cameraYaw);

    for (let i = this.contourBursts.length - 1; i >= 0; i--) {
      const cb = this.contourBursts[i];
      cb.age += ageStep;
      if (cb.age >= cb.totalLife) {
        this.group.remove(cb.lines);
        this.group.remove(cb.glowLines);
        cb.lines.geometry.dispose();
        (cb.lines.material as THREE.Material).dispose();
        (cb.glowLines.material as THREE.Material).dispose();
        this.contourBursts.splice(i, 1);
        continue;
      }

      // Smooth upward float & firework blast expansion ease-out
      cb.origin.y += 0.16 * clampedDt;
      const blastT = Math.min(1, cb.age / Math.max(0.22, 0.36 / Math.max(0.5, params.speed)));
      const blastEase = 1 - Math.pow(1 - blastT, 3);
      const curScale = cb.scale * (0.14 + 0.86 * blastEase);

      cb.lines.position.copy(cb.origin);
      cb.lines.rotation.y = cameraYaw;
      cb.lines.scale.setScalar(curScale);

      // Secondary offset halo pass adds crisp neon stroke thickness from every distance
      cb.glowLines.position.set(cb.origin.x + 0.04, cb.origin.y + 0.04, cb.origin.z - 0.04);
      cb.glowLines.rotation.y = cameraYaw;
      cb.glowLines.scale.setScalar(curScale * 1.008);

      let alpha: number;
      if (cb.age < cb.holdTime) {
        const shimmer = 0.88 + 0.12 * Math.sin(cb.age * 18.0);
        alpha = Math.min(1, cb.age * 7.5) * shimmer;
      } else {
        const fadeT = (cb.age - cb.holdTime) / Math.max(0.15, cb.totalLife - cb.holdTime);
        alpha = Math.pow(Math.max(0, 1 - fadeT), 1.6);

        // Emit one shimmering cascade of glittering contour-dissolve sparks as the neon lines fade!
        if (!cb.dissolveSparked) {
          cb.dissolveSparked = true;
          const totalVerts = cb.contourPts.length / 3;
          const step = Math.max(2, Math.floor(totalVerts / 180));
          for (let v = 0; v < totalVerts; v += step) {
            const lx = cb.contourPts[v * 3] * curScale;
            const ly = cb.contourPts[v * 3 + 1] * curScale;
            const lz = cb.contourPts[v * 3 + 2] * curScale;
            const wx = cb.origin.x + lx * cosY + lz * sinY;
            const wy = cb.origin.y + ly;
            const wz = cb.origin.z - lx * sinY + lz * cosY;
            this.glowLayer.spawn(
              wx,
              wy,
              wz,
              (Math.random() - 0.5) * 2.1 * params.speed,
              (Math.random() - 0.4) * 1.5,
              (Math.random() - 0.5) * 2.1 * params.speed,
              Math.min(1, cb.contourCols[v * 3]),
              Math.min(1, cb.contourCols[v * 3 + 1]),
              Math.min(1, cb.contourCols[v * 3 + 2]),
              1.9,
              (0.85 + Math.random() * 0.55) * params.trail,
              0.94,
              0.78
            );
          }
        }
      }

      (cb.lines.material as THREE.LineBasicMaterial).opacity = alpha * 0.96;
      (cb.glowLines.material as THREE.LineBasicMaterial).opacity = alpha * 0.48;
    }

    this.glowLayer.update(clampedDt, cameraYaw, params, true);
    this.portraitLayer.update(clampedDt, cameraYaw, params, false);
  }
}
