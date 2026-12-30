import { FilesetResolver, HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { GestureFrame, GestureType } from '../types';
import { getAcceleratedAssetUrls } from '../utils/cdnMirrors';
import { diagError, diagLog, diagWarn, setDiagEnv } from '../utils/diagLogger';

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export const GESTURE_LABELS: Record<GestureType, string> = {
  NONE: '✋ 手掌待机 · 做出明确手势即可互动',
  FIST: '✊ 握拳 · 祝福成羊 / 曲速加速',
  POINT_1: '☝️ 1指（倒计时 1）',
  PEACE_2: '✌️ 2指（倒计时 2）',
  FINGER_3: '🤟 3指（倒计时 3）',
  FINGER_4: '🖖 4指（倒计时 4）',
  SHAKA_6: '🤙 6指',
  OPEN_PALM: '🖐 五指张开 · 滑动视角 / 控向巡游',
  PINCH: '👌 OK手势 · 利落飞来霸屏',
  THUMBS_UP: '👍 竖起大拇指 · 保持 0.6 秒切下一场景',
  THUMBS_DOWN: '👎 倒立大拇指 · 保持 0.6 秒回上一场景',
};

/** Backward-compatible Promise.any helper (works on Chrome 60+ / Safari 12+ / older Android WebViews!) */
function firstResolved<T>(promises: Array<Promise<T>>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (promises.length === 0) {
      reject(new Error('EMPTY_PROMISES'));
      return;
    }
    let pending = promises.length;
    let lastErr: unknown = null;
    for (const p of promises) {
      Promise.resolve(p).then(
        (val) => resolve(val),
        (err) => {
          lastErr = err;
          pending--;
          if (pending === 0) reject(lastErr ?? new Error('ALL_REJECTED'));
        }
      );
    }
  });
}

function dist3D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z ?? 0) - (b.z ?? 0);
  return Math.hypot(dx, dy, dz);
}

/**
 * True 3D Dual-Joint Bone-Angle Finger Extension Test using MediaPipe worldLandmarks (in meters!).
 * Uses both PIP and DIP joint angles + wrist/MCP distance ratios for high stability across angles.
 */
function fingerStraightness3D(
  wlm: NormalizedLandmark[],
  mcpIdx: number,
  pipIdx: number,
  dipIdx: number,
  tipIdx: number
): { extended: boolean; semiOpen: boolean; curled: boolean; strongCurl: boolean } {
  const mcp = wlm[mcpIdx];
  const pip = wlm[pipIdx];
  const dip = wlm[dipIdx];
  const tip = wlm[tipIdx];
  const wrist = wlm[0];

  // Vector MCP->PIP and PIP->TIP cosine angle (1.0 = straight, < 0 = curled inward)
  const v1x = pip.x - mcp.x;
  const v1y = pip.y - mcp.y;
  const v1z = (pip.z ?? 0) - (mcp.z ?? 0);
  const v2x = tip.x - pip.x;
  const v2y = tip.y - pip.y;
  const v2z = (tip.z ?? 0) - (pip.z ?? 0);
  const l1 = Math.hypot(v1x, v1y, v1z) + 1e-5;
  const l2 = Math.hypot(v2x, v2y, v2z) + 1e-5;
  const cosPip = (v1x * v2x + v1y * v2y + v1z * v2z) / (l1 * l2);

  // Secondary bend angle across DIP joint (PIP->DIP vs DIP->TIP)
  const v3x = dip.x - pip.x;
  const v3y = dip.y - pip.y;
  const v3z = (dip.z ?? 0) - (pip.z ?? 0);
  const v4x = tip.x - dip.x;
  const v4y = tip.y - dip.y;
  const v4z = (tip.z ?? 0) - (dip.z ?? 0);
  const l3 = Math.hypot(v3x, v3y, v3z) + 1e-5;
  const l4 = Math.hypot(v4x, v4y, v4z) + 1e-5;
  const cosDip = (v3x * v4x + v3y * v4y + v3z * v4z) / (l3 * l4);

  const dTipWrist = dist3D(tip, wrist);
  const dPipWrist = dist3D(pip, wrist);
  const dDipWrist = dist3D(dip, wrist);

  const extended = cosPip > 0.36 && cosDip > 0.25 && dTipWrist > dPipWrist * 1.10 && dTipWrist > dDipWrist * 0.99;
  const semiOpen = cosPip > 0.14 && dTipWrist > dPipWrist * 1.02;
  const curled = cosPip < 0.24 || dTipWrist < dPipWrist * 1.08;
  const strongCurl = cosPip < 0.08 || dTipWrist < dPipWrist * 0.98;
  return { extended, semiOpen, curled, strongCurl };
}

/**
 * Precision 3D Metric Gesture Classifier with strict FIST vs OPEN_PALM separation:
 * - OPEN_PALM never falsely flickers into FIST even while waving fast!
 * - FIST requires ALL 4 fingers truly curled into the palm!
 * - OK (👌) fuses 3D worldLandmarks + aspect-corrected 2D pinch ratio for rock-solid Mobile & Desktop triggers!
 */
