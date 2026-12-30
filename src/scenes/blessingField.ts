import * as THREE from 'three';
import { ShapeCloud } from '../types';
import { MOSAIC_TILE_COUNT, UNIQUE_DEFAULT_BLESSINGS } from './blessingCorpus';

// 4 Retina-Sharp Atlases (Desktop: 4096x1536 = 512x128/cell; Mobile: 2048x768 = 256x64/cell for 4x lower VRAM & instant iOS/Android startup!)
const IS_MOBILE_ATLAS =
  typeof window !== 'undefined' &&
  (/Android|iPhone|iPad|iPod|Mobile|MicroMessenger|HarmonyOS/i.test(navigator.userAgent) ||
    window.innerWidth <= 768);
const ATLAS_COUNT = 4;
const ATLAS_COLS = 8;
const ATLAS_ROWS = 12;
const CELLS_PER_ATLAS = ATLAS_COLS * ATLAS_ROWS; // 96
const CELL_W = IS_MOBILE_ATLAS ? 256 : 512;
const CELL_H = IS_MOBILE_ATLAS ? 64 : 128;

const BLESSING_INSTANCED_VERT = /* glsl */ `
  attribute vec2 aCellUv;
  attribute float aAtlasIdx;
  attribute vec3 aCenter;
  attribute vec2 aScale;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aTileBack;

  varying vec2 vAtlasUv;
  varying float vAtlasIdx;
  varying vec2 vLocalUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTileBack;

  void main() {
    vLocalUv = uv;
    vAtlasIdx = aAtlasIdx;
    vec2 cellStep = vec2(1.0 / ${ATLAS_COLS}.0, 1.0 / ${ATLAS_ROWS}.0);
    // When gathered into 1:1 square mosaic tiles, crop cleanly to the crisp center characters
    vec2 croppedUv = vec2(
      mix(uv.x, 0.24 + uv.x * 0.52, vTileBack),
      uv.y
    );
    vec2 insetUv = mix(vec2(0.015), vec2(0.985), croppedUv);
    vAtlasUv = aCellUv + insetUv * cellStep;

    vColor = aColor;
    vAlpha = aAlpha;
    vTileBack = aTileBack;

    vec4 mvCenter = modelViewMatrix * vec4(aCenter, 1.0);
    mvCenter.xy += position.xy * aScale;
    gl_Position = projectionMatrix * mvCenter;
  }
`;

const BLESSING_INSTANCED_FRAG = /* glsl */ `
  uniform sampler2D uAtlas0;
  uniform sampler2D uAtlas1;
  uniform sampler2D uAtlas2;
  uniform sampler2D uAtlas3;

  varying vec2 vAtlasUv;
  varying float vAtlasIdx;
  varying vec2 vLocalUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vTileBack;

  void main() {
    if (vAlpha <= 0.01) discard;

    vec4 tex;
    if (vAtlasIdx < 0.5) {
      tex = texture2D(uAtlas0, vAtlasUv);
    } else if (vAtlasIdx < 1.5) {
      tex = texture2D(uAtlas1, vAtlasUv);
    } else if (vAtlasIdx < 2.5) {
      tex = texture2D(uAtlas2, vAtlasUv);
    } else {
      tex = texture2D(uAtlas3, vAtlasUv);
    }

    // Tightly-packed 44x44 square mosaic tile backing (ONLY when gathered into Sheep!)
    vec2 q = abs(vLocalUv - 0.5) * 2.0;
    float edgeDist = length(max(q - vec2(0.84, 0.84), 0.0));
    float crispSquare = smoothstep(0.18, 0.02, edgeDist);
    float tileMask = crispSquare * vTileBack;

    float luma = dot(vColor, vec3(0.2126, 0.7152, 0.0722));
    bool isDark = luma < 0.065;

    vec3 backCol = vColor;
    vec3 gatheredLetterCol = isDark
      ? vec3(0.13, 0.18, 0.28)
      : (luma > 0.65 ? (vColor * 0.78) : mix(vColor, vec3(1.0), 0.30));

    vec3 finalCol = mix(
      tex.rgb * vColor,
      mix(backCol, gatheredLetterCol, tex.a * (isDark ? 0.45 : 0.56)),
      vTileBack
    );

    float finalAlpha = max(tex.a, tileMask * 0.99) * vAlpha;
    if (finalAlpha <= 0.015) discard;

    gl_FragColor = vec4(finalCol, clamp(finalAlpha, 0.0, 1.0));
  }
`;

interface BlessingNode {
  text: string;
  isPrimaryExpanded: boolean;
  isCustomWish: boolean; // VIP Imperial Gold custom blessing placed in foreground hero ring!
  expandedPos: THREE.Vector3;
  gatheredPos: THREE.Vector3;
  morphFromPos: THREE.Vector3;
  expandedColor: THREE.Color; // Linear
  gatheredColor: THREE.Color; // Linear
  morphFromColor: THREE.Color; // Linear
  expandedScaleMul: number;
  inSheepMask: boolean;
  morphFromMask: boolean;
  phase: number;
  floatSpeed: number;
  floatAmp: number;
  stagger: number;
  swirlDir: number;
  radialDir: THREE.Vector3;
  currentLocalPos: THREE.Vector3;
}

/**
 * Draw Retina-sharp 512x128 horizontal warm short-sentence blessing!
 * Font size 34-48px ensures razor-sharp readability even right in front of the camera!
 */
