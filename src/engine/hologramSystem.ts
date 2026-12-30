import * as THREE from 'three';
import { ShapeCloud, SheepId } from '../types';
import { createPortraitParticleMaterial } from './shaders';

const HOLOGRAM_COUNT = 14000;

export type HologramMode = 'ambient' | 'sheep' | 'text' | 'explode';

/**
 * Interactive 3D Holographic Particle Sculpture in center stage.
 * - Fist gesture (✊) converges particles tightly into a rotating 3D relief sheep portrait!
 * - Open Palm (🖐) explodes the hologram outward into shimmering sparks!
 * - Countdown mode morphs seamlessly into giant 3D floating "5..1" and "2027" numerals!
 */
export class HologramSystem {
  public readonly group = new THREE.Group();
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly pointsMesh: THREE.Points;

  private readonly positions = new Float32Array(HOLOGRAM_COUNT * 3);
  private readonly colors = new Float32Array(HOLOGRAM_COUNT * 3);
  private readonly sizes = new Float32Array(HOLOGRAM_COUNT);
  private readonly alphas = new Float32Array(HOLOGRAM_COUNT);

  private readonly targetPos = new Float32Array(HOLOGRAM_COUNT * 3);
  private readonly targetCol = new Float32Array(HOLOGRAM_COUNT * 3);
  private readonly targetSize = new Float32Array(HOLOGRAM_COUNT);
  private readonly explodeVel = new Float32Array(HOLOGRAM_COUNT * 3);
  private readonly phases = new Float32Array(HOLOGRAM_COUNT);

  private mode: HologramMode = 'ambient';
  private explodeTimer = 0;
  private scale = 4.6;
  private visibleFactor = 1.0;