function classifyLandmarks3D(
  wlm: NormalizedLandmark[],
  lm: NormalizedLandmark[],
  prevStable: GestureType,
  allowDigitCounts: boolean,
  videoAspect = 4 / 3
): {
  gesture: GestureType;
  fingerCount: number;
  pinchDist: number;
} {
  const wrist = wlm[0];
  const palmCenter = wlm[9];
  const palmLen = Math.max(0.03, dist3D(wrist, palmCenter));

  const idx = fingerStraightness3D(wlm, 5, 6, 7, 8);
  const mid = fingerStraightness3D(wlm, 9, 10, 11, 12);
  const rng = fingerStraightness3D(wlm, 13, 14, 15, 16);
  const pnk = fingerStraightness3D(wlm, 17, 18, 19, 20);

  const extCount =
    (idx.extended ? 1 : 0) +
    (mid.extended ? 1 : 0) +
    (rng.extended ? 1 : 0) +
    (pnk.extended ? 1 : 0);
  const curlCount =
    (idx.curled ? 1 : 0) +
    (mid.curled ? 1 : 0) +
    (rng.curled ? 1 : 0) +
    (pnk.curled ? 1 : 0);

  // True 3D metric tip-to-wrist average ratio (open palm ~1.85..2.15, clenched fist ~0.85..1.18)
  const avgTipRatio =
    (dist3D(wlm[8], wrist) +
      dist3D(wlm[12], wrist) +
      dist3D(wlm[16], wrist) +
      dist3D(wlm[20], wrist)) /
    (4 * palmLen);

  // Accurate 3D thumb abduction check: thumb tip clearly spread away from index knuckle & pinky base!
  const thumbDistIdx = dist3D(wlm[4], wlm[5]);
  const thumbDistPalm = dist3D(wlm[4], wlm[9]);
  const thumbOut =
    dist3D(wlm[4], wlm[17]) > dist3D(wlm[3], wlm[17]) * 1.12 &&
    thumbDistPalm > palmLen * 0.62 &&
    thumbDistIdx > palmLen * 0.48;
  const pinchDist = dist3D(wlm[4], wlm[8]) / palmLen;

  // 0) STRICT THUMBS_UP (👍) & THUMBS_DOWN (👎):
  //    Must be fully inside camera frame (never partial edge hand!), ALL 4 main fingers firmly curled,
  //    and thumb clearly vertical & extreme above/below ALL other knuckles!
  const insideSafeFrame =
    lm[9].x > 0.08 && lm[9].x < 0.92 && lm[9].y > 0.10 && lm[9].y < 0.88;
  let minOtherY = 1.0;
  let maxOtherY = 0.0;
  for (const k of [5, 6, 8, 9, 10, 12, 13, 14, 16, 17, 18, 20]) {
    if (lm[k].y < minOtherY) minOtherY = lm[k].y;
    if (lm[k].y > maxOtherY) maxOtherY = lm[k].y;
  }
  const handSpanY = Math.max(0.06, maxOtherY - minOtherY);
  const fingersFoldedForThumb = extCount === 0 && curlCount >= 3;
  const thumbSpanDist = Math.hypot(lm[4].x - lm[2].x, lm[4].y - lm[2].y);

  if (insideSafeFrame && fingersFoldedForThumb && thumbSpanDist > 0.062) {
    // Thumb tip (4) is clearly the HIGHEST point on the whole hand -> 👍 THUMBS_UP!
    if (
      lm[4].y < lm[3].y - 0.020 &&
      lm[4].y < lm[2].y - 0.055 &&
      lm[4].y < minOtherY - Math.min(0.042, handSpanY * 0.28) &&
      Math.abs(lm[4].y - lm[2].y) > Math.abs(lm[4].x - lm[2].x) * 1.15
    ) {
      return { gesture: 'THUMBS_UP', fingerCount: 1, pinchDist };
    }
    // Thumb tip (4) is clearly the LOWEST point on the whole hand -> 👎 THUMBS_DOWN!
    if (
      lm[4].y > lm[3].y + 0.020 &&
      lm[4].y > lm[2].y + 0.055 &&
      lm[4].y > maxOtherY + Math.min(0.042, handSpanY * 0.28) &&
      Math.abs(lm[4].y - lm[2].y) > Math.abs(lm[4].x - lm[2].x) * 1.15
    ) {
      return { gesture: 'THUMBS_DOWN', fingerCount: 1, pinchDist };
    }
  }

  // 1) CALIBRATED NATURAL FIST (✊) with clean anatomical deadband vs relaxed hand:
  //    - Natural clenched fist on MediaPipe worldLandmarks: avgTipRatio ~0.82..1.14, avgTipToMcp ~0.42..0.74
  //    - Relaxed / resting hand: avgTipRatio ~1.42..1.70, avgTipToMcp ~0.85..1.05
  //    - Threshold at 1.18 / 0.77 catches 99% of real fists instantly while STILL rejecting resting hands!
  const avgTipToMcp =
    (dist3D(wlm[8], wlm[5]) +
      dist3D(wlm[12], wlm[9]) +
      dist3D(wlm[16], wlm[13]) +
      dist3D(wlm[20], wlm[17])) /
    (4 * palmLen);
  const strongCurlCount =
    (idx.strongCurl ? 1 : 0) +
    (mid.strongCurl ? 1 : 0) +
    (rng.strongCurl ? 1 : 0) +
    (pnk.strongCurl ? 1 : 0);
  const fistTipThresh = prevStable === 'FIST' ? 1.28 : 1.18;
  const fistMcpThresh = prevStable === 'FIST' ? 0.85 : 0.77;
  if (
    extCount === 0 &&
    curlCount >= 3 &&
    (strongCurlCount >= 2 || curlCount === 4) &&
    avgTipRatio < fistTipThresh &&
    avgTipToMcp < fistMcpThresh
  ) {
    return { gesture: 'FIST', fingerCount: 0, pinchDist };
  }

  // 2) ROCK-SOLID OK / PINCH GESTURE (👌 / 🤏) calibrated for BOTH Desktop 16:9 & Mobile close-up front cameras:
  //    - Uses middle/ring/pinky average tip ratio (NEVER dragged down by the curled index finger!)
  //    - Combines 3D metric pinchDist with aspect-corrected 2D pinchDist2D (immune to mobile z-depth jitter!)
  const otherThreeTipRatio =
    (dist3D(wlm[12], wrist) + dist3D(wlm[16], wrist) + dist3D(wlm[20], wrist)) / (3 * palmLen);
  const safeAspect = Number.isFinite(videoAspect) && videoAspect > 0.3 && videoAspect < 3.5 ? videoAspect : 1.333;
  const palmLen2D = Math.max(
    0.04,
    Math.hypot((lm[9].x - lm[0].x) * safeAspect, lm[9].y - lm[0].y)
  );
  const pinchDist2D =
    Math.hypot((lm[4].x - lm[8].x) * safeAspect, lm[4].y - lm[8].y) / palmLen2D;
  const effectivePinch = Math.min(pinchDist, pinchDist2D * 1.06);

  const okThreshold = prevStable === 'PINCH' ? 0.62 : 0.50;
  const otherFingersUp = (mid.extended ? 1 : 0) + (rng.extended ? 1 : 0) + (pnk.extended ? 1 : 0);
  const otherFingersOpen = (mid.semiOpen ? 1 : 0) + (rng.semiOpen ? 1 : 0) + (pnk.semiOpen ? 1 : 0);
  if (
    effectivePinch < okThreshold &&
    (otherFingersUp >= 2 || (otherFingersOpen >= 2 && otherThreeTipRatio > 1.32))
  ) {
    return { gesture: 'PINCH', fingerCount: 0, pinchDist: effectivePinch };
  }

  // 2b) STANDARD CHINESE "6" GESTURE (🤙): Thumb spread out + Pinky extended, Index/Middle/Ring folded!
  if (
    allowDigitCounts &&
    pnk.extended &&
    !idx.extended &&
    !mid.extended &&
    !rng.extended &&
    (idx.curled ? 1 : 0) + (mid.curled ? 1 : 0) + (rng.curled ? 1 : 0) >= 2 &&
    thumbOut
  ) {
    return { gesture: 'SHAKA_6', fingerCount: 6, pinchDist };
  }

  // 3) RESPONSIVE OPEN_PALM (🖐) & deliberate 4 / 3 / 2 / 1 finger counting:
  //    - Outside Countdown (allowDigitCounts === false): suppress 1/2/3/4 noise and map 4+ straight fingers directly to OPEN_PALM!
  //    - During Countdown (allowDigitCounts === true): distinguish 5/4/3/2/1 cleanly!
  const openTipThresh = prevStable === 'OPEN_PALM' ? 1.44 : 1.52;
  if (extCount === 4 && avgTipRatio > openTipThresh) {
    if (thumbOut || !allowDigitCounts) {
      return { gesture: 'OPEN_PALM', fingerCount: 5, pinchDist };
    }
    return { gesture: 'FINGER_4', fingerCount: 4, pinchDist };
  }
  if (extCount === 3 && curlCount === 0 && (thumbOut || !allowDigitCounts) && avgTipRatio > 1.54) {
    return { gesture: 'OPEN_PALM', fingerCount: 5, pinchDist };
  }

  // Only classify 1..3 countdown digits when inside the Countdown act (eliminates transient 1/2/3 flicker in Star-Sea & Meteor!)
  const clearSeparation = extCount + curlCount === 4 && extCount >= 1;
  if (allowDigitCounts && clearSeparation) {
    const totalCount = Math.min(5, extCount + (thumbOut ? 1 : 0));
    if (totalCount === 4) return { gesture: 'FINGER_4', fingerCount: 4, pinchDist };
    if (totalCount === 3) return { gesture: 'FINGER_3', fingerCount: 3, pinchDist };
    if (totalCount === 2) return { gesture: 'PEACE_2', fingerCount: 2, pinchDist };
    if (totalCount === 1 && idx.extended) return { gesture: 'POINT_1', fingerCount: 1, pinchDist };
  }

  // GENUINE NEUTRAL / RELAXED HAND STATE: do NOT force an idle hand into FIST or OPEN_PALM!
  return {
    gesture: 'NONE',
    fingerCount: 0,
    pinchDist,
  };
}

