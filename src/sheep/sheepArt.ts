import { ContourSegment, MosaicPixel, Point3DColor, ShapeCloud, SheepId, SheepProfile } from '../types';
import { loadAcceleratedImage } from '../utils/cdnMirrors';
import { diagLog, diagWarn } from '../utils/diagLogger';

export const SHEEP_PROFILES: Record<SheepId, SheepProfile> = {
  xiyangyang: {
    id: 'xiyangyang',
    name: '喜羊羊',
    title: '喜羊羊 · 星蓝铃铛烟花',
    tagline: '聪明伶俐 · 2027 喜气羊羊',
    primaryColor: '#60a5fa',
    secondaryColor: '#ffffff',
    accentColor: '#fbbf24',
    countdownNumber: 5,
    blessings: [
      '2027 喜气羊羊，灵感如星河不断！',
      '愿你像喜羊羊一样机智从容，难题迎刃而解！',
      '铃铛一响，好运登场，2027 一路开挂！',
    ],
  },
  meiyangyang: {
    id: 'meiyangyang',
    name: '美羊羊',
    title: '美羊羊 · 粉樱蝶结烟花',
    tagline: '浪漫温柔 · 岁岁皆美丽',
    primaryColor: '#f472b6',
    secondaryColor: '#fff1f2',
    accentColor: '#fde047',
    countdownNumber: 4,
    blessings: [
      '2027 温柔似粉樱，所遇皆美好！',
      '愿你眼里永远闪着星光，自信又耀眼！',
      '双角蝴蝶结系住一整年的浪漫与幸运！',
    ],
  },
  lanyangyang: {
    id: 'lanyangyang',
    name: '懒羊羊',
    title: '懒羊羊 · 暖金卷毛烟花',
    tagline: '松弛躺赢 · 吃饱睡好没烦恼',
    primaryColor: '#fbbf24',
    secondaryColor: '#fef9c3',
    accentColor: '#fb923c',
    countdownNumber: 3,
    blessings: [
      '2027 懒羊羊式顺遂：不内耗，轻松躺赢！',
      '愿你三餐四季有零食，夜夜安眠无忧愁！',
      '松弛感拉满，好运自动找上门！',
    ],
  },
  feiyangyang: {
    id: 'feiyangyang',
    name: '沸羊羊',
    title: '沸羊羊 · 炽焰活力烟花',
    tagline: '热血满分 · 冲破一切关卡',
    primaryColor: '#fb923c',
    secondaryColor: '#fed7aa',
    accentColor: '#38bdf8',
    countdownNumber: 2,
    blessings: [
      '2027 热血沸腾，想做的事全都拿下！',
      '活力满格，身体健康，越跑越闪亮！',
      '保持热爱与勇气，奔赴下一场山海！',
    ],
  },
  nuanyangyang: {
    id: 'nuanyangyang',
    name: '暖羊羊',
    title: '暖羊羊 · 粉心蝴蝶结烟花',
    tagline: '温暖善良 · 治愈一整年',
    primaryColor: '#fb7185',
    secondaryColor: '#fce7f3',
    accentColor: '#fde047',
    blessings: [
      '2027 温暖常伴，被世界温柔以待！',
      '愿你心怀善意与阳光，所遇皆良人！',
      '粉红爱心包里装满一整年的甜蜜与好运！',
    ],
  },
  manyangyang: {
    id: 'manyangyang',
    name: '慢羊羊',
    title: '慢羊羊 · 智慧绿芽烟花',
    tagline: '博学笃志 · 稳中求胜高分过',
    primaryColor: '#34d399',
    secondaryColor: '#ecfdf5',
    accentColor: '#fde047',
    countdownNumber: 1,
    blessings: [
      '智慧草发芽！2027 学业事业稳稳拿捏！',
      '慢工出细活，每一步沉淀都在发光！',
      '灵感爆棚，期末高分、前程似锦！',
    ],
  },
  huitailang: {
    id: 'huitailang',
    name: '灰太狼',
    title: '隐藏彩蛋 · 灰太狼雷电破帽烟花',
    tagline: '我一定会回来的 · 永不言弃',
    primaryColor: '#a78bfa',
    secondaryColor: '#e2e8f0',
    accentColor: '#facc15',
    blessings: [
      '灰太狼彩蛋触发：2027 永不言弃，发明奇迹！',
      '“我一定会回来的！”——愿你百折不挠终得圆满！',
      '破帽之下藏着最执着的温柔与浪漫！',
    ],
  },
};