function drawSentenceCellHiRes(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx + 4, cy + 4, w - 8, h - 8);
  ctx.clip();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(4, 8, 22, 0.94)';
  ctx.fillStyle = '#ffffff';

  const midX = cx + w * 0.5;
  const midY = cy + h * 0.5;
  const s = w / 512;

  if (text.length <= 10) {
    const fs = Math.round((text.length <= 6 ? 52 : 42) * s);
    ctx.font = `700 ${fs}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.lineWidth = 7.5 * s;
    ctx.strokeText(text, midX, midY);
    ctx.fillText(text, midX, midY);
  } else {
    let split = Math.ceil(text.length / 2);
    const commaIdx = text.search(/[，、：！？]/);
    if (commaIdx >= 3 && commaIdx <= text.length - 4) {
      split = commaIdx + 1;
    }
    const l1 = text.slice(0, split).trim();
    const l2 = text.slice(split).trim();
    const maxLen = Math.max(l1.length, l2.length);
    const fs = Math.round((maxLen <= 8 ? 42 : maxLen <= 11 ? 36 : 30) * s);
    ctx.font = `700 ${fs}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.lineWidth = 6.4 * s;
    ctx.strokeText(l1, midX, midY - 24 * s);
    ctx.fillText(l1, midX, midY - 24 * s);
    ctx.strokeText(l2, midX, midY + 26 * s);
    ctx.fillText(l2, midX, midY + 26 * s);
  }
  ctx.restore();
}

function renderPureCalligraphyHero(canvas: HTMLCanvasElement, text: string, glowHex: string) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  const drawLine = (str: string, y: number, fontSize: number) => {
    ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", "STKaiti", serif`;
    // Soft restrained halo (avoids UnrealBloomPass whiteout glare while keeping elegant luminescence!)
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.shadowColor = glowHex;
    ctx.shadowBlur = 15;
    ctx.fillStyle = glowHex;
    ctx.fillText(str, w * 0.5, y);
    ctx.restore();

    ctx.shadowBlur = 4;
    ctx.shadowColor = 'rgba(4, 8, 22, 0.85)';
    ctx.lineWidth = 8.5;
    ctx.strokeStyle = 'rgba(5, 9, 26, 0.86)';
    ctx.strokeText(str, w * 0.5, y);

    const grad = ctx.createLinearGradient(0, y - fontSize * 0.5, 0, y + fontSize * 0.5);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.55, '#fef3c7');
    grad.addColorStop(1, '#fcd34d');
    ctx.fillStyle = grad;
    ctx.fillText(str, w * 0.5, y);
  };

  if (text.length <= 10) {
    const fs = text.length <= 6 ? 122 : 90;
    drawLine(text, h * 0.52, fs);
  } else {
    let split = Math.ceil(text.length / 2);
    const commaIdx = text.search(/[，、：！？]/);
    if (commaIdx >= 3 && commaIdx <= text.length - 4) split = commaIdx + 1;
    const l1 = text.slice(0, split).trim();
    const l2 = text.slice(split).trim();
    const maxL = Math.max(l1.length, l2.length);
    const fs = maxL <= 8 ? 82 : maxL <= 11 ? 66 : 56;
    drawLine(l1, h * 0.36, fs);
    drawLine(l2, h * 0.68, fs);
  }

  ctx.restore();
}

/**
 * Quad-Atlas Retina-Crisp 369-Sentence Organic Star-Sea +
 * High-Impact Vortex-Implosion / Supernova-Blast 1,296-Tile Sheep Calligram +
 * Snappy Crisp Curved-Arc OK-Gesture "霸屏" Spring!
 */
export class BlessingFieldSystem {
  public readonly group = new THREE.Group();
  private readonly instancedMesh: THREE.InstancedMesh;
  private readonly atlasCanvases: HTMLCanvasElement[] = [];
  private readonly atlasTextures: THREE.CanvasTexture[] = [];

  private readonly cellUvAttr: THREE.InstancedBufferAttribute;
  private readonly atlasIdxAttr: THREE.InstancedBufferAttribute;
  private readonly centerAttr: THREE.InstancedBufferAttribute;
  private readonly scaleAttr: THREE.InstancedBufferAttribute;
  private readonly colorAttr: THREE.InstancedBufferAttribute;
  private readonly alphaAttr: THREE.InstancedBufferAttribute;
  private readonly tileBackAttr: THREE.InstancedBufferAttribute;

  private readonly nodes: BlessingNode[] = [];
  private allBlessings: string[] = [];
  private pickQueue: string[] = [];
  private currentGatheredTileSize = 0.48;

  // High-Impact Gather/Expand Kinetic State + Silky Sheep-to-Sheep One-Take Morphing!
  private kineticGather = 0; // 0 = expanded, 1 = gathered
  private kineticVel = 0;
  private isExpandingBlast = false;
  private lastTargetGathered = false;
  private settledGatheredFrames = 0;
  private shapeMorphT = 1.0; // 0 -> 1 smooth 3D swirling transition when switching sheep while gathered!
  private hasSyncedSheepOnce = false;

  // Snappy Critically-Damped Curved-Arc Spring Focus State (3x faster, crisp & decisive!)
  private readonly focusCanvas: HTMLCanvasElement;
  private readonly focusTex: THREE.CanvasTexture;
  private readonly focusSprite: THREE.Sprite;
  private focusedIndex: number | null = null;
  private readonly recentFocusedIndices: number[] = []; // Rolling anti-repeat memory (last 18 picks!)
  private focusActive = false;
  private springT = 0;
  private springVel = 0;
  private arcSideSign = 1;
  private sparkCooldown = 0;
  private readonly focusCurrentWorldPos = new THREE.Vector3();
  private focusDisplayText = '';
  private focusGlowHex = '#fde047';
  private focusIsCustom = false;
  private readonly focusScreenNdc = new THREE.Vector3();
  private readonly invWorldMat = new THREE.Matrix4();
  private readonly localCamPos = new THREE.Vector3();
  private readonly tmpVecA = new THREE.Vector3();
  private readonly tmpVecB = new THREE.Vector3();
  private readonly tmpVecC = new THREE.Vector3();
  private readonly tmpMid = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3();
  private readonly tmpCol = new THREE.Color();