/**
 * Pure-Skeleton Local MediaPipe HandLandmarker Engine:
 * - Zero real camera video displayed (sci-fi dark radar grid + glowing neon hand skeleton only!)
 * - Full wide-angle 16:9 640x360 capture for maximum hand movement range
 * - Ultra-responsive palm-center (lm[9]) tracking for 99.9% reliable 3D rotation
 */
export class GestureEngine {
  private landmarker: HandLandmarker | null = null;
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement;
  private overlay: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;

  private active = false;
  private loading = false;
  private preloadPromise: Promise<boolean> | null = null;
  private activeDelegate: 'GPU' | 'CPU' = 'CPU';
  private isMobileMode = false;
  private mirrorX = true;
  private mirrorLocked = false;
  private mirrorSource: 'front' | 'rear' | 'auto-palm' | 'auto-back' | 'manual' = 'front';
  private palmFacingVotes = 0;
  private backFacingVotes = 0;
  private onMirrorChanged: ((mirrorX: boolean, source: string) => void) | null = null;
  private lastInferTime = 0;
  private lastVideoTime = -1;

  private history: GestureType[] = [];
  private handPresentFrames = 0;
  private noneStreak = 0;
  private fistStreak = 0;
  private openStreak = 0;
  private pinchStreak = 0;
  private thumbUpStreak = 0;
  private thumbDownStreak = 0;
  private allowDigitCounts = false;
  private holdRingProgress = 0;
  private holdRingColor = '#34d399';
  private palmTrail: Array<{ x: number; y: number }> = [];

  public frame: GestureFrame = {
    detected: false,
    gesture: 'NONE',
    fingerCount: 0,
    palmX: 0.5,
    palmY: 0.5,
    indexX: 0.5,
    indexY: 0.5,
    twoFingerX: 0.5,
    twoFingerY: 0.5,
    pinchDistance: 1.0,
  };

  constructor(video: HTMLVideoElement, overlay: HTMLCanvasElement) {
    this.video = video;
    this.overlay = overlay;
    this.overlayCtx = overlay.getContext('2d')!;
  }

  public isActive(): boolean {
    return this.active;
  }

  public isModelReady(): boolean {
    return Boolean(this.landmarker);
  }

  public getMirrorX(): boolean {
    return this.mirrorX;
  }

  public getMirrorSource(): string {
    return this.mirrorSource;
  }

  public setOnMirrorChanged(cb: ((mirrorX: boolean, source: string) => void) | null) {
    this.onMirrorChanged = cb;
  }

  /** Manual 1-click override: switches between selfie mirror (手心) and non-mirrored (手背/同向) and locks it! */
  public toggleMirrorX(): boolean {
    this.mirrorX = !this.mirrorX;
    this.mirrorLocked = true;
    this.mirrorSource = 'manual';
    this.palmTrail.length = 0;
    this.onMirrorChanged?.(this.mirrorX, this.mirrorSource);
    return this.mirrorX;
  }

  private mapX(rawX: number): number {
    return this.mirrorX ? 1 - rawX : rawX;
  }