export const MAIN_SHEEP_ORDER: SheepId[] = [
  'xiyangyang',
  'meiyangyang',
  'lanyangyang',
  'feiyangyang',
  'nuanyangyang',
  'manyangyang',
];

export const ALL_CHARACTER_ORDER: SheepId[] = [...MAIN_SHEEP_ORDER, 'huitailang'];

interface AssetSpec {
  src: string;
  keyMode: 'alpha_or_checker' | 'green' | 'magenta';
}

const CHARACTER_ASSETS: Record<SheepId, AssetSpec> = {
  xiyangyang: { src: './sheep/xiyangyang.webp', keyMode: 'alpha_or_checker' },
  meiyangyang: { src: './sheep/meiyangyang.jpg', keyMode: 'green' },
  lanyangyang: { src: './sheep/lanyangyang.jpg', keyMode: 'green' },
  feiyangyang: { src: './sheep/feiyangyang.jpg', keyMode: 'green' },
  nuanyangyang: { src: './sheep/nuanyangyang.webp', keyMode: 'alpha_or_checker' },
  manyangyang: { src: './sheep/manyangyang.webp', keyMode: 'alpha_or_checker' },
  huitailang: { src: './sheep/huitailang.jpg', keyMode: 'green' },
};

const SAMPLE_SIZE = 340;

function loadImage(src: string): Promise<HTMLImageElement> {
  return loadAcceleratedImage(src, 7000);
}

function isKeyColor(
  r: number,
  g: number,
  b: number,
  a: number,
  mode: AssetSpec['keyMode']
): boolean {
  if (a < 40) return true;
  if (mode === 'green') {
    // Pure chroma green + slight JPEG compression fringe tolerance
    return g > 118 && g > r * 1.24 + 14 && g > b * 1.24 + 14;
  }
  if (mode === 'magenta') {
    // Pure chroma magenta (#FF00FF) — protects Manyangyang's crisp green sprout!
    return r > 125 && b > 125 && g < Math.min(r, b) * 0.72;
  }
  // alpha_or_checker: detect baked grey/white checkerboard or black transparent padding on webp
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const neutral = maxC - minC < 14;
  if (neutral && (maxC < 45 || (r > 130 && r < 220))) {
    return true;
  }
  return false;
}

/**
 * Border flood-fill background removal so interior character colors (like white wool or green leaves)
 * are 100% preserved while outer chroma-key / checkerboard background is cleanly stripped!
 */