  constructor(initialBlessings: string[] = UNIQUE_DEFAULT_BLESSINGS) {
    for (let a = 0; a < ATLAS_COUNT; a++) {
      const cv = document.createElement('canvas');
      cv.width = ATLAS_COLS * CELL_W; // 4096
      cv.height = ATLAS_ROWS * CELL_H; // 1536
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = IS_MOBILE_ATLAS ? 2 : 8;
      this.atlasCanvases.push(cv);
      this.atlasTextures.push(tex);
    }

    const count = MOSAIC_TILE_COUNT; // 1296
    const baseGeo = new THREE.PlaneGeometry(1, 1);

    this.cellUvAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2);
    this.atlasIdxAttr = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    this.centerAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.scaleAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2);
    this.colorAttr = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.alphaAttr = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    this.tileBackAttr = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);

    this.centerAttr.setUsage(THREE.DynamicDrawUsage);
    this.scaleAttr.setUsage(THREE.DynamicDrawUsage);
    this.colorAttr.setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.tileBackAttr.setUsage(THREE.DynamicDrawUsage);

    baseGeo.setAttribute('aCellUv', this.cellUvAttr);
    baseGeo.setAttribute('aAtlasIdx', this.atlasIdxAttr);
    baseGeo.setAttribute('aCenter', this.centerAttr);
    baseGeo.setAttribute('aScale', this.scaleAttr);
    baseGeo.setAttribute('aColor', this.colorAttr);
    baseGeo.setAttribute('aAlpha', this.alphaAttr);
    baseGeo.setAttribute('aTileBack', this.tileBackAttr);

    const mat = new THREE.ShaderMaterial({
      vertexShader: BLESSING_INSTANCED_VERT,
      fragmentShader: BLESSING_INSTANCED_FRAG,
      uniforms: {
        uAtlas0: { value: this.atlasTextures[0] },
        uAtlas1: { value: this.atlasTextures[1] },
        uAtlas2: { value: this.atlasTextures[2] },
        uAtlas3: { value: this.atlasTextures[3] },
      },
      transparent: true,
      depthWrite: false,
    });

    this.instancedMesh = new THREE.InstancedMesh(baseGeo, mat, count);
    this.instancedMesh.frustumCulled = false;
    const identity = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      this.instancedMesh.setMatrixAt(i, identity);
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.instancedMesh);

    this.focusCanvas = document.createElement('canvas');
    this.focusCanvas.width = IS_MOBILE_ATLAS ? 512 : 1024;
    this.focusCanvas.height = IS_MOBILE_ATLAS ? 160 : 320;
    this.focusTex = new THREE.CanvasTexture(this.focusCanvas);
    this.focusTex.colorSpace = THREE.SRGBColorSpace;
    this.focusSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.focusTex,
        color: new THREE.Color(0.84, 0.84, 0.84),
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.focusSprite.renderOrder = 999;
    this.focusSprite.visible = false;

    this.rebuildBlessings(initialBlessings);
  }

  public getFocusSprite(): THREE.Sprite {
    return this.focusSprite;
  }

  public isFocusing(): boolean {
    return this.focusActive;
  }

  /** Pre-upload all 4x 4096x1536 Retina blessing atlases & hero focus texture to GPU during INTRO (0ms transition hitch!) */
  public warmUpTextures(renderer: THREE.WebGLRenderer) {
    for (const tex of this.atlasTextures) {
      renderer.initTexture(tex);
    }
    renderer.initTexture(this.focusTex);
  }

  public rebuildBlessings(inputBlessings: string[], customCount = 0) {
    const maxCells = ATLAS_COUNT * CELLS_PER_ATLAS; // 384
    const customUnique: string[] = [];
    const seen = new Set<string>();

    // Preserve user-added VIP custom wishes at the exact front (decorated with ✦ star crests!)
    for (let i = 0; i < Math.min(customCount, inputBlessings.length); i++) {
      const clean = inputBlessings[i].trim();
      if (clean && !seen.has(clean) && customUnique.length < 36) {
        seen.add(clean);
        customUnique.push(clean);
      }
    }

    const normalList: string[] = [];
    for (let i = customCount; i < inputBlessings.length; i++) {
      const clean = inputBlessings[i].trim();
      if (clean && !seen.has(clean) && customUnique.length + normalList.length < maxCells) {
        seen.add(clean);
        normalList.push(clean);
      }
    }
    for (const d of UNIQUE_DEFAULT_BLESSINGS) {
      if (customUnique.length + normalList.length >= maxCells) break;
      if (!seen.has(d)) {
        seen.add(d);
        normalList.push(d);
      }
    }

    // Fisher-Yates shuffle ONLY normal blessings so the sky stays organically unordered!
    for (let i = normalList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = normalList[i];
      normalList[i] = normalList[j];
      normalList[j] = tmp;
    }

    const actualCustomCount = customUnique.length;
    this.allBlessings = [...customUnique, ...normalList];
    this.pickQueue = [...this.allBlessings];

    for (let a = 0; a < ATLAS_COUNT; a++) {
      const ctx = this.atlasCanvases[a].getContext('2d')!;
      ctx.clearRect(0, 0, this.atlasCanvases[a].width, this.atlasCanvases[a].height);
    }

    const uniqueN = this.allBlessings.length;
    for (let c = 0; c < uniqueN; c++) {
      const aIdx = Math.floor(c / CELLS_PER_ATLAS);
      const localC = c % CELLS_PER_ATLAS;
      const col = localC % ATLAS_COLS;
      const row = Math.floor(localC / ATLAS_COLS);
      const ctx = this.atlasCanvases[aIdx].getContext('2d')!;
      const label = c < actualCustomCount ? `✦ ${this.allBlessings[c]} ✦` : this.allBlessings[c];
      drawSentenceCellHiRes(ctx, label, col * CELL_W, row * CELL_H, CELL_W, CELL_H);
    }
    for (const tex of this.atlasTextures) tex.needsUpdate = true;

    const paletteHex = ['#fef3c7', '#bae6fd', '#fbcfe8', '#a7f3d0', '#ddd6fe', '#fed7aa', '#fffbeb'];
    const placed: THREE.Vector3[] = [];

    const sampleOrganicPos = (avoidOverlap: boolean, isVipCustom: boolean, vipIdx: number): THREE.Vector3 => {
      if (isVipCustom) {
        // Place VIP custom wishes right in the prominent foreground golden ring facing the viewer!
        const spreadAng = (vipIdx - (actualCustomCount - 1) * 0.5) * 0.42 + (Math.random() - 0.5) * 0.14;
        const r = 15.2 + (vipIdx % 3) * 2.2;
        const y = ((vipIdx % 3) - 1) * 3.1 + (Math.random() - 0.5) * 1.4;
        return new THREE.Vector3(Math.sin(spreadAng) * r, y, Math.cos(spreadAng) * r);
      }

      let best = new THREE.Vector3();
      let bestMinD = -1;
      const tries = avoidOverlap ? 14 : 1;
      for (let t = 0; t < tries; t++) {
        const theta = Math.random() * Math.PI * 2;
        const cosPhi = Math.random() * 2 - 1;
        const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
        const r = 14.5 + Math.pow(Math.random(), 0.75) * 31.5;
        const cand = new THREE.Vector3(
          sinPhi * Math.cos(theta) * r + (Math.random() - 0.5) * 2.5,
          cosPhi * (r * 0.68) + (Math.random() - 0.5) * 2.2,
          sinPhi * Math.sin(theta) * r + (Math.random() - 0.5) * 2.5
        );
        if (!avoidOverlap || placed.length === 0) return cand;
        let minD = Infinity;
        for (let k = Math.max(0, placed.length - 80); k < placed.length; k++) {
          const dSq = cand.distanceToSquared(placed[k]);
          if (dSq < minD) minD = dSq;
        }
        if (minD > 22.0) return cand;
        if (minD > bestMinD) {
          bestMinD = minD;
          best = cand;
        }
      }
      return best;
    };

    this.nodes.length = 0;
    for (let i = 0; i < MOSAIC_TILE_COUNT; i++) {
      const globalCell = i < uniqueN ? i : Math.floor(Math.random() * uniqueN);
      const aIdx = Math.floor(globalCell / CELLS_PER_ATLAS);
      const localC = globalCell % CELLS_PER_ATLAS;
      const col = localC % ATLAS_COLS;
      const row = Math.floor(localC / ATLAS_COLS);
      this.atlasIdxAttr.setX(i, aIdx);
      this.cellUvAttr.setXY(i, col / ATLAS_COLS, 1.0 - (row + 1) / ATLAS_ROWS);

      const isPrimaryExpanded = i < uniqueN;
      const isCustomWish = isPrimaryExpanded && i < actualCustomCount;
      const expandedPos = sampleOrganicPos(isPrimaryExpanded, isCustomWish, i);
      if (isPrimaryExpanded) placed.push(expandedPos);

      // VIP custom wishes shine in radiant Imperial Gold (#fde047); normal wishes get randomized pastel hues!
      const expCol = isCustomWish
        ? new THREE.Color('#fde047')
        : new THREE.Color(paletteHex[Math.floor(Math.random() * paletteHex.length)]);
      const radDir = expandedPos.clone().normalize();

      this.nodes.push({
        text: this.allBlessings[globalCell],
        isPrimaryExpanded,
        isCustomWish,
        expandedPos,
        gatheredPos: expandedPos.clone(),
        morphFromPos: expandedPos.clone(),
        expandedColor: expCol,
        gatheredColor: expCol.clone(),
        morphFromColor: expCol.clone(),
        expandedScaleMul: isCustomWish ? 1.32 : 0.85 + Math.random() * 0.36,
        inSheepMask: true,
        morphFromMask: true,
        phase: Math.random() * Math.PI * 2,
        floatSpeed: 0.55 + Math.random() * 0.72,
        floatAmp: 0.18 + Math.random() * 0.34,
        stagger: Math.random() * 0.24,
        swirlDir: Math.random() < 0.5 ? 1 : -1,
        radialDir: radDir,
        currentLocalPos: expandedPos.clone(),
      });
    }
    this.atlasIdxAttr.needsUpdate = true;
    this.cellUvAttr.needsUpdate = true;
  }

  public drawNextUniqueBlessing(): string {
    if (this.pickQueue.length === 0) {
      this.pickQueue = [...this.allBlessings];
    }
    const idx = Math.floor(Math.random() * this.pickQueue.length);
    const [picked] = this.pickQueue.splice(idx, 1);
    return picked;
  }

  public syncToSheep(cloud: ShapeCloud, sheepScale = 9.5) {
    const grid = cloud.mosaicGrid;
    if (!grid || grid.length === 0 || this.nodes.length === 0) return;

    const step = cloud.mosaicCellStep ?? 2.0 / 44;
    this.currentGatheredTileSize = step * sheepScale * 1.14;

    const nTotal = this.nodes.length;

    // CRITICAL FIX: NEVER truncate dark facial features (eyes, pupils, brows, nose, smile)!
    // Partition first so 100% of isDark & isOuter cells are ALWAYS preserved, then fill remaining
    // budget uniformly from body cells, and finally sort ascending (body=0 -> outer=1 -> dark=2)
    // so eyes & facial features ALWAYS render crisply on top!
    const darkCells = grid.filter((c) => c.isDark);
    const outerCells = grid.filter((c) => !c.isDark && c.isOuter);
    const bodyCells = grid.filter((c) => !c.isDark && !c.isOuter);

    const chosen: typeof grid = [];
    for (const c of darkCells) {
      if (chosen.length < nTotal) chosen.push(c);
    }
    for (const c of outerCells) {
      if (chosen.length < nTotal) chosen.push(c);
    }
    const bodyBudget = Math.max(0, nTotal - chosen.length);
    if (bodyCells.length <= bodyBudget) {
      chosen.push(...bodyCells);
    } else if (bodyBudget > 0) {
      const stride = bodyCells.length / bodyBudget;
      for (let k = 0; k < bodyBudget; k++) {
        chosen.push(bodyCells[Math.min(bodyCells.length - 1, Math.floor(k * stride))]);
      }
    }

    // Draw order: body first (0), outer silhouette (1), eyes/pupils/brows LAST on top (2)!
    const sorted = chosen.sort((a, b) => {
      const pa = a.isDark ? 2 : a.isOuter ? 1 : 0;
      const pb = b.isDark ? 2 : b.isOuter ? 1 : 0;
      return pa - pb;
    });

    // If ALREADY gathered (e.g. clicking bottom sheep switcher or keys 1-7!), snapshot current live positions/colors
    // and trigger a silky one-take 3D swirling morph (ZERO hard cut)!
    const shouldAnimateMorph = this.hasSyncedSheepOnce && this.kineticGather > 0.25;
    if (shouldAnimateMorph) {
      this.shapeMorphT = 0.0;
    } else {
      this.shapeMorphT = 1.0;
    }
    this.hasSyncedSheepOnce = true;

    const activeCount = Math.min(nTotal, sorted.length);
    const surplusCount = Math.max(1, nTotal - activeCount);

    for (let i = 0; i < nTotal; i++) {
      const node = this.nodes[i];
      if (shouldAnimateMorph) {
        node.morphFromPos.copy(node.currentLocalPos);
        node.morphFromColor.copy(node.gatheredColor);
        node.morphFromMask = node.inSheepMask;
      }

      if (i < activeCount) {
        const px = sorted[i];
        node.inSheepMask = true;
        const zOff = px.isDark ? 0.16 : px.isOuter ? 0.08 : 0.0;
        node.gatheredPos.set(px.x * sheepScale, px.y * sheepScale, zOff);
        node.gatheredColor.setRGB(px.r, px.g, px.b, THREE.SRGBColorSpace);
        node.stagger = Math.min(0.24, Math.hypot(px.x, px.y) * 0.18 + Math.random() * 0.05);
      } else {
        node.inSheepMask = false;
        const k = i - activeCount;
        const ang = (k / surplusCount) * Math.PI * 2 + Math.random() * 0.12;
        const ringR = sheepScale * (1.30 + (k % 3) * 0.15);
        node.gatheredPos.set(Math.cos(ang) * ringR, Math.sin(ang) * ringR, -1.8);
        node.gatheredColor.copy(node.expandedColor);
        node.stagger = 0.22;
      }

      if (!shouldAnimateMorph) {
        node.morphFromPos.copy(node.gatheredPos);
        node.morphFromColor.copy(node.gatheredColor);
        node.morphFromMask = node.inSheepMask;
      }
    }
  }

  private launchFocusOnIndex(bestIdx: number, camera: THREE.Camera): { text: string; worldPos: THREE.Vector3 } {
    this.focusedIndex = bestIdx;
    this.focusActive = true;
    this.springT = 0.0;
    this.springVel = 0.65;
    const node = this.nodes[bestIdx];
    this.group.updateMatrixWorld(true);
    this.tmpVecA.copy(node.currentLocalPos).applyMatrix4(this.group.matrixWorld);
    this.tmpVecB.copy(this.tmpVecA).project(camera);
    this.arcSideSign = this.tmpVecB.x >= 0 ? 1 : -1;
    this.focusCurrentWorldPos.copy(this.tmpVecA);

    const glowHex = node.isCustomWish ? '#fde047' : `#${node.expandedColor.getHexString()}`;
    const displayTitle = node.isCustomWish ? `✦ ${node.text} ✦` : node.text;
    // Format gracefully into 1 or 2 balanced lines for Retina DOM display above Gaussian blur!
    if (displayTitle.length > 10) {
      let split = Math.ceil(displayTitle.length / 2);
      const commaIdx = displayTitle.search(/[，、：！？]/);
      if (commaIdx >= 3 && commaIdx <= displayTitle.length - 4) split = commaIdx + 1;
      this.focusDisplayText = `${displayTitle.slice(0, split).trim()}\n${displayTitle.slice(split).trim()}`;
    } else {
      this.focusDisplayText = displayTitle;
    }
    this.focusGlowHex = glowHex;
    this.focusIsCustom = node.isCustomWish;
    // DOM Retina overlay above GPU Gaussian blur renders the focused blessing crisply (skip 1024x320 CanvasTexture upload!)
    this.focusSprite.visible = false;
    return { text: node.text, worldPos: this.tmpVecA.clone() };
  }

  /** Live projected 3D curved-arc screen coordinates for the Gaussian-blurred Retina DOM focus card */
  public getFocusOverlayState(camera: THREE.Camera): {
    visible: boolean;
    t: number;
    screenX: number;
    screenY: number;
    text: string;
    glowHex: string;
    isCustom: boolean;
  } {
    if (this.focusedIndex === null || this.springT <= 0.006 || !this.group.visible) {
      return { visible: false, t: 0, screenX: 0.5, screenY: 0.5, text: '', glowHex: '#fde047', isCustom: false };
    }
    this.focusScreenNdc.copy(this.focusCurrentWorldPos).project(camera);
    const screenX = (this.focusScreenNdc.x * 0.5 + 0.5) * window.innerWidth;
    const screenY = (-this.focusScreenNdc.y * 0.5 + 0.5) * window.innerHeight;
    return {
      visible: true,
      t: this.springT,
      screenX,
      screenY,
      text: this.focusDisplayText,
      glowHex: this.focusGlowHex,
      isCustom: this.focusIsCustom,
    };
  }

  /**
   * EXACT PIXEL-ACCURATE MOUSE CLICK PICKER:
   * Computes every visible sentence's true projected 2D screen bounding box from the camera FOV/aspect,
   * and selects the EXACT front-most sentence directly under the mouse cursor (ZERO randomness!).
   */
  public focusExactAtScreen(
    camera: THREE.Camera,
    normX: number,
    normY: number
  ): { text: string; worldPos: THREE.Vector3 } | null {
    if (this.nodes.length === 0) return null;
    this.group.updateMatrixWorld(true);
    const targetNdcX = normX * 2 - 1;
    const targetNdcY = -(normY * 2 - 1);

    const persp = camera as THREE.PerspectiveCamera;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad((persp.fov || 54) * 0.5));
    const aspect = persp.aspect || window.innerWidth / Math.max(1, window.innerHeight);

    let bestHitIdx = -1;
    let bestHitDepth = Infinity;
    let fallbackIdx = -1;
    let fallbackDist = 0.22; // Only snap to nearby sentence if within 0.22 NDC

    const limit = Math.min(this.allBlessings.length, this.nodes.length);
    for (let i = 0; i < limit; i++) {
      const node = this.nodes[i];
      if (!node.isPrimaryExpanded) continue;
      this.tmpVecA.copy(node.currentLocalPos).applyMatrix4(this.group.matrixWorld);
      this.tmpVecB.copy(this.tmpVecA).project(camera);

      if (this.tmpVecB.z < -0.98 || this.tmpVecB.z > 0.995) continue;

      const distCam = this.tmpVecA.distanceTo(camera.position);
      if (distCam < 5.0 || distCam > 62.0) continue;

      // Exact screen-space NDC half-extents of this specific floating sentence billboard!
      const worldW = 4.65 * node.expandedScaleMul;
      const worldH = 1.16 * node.expandedScaleMul;
      const halfNdcH = (worldH * 0.5) / (distCam * tanHalfFov);
      const halfNdcW = (worldW * 0.5) / (distCam * tanHalfFov * aspect);

      const dx = Math.abs(this.tmpVecB.x - targetNdcX);
      const dy = Math.abs(this.tmpVecB.y - targetNdcY);

      if (dx <= halfNdcW * 1.12 && dy <= halfNdcH * 1.35) {
        // Exact bounding-box hit: ALWAYS prefer the front-most sentence the user actually sees!
        if (distCam < bestHitDepth) {
          bestHitDepth = distCam;
          bestHitIdx = i;
        }
      } else {
        const sDist = Math.hypot(dx, dy);
        if (sDist < fallbackDist) {
          fallbackDist = sDist;
          fallbackIdx = i;
        }
      }
    }

    const picked = bestHitIdx >= 0 ? bestHitIdx : fallbackIdx;
    if (picked < 0) return null;
    return this.launchFocusOnIndex(picked, camera);
  }

  /**
   * Anti-Repeat Fresh OK-Gesture (👌) Picker:
   * Excludes the last 18 shown blessings so holding OK in the same hand position ALWAYS reveals fresh wishes!
   */
  public focusNearestToScreen(
    camera: THREE.Camera,
    normX: number,
    normY: number
  ): { text: string; worldPos: THREE.Vector3 } | null {
    if (this.nodes.length === 0) return null;
    this.group.updateMatrixWorld(true);
    const targetNdcX = normX * 2 - 1;
    const targetNdcY = -(normY * 2 - 1);

    const freshCandidates: Array<{ idx: number; score: number }> = [];
    const fallbackCandidates: Array<{ idx: number; score: number }> = [];

    for (let i = 0; i < this.nodes.length; i++) {
      if (!this.nodes[i].isPrimaryExpanded) continue;
      this.tmpVecA.copy(this.nodes[i].currentLocalPos).applyMatrix4(this.group.matrixWorld);
      this.tmpVecB.copy(this.tmpVecA).project(camera);

      if (this.tmpVecB.z < -0.95 || this.tmpVecB.z > 0.995) continue;
      if (Math.abs(this.tmpVecB.x) > 0.98 || Math.abs(this.tmpVecB.y) > 0.96) continue;

      const distCam = this.tmpVecA.distanceTo(camera.position);
      if (distCam < 4.0 || distCam > 78.0) continue;

      const screenDist = Math.hypot(this.tmpVecB.x - targetNdcX, this.tmpVecB.y - targetNdcY);
      const score = screenDist + distCam * 0.007;

      if (this.recentFocusedIndices.includes(i)) {
        fallbackCandidates.push({ idx: i, score });
      } else {
        freshCandidates.push({ idx: i, score });
      }
    }

    const pool = freshCandidates.length > 0 ? freshCandidates : fallbackCandidates;
    let bestIdx: number;
    if (pool.length > 0) {
      pool.sort((a, b) => a.score - b.score);
      const topK = Math.min(4, pool.length);
      bestIdx = pool[Math.floor(Math.random() * topK)].idx;
    } else {
      bestIdx = Math.floor(Math.random() * Math.max(1, this.allBlessings.length));
    }

    this.recentFocusedIndices.push(bestIdx);
    if (this.recentFocusedIndices.length > 18) this.recentFocusedIndices.shift();

    return this.launchFocusOnIndex(bestIdx, camera);
  }

  /**
   * Ceremonially flies the user's newly added VIP custom blessing straight to the screen!
   */
  public focusFirstCustomWish(camera: THREE.Camera): { text: string; worldPos: THREE.Vector3 } | null {
    const idx = this.nodes.findIndex((n) => n.isPrimaryExpanded && n.isCustomWish);
    if (idx < 0) return null;
    return this.launchFocusOnIndex(idx, camera);
  }

  public clearFocus() {
    this.focusActive = false;
  }

  public update(
    dt: number,
    elapsed: number,
    starfieldBlend: number,
    targetGatheredBool: boolean,
    camera?: THREE.Camera,
    onGlideSpark?: (worldPos: THREE.Vector3) => void
  ) {
    const visible = starfieldBlend > 0.015;
    this.group.visible = visible;
    if (!visible) {
      this.focusSprite.visible = false;
      this.focusActive = false;
      this.springT = 0;
      this.springVel = 0;
      return;
    }

    // Detect transition direction for distinct high-impact Vortex Implosion vs Supernova Explosion!
    if (targetGatheredBool !== this.lastTargetGathered) {
      this.isExpandingBlast = !targetGatheredBool;
      // Add subtle kinetic impulse kick at transition start!
      this.kineticVel += targetGatheredBool ? 0.55 : -1.15;
      this.lastTargetGathered = targetGatheredBool;
    }

    // High-energy spring for dramatic Gather Implosion & Explosive Expand!
    const gTarget = targetGatheredBool ? 1.0 : 0.0;
    const gStiff = targetGatheredBool ? 24.0 : 34.0;
    const gDamp = 2.0 * Math.sqrt(gStiff) * (targetGatheredBool ? 0.88 : 0.94);
    const gAcc = (gTarget - this.kineticGather) * gStiff - this.kineticVel * gDamp;
    this.kineticVel += gAcc * dt;
    this.kineticGather = THREE.MathUtils.clamp(this.kineticGather + this.kineticVel * dt, 0, 1);

    if (this.kineticGather > 0.16 && this.focusActive) {
      this.focusActive = false;
    }

    // 3x SNAPPY Critically-Damped Spring for crisp, decisive OK pull-in (~0.32s) & return (~0.24s)!
    const targetT = this.focusActive ? 1.0 : 0.0;
    const stiffness = this.focusActive ? 82.0 : 112.0;
    const damping = 2.0 * Math.sqrt(stiffness) * 0.96;
    const accel = (targetT - this.springT) * stiffness - this.springVel * damping;
    this.springVel += accel * dt;
    this.springT = THREE.MathUtils.clamp(this.springT + this.springVel * dt, 0, 1);

    if (!this.focusActive && this.springT < 0.01 && Math.abs(this.springVel) < 0.04) {
      this.springT = 0;
      this.springVel = 0;
      this.focusedIndex = null;
      this.focusSprite.visible = false;
    }

    const bgDim = THREE.MathUtils.lerp(1.0, 0.22, this.springT);
    const camPos = camera ? camera.position : null;

    // Advance smooth Sheep-to-Sheep 3D morph clock (0 -> 1 over ~0.88s with graceful swirl!)
    if (this.shapeMorphT < 1.0) {
      this.shapeMorphT = Math.min(1.0, this.shapeMorphT + dt * 1.22);
    }
    const isMorphingSheep = this.shapeMorphT < 0.999;

    // ZERO-COST SETTLED SHEEP EARLY-OUT: once all 1,680 tiles have finished gathering into a sheep
    // (no morphing, no OK focus, full starfield opacity), skip all 1,680 iterations & 5 GPU buffer uploads!
    const isSettledGathered =
      targetGatheredBool &&
      this.kineticGather > 0.999 &&
      Math.abs(this.kineticVel) < 0.005 &&
      !isMorphingSheep &&
      !this.focusActive &&
      this.springT < 0.004 &&
      starfieldBlend > 0.995;
    if (isSettledGathered) {
      if (this.settledGatheredFrames >= 2) {
        return;
      }
      this.settledGatheredFrames++;
    } else {
      this.settledGatheredFrames = 0;
    }

    const backStrength = THREE.MathUtils.smoothstep(this.kineticGather, 0.42, 0.94);
    const extraFade = THREE.MathUtils.smoothstep(this.kineticGather, 0.06, 0.48);

    // PERFORMANCE: When fully expanded, draw & loop ONLY the unique sentences (~369 instead of 1,296 -> 3.5x faster!)
    const activeDrawCount = extraFade <= 0.005 ? this.allBlessings.length : this.nodes.length;
    this.instancedMesh.count = activeDrawCount;

    this.group.updateMatrixWorld(false);
    // Transform camera position ONCE into local space instead of 1,296 per-node matrix multiplies!
    let hasLocalCam = false;
    if (camPos && this.kineticGather < 0.85) {
      this.invWorldMat.copy(this.group.matrixWorld).invert();
      this.localCamPos.copy(camPos).applyMatrix4(this.invWorldMat);
      hasLocalCam = true;
    }

    for (let i = 0; i < activeDrawCount; i++) {
      const node = this.nodes[i];
      const localT = THREE.MathUtils.clamp(
        (this.kineticGather - node.stagger * 0.55) / (1.0 - node.stagger * 0.55),
        0,
        1
      );
      const easeT = localT * localT * (3.0 - 2.0 * localT);
      const midPulse = Math.sin(easeT * Math.PI);

      let gX = node.gatheredPos.x;
      let gY = node.gatheredPos.y;
      let gZ = node.gatheredPos.z;
      let maskMix = node.inSheepMask ? 1.0 : 0.0;

      if (isMorphingSheep) {
        const ml = THREE.MathUtils.clamp((this.shapeMorphT - node.stagger * 0.4) / (1.0 - node.stagger * 0.4), 0, 1);
        const me = ml * ml * (3.0 - 2.0 * ml);
        const mSwirl = Math.sin(me * Math.PI);
        gX = THREE.MathUtils.lerp(node.morphFromPos.x, node.gatheredPos.x, me);
        gY = THREE.MathUtils.lerp(node.morphFromPos.y, node.gatheredPos.y, me);
        gZ = THREE.MathUtils.lerp(node.morphFromPos.z, node.gatheredPos.z, me) + mSwirl * 2.6;
        const ang = mSwirl * 0.85 * node.swirlDir;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const rx = gX * ca - gY * sa;
        const ry = gX * sa + gY * ca;
        gX = rx * (1.0 + mSwirl * 0.16);
        gY = ry * (1.0 + mSwirl * 0.16);
        maskMix = THREE.MathUtils.lerp(node.morphFromMask ? 1.0 : 0.0, node.inSheepMask ? 1.0 : 0.0, me);
        this.tmpCol.copy(node.morphFromColor).lerp(node.gatheredColor, me);
      } else {
        this.tmpCol.copy(node.gatheredColor);
      }

      let px = THREE.MathUtils.lerp(node.expandedPos.x, gX, easeT);
      let py =
        THREE.MathUtils.lerp(node.expandedPos.y, gY, easeT) +
        Math.sin(elapsed * node.floatSpeed + node.phase) * node.floatAmp * (1.0 - easeT * 0.96);
      let pz = THREE.MathUtils.lerp(node.expandedPos.z, gZ, easeT);

      if (midPulse > 0.005) {
        if (this.isExpandingBlast) {
          const kick = midPulse * 6.8;
          px += node.radialDir.x * kick;
          py += node.radialDir.y * kick;
          pz += node.radialDir.z * kick;
        } else {
          const swirlAngle = midPulse * 1.45 * node.swirlDir;
          const ca = Math.cos(swirlAngle);
          const sa = Math.sin(swirlAngle);
          const sx = px * ca - py * sa;
          const sy = px * sa + py * ca;
          px = sx;
          py = sy;
          pz += midPulse * 3.2;
        }
      }

      node.currentLocalPos.set(px, py, pz);
      this.centerAttr.setXYZ(i, px, py, pz);

      const expW = 4.65 * node.expandedScaleMul;
      const expH = 1.16 * node.expandedScaleMul;
      const gathS = THREE.MathUtils.lerp(0.36, this.currentGatheredTileSize, maskMix);
      const popMul = 1.0 + midPulse * (this.isExpandingBlast ? 0.24 : 0.14);
      const curW = THREE.MathUtils.lerp(expW, gathS, easeT) * popMul;
      const curH = THREE.MathUtils.lerp(expH, gathS, easeT) * popMul;
      this.scaleAttr.setXY(i, curW, curH);

      const finalR = THREE.MathUtils.lerp(node.expandedColor.r, this.tmpCol.r, easeT);
      const finalG = THREE.MathUtils.lerp(node.expandedColor.g, this.tmpCol.g, easeT);
      const finalB = THREE.MathUtils.lerp(node.expandedColor.b, this.tmpCol.b, easeT);
      this.colorAttr.setXYZ(i, finalR, finalG, finalB);

      if (this.focusedIndex === i && this.springT > 0.005) {
        const handoffAlpha = Math.max(0, 1.0 - this.springT * 8.0);
        this.alphaAttr.setX(i, 0.96 * handoffAlpha * starfieldBlend);
      } else {
        const primaryVis = node.isPrimaryExpanded ? 1.0 : extraFade;
        if (primaryVis <= 0.005) {
          this.alphaAttr.setX(i, 0);
        } else {
          let depthFade = 1.0;
          if (hasLocalCam && easeT < 0.72) {
            const dx = px - this.localCamPos.x;
            const dy = py - this.localCamPos.y;
            const dz = pz - this.localCamPos.z;
            const dist = Math.hypot(dx, dy, dz);
            const nearFade = THREE.MathUtils.smoothstep(dist, 5.5, 10.5);
            const farFade = THREE.MathUtils.clamp(1.42 - (dist - 11) / 48, 0.28, 1.0);
            depthFade = THREE.MathUtils.lerp(nearFade * farFade, 1.0, easeT);
          }
          const surplusFade = THREE.MathUtils.lerp(1.0, THREE.MathUtils.lerp(0.14, 1.0, maskMix), easeT);
          this.alphaAttr.setX(i, 0.96 * primaryVis * depthFade * surplusFade * starfieldBlend * bgDim);
        }
      }
      this.tileBackAttr.setX(i, backStrength * maskMix);
    }

    this.centerAttr.needsUpdate = true;
    this.scaleAttr.needsUpdate = true;
    this.colorAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.tileBackAttr.needsUpdate = true;

    // ==================== SNAPPY CRISP CURVED-ARC "霸屏" GLIDE ====================
    if (this.focusedIndex !== null && this.springT > 0.004 && camera) {
      const originNode = this.nodes[this.focusedIndex];
      this.tmpVecA.copy(originNode.currentLocalPos).applyMatrix4(this.group.matrixWorld);

      camera.getWorldDirection(this.tmpVecB);
      this.tmpRight.crossVectors(this.tmpVecB, camera.up).normalize();
      this.tmpUp.crossVectors(this.tmpRight, this.tmpVecB).normalize();

      this.tmpVecC.copy(camera.position).addScaledVector(this.tmpVecB, 5.1);
      this.tmpVecC.addScaledVector(this.tmpUp, Math.sin(elapsed * 1.65) * 0.065 * this.springT);

      // Tighter, more decisive graceful arc
      this.tmpMid.addVectors(this.tmpVecA, this.tmpVecC).multiplyScalar(0.5);
      this.tmpMid.addScaledVector(this.tmpUp, 0.68);
      this.tmpMid.addScaledVector(this.tmpRight, this.arcSideSign * 0.82);

      const t = this.springT;
      const omt = 1 - t;
      this.focusCurrentWorldPos.set(
        omt * omt * this.tmpVecA.x + 2 * omt * t * this.tmpMid.x + t * t * this.tmpVecC.x,
        omt * omt * this.tmpVecA.y + 2 * omt * t * this.tmpMid.y + t * t * this.tmpVecC.y,
        omt * omt * this.tmpVecA.z + 2 * omt * t * this.tmpMid.z + t * t * this.tmpVecC.z
      );
      this.focusSprite.position.copy(this.focusCurrentWorldPos);
      // Rendered crisply via Retina DOM layer above GPU Gaussian blur backdrop (zero WebGL bloom whiteout!)
      this.focusSprite.visible = false;

      if (onGlideSpark && Math.abs(this.springVel) > 0.55) {
        this.sparkCooldown -= dt;
        if (this.sparkCooldown <= 0) {
          this.sparkCooldown = 0.025;
          onGlideSpark(this.focusCurrentWorldPos);
        }
      }
    }
  }
}