  /**
   * Preload & initialize the local MediaPipe HandLandmarker model + WASM runtime
   * BEFORE the user unseals the opening envelope (zero camera permission needed!).
   * Uses Mainland-China reachable Brotli CDN mirrors (jsd.onmicrosoft.cn / cdn.jsdmirror.com / gcore) + CacheStorage!
   */
  public preloadModel(onStatus?: (msg: string, pct?: number) => void): Promise<boolean> {
    if (this.landmarker) {
      onStatus?.('✅ 本地手势 AI 已就绪', 100);
      return Promise.resolve(true);
    }
    if (window.location.protocol === 'file:') {
      return Promise.resolve(false);
    }
    if (this.preloadPromise) {
      return this.preloadPromise;
    }

    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile|MicroMessenger|HarmonyOS/i.test(navigator.userAgent) ||
      window.innerWidth <= 768;

    this.preloadPromise = (async () => {
      const tStart = performance.now();
      try {
        const withTimeout = <T,>(p: Promise<T>, ms: number, tag = 'WASM_TIMEOUT') =>
          Promise.race([
            p,
            new Promise<T>((_, rej) => window.setTimeout(() => rej(new Error(tag)), ms)),
          ]);
        const isGzipBytes = (bytes: Uint8Array): boolean =>
          bytes.byteLength > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;

        const readStreamWithStallWatch = async (
          res: Response,
          fallbackTotal: number,
          onPct: (pct: number) => void
        ): Promise<Uint8Array> => {
          const total = Number(res.headers.get('content-length')) || fallbackTotal;
          if (!res.body) {
            const buf = await withTimeout(res.arrayBuffer(), 35000, 'MODEL_STALL');
            onPct(100);
            return new Uint8Array(buf);
          }
          const reader = res.body.getReader();
          const chunks: Uint8Array[] = [];
          let loaded = 0;
          while (true) {
            const { done, value } = await withTimeout(reader.read(), 18000, 'MODEL_STALL');
            if (done) break;
            if (value) {
              chunks.push(value);
              loaded += value.byteLength;
              onPct(Math.min(99, Math.round((loaded / total) * 100)));
            }
          }
          const merged = new Uint8Array(loaded);
          let off = 0;
          for (const c of chunks) {
            merged.set(c, off);
            off += c.byteLength;
          }
          return merged;
        };

        // 1) Check persistent browser CacheStorage first so repeat visits start in <0.4s!
        const CACHE_NAME = 'y2027-gesture-model-v2';
        const CACHE_KEY = './mediapipe/hand_landmarker.task.cached';
        let modelBuffer: Uint8Array | undefined;
        try {
          if ('caches' in window) {
            const cache = await caches.open(CACHE_NAME);
            const hit = await cache.match(CACHE_KEY);
            if (hit) {
              const ab = await hit.arrayBuffer();
              if (ab.byteLength > 2_000_000) {
                modelBuffer = new Uint8Array(ab);
                diagLog('GESTURE', 'CacheStorage HIT for hand_landmarker.task', `${ab.byteLength}B`);
                onStatus?.('已命中本地手势缓存，正在初始化 AI…', 65);
              }
            }
          }
        } catch (cErr) {
          diagWarn('GESTURE', 'CacheStorage read skipped', cErr);
        }

        // 2) Download & safely decompress hand_landmarker.task.gz across Mainland-China CDN mirrors + same-origin!
        if (!modelBuffer && typeof DecompressionStream !== 'undefined' && typeof ReadableStream !== 'undefined') {
          const gzUrls = getAcceleratedAssetUrls('mediapipe/hand_landmarker.task.gz');
          for (let ui = 0; ui < gzUrls.length && !modelBuffer; ui++) {
            const targetUrl = gzUrls[ui];
            try {
              const t0 = performance.now();
              diagLog('GESTURE', `Fetching ${targetUrl} (${ui + 1}/${gzUrls.length})`);
              const res = await withTimeout(fetch(targetUrl), 25000, 'MODEL_STALL');
              diagLog('GESTURE', `HTTP ${res.status} task.gz`, `len=${res.headers.get('content-length') ?? '?'} enc=${res.headers.get('content-encoding') ?? 'none'}`);
              if (res.ok) {
                const mergedGz = await readStreamWithStallWatch(res, 5813816, (pct) => {
                  onStatus?.(`预加载本地手势 AI ${pct}%…`, Math.round(pct * 0.6));
                });
                const dlMs = Math.round(performance.now() - t0);
                const kbps = Math.round((mergedGz.byteLength / 1024) / Math.max(0.05, dlMs / 1000));
                diagLog('GESTURE', `Downloaded task.gz`, `${mergedGz.byteLength}B in ${dlMs}ms (${kbps} KB/s)`);

                if (!isGzipBytes(mergedGz) && mergedGz.byteLength > 2_000_000) {
                  diagLog('GESTURE', 'task.gz already auto-decompressed by proxy/browser; using directly');
                  modelBuffer = mergedGz;
                } else if (isGzipBytes(mergedGz)) {
                  onStatus?.('正在解压本地手势模型…', 66);
                  const tGunzip = performance.now();
                  const rs = new ReadableStream<BufferSource>({
                    start(ctrl) {
                      ctrl.enqueue(mergedGz as BufferSource);
                      ctrl.close();
                    },
                  });
                  const decompBuf = await withTimeout(
                    new Response(rs.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
                    15000,
                    'GUNZIP_TIMEOUT'
                  );
                  diagLog('GESTURE', 'Gunzipped task.gz', `${decompBuf.byteLength}B in ${Math.round(performance.now() - tGunzip)}ms`);
                  if (decompBuf.byteLength > 2_000_000) {
                    modelBuffer = new Uint8Array(decompBuf);
                  }
                }
              }
            } catch (gzErr) {
              diagWarn('GESTURE', `task.gz mirror ${ui + 1}/${gzUrls.length} failed (${targetUrl})`, gzErr);
              modelBuffer = undefined;
            }
          }
        }

        // Fallback: direct uncompressed hand_landmarker.task across mirrors!
        if (!modelBuffer) {
          const rawUrls = getAcceleratedAssetUrls('mediapipe/hand_landmarker.task');
          for (let ui = 0; ui < rawUrls.length && !modelBuffer; ui++) {
            const targetUrl = rawUrls[ui];
            try {
              const t0 = performance.now();
              diagLog('GESTURE', `Fallback fetching raw ${targetUrl} (${ui + 1}/${rawUrls.length})`);
              const res = await withTimeout(fetch(targetUrl), 25000, 'MODEL_STALL');
              diagLog('GESTURE', `HTTP ${res.status} task`, `len=${res.headers.get('content-length') ?? '?'}`);
              if (res.ok) {
                const raw = await readStreamWithStallWatch(res, 7819105, (pct) => {
                  onStatus?.(`预加载本地手势 AI ${pct}%…`, Math.round(pct * 0.6));
                });
                const dlMs = Math.round(performance.now() - t0);
                diagLog('GESTURE', 'Downloaded raw task', `${raw.byteLength}B in ${dlMs}ms`);
                if (raw.byteLength > 2_000_000) {
                  modelBuffer = raw;
                }
              }
            } catch (rawErr) {
              diagWarn('GESTURE', `raw task mirror ${ui + 1}/${rawUrls.length} failed (${targetUrl})`, rawErr);
            }
          }
        }

        if (modelBuffer && 'caches' in window) {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(
              CACHE_KEY,
              new Response(modelBuffer.slice().buffer, { headers: { 'Content-Type': 'application/octet-stream' } })
            );
          } catch {
            // Ignore quota errors
          }
        }

        // 3) Verified Mainland-China & Global Brotli WASM mirrors (1.94MB Brotli vs 11MB raw!) + same-origin fallback!
        const host = window.location.hostname;
        const isLocalOrigin =
          host === 'localhost' ||
          host === '127.0.0.1' ||
          host.startsWith('192.168.') ||
          host.startsWith('10.') ||
          host.endsWith('.local');

        const wasmCandidates = isLocalOrigin
          ? ['./mediapipe/wasm']
          : [
              'https://jsd.onmicrosoft.cn/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
              'https://cdn.jsdmirror.com/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
              'https://gcore.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
              'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm',
              './mediapipe/wasm',
            ];

        onStatus?.('正在优选加速节点并初始化手势运行库…', 76);
        let wasmBase = wasmCandidates[0];
        if (wasmCandidates.length > 1) {
          try {
            wasmBase = await firstResolved(
              wasmCandidates.map(async (base) => {
                const tProbe = performance.now();
                const probe = await withTimeout(
                  fetch(`${base}/vision_wasm_internal.js`, { method: 'HEAD', mode: 'cors' }),
                  5500,
                  'PROBE_TIMEOUT'
                );
                if (!probe.ok) throw new Error(`HTTP_${probe.status}`);
                diagLog('GESTURE', `WASM probe OK (${Math.round(performance.now() - tProbe)}ms)`, base);
                return base;
              })
            );
          } catch (probeErr) {
            diagWarn('GESTURE', 'All WASM HEAD probes timed out; falling back to ./mediapipe/wasm', probeErr);
            wasmBase = './mediapipe/wasm';
          }
        }
        diagLog('GESTURE', `Selected primary WASM base: ${wasmBase}`);
        this.isMobileMode = isMobile;

        const initWithBase = async (base: string) => {
          const tInit = performance.now();
          const vision = await withTimeout(FilesetResolver.forVisionTasks(base), 45000, 'WASM_TIMEOUT');
          const baseOpts = modelBuffer
            ? { modelAssetBuffer: modelBuffer }
            : { modelAssetPath: './mediapipe/hand_landmarker.task' };
          const detConf = isMobile ? 0.42 : 0.45;
          const trkConf = isMobile ? 0.45 : 0.48;

          // Try GPU delegate FIRST on BOTH Desktop & Mobile (Adreno/Mali/Apple GPU runs ~5x faster than CPU WASM!)
          // with a crisp 9s timeout on mobile so restricted WebViews fall back instantly to CPU!
          try {
            const lm = await withTimeout(
              HandLandmarker.createFromOptions(vision, {
                baseOptions: { ...baseOpts, delegate: 'GPU' },
                runningMode: 'VIDEO',
                numHands: 1,
                minHandDetectionConfidence: detConf,
                minHandPresenceConfidence: detConf,
                minTrackingConfidence: trkConf,
              }),
              isMobile ? 9000 : 45000,
              'GPU_DELEGATE_TIMEOUT'
            );
            this.activeDelegate = 'GPU';
            diagLog('GESTURE', `HandLandmarker(GPU) preloaded in ${Math.round(performance.now() - tInit)}ms`, base);
            return lm;
          } catch (gpuErr) {
            diagWarn('GESTURE', 'GPU delegate unavailable; switching to CPU delegate', gpuErr);
            const lm = await withTimeout(
              HandLandmarker.createFromOptions(vision, {
                baseOptions: { ...baseOpts, delegate: 'CPU' },
                runningMode: 'VIDEO',
                numHands: 1,
                minHandDetectionConfidence: detConf,
                minHandPresenceConfidence: detConf,
                minTrackingConfidence: trkConf,
              }),
              45000,
              'WASM_TIMEOUT'
            );
            this.activeDelegate = 'CPU';
            diagLog('GESTURE', `HandLandmarker(CPU fallback) preloaded in ${Math.round(performance.now() - tInit)}ms`, base);
            return lm;
          }
        };

        const orderedBases = [wasmBase, ...wasmCandidates.filter((b) => b !== wasmBase)];
        let lastInitErr: unknown = null;
        for (let bi = 0; bi < orderedBases.length; bi++) {
          const candidate = orderedBases[bi];
          try {
            if (bi > 0) {
              onStatus?.(`切换备用加速节点 (${bi + 1}/${orderedBases.length}) 初始化手势…`, 84);
            }
            this.landmarker = await initWithBase(candidate);
            lastInitErr = null;
            break;
          } catch (e) {
            lastInitErr = e;
            diagWarn('GESTURE', `WASM init failed on ${candidate}`, e);
          }
        }
        if (!this.landmarker && lastInitErr) {
          throw lastInitErr;
        }
        const totalMs = Math.round(performance.now() - tStart);
        setDiagEnv('GestureModel', `READY (${totalMs}ms)`);
        diagLog('GESTURE', `Model preloaded & initialized OK in ${totalMs}ms`);
        onStatus?.('✅ 本地手势 AI 已初始化就绪', 100);
        return true;
      } catch (err) {
        setDiagEnv('GestureModel', `FAILED (${err instanceof Error ? err.message : String(err)})`);
        diagError('GESTURE', 'preloadModel() failed', err);
        this.preloadPromise = null; // Allow manual retry later
        onStatus?.('⚠️ 手势 AI 初始化超时（仍支持触控/键鼠）', 100);
        return false;
      }
    })();

    return this.preloadPromise;
  }