function stripBackground(imageData: ImageData, mode: AssetSpec['keyMode']) {
  const { width, height, data } = imageData;
  const total = width * height;

  // Detect genuine alpha-channel PNG/WebP (e.g. nuanyangyang.webp, manyangyang.webp):
  // If border already has transparent pixels, NEVER eat crisp black anime outer line-art!
  if (mode === 'alpha_or_checker') {
    let transparentBorder = 0;
    for (let x = 0; x < width; x++) {
      if (data[x * 4 + 3] < 40) transparentBorder++;
      if (data[((height - 1) * width + x) * 4 + 3] < 40) transparentBorder++;
    }
    if (transparentBorder > width * 0.45) {
      for (let p = 0; p < total; p++) {
        if (data[p * 4 + 3] < 45) data[p * 4 + 3] = 0;
      }
      return;
    }
  }

  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (x: number, y: number) => {
    const p = y * width + x;
    if (visited[p]) return;
    const i4 = p * 4;
    if (isKeyColor(data[i4], data[i4 + 1], data[i4 + 2], data[i4 + 3], mode)) {
      visited[p] = 1;
      bgMask[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    if (x > 0) tryPush(x - 1, y);
    if (x < width - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < height - 1) tryPush(x, y + 1);
  }

  // Zero alpha on background and gently erode 1px chroma fringe
  for (let p = 0; p < total; p++) {
    const i4 = p * 4;
    if (bgMask[p] || data[i4 + 3] < 45) {
      data[i4 + 3] = 0;
    } else if (mode === 'green' || mode === 'magenta') {
      // Spill suppression on border pixels touching background
      const x = p % width;
      const y = (p - x) / width;
      const touchesBg =
        (x > 0 && bgMask[p - 1]) ||
        (x < width - 1 && bgMask[p + 1]) ||
        (y > 0 && bgMask[p - width]) ||
        (y < height - 1 && bgMask[p + width]);
      if (touchesBg) {
        if (mode === 'green' && data[i4 + 1] > Math.max(data[i4], data[i4 + 2])) {
          data[i4 + 1] = Math.round((data[i4] + data[i4 + 2]) * 0.5);
          data[i4 + 3] = 180;
        } else if (mode === 'magenta' && data[i4] > 160 && data[i4 + 2] > 160 && data[i4 + 1] < 130) {
          data[i4 + 3] = 0;
        }
      }
    }
  }
}

/**
 * Sample ultra-crisp, true-color 3D relief particles directly from a high-res transparent character canvas.
 */
function sampleImageToCloud(id: string, canvas: HTMLCanvasElement, targetCount: number): ShapeCloud {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Find tight bounding box of the character so every sheep fills the exact same visual scale!
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 120) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const normScale = Math.max(boxW, boxH) * 0.5;

  // 3-Layer Strict Render Ordering (Layer 0: wool/skin base -> Layer 1: vivid bells/bows/headbands ->
  // Layer 2: supersampled crisp dark eyes/brows/glasses/outlines drawn LAST on top = ZERO speckled noise!)
  const baseFillPts: Point3DColor[] = [];
  const accentPts: Point3DColor[] = [];
  const darkFeaturePts: Point3DColor[] = [];

  const boostColor = (r0: number, g0: number, b0: number): [number, number, number] => {
    const avg = (r0 + g0 + b0) / 3;
    const sat = 1.24;
    const r = Math.min(1, Math.max(0, avg + (r0 - avg) * sat));
    const g = Math.min(1, Math.max(0, avg + (g0 - avg) * sat));
    const b = Math.min(1, Math.max(0, avg + (b0 - avg) * sat));
    return [r, g, b];
  };

  // Pass 1: Uniform dense lattice (stride = 2) for smooth wool, face, bows, bell, sprout & outer rim
  const stride = 2;
  for (let y = Math.max(stride, minY); y <= Math.min(h - stride - 1, maxY); y += stride) {
    for (let x = Math.max(stride, minX); x <= Math.min(w - stride - 1, maxX); x += stride) {
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (a < 150) continue;

      const rRaw = d[idx] / 255;
      const gRaw = d[idx + 1] / 255;
      const bRaw = d[idx + 2] / 255;
      const [r, g, b] = boostColor(rRaw, gRaw, bRaw);
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);

      const lIdx = (y * w + (x - stride)) * 4;
      const rIdx = (y * w + (x + stride)) * 4;
      const uIdx = ((y - stride) * w + x) * 4;
      const dIdx = ((y + stride) * w + x) * 4;
      const isOuterRim =
        d[lIdx + 3] < 80 || d[rIdx + 3] < 80 || d[uIdx + 3] < 80 || d[dIdx + 3] < 80;

      const diffC =
        Math.abs(d[idx] - d[rIdx]) +
        Math.abs(d[idx + 1] - d[rIdx + 1]) +
        Math.abs(d[idx + 2] - d[rIdx + 2]) +
        Math.abs(d[idx] - d[dIdx]) +
        Math.abs(d[idx + 1] - d[dIdx + 1]) +
        Math.abs(d[idx + 2] - d[dIdx + 2]);
      const isEdge = isOuterRim || diffC > 68;

      const nx = (x - cx) / normScale;
      const ny = (cy - y) / normScale;

      const pt: Point3DColor = {
        x: nx,
        y: ny,
        z: isOuterRim ? 0.01 : 0,
        r,
        g,
        b,
        size: isOuterRim ? 1.05 : 0.96,
        isEdge,
        isOuterRim,
      };

      if (luma < 0.34) {
        pt.z = 0.04;
        pt.size = 1.02;
        darkFeaturePts.push(pt);
      } else if (chroma > 0.22) {
        pt.z = 0.02;
        pt.size = 1.0;
        accentPts.push(pt);
      } else {
        baseFillPts.push(pt);
      }
    }
  }

  // Pass 2: High-precision stride=1 supersampling strictly on dark eyes, pupils, eyebrows, smile & glasses!
  for (let y = Math.max(1, minY); y <= Math.min(h - 2, maxY); y += 1) {
    for (let x = Math.max(1, minX); x <= Math.min(w - 2, maxX); x += 1) {
      if ((x & 1) === 0 && (y & 1) === 0) continue; // already sampled in Pass 1
      const idx = (y * w + x) * 4;
      if (d[idx + 3] < 170) continue;
      const r = d[idx] / 255;
      const g = d[idx + 1] / 255;
      const b = d[idx + 2] / 255;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      if (luma < 0.28) {
        darkFeaturePts.push({
          x: (x - cx) / normScale,
          y: (cy - y) / normScale,
          z: 0.05,
          r,
          g,
          b,
          size: 0.92,
          isEdge: true,
          isOuterRim: false,
        });
      }
    }
  }

  const downsampleUniform = <T>(arr: T[], maxLen: number): T[] => {
    if (arr.length <= maxLen) return arr;
    const out: T[] = [];
    const step = arr.length / maxLen;
    for (let i = 0; i < maxLen; i++) {
      out.push(arr[Math.floor(i * step)]);
    }
    return out;
  };

  // STRICT BUFFER ORDER (no random shuffle!): Base Wool/Skin -> Vivid Accents -> Crisp Dark Eyes/Outlines ON TOP!
  const darkBudget = Math.min(darkFeaturePts.length, Math.round(targetCount * 0.26));
  const accentBudget = Math.min(accentPts.length, Math.round(targetCount * 0.30));
  const fillBudget = Math.max(0, targetCount - darkBudget - accentBudget);
  const points = [
    ...downsampleUniform(baseFillPts, fillBudget),
    ...downsampleUniform(accentPts, accentBudget),
    ...downsampleUniform(darkFeaturePts, darkBudget),
  ];

  return { id, points };
}