  constructor() {
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));

    // Ordered true-color luminous dot material (depthWrite=false -> ZERO speckled depth-hole static on eyes/face!)
    this.material = createPortraitParticleMaterial(1.18, false);
    const points = new THREE.Points(this.geometry, this.material);
    points.frustumCulled = false;
    points.renderOrder = 3;
    this.pointsMesh = points;
    this.group.add(points);

    // Initialize into a dreamy golden-blue starry halo
    for (let i = 0; i < HOLOGRAM_COUNT; i++) {
      this.phases[i] = Math.random() * Math.PI * 2;
      this.sizes[i] = 1.6;
      this.alphas[i] = 0.7;
    }
    this.setAmbientMode(true);
    this.group.position.set(0, 10.5, -2);
  }

  public setPixelRatio(ratio: number) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  public setAnchor(x: number, y: number, z: number, scale = 4.8) {
    this.group.position.set(x, y, z);
    this.scale = scale;
  }

  public setEnabled(enabled: boolean) {
    this.visibleFactor = enabled ? 1.0 : 0.0;
  }

  public getMode(): HologramMode {
    return this.mode;
  }

  public setAmbientMode(snap = false) {
    this.mode = 'ambient';
    this.material.depthWrite = false;
    this.material.depthTest = true;
    this.pointsMesh.renderOrder = 3;
    for (let i = 0; i < HOLOGRAM_COUNT; i++) {
      const i3 = i * 3;
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const radius = 5.5 + Math.random() * 7.5;
      const tx = Math.sin(phi) * Math.cos(theta) * radius;
      const ty = Math.cos(phi) * radius * 0.65;
      const tz = Math.sin(phi) * Math.sin(theta) * radius;

      this.targetPos[i3] = tx;
      this.targetPos[i3 + 1] = ty;
      this.targetPos[i3 + 2] = tz;

      if (snap) {
        this.positions[i3] = tx;
        this.positions[i3 + 1] = ty;
        this.positions[i3 + 2] = tz;
      }

      const warm = i % 3 === 0;
      this.targetCol[i3] = warm ? 1.0 : 0.55;
      this.targetCol[i3 + 1] = warm ? 0.86 : 0.78;
      this.targetCol[i3 + 2] = warm ? 0.45 : 1.0;
      this.targetSize[i] = 0.85 + Math.random() * 0.55;
    }
  }

  public morphToCloud(cloud: ShapeCloud, mode: 'sheep' | 'text', customScale?: number) {
    this.mode = mode;
    this.material.depthWrite = false;
    // Countdown numerals ('text') ALWAYS render cleanly above Wolf Castle spires & Village Gate on every phone/desktop angle!
    this.material.depthTest = mode !== 'text';
    this.pointsMesh.renderOrder = mode === 'text' ? 14 : 3;
    const s = customScale ?? this.scale;
    const pts = cloud.points;
    const len = pts.length;

    for (let i = 0; i < HOLOGRAM_COUNT; i++) {
      const i3 = i * 3;
      if (len > 0) {
        // Preserve strict Layer 0 -> Layer 1 -> Layer 2 render order across all 14,000 points!
        const srcIdx = Math.min(len - 1, Math.floor((i / HOLOGRAM_COUNT) * len));
        const pt = pts[srcIdx];
        this.targetPos[i3] = pt.x * s;
        this.targetPos[i3 + 1] = pt.y * s;
        this.targetPos[i3 + 2] = pt.z * s * 0.6;

        this.targetCol[i3] = pt.r;
        this.targetCol[i3 + 1] = pt.g;
        this.targetCol[i3 + 2] = pt.b;
        this.targetSize[i] = pt.size * 2.15;
      }
    }
  }

  public morphToSheep(sheepId: SheepId, clouds: Record<SheepId, ShapeCloud>, customScale?: number) {
    this.morphToCloud(clouds[sheepId], 'sheep', customScale);
  }

  public explodeOutward() {
    this.mode = 'explode';
    this.material.depthWrite = false;
    this.explodeTimer = 1.05;
    for (let i = 0; i < HOLOGRAM_COUNT; i++) {
      const i3 = i * 3;
      const px = this.positions[i3];
      const py = this.positions[i3 + 1];
      const pz = this.positions[i3 + 2];
      const dist = Math.hypot(px, py, pz) + 0.2;
      const burstSpeed = 9.0 + Math.random() * 14.0;
      this.explodeVel[i3] = (px / dist) * burstSpeed + (Math.random() - 0.5) * 4.5;
      this.explodeVel[i3 + 1] = (py / dist) * burstSpeed + (Math.random() - 0.5) * 4.5;
      this.explodeVel[i3 + 2] = (pz / dist) * burstSpeed + (Math.random() - 0.5) * 4.5;
    }
  }

  public setChargeOrbMode() {
    this.mode = 'text';
    this.material.depthWrite = false;
    this.material.depthTest = false;
    this.pointsMesh.renderOrder = 14;
    for (let i = 0; i < HOLOGRAM_COUNT; i++) {
      const i3 = i * 3;
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 0.65 + Math.random() * 1.45;
      this.targetPos[i3] = Math.sin(phi) * Math.cos(theta) * r;
      this.targetPos[i3 + 1] = Math.cos(phi) * r;
      this.targetPos[i3 + 2] = Math.sin(phi) * Math.sin(theta) * r;

      const gold = i % 3 !== 0;
      this.targetCol[i3] = gold ? 1.0 : 0.45;
      this.targetCol[i3 + 1] = gold ? 0.85 : 0.85;
      this.targetCol[i3 + 2] = gold ? 0.35 : 1.0;
      this.targetSize[i] = 2.1 + Math.random() * 0.8;
    }
  }

  public update(dt: number, elapsed: number, activeCount: number, cameraYaw = 0) {
    // ZERO-COST IDLE EARLY-OUT: skip scanning & uploading 14,000 particles (~450 KB/frame!) whenever hologram is hidden!
    const isVisible = this.visibleFactor > 0.01;
    this.group.visible = isVisible;
    if (!isVisible) return;

    const clampedDt = Math.min(dt, 0.05);
    const count = Math.min(HOLOGRAM_COUNT, activeCount);

    // Continuously face cameraYaw cleanly when displaying a sheep or numeral -> ZERO side distortion!
    if (this.mode === 'ambient') {
      this.group.rotation.y += clampedDt * 0.18;
    } else if (this.mode === 'sheep' || this.mode === 'text') {
      const desiredRotY = cameraYaw + Math.sin(elapsed * 0.9) * 0.07;
      // Shortest-angle lerp
      let diff = desiredRotY - this.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, clampedDt * 7.5);
    }

    if (this.mode === 'explode') {
      this.explodeTimer -= clampedDt;
      for (let i = 0; i < HOLOGRAM_COUNT; i++) {
        const i3 = i * 3;
        if (i >= count || this.visibleFactor <= 0.01) {
          this.alphas[i] = 0;
          continue;
        }
        this.explodeVel[i3] *= 0.95;
        this.explodeVel[i3 + 1] = this.explodeVel[i3 + 1] * 0.95 - 3.2 * clampedDt;
        this.explodeVel[i3 + 2] *= 0.95;

        this.positions[i3] += this.explodeVel[i3] * clampedDt;
        this.positions[i3 + 1] += this.explodeVel[i3 + 1] * clampedDt;
        this.positions[i3 + 2] += this.explodeVel[i3 + 2] * clampedDt;

        this.alphas[i] = Math.max(0, this.explodeTimer / 1.15) * this.visibleFactor;
      }

      if (this.explodeTimer <= 0) {
        this.setAmbientMode(false);
      }
    } else {
      const morphLerp = Math.min(1, clampedDt * (this.mode === 'ambient' ? 2.4 : 6.2));
      const colorLerp = Math.min(1, clampedDt * 5.5);

      for (let i = 0; i < HOLOGRAM_COUNT; i++) {
        const i3 = i * 3;
        if (i >= count || this.visibleFactor <= 0.01) {
          this.alphas[i] = 0;
          continue;
        }

        const ph = this.phases[i];
        const breathe = this.mode === 'ambient' ? Math.sin(elapsed * 1.4 + ph) * 0.35 : Math.sin(elapsed * 2.5 + ph) * 0.055;

        this.positions[i3] += (this.targetPos[i3] - this.positions[i3]) * morphLerp;
        this.positions[i3 + 1] += (this.targetPos[i3 + 1] + breathe - this.positions[i3 + 1]) * morphLerp;
        this.positions[i3 + 2] += (this.targetPos[i3 + 2] - this.positions[i3 + 2]) * morphLerp;

        this.colors[i3] += (this.targetCol[i3] - this.colors[i3]) * colorLerp;
        this.colors[i3 + 1] += (this.targetCol[i3 + 1] - this.colors[i3 + 1]) * colorLerp;
        this.colors[i3 + 2] += (this.targetCol[i3 + 2] - this.colors[i3 + 2]) * colorLerp;

        const targetAlpha = this.mode === 'ambient' ? 0.14 : 0.98;
        const sparkle = this.mode === 'ambient' ? 0.8 + 0.2 * Math.sin(elapsed * 4 + ph) : 1.0;
        this.alphas[i] += (targetAlpha * sparkle * this.visibleFactor - this.alphas[i]) * Math.min(1, clampedDt * 6);
        this.sizes[i] += (this.targetSize[i] - this.sizes[i]) * morphLerp;
      }
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }
}