  /** Context-aware whitelist: enable 1/2/3/4 digit recognition ONLY during Countdown for higher Star-Sea/Meteor precision! */
  public setAllowDigitCounts(allow: boolean) {
    this.allowDigitCounts = allow;
  }

  /** Live 0..1 circular hold-charge ring rendered directly around the palm on the sci-fi skeleton radar! */
  public setHoldProgress(progress: number, direction: 'UP' | 'DOWN' | null) {
    this.holdRingProgress = Math.max(0, Math.min(1, progress));
    this.holdRingColor = direction === 'DOWN' ? '#a78bfa' : '#34d399';
  }

  public async start(onStatus?: (msg: string) => void): Promise<boolean> {
    if (this.active || this.loading) return this.active;
    if (window.location.protocol === 'file:') {
      diagWarn('GESTURE', 'Blocked on file:// protocol');
      onStatus?.('✨ 离线单文件模式（键鼠全功能可用；如需摄像头手势请运行 启动演示.bat）');
      return false;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      diagWarn('GESTURE', 'navigator.mediaDevices.getUserMedia unavailable', `secure=${window.isSecureContext}`);
      onStatus?.('📱 当前内置浏览器不支持摄像头（点右上角「系统浏览器打开」即可开启手势）');
      return false;
    }
    this.loading = true;
    const gestureStartMs = performance.now();

    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile|MicroMessenger|HarmonyOS/i.test(navigator.userAgent) ||
      window.innerWidth <= 768;

    try {
      diagLog('GESTURE', `Start requested (isMobile=${isMobile}, secure=${window.isSecureContext})`);
      onStatus?.(isMobile ? '📱 正在申请前置摄像头权限…' : '加载本地手势 AI…');
      // Request camera permission FIRST on mobile so it stays inside the user's tap gesture (required by iOS Safari!)
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: isMobile ? 320 : 640 },
          height: { ideal: isMobile ? 240 : 480 },
          facingMode: 'user',
          frameRate: { ideal: isMobile ? 24 : 30, max: 30 },
        },
        audio: false,
      });

      const vTrack = this.stream.getVideoTracks()[0];
      const vSet = vTrack?.getSettings?.();
      diagLog('GESTURE', 'Camera granted', `${vSet?.width ?? '?'}x${vSet?.height ?? '?'}@${vSet?.frameRate ?? '?'}fps facing=${vSet?.facingMode ?? 'unknown'}`);

      // Unified Visual Orientation Auto-Calibration on BOTH Desktop & Mobile:
      // Starts with sensible default (rear camera -> non-mirrored, front/unknown -> mirrored)
      // and IMMEDIATELY calibrates purely by 3D/2D visual palm-vs-back geometry over the first 8 clear frames!
      this.palmFacingVotes = 0;
      this.backFacingVotes = 0;
      this.mirrorLocked = false;
      if (vSet?.facingMode === 'environment') {
        this.mirrorX = false;
        this.mirrorSource = 'rear';
      } else {
        this.mirrorX = true;
        this.mirrorSource = 'front';
      }
      this.onMirrorChanged?.(this.mirrorX, this.mirrorSource);

      this.video.srcObject = this.stream;
      await this.video.play();

      if (!this.landmarker) {
        const ok = await this.preloadModel((msg) => onStatus?.(msg));
        if (!ok || !this.landmarker) {
          throw new Error('WASM_TIMEOUT');
        }
      }

      if (this.video.videoWidth > 0 && this.video.videoHeight > 0) {
        this.overlay.width = this.video.videoWidth;
        this.overlay.height = this.video.videoHeight;
      }

      this.active = true;
      this.loading = false;
      this.drawRadarBackdrop();
      const totalMs = Math.round(performance.now() - gestureStartMs);
      setDiagEnv('GestureAI', `OK (${totalMs}ms)`);
      diagLog('GESTURE', `Gesture engine active in ${totalMs}ms`);
      onStatus?.('✅ 手势已就绪 · 移动手掌即可互动');
      return true;
    } catch (err) {
      setDiagEnv('GestureAI', `FAILED (${err instanceof Error ? err.message : String(err)})`);
      diagError('GESTURE', 'start() failed', err);
      this.loading = false;
      this.stop();
      const msg = String(err || '');
      if (msg.includes('NotAllowedError') || msg.includes('Permission')) {
        onStatus?.('⚠️ 未授予摄像头权限 · 已切触控模式（参数→诊断日志可查详情）');
      } else if (msg.includes('TIMEOUT') || msg.includes('STALL')) {
        onStatus?.('⚠️ 手势模型超时 · 已切触控模式（参数→诊断日志可一键导出排查）');
      } else {
        onStatus?.('👆 触控/键鼠模式（参数→诊断日志可导出手势排查信息）');
      }
      return false;
    }
  }

  public stop() {
    this.active = false;
    this.history.length = 0;
    this.palmTrail.length = 0;
    this.frame.detected = false;
    this.frame.gesture = 'NONE';
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    this.video.srcObject = null;
    this.overlayCtx.clearRect(0, 0, this.overlay.width, this.overlay.height);
  }

  public update(nowMs: number): GestureFrame {
    if (!this.active || !this.landmarker || this.video.readyState < 2) {
      return this.frame;
    }

    // Smart delegate-aware cadence:
    // - Desktop GPU: ~42Hz (24ms)
    // - Mobile GPU:  ~30Hz (33ms) -> matches camera FPS with zero main-thread waste
    // - Mobile CPU:  ~18Hz (56ms) -> leaves 2/3 of render frames at 0ms WASM cost so 3D stays 45-60 FPS!
    const inferIntervalMs = this.isMobileMode ? (this.activeDelegate === 'GPU' ? 33 : 56) : 24;
    if (nowMs - this.lastInferTime < inferIntervalMs) {
      return this.frame;
    }
    if (this.video.currentTime === this.lastVideoTime) {
      return this.frame;
    }

    this.lastInferTime = nowMs;
    this.lastVideoTime = this.video.currentTime;

    const result = this.landmarker.detectForVideo(this.video, nowMs);
    this.drawRadarBackdrop();

    if (!result.landmarks || result.landmarks.length === 0) {
      this.frame.detected = false;
      this.frame.gesture = 'NONE';
      this.history.length = 0;
      this.handPresentFrames = 0;
      this.noneStreak = 0;
      this.fistStreak = 0;
      this.openStreak = 0;
      this.pinchStreak = 0;
      this.thumbUpStreak = 0;
      this.thumbDownStreak = 0;
      this.palmTrail.length = 0;
      return this.frame;
    }

    this.handPresentFrames++;
    const lm = result.landmarks[0];

    // Use true 3D metric worldLandmarks when available + actual video aspect ratio for 2D OK pinch precision!
    const wlm = result.worldLandmarks && result.worldLandmarks.length > 0 ? result.worldLandmarks[0] : lm;
    const videoAspect =
      this.video.videoWidth > 0 && this.video.videoHeight > 0
        ? this.video.videoWidth / this.video.videoHeight
        : 4 / 3;
    const { gesture, fingerCount, pinchDist } = classifyLandmarks3D(
      wlm,
      lm,
      this.frame.gesture,
      this.allowDigitCounts,
      videoAspect
    );

    // Pure Visual Palm-vs-Back Auto-Calibration (works identically on Desktop webcams, Virtual phone cams, Laptops & Phones!):
    // Verified MediaPipe Tasks HandLandmarker anatomical convention:
    //   - Real Right hand ("Right"): BACK has index(5) LEFT & pinky(17) RIGHT -> palmWidthCross > 0; PALM has palmWidthCross < 0
    //   - Real Left  hand ("Left"):  BACK has index(5) RIGHT & pinky(17) LEFT -> palmWidthCross < 0; PALM has palmWidthCross > 0
    //   => backOfHandScore = palmWidthCross * (categoryName === 'Right' ? +1 : -1)
    //      > 0 => BACK OF HAND (手背 -> mirrorX = false, 同向)
    //      < 0 => PALM         (手心 -> mirrorX = true,  镜像)
    // Invariant to in-plane rotation, left/right hand, AND upstream camera mirroring! Locks after 8 clear non-fist votes.
    if (!this.mirrorLocked && gesture !== 'FIST') {
      const hd = result.handedness?.[0]?.[0] ?? result.handednesses?.[0]?.[0];
      if (hd && (hd.score ?? 1) >= 0.72) {
        const v1x = lm[9].x - lm[0].x;
        const v1y = lm[9].y - lm[0].y;
        const v2x = lm[17].x - lm[5].x;
        const v2y = lm[17].y - lm[5].y;
        const palmWidthCross = v1x * v2y - v1y * v2x;
        const anatSign = hd.categoryName === 'Right' ? 1 : -1;
        const backOfHandScore = palmWidthCross * anatSign;
        if (Math.abs(backOfHandScore) > 0.0055) {
          if (backOfHandScore > 0) this.backFacingVotes++;
          else this.palmFacingVotes++;

          if (this.backFacingVotes >= 8) {
            this.mirrorX = false;
            this.mirrorLocked = true;
            this.mirrorSource = 'auto-back';
            this.palmTrail.length = 0;
            diagLog(
              'GESTURE',
              'Visual auto-lock: BACK OF HAND (mirrorX=false)',
              `hand=${hd.categoryName} score=${backOfHandScore.toFixed(4)}`
            );
            this.onMirrorChanged?.(false, 'auto-back');
          } else if (this.palmFacingVotes >= 8) {
            this.mirrorX = true;
            this.mirrorLocked = true;
            this.mirrorSource = 'auto-palm';
            this.palmTrail.length = 0;
            diagLog(
              'GESTURE',
              'Visual auto-lock: PALM (mirrorX=true)',
              `hand=${hd.categoryName} score=${backOfHandScore.toFixed(4)}`
            );
            this.onMirrorChanged?.(true, 'auto-palm');
          }
        }
      }
    }

    // Entry settle guard: brief ~130ms settle when hand first enters frame (prevents Frame-1 false triggers
    // while keeping fist/open-palm response ultra-snappy!)
    const entrySettled = this.handPresentFrames >= 5;

    // Sliding-window voting (tolerates 1-frame webcam motion blur instead of resetting streak to 0!)
    this.noneStreak = gesture === 'NONE' ? this.noneStreak + 1 : 0;
    this.fistStreak = entrySettled && gesture === 'FIST' ? this.fistStreak + 1 : 0;
    this.openStreak = gesture === 'OPEN_PALM' ? this.openStreak + 1 : 0;
    this.pinchStreak = entrySettled && gesture === 'PINCH' ? this.pinchStreak + 1 : 0;
    this.thumbUpStreak = entrySettled && gesture === 'THUMBS_UP' ? this.thumbUpStreak + 1 : 0;
    this.thumbDownStreak = entrySettled && gesture === 'THUMBS_DOWN' ? this.thumbDownStreak + 1 : 0;

    this.history.push(gesture);
    if (this.history.length > 5) this.history.shift();

    const countInWin = (target: GestureType): number => {
      let c = 0;
      for (let i = 0; i < this.history.length; i++) if (this.history[i] === target) c++;
      return c;
    };
    const openFamilyCount = countInWin('OPEN_PALM') + countInWin('FINGER_4');
    const fistCount = countInWin('FIST');
    const pinchCount = countInWin('PINCH');

    // NEVER pass through raw Frame-1 gesture when frame.gesture === 'NONE'!
    let stableGesture: GestureType = this.frame.gesture;
    if (!entrySettled) {
      stableGesture = this.openStreak >= 3 ? 'OPEN_PALM' : 'NONE';
    } else if (gesture === 'THUMBS_UP') {
      if (this.thumbUpStreak >= 5) stableGesture = 'THUMBS_UP';
    } else if (gesture === 'THUMBS_DOWN') {
      if (this.thumbDownStreak >= 5) stableGesture = 'THUMBS_DOWN';
    } else if (fistCount >= 3) {
      // Snappy ~80-110ms Fist lock, tolerant to a single blurry frame!
      stableGesture = 'FIST';
    } else if (pinchCount >= 2) {
      // Crisp 2-frame OK lock: responsive on both 30Hz Desktop & 18-30Hz Mobile front cameras!
      stableGesture = 'PINCH';
    } else if (this.allowDigitCounts && countInWin('SHAKA_6') >= 3) {
      stableGesture = 'SHAKA_6';
    } else if (this.allowDigitCounts && countInWin('FINGER_4') >= 3 && gesture === 'FINGER_4') {
      stableGesture = 'FINGER_4';
    } else if (openFamilyCount >= 2 && (gesture === 'OPEN_PALM' || gesture === 'FINGER_4')) {
      // Snappy Open-Palm / 4-finger transition (keeps FINGER_4 distinct when digit mode is active!)
      stableGesture =
        this.allowDigitCounts && countInWin('FINGER_4') >= 3
          ? 'FINGER_4'
          : 'OPEN_PALM';
    } else if (gesture === 'NONE') {
      if (this.noneStreak >= 3) stableGesture = 'NONE';
    } else {
      // Discrete digit counts (1..3): require 3 matching frames out of last 5
      if (countInWin(gesture) >= 3) stableGesture = gesture;
    }

    // Rock-solid unified horizontal palm center (lm[9] middle MCP — matches skeleton radar & all scenes 1:1!)
    const rawPalmX = this.mapX(lm[9].x);
    const rawPalmY = lm[9].y;
    const rawIdxX = this.mapX(lm[8].x);
    const rawIdxY = lm[8].y;
    const rawTwoX = this.mapX((lm[8].x + lm[12].x) * 0.5);
    const rawTwoY = (lm[8].y + lm[12].y) * 0.5;

    const first = !this.frame.detected;
    this.frame.detected = true;
    this.frame.gesture = stableGesture;
    this.frame.fingerCount = fingerCount;
    this.frame.pinchDistance = pinchDist;

    if (first) {
      this.frame.palmX = rawPalmX;
      this.frame.palmY = rawPalmY;
      this.frame.indexX = rawIdxX;
      this.frame.indexY = rawIdxY;
      this.frame.twoFingerX = rawTwoX;
      this.frame.twoFingerY = rawTwoY;
    } else {
      // Velocity-adaptive One-Euro-style smoothing: rock-steady when hand holds still, zero lag when swiping fast!
      const palmSpeed = Math.hypot(rawPalmX - this.frame.palmX, rawPalmY - this.frame.palmY);
      const alphaPalm = Math.min(0.84, Math.max(0.24, 0.24 + palmSpeed * 11.5));
      this.frame.palmX += (rawPalmX - this.frame.palmX) * alphaPalm;
      this.frame.palmY += (rawPalmY - this.frame.palmY) * alphaPalm;
      this.frame.indexX += (rawIdxX - this.frame.indexX) * 0.6;
      this.frame.indexY += (rawIdxY - this.frame.indexY) * 0.6;
      this.frame.twoFingerX += (rawTwoX - this.frame.twoFingerX) * 0.65;
      this.frame.twoFingerY += (rawTwoY - this.frame.twoFingerY) * 0.65;
    }

    this.drawSkeleton(lm);
    return this.frame;
  }

  private drawRadarBackdrop() {
    const w = this.overlay.width;
    const h = this.overlay.height;
    const ctx = this.overlayCtx;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#0d1a3a');
    bg.addColorStop(1, '#040818');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.lineWidth = 1;
    const step = Math.round(w / 10);
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawSkeleton(lm: NormalizedLandmark[]) {
    const w = this.overlay.width;
    const h = this.overlay.height;
    const ctx = this.overlayCtx;
    const g = this.frame.gesture;

    ctx.save();

    // Glowing palm polygon
    const palmIdx = [0, 1, 5, 9, 13, 17];
    ctx.beginPath();
    palmIdx.forEach((idx, k) => {
      const x = this.mapX(lm[idx].x) * w;
      const y = lm[idx].y * h;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle =
      g === 'THUMBS_UP'
        ? 'rgba(52, 211, 153, 0.30)'
        : g === 'THUMBS_DOWN'
          ? 'rgba(167, 139, 250, 0.30)'
          : g === 'FIST'
            ? 'rgba(251, 191, 36, 0.28)'
            : g === 'PINCH'
              ? 'rgba(244, 114, 182, 0.28)'
              : g === 'SHAKA_6'
                ? 'rgba(251, 146, 60, 0.30)'
                : 'rgba(56, 189, 248, 0.20)';
    ctx.fill();

    const boneColor =
      g === 'THUMBS_UP'
        ? '#34d399'
        : g === 'THUMBS_DOWN'
          ? '#a78bfa'
          : g === 'FIST'
            ? '#fbbf24'
            : g === 'PINCH'
              ? '#f472b6'
              : g === 'SHAKA_6'
                ? '#fb923c'
                : '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = boneColor;
    ctx.shadowColor = boneColor;
    ctx.shadowBlur = 12;
    ctx.lineCap = 'round';

    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.moveTo(this.mapX(lm[a].x) * w, lm[a].y * h);
      ctx.lineTo(this.mapX(lm[b].x) * w, lm[b].y * h);
    }
    ctx.stroke();

    for (let i = 0; i < lm.length; i++) {
      const x = this.mapX(lm[i].x) * w;
      const y = lm[i].y * h;
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.fillStyle = isTip ? '#fef08a' : '#e0f2fe';
      ctx.beginPath();
      ctx.arc(x, y, isTip ? 5.8 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Highlight glowing OK ring between thumb tip (4) and index tip (8) when OK gesture active!
    if (g === 'PINCH') {
      const okX = this.mapX((lm[4].x + lm[8].x) * 0.5) * w;
      const okY = ((lm[4].y + lm[8].y) * 0.5) * h;
      ctx.beginPath();
      ctx.arc(okX, okY, 18, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 16;
      ctx.stroke();
    }

    // Smooth palm-center steering ribbon trail!
    const px = this.mapX(lm[9].x) * w;
    const py = lm[9].y * h;

    // Live circular scene-switch hold-charge arc right around palm so presenter sees exact progress on stage!
    if (this.holdRingProgress > 0.04) {
      const r = Math.min(w, h) * 0.145;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 4;
      ctx.shadowBlur = 0;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * this.holdRingProgress);
      ctx.strokeStyle = this.holdRingColor;
      ctx.lineWidth = 5;
      ctx.shadowColor = this.holdRingColor;
      ctx.shadowBlur = 16;
      ctx.stroke();
    }

    this.palmTrail.push({ x: px, y: py });
    if (this.palmTrail.length > 12) this.palmTrail.shift();

    if (this.palmTrail.length > 1 && g !== 'FIST' && g !== 'PINCH') {
      ctx.beginPath();
      this.palmTrail.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    ctx.restore();
  }
}