/**
 * Exact 1:1 Square-Grid Prototype Mosaic Sampler (for the 1,024-Blessing Sheep Calligram):
 * Samples the cleaned character canvas directly on a uniform 38x38 square grid with feature-preserving
 * color priority so every eye, pupil, brow, nose, smile, horn, bell, bow, and wool curl matches the
 * exact anime prototype silhouette AND exact sRGB colors (ZERO clumping, ZERO holes, ZERO smear!).
 */
function sampleExactMosaicGrid(
  canvas: HTMLCanvasElement,
  gridSize = 44
): { pixels: MosaicPixel[]; cellStep: number } {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const d = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 120) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const boxW = Math.max(1, maxX - minX);
  const boxH = Math.max(1, maxY - minY);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const side = Math.max(boxW, boxH);
  const halfSide = side * 0.5;
  const cellPx = side / gridSize;
  const cellStep = 2.0 / gridSize;

  const occ = new Uint8Array(gridSize * gridSize);
  const rawGrid: Array<MosaicPixel | null> = new Array(gridSize * gridSize).fill(null);

  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const px0 = Math.max(0, Math.floor(cx - halfSide + gx * cellPx));
      const px1 = Math.min(w, Math.ceil(cx - halfSide + (gx + 1) * cellPx));
      const py0 = Math.max(0, Math.floor(cy - halfSide + gy * cellPx));
      const py1 = Math.min(h, Math.ceil(cy - halfSide + (gy + 1) * cellPx));

      let total = 0;
      let opaque = 0;
      let sumR = 0, sumG = 0, sumB = 0;
      let darkCnt = 0, darkR = 0, darkG = 0, darkB = 0;
      let vividCnt = 0, vividR = 0, vividG = 0, vividB = 0;
      let catchlightCnt = 0;

      for (let py = py0; py < py1; py++) {
        for (let px = px0; px < px1; px++) {
          total++;
          const i4 = (py * w + px) * 4;
          if (d[i4 + 3] < 135) continue;
          opaque++;
          const r = d[i4] / 255;
          const g = d[i4 + 1] / 255;
          const b = d[i4 + 2] / 255;
          sumR += r;
          sumG += g;
          sumB += b;
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          if (luma > 0.90 && chroma < 0.08) {
            catchlightCnt++;
          }
          if (luma < 0.28) {
            darkCnt++;
            darkR += r;
            darkG += g;
            darkB += b;
          } else if (chroma > 0.22) {
            vividCnt++;
            vividR += r;
            vividG += g;
            vividB += b;
          }
        }
      }

      if (total === 0 || opaque < total * 0.30) continue;

      let r: number, g: number, b: number;
      let isDark = false;
      // Preserve crisp white specular catchlights ONLY on large anime eyes (never swallow small dot eyes like 暖羊羊!)
      const isInteriorEyeDot = darkCnt >= Math.max(3, opaque * 0.10) && opaque >= total * 0.72;
      if (catchlightCnt >= opaque * 0.28 && darkCnt >= opaque * 0.36) {
        r = 0.98;
        g = 0.99;
        b = 1.0;
      } else if (darkCnt >= opaque * 0.24 || isInteriorEyeDot) {
        // Crisp dark pupils, small dot eyes (暖羊羊 left/right eyes!), eyebrows, nose, smile & glasses
        r = darkR / darkCnt;
        g = darkG / darkCnt;
        b = darkB / darkCnt;
        isDark = true;
      } else if (vividCnt >= opaque * 0.30) {
        // Vivid golden bell, royal-blue collar, hot-pink bows, warm horns & sprout!
        r = vividR / vividCnt;
        g = vividG / vividCnt;
        b = vividB / vividCnt;
      } else {
        r = sumR / opaque;
        g = sumG / opaque;
        b = sumB / opaque;
      }

      const nx = ((gx + 0.5) / gridSize) * 2.0 - 1.0;
      const ny = 1.0 - ((gy + 0.5) / gridSize) * 2.0;
      occ[gy * gridSize + gx] = 1;
      rawGrid[gy * gridSize + gx] = { x: nx, y: ny, r, g, b, isDark, isOuter: false };
    }
  }

  const pixels: MosaicPixel[] = [];
  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const idx = gy * gridSize + gx;
      const item = rawGrid[idx];
      if (!item) continue;
      const isOuter =
        gx === 0 ||
        gx === gridSize - 1 ||
        gy === 0 ||
        gy === gridSize - 1 ||
        occ[idx - 1] === 0 ||
        occ[idx + 1] === 0 ||
        occ[idx - gridSize] === 0 ||
        occ[idx + gridSize] === 0;
      item.isOuter = isOuter;
      pixels.push(item);
    }
  }

  return { pixels, cellStep };
}

/**
 * Vector Contour Line Extractor (for Neon Firework Line + Particle Bursts!):
 * Traces smooth connected contour segments directly from the character's outer silhouette,
 * facial features (eyes, eyebrows, nose, smile, glasses), and vivid signature accessories!
 */
function extractContourSegments(
  canvas: HTMLCanvasElement,
  primaryHex: string,
  accentHex: string
): ContourSegment[] {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const d = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 120) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const normScale = Math.max(1, Math.max(maxX - minX, maxY - minY) * 0.5);

  // Sample edge mask on a crisp 2px grid (170x170) for fast smooth chain tracing
  const step = 2;
  const gw = Math.ceil(w / step);
  const gh = Math.ceil(h / step);
  // 0 = none, 1 = outer silhouette rim, 2 = interior anime line/feature edge
  const edgeType = new Uint8Array(gw * gh);
  const edgeR = new Float32Array(gw * gh);
  const edgeG = new Float32Array(gw * gh);
  const edgeB = new Float32Array(gw * gh);

  const primaryCol = [
    parseInt(primaryHex.slice(1, 3), 16) / 255,
    parseInt(primaryHex.slice(3, 5), 16) / 255,
    parseInt(primaryHex.slice(5, 7), 16) / 255,
  ];
  const accentCol = [
    parseInt(accentHex.slice(1, 3), 16) / 255,
    parseInt(accentHex.slice(3, 5), 16) / 255,
    parseInt(accentHex.slice(5, 7), 16) / 255,
  ];

  for (let gy = 1; gy < gh - 1; gy++) {
    const y = gy * step;
    for (let gx = 1; gx < gw - 1; gx++) {
      const x = gx * step;
      const i4 = (y * w + x) * 4;
      const a = d[i4 + 3];
      if (a < 140) continue;

      const lA = d[(y * w + Math.max(0, x - step)) * 4 + 3];
      const rA = d[(y * w + Math.min(w - 1, x + step)) * 4 + 3];
      const uA = d[(Math.max(0, y - step) * w + x) * 4 + 3];
      const dA = d[(Math.min(h - 1, y + step) * w + x) * 4 + 3];
      const isOuter = lA < 90 || rA < 90 || uA < 90 || dA < 90;

      const r = d[i4] / 255;
      const g = d[i4 + 1] / 255;
      const b = d[i4 + 2] / 255;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);

      const rIdx = (y * w + Math.min(w - 1, x + step)) * 4;
      const dIdx = (Math.min(h - 1, y + step) * w + x) * 4;
      const diff =
        Math.abs(d[i4] - d[rIdx]) +
        Math.abs(d[i4 + 1] - d[rIdx + 1]) +
        Math.abs(d[i4 + 2] - d[rIdx + 2]) +
        Math.abs(d[i4] - d[dIdx]) +
        Math.abs(d[i4 + 1] - d[dIdx + 1]) +
        Math.abs(d[i4 + 2] - d[dIdx + 2]);

      const gi = gy * gw + gx;
      if (isOuter) {
        edgeType[gi] = 1;
        // Outer wool & silhouette blazes in crisp luminous white-tinted character primary!
        edgeR[gi] = Math.min(1, 0.55 + primaryCol[0] * 0.55);
        edgeG[gi] = Math.min(1, 0.55 + primaryCol[1] * 0.55);
        edgeB[gi] = Math.min(1, 0.55 + primaryCol[2] * 0.55);
      } else if (diff > 105 || (luma < 0.22 && diff > 48)) {
        edgeType[gi] = 2;
        if (chroma > 0.22) {
          // Vivid anime features (bell, scarf, bows, horns, sprout) shine in boosted true neon color!
          edgeR[gi] = Math.min(1, r * 1.25 + 0.1);
          edgeG[gi] = Math.min(1, g * 1.25 + 0.1);
          edgeB[gi] = Math.min(1, b * 1.25 + 0.1);
        } else if (luma < 0.30) {
          // Dark anime facial lines (eyes, pupils, eyebrows, smile, glasses) blaze in bright neon gold-white!
          edgeR[gi] = Math.min(1, 0.72 + accentCol[0] * 0.35);
          edgeG[gi] = Math.min(1, 0.74 + accentCol[1] * 0.30);
          edgeB[gi] = Math.min(1, 0.65 + accentCol[2] * 0.35);
        } else {
          edgeR[gi] = Math.min(1, r * 1.15);
          edgeG[gi] = Math.min(1, g * 1.15);
          edgeB[gi] = Math.min(1, b * 1.15);
        }
      }
    }
  }

  // Greedy 8-neighbor chain tracer -> produces smooth connected neon polylines with minimal segment count!
  const visited = new Uint8Array(gw * gh);
  const segments: ContourSegment[] = [];
  const dirs = [
    [1, 0], [1, 1], [0, 1], [-1, 1],
    [-1, 0], [-1, -1], [0, -1], [1, -1],
  ];

  const toNormX = (gx: number) => (gx * step - cx) / normScale;
  const toNormY = (gy: number) => (cy - gy * step) / normScale;

  for (let passType = 1; passType <= 2; passType++) {
    for (let gy = 1; gy < gh - 1; gy++) {
      for (let gx = 1; gx < gw - 1; gx++) {
        const startIdx = gy * gw + gx;
        if (edgeType[startIdx] !== passType || visited[startIdx]) continue;

        const chain: Array<[number, number, number]> = [];
        let curX = gx;
        let curY = gy;
        let curIdx = startIdx;

        while (chain.length < 48) {
          visited[curIdx] = 1;
          chain.push([curX, curY, curIdx]);
          let found = false;
          for (const [dx, dy] of dirs) {
            const nx = curX + dx;
            const ny = curY + dy;
            const nIdx = ny * gw + nx;
            if (edgeType[nIdx] === passType && !visited[nIdx]) {
              curX = nx;
              curY = ny;
              curIdx = nIdx;
              found = true;
              break;
            }
          }
          if (!found) break;
        }

        if (chain.length < 2) continue;
        // Stride by 2 vertices along chain for clean anti-aliased smooth vector neon strokes!
        const stride = passType === 1 ? 2 : 2;
        for (let k = 0; k < chain.length - 1; k += stride) {
          const nextK = Math.min(chain.length - 1, k + stride);
          const [ax, ay, aIdx] = chain[k];
          const [bx, by] = chain[nextK];
          segments.push({
            x1: toNormX(ax),
            y1: toNormY(ay),
            x2: toNormX(bx),
            y2: toNormY(by),
            r: edgeR[aIdx],
            g: edgeG[aIdx],
            b: edgeB[aIdx],
            isOuter: passType === 1,
          });
        }
      }
    }
  }

  return segments;
}

function makeAvatarDataUrl(
  profile: SheepProfile,
  cleanCanvas: HTMLCanvasElement
): string {
  const av = document.createElement('canvas');
  av.width = 128;
  av.height = 128;
  const ctx = av.getContext('2d')!;

  const bg = ctx.createRadialGradient(64, 54, 8, 64, 64, 64);
  bg.addColorStop(0, profile.primaryColor + '70');
  bg.addColorStop(1, '#0b1126');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);

  ctx.drawImage(cleanCanvas, 0, 0, cleanCanvas.width, cleanCanvas.height, 8, 6, 112, 112);
  return av.toDataURL('image/png');
}

/**
 * Render crisp 3D countdown numerals ("5".."1", "2027") into a true-color particle cloud.
 */
export function generateTextCloud(
  text: string,
  primaryHex: string,
  secondaryHex: string,
  targetCount = 2600
): ShapeCloud {
  const canvas = document.createElement('canvas');
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext('2d')!;

  const fontSize = text.length === 1 ? 175 : text.length <= 4 ? 86 : 60;
  ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const grad = ctx.createLinearGradient(0, 36, 0, 204);
  grad.addColorStop(0, '#fffbeb');
  grad.addColorStop(0.5, primaryHex);
  grad.addColorStop(1, secondaryHex);

  ctx.fillStyle = grad;
  ctx.fillText(text, SAMPLE_SIZE / 2, SAMPLE_SIZE / 2 + 4);
  ctx.lineWidth = text.length === 1 ? 5 : 3.5;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(text, SAMPLE_SIZE / 2, SAMPLE_SIZE / 2 + 4);

  return sampleImageToCloud(`text:${text}`, canvas, targetCount);
}

/**
 * Load all 6 high-likeness character images, strip chroma/checker backgrounds cleanly,
 * and build ultra-detailed 3D relief particle clouds + crisp HUD avatars!
 */
export async function loadAllSheepClouds(
  onProgress?: (done: number, total: number) => void
): Promise<Record<SheepId, ShapeCloud>> {
  const result = {} as Record<SheepId, ShapeCloud>;
  const t0 = performance.now();
  let doneCount = 0;
  const total = ALL_CHARACTER_ORDER.length;

  await Promise.all(
    ALL_CHARACTER_ORDER.map(async (id) => {
      const spec = CHARACTER_ASSETS[id];
      const profile = SHEEP_PROFILES[id];
      const canvas = document.createElement('canvas');
      canvas.width = SAMPLE_SIZE;
      canvas.height = SAMPLE_SIZE;
      const ctx = canvas.getContext('2d')!;

      try {
        const embedded = (window as unknown as { __EMBEDDED_SHEEP_ASSETS__?: Record<string, string> })
          .__EMBEDDED_SHEEP_ASSETS__;
        const imgSrc = embedded?.[id] ?? spec.src;
        const img = await loadImage(imgSrc);
        // Crop tightly onto Hero Upper Bust (top 82%) so eyes, bows, bell, heart bag, glasses & cane all shine!
        const srcCropH = Math.round(img.height * 0.82);
        const pad = 10;
        const avail = SAMPLE_SIZE - pad * 2;
        const scale = Math.min(avail / img.width, avail / srcCropH);
        const dw = Math.round(img.width * scale);
        const dh = Math.round(srcCropH * scale);
        const dx = Math.round((SAMPLE_SIZE - dw) * 0.5);
        const dy = Math.round((SAMPLE_SIZE - dh) * 0.5);

        ctx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        ctx.drawImage(img, 0, 0, img.width, srcCropH, dx, dy, dw, dh);

        const imgData = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        stripBackground(imgData, spec.keyMode);
        ctx.putImageData(imgData, 0, 0);

        const cloud = sampleImageToCloud(id, canvas, 14000);
        const mosaic = sampleExactMosaicGrid(canvas, 44);
        cloud.mosaicGrid = mosaic.pixels;
        cloud.mosaicCellStep = mosaic.cellStep;
        cloud.contourSegments = extractContourSegments(canvas, profile.primaryColor, profile.accentColor);
        cloud.avatarDataUrl = makeAvatarDataUrl(profile, canvas);
        cloud.nameCloud = generateTextCloud(profile.name, profile.primaryColor, '#fffbeb', 1600);
        result[id] = cloud;
      } catch (err) {
        diagWarn('SHEEP', `Fallback text cloud for ${id}`, err);
        const fallback = generateTextCloud(profile.name, profile.primaryColor, profile.accentColor, 2600);
        fallback.avatarDataUrl = '';
        result[id] = fallback;
      } finally {
        doneCount++;
        onProgress?.(doneCount, total);
      }
    })
  );

  diagLog('SHEEP', `All ${total} sheep firework clouds ready in ${Math.round(performance.now() - t0)}ms`);
  return result;
}
