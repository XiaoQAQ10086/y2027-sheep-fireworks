import './styles.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  CustomConfig,
  FireworkParams,
  GestureType,
  PaletteId,
  QualityLevel,
  SceneId,
  ShapeCloud,
  SheepId,
} from './types';
import {
  ALL_CHARACTER_ORDER,
  generateTextCloud,
  loadAllSheepClouds,
  MAIN_SHEEP_ORDER,
  SHEEP_PROFILES,
} from './sheep/sheepArt';
import { FireworkSystem } from './engine/fireworkSystem';
import { HologramSystem } from './engine/hologramSystem';
import { SceneManager, UNIQUE_DEFAULT_BLESSINGS } from './scenes/sceneManager';
import { GESTURE_LABELS, GestureEngine } from './vision/gestureEngine';
import { SoundEngine } from './audio/soundEngine';
import { BGM_LYRICS, getLyricCueIndex } from './audio/bilingualLyrics';
import { initLiquidGlass } from './glass/initLiquidGlass';
import { getAcceleratedAssetUrls } from './utils/cdnMirrors';
import {
  BGM_ENABLED_IN_EDITION,
  IS_CLASSROOM_EDITION,
  LYRICS_ENABLED_IN_EDITION,
} from './edition';
import {
  copyDiagnosticReport,
  diagError,
  diagLog,
  diagWarn,
  downloadDiagnosticReport,
  formatDiagnosticReport,
  getDiagStats,
  initDiagnosticLogger,
  isWeChatOrQQBrowser,
  onDiagUpdate,
  setDiagEnv,
} from './utils/diagLogger';

// Arm global error/rejection/console diagnostic capture right at boot!
initDiagnosticLogger();

/**
 * Seamless One-Take Story Progression:
 * 1) INTRO: Wax-sealed golden invitation (✊ -> 🖐 or click) -> silky camera fly-in over starlight bridge
 * 2) COUNTDOWN: Interactive 5 -> 4 -> 3 -> 2 -> 1 countdown above 3D Starlight 羊村大门
 * 3) FINALE_CHARGE: Pulsing golden core (✊ -> 🖐 or Space/click)
 * 4) FIREWORK_SHOW: Camera dynamically glides & tracks the rising comets + all 5 realistic Sheep Fireworks!
 * 5) STAR_SEA: Smooth zero-cut camera ascent right into the 36-unique-blessing 3D Cosmos (Video 2 UX!):
 *    - Move palm (99.9% reliable) -> smoothly rotate 360° cosmos + glowing stardust comet trail!
 *    - Fist (✊) -> gather stardust & blessings tightly into the chosen 3D Sheep Constellation!
 *    - Open Palm (🖐) -> explode into sheep firework + expand all 36 unique blessings for browsing!
 *    - Pinch (🤏) or click any floating blessing -> pluck & read glowing blessing card!
 */
type StoryAct = 'INTRO' | 'INTRO_OPENING' | 'COUNTDOWN' | 'FINALE_CHARGE' | 'FIREWORK_SHOW' | 'STAR_SEA';

// ================= DOM References =================
const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
const introOverlay = document.getElementById('intro-overlay')!;
const envelopeBtn = document.getElementById('envelope-btn')!;
const introStartBtn = document.getElementById('intro-start-btn') as HTMLButtonElement;
const introHintEl = document.getElementById('intro-hint')!;
const introToEl = document.getElementById('intro-to')!;
const introLoaderEl = document.getElementById('intro-loader');
const introLoaderBarEl = document.getElementById('intro-loader-bar');
const introLoaderTextEl = document.getElementById('intro-loader-text');

const topPill = document.getElementById('top-pill')!;
const topPillText = document.getElementById('top-pill-text')!;
const fpsMeterEl = document.getElementById('fps-meter');
const btnBackVillage = document.getElementById('btn-back-village')!;
const bottomDock = document.getElementById('bottom-dock')!;

const ceremonyHud = document.getElementById('ceremony-hud')!;
const ceremonyPrompt = document.getElementById('ceremony-prompt')!;
const btnCeremonyNext = document.getElementById('btn-ceremony-next')!;
const btnCeremonyAuto = document.getElementById('btn-ceremony-auto')!;
const btnCeremonySkip = document.getElementById('btn-ceremony-skip')!;

const stageToast = document.getElementById('stage-toast')!;
const stageToastTitle = document.getElementById('stage-toast-title')!;

const camPip = document.getElementById('cam-pip')!;
const webcamVideo = document.getElementById('webcam-video') as HTMLVideoElement;
const handOverlay = document.getElementById('hand-overlay') as HTMLCanvasElement;
const camGestureLabel = document.getElementById('cam-gesture-label')!;

const sheepPopover = document.getElementById('sheep-popover')!;
const sheepSelector = document.getElementById('sheep-selector')!;
const btnSheepLabel = document.getElementById('btn-sheep-label')!;
const btnMorphLabel = document.getElementById('btn-morph-label')!;
const btnRealmLabel = document.getElementById('btn-realm-label')!;
const paramsDrawer = document.getElementById('params-drawer')!;
const customModal = document.getElementById('custom-modal')!;
const meteorTouchControls = document.getElementById('meteor-touch-controls');
const btnMeteorWarp = document.getElementById('btn-meteor-warp');
const btnGotoScale = document.getElementById('btn-goto-scale');
const codeCascadeEl = document.getElementById('code-cascade');
const codeCascadeTrack = document.getElementById('code-cascade-track');

// ================= Local Server Auto-Shutdown Heartbeat (Close Browser -> Auto-Close CMD!) =================
const isLocalServerHost =
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  window.location.protocol.startsWith('http');
if (isLocalServerHost) {
  const sendHeartbeat = () => {
    void fetch('/api/heartbeat', { method: 'POST', keepalive: true }).catch(() => {});
  };
  sendHeartbeat();
  window.setInterval(sendHeartbeat, 2000);
  const triggerServerShutdown = () => {
    try {
      navigator.sendBeacon('/api/shutdown');
    } catch {
      // ignore
    }
  };
  window.addEventListener('pagehide', triggerServerShutdown);
  window.addEventListener('beforeunload', triggerServerShutdown);
}

// ================= Populate Reference-Style Cyber Scrolling Code Cascade =================
if (codeCascadeTrack) {
  const codeSnippets: Array<[string, string]> = [
    ['cm', '// 2027 丁未羊年 · 3D 天空浮岛与宇宙尺度引擎'],
    ['kw', 'export class SheepYear2027Engine {'],
    ['fn', '  readonly floatingIsland = loadBlenderGLB("village.glb.gz");'],
    ['fn', '  readonly galaxies = buildMilkyWaySpiral(32_000);'],
    ['fn', '  readonly gargantua = buildKeplerianBlackHole(16_000);'],
    ['cm', '  // 实时连续活水飞瀑 + 960网格智能合批'],
    ['kw', '  mergeStaticMeshesByMaterial(islandMeshes);'],
    ['str', '  const SHEEP = ["喜羊羊","美羊羊","懒羊羊","沸羊羊","暖羊羊","慢羊羊"];'],
    ['num', '  const BLESSING_CALLIGRAM = { grid: "44x44", tiles: 1296 };'],
    ['fn', '  function renderVoronoiMoon(pos: vec3, sunDir: vec3) {'],
    ['num', '    const crater = voronoi3D(pos * 4.2) + fbm3D(pos * 11.0);'],
    ['fn', '    return microBumpNormal(pos, crater, sunDir);'],
    ['kw', '  }'],
    ['fn', '  function renderDayNightEarth(pos: vec3) {'],
    ['num', '    const elev = domainWarpedFBM(pos * 2.6, 6);'],
    ['str', '    const cityLights = sampleNightMetropolis(pos, elev);'],
    ['fn', '    return mix(cityLights, rayleighSky(pos), dayFactor);'],
    ['kw', '  }'],
    ['cm', '  // 一镜到底：27只动图奶龙 → 12级3D宇宙尺度巡礼'],
    ['str', '  const SCALES = ["月球","地球","太阳","太阳系","奥尔特云",'],
    ['str', '    "猎户旋臂","银河系","本星系群","室女座超星系团",'],
    ['str', '    "拉尼亚凯亚","宇宙长城纤维网","930亿光年可观测宇宙"];'],
    ['fn', '  comet.followBezierStream(laniakeaFeathers, dt);'],
    ['num', '  if (palmOpen) steerComet4Way(dx * 4.6, dy * 4.8);'],
    ['kw', '  composer.render(scene, camera); // ACES Filmic'],
    ['kw', '}'],
  ];
  const renderBlock = () =>
    codeSnippets
      .map(
        ([cls, text], i) =>
          `<div class="code-line"><span class="code-ln">${String(i + 1).padStart(2, '0')}</span><span class="code-${cls}">${text.replace(/</g, '&lt;')}</span></div>`
      )
      .join('');
  // Duplicate twice for seamless infinite vertical loop!
  codeCascadeTrack.innerHTML = renderBlock() + renderBlock();
}

// Hydrate embedded Nailong cutout mascot inside the left-side scrolling code panel (online + offline HTML!)
const codeCascadeMascot = document.getElementById('code-cascade-mascot') as HTMLImageElement | null;
if (codeCascadeMascot) {
  const embeddedMascot = (window as unknown as { __EMBEDDED_NAILONG_ASSETS__?: Record<string, string> })
    .__EMBEDDED_NAILONG_ASSETS__?.nl_27_bobbaby;
  if (embeddedMascot) {
    codeCascadeMascot.src = embeddedMascot;
  }
}

const meteorSteerIndicator = document.getElementById('meteor-steer-indicator');
const meteorSteerDot = document.getElementById('meteor-steer-dot');
let softLandscapeActive = false;

function getViewW(): number {
  return softLandscapeActive ? window.innerHeight : window.innerWidth;
}

function getViewH(): number {
  return softLandscapeActive ? window.innerWidth : window.innerHeight;
}

function mapClientPoint(clientX: number, clientY: number): { x: number; y: number } {
  if (!softLandscapeActive) return { x: clientX, y: clientY };
  return { x: clientY, y: window.innerWidth - clientX };
}

const cosmicEpilogueEl = document.getElementById('cosmic-epilogue');
const cosmicPlaqueHudEl = document.getElementById('cosmic-plaque-hud');
const cosmicPlaqueMetaEl = document.getElementById('cosmic-plaque-meta');
const cosmicPlaqueTitleEl = document.getElementById('cosmic-plaque-title');
const cosmicPlaqueSubEl = document.getElementById('cosmic-plaque-sub');
const cosmicPlaqueFactEl = document.getElementById('cosmic-plaque-fact');
let lastCosmicPlaqueIdx = -1;

function updateCosmicPlaqueHud() {
  if (!cosmicPlaqueHudEl) return;
  const st = sceneManager.cosmicScale.getActivePlaqueHudState();
  const shouldShow =
    st.visible &&
    st.opacity > 0.015 &&
    sceneManager.getActiveScene() === 'meteor' &&
    !epilogueActive &&
    storyAct !== 'INTRO' &&
    storyAct !== 'INTRO_OPENING';

  if (!shouldShow) {
    if (!cosmicPlaqueHudEl.classList.contains('hidden')) {
      cosmicPlaqueHudEl.classList.add('hidden');
    }
    return;
  }

  if (st.index !== lastCosmicPlaqueIdx) {
    lastCosmicPlaqueIdx = st.index;
    cosmicPlaqueHudEl.style.setProperty('--plaque-accent', st.accentHex);
    if (cosmicPlaqueMetaEl) {
      cosmicPlaqueMetaEl.textContent = `${String(st.index + 1).padStart(2, '0')} / ${st.total}  ·  ${st.scaleBadge}`;
    }
    if (cosmicPlaqueTitleEl) cosmicPlaqueTitleEl.textContent = st.title;
    if (cosmicPlaqueSubEl) cosmicPlaqueSubEl.textContent = st.subtitle;
    if (cosmicPlaqueFactEl) cosmicPlaqueFactEl.textContent = st.fact;
  }

  cosmicPlaqueHudEl.classList.remove('hidden');
  const pxX = (st.screenX * getViewW()) / 100;
  const pxY = (st.screenY * getViewH()) / 100;
  const scale = 0.94 + 0.06 * st.opacity;
  cosmicPlaqueHudEl.style.opacity = st.opacity.toFixed(3);
  cosmicPlaqueHudEl.style.transform = `translate3d(${pxX.toFixed(1)}px, ${pxY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
}
const epilogueAct1El = document.getElementById('epilogue-act-1');
const epilogueAct2El = document.getElementById('epilogue-act-2');
const epilogueAct3El = document.getElementById('epilogue-act-3');
const epilogueDividerEl = document.getElementById('epilogue-divider');
const epilogueSigEl = document.getElementById('epilogue-sig');
const btnEpilogueReturn = document.getElementById('btn-epilogue-return');
const dockRevealHandle = document.getElementById('dock-reveal-handle');
const lyricsBarEl = document.getElementById('lyrics-bar');
const lyricsZhEl = document.getElementById('lyrics-zh');
const lyricsEnEl = document.getElementById('lyrics-en');
const blessingFocusLayerEl = document.getElementById('blessing-focus-layer');

// Edition-specific Opening Card & Quick-Wish Customization:
// - Classroom Edition: keeps "To: 期末汇报现场的老师与同学们" & classroom quick wish; disables BGM & lyrics subtitles.
// - Website Edition: universal clean opening card (no teacher/student note); full BGM + bilingual subtitles.
if (introToEl) {
  if (IS_CLASSROOM_EDITION) {
    introToEl.textContent = 'To: 期末汇报现场的老师与同学们';
    introToEl.style.display = '';
  } else {
    introToEl.textContent = '';
    introToEl.style.display = 'none';
  }
}
const primaryWishChipEl = document.getElementById('wish-chip-primary');
if (primaryWishChipEl && IS_CLASSROOM_EDITION) {
  primaryWishChipEl.dataset.wish = '2027 期末每一科稳拿高分';
  primaryWishChipEl.textContent = '+ 期末满分';
}
let codeCascadeEnabled = true;
const blessingFocusBackdropEl = document.getElementById('blessing-focus-backdrop');
const blessingFocusCardEl = document.getElementById('blessing-focus-card');
const blessingFocusTextEl = document.getElementById('blessing-focus-text');
let lastLyricIdx = -2;
let lyricSwitchTimer: number | null = null;
let lastLyricCheckMs = 0;
let lastLyricLayoutKey = '';
let lastFocusOverlayText = '';
let lastFocusOverlayVisible = false;
let lastStatusPillText = '';
let lastCamGestureText = '';

// ================= Auto-Hiding Bottom Cinema Dock Controller (Hover bottom edge or tap handle!) =================
let dockOpen = false;
let dockPinned = false;
let dockHideTimer: number | null = null;

function isAnyDockPanelOpen(): boolean {
  return (
    !sheepPopover.classList.contains('hidden') ||
    !paramsDrawer.classList.contains('hidden') ||
    !customModal.classList.contains('hidden')
  );
}

function setDockOpen(open: boolean, autoHideAfterMs = 0) {
  if (dockHideTimer !== null) {
    window.clearTimeout(dockHideTimer);
    dockHideTimer = null;
  }
  dockOpen = open;
  bottomDock.classList.toggle('dock-open', open);
  dockRevealHandle?.classList.toggle('dock-active', open);
  meteorTouchControls?.classList.toggle('dock-open', open);
  ceremonyHud.classList.toggle('dock-open', open);
  if (open) {
    window.setTimeout(() => liquidGlass.refresh(), 90);
    if (autoHideAfterMs > 0 && !dockPinned) {
      dockHideTimer = window.setTimeout(() => {
        if (!dockPinned && !isAnyDockPanelOpen() && !bottomDock.matches(':hover')) {
          setDockOpen(false);
        }
      }, autoHideAfterMs);
    }
  }
}

dockRevealHandle?.addEventListener('click', (e) => {
  e.stopPropagation();
  setDockOpen(!dockOpen, isMobileDevice ? 4800 : 2800);
});
dockRevealHandle?.addEventListener('mouseenter', () => setDockOpen(true));

bottomDock.addEventListener('mouseenter', () => {
  if (dockHideTimer !== null) {
    window.clearTimeout(dockHideTimer);
    dockHideTimer = null;
  }
  if (!dockOpen) setDockOpen(true);
});
bottomDock.addEventListener('mouseleave', () => {
  if (!dockPinned && !isAnyDockPanelOpen()) {
    dockHideTimer = window.setTimeout(() => {
      if (!dockPinned && !isAnyDockPanelOpen() && !bottomDock.matches(':hover')) {
        setDockOpen(false);
      }
    }, 1100);
  }
});

// Desktop bottom-edge proximity hover summons Dock smoothly; leaving retracts it!
window.addEventListener('pointermove', (e) => {
  if (isMobileDevice || storyAct === 'INTRO' || storyAct === 'INTRO_OPENING' || epilogueActive) return;
  if (e.clientY >= window.innerHeight - 78) {
    if (!dockOpen) setDockOpen(true);
    else if (dockHideTimer !== null) {
      window.clearTimeout(dockHideTimer);
      dockHideTimer = null;
    }
  } else if (dockOpen && !dockPinned && !isAnyDockPanelOpen() && !bottomDock.matches(':hover')) {
    if (dockHideTimer === null) {
      dockHideTimer = window.setTimeout(() => {
        if (!dockPinned && !isAnyDockPanelOpen() && !bottomDock.matches(':hover')) {
          setDockOpen(false);
        }
      }, 900);
    }
  }
});

function updateBilingualLyricsOverlay(nowMs: number) {
  if (!lyricsBarEl || !lyricsZhEl || !lyricsEnEl) return;
  if (!LYRICS_ENABLED_IN_EDITION) {
    if (lastLyricLayoutKey !== 'HIDDEN') {
      lastLyricLayoutKey = 'HIDDEN';
      lyricsBarEl.classList.add('hidden');
    }
    return;
  }
  // Throttle to ~12Hz (80ms) + dirty-check classes -> ZERO redundant DOM writes on 98% of frames!
  if (nowMs - lastLyricCheckMs < 80) return;
  lastLyricCheckMs = nowMs;

  const playing = soundEngine.isBgmPlaying();
  // Show large, unobstructed bilingual subtitles whenever BGM is playing after Intro (steps aside during Epilogue!)
  const shouldShow = playing && storyAct !== 'INTRO' && storyAct !== 'INTRO_OPENING' && !epilogueActive;
  if (!shouldShow) {
    if (lastLyricLayoutKey !== 'HIDDEN') {
      lastLyricLayoutKey = 'HIDDEN';
      lyricsBarEl.classList.add('hidden');
    }
    return;
  }
  // Always stay in the lower-middle zone (NEVER top!) while lifting cleanly above any active bottom UI!
  const ceremonyVisible = !ceremonyHud.classList.contains('hidden');
  const popoverVisible = !sheepPopover.classList.contains('hidden');
  const meteorBarVisible =
    sceneManager.getActiveScene() === 'meteor' &&
    !meteorTouchControls?.classList.contains('hidden');

  const layoutKey = `${popoverVisible ? 1 : 0}${ceremonyVisible ? 1 : 0}${meteorBarVisible ? 1 : 0}${dockOpen ? 1 : 0}`;
  if (layoutKey !== lastLyricLayoutKey) {
    lastLyricLayoutKey = layoutKey;
    lyricsBarEl.classList.toggle('above-popover', popoverVisible);
    lyricsBarEl.classList.toggle('above-ceremony', !popoverVisible && ceremonyVisible);
    lyricsBarEl.classList.toggle('raised', !popoverVisible && !ceremonyVisible && meteorBarVisible);
    lyricsBarEl.classList.toggle('dock-open', !popoverVisible && !ceremonyVisible && dockOpen);
  }

  const idx = getLyricCueIndex(soundEngine.getBgmTime());
  if (idx < 0) {
    if (lastLyricIdx !== -2) {
      lastLyricIdx = -2;
      lyricsBarEl.classList.add('hidden');
    }
    return;
  }
  if (lyricsBarEl.classList.contains('hidden')) {
    lyricsBarEl.classList.remove('hidden');
  }
  if (idx !== lastLyricIdx) {
    lastLyricIdx = idx;
    const cue = BGM_LYRICS[idx];
    if (lyricSwitchTimer !== null) window.clearTimeout(lyricSwitchTimer);
    lyricsBarEl.classList.add('switching');
    lyricSwitchTimer = window.setTimeout(() => {
      lyricsZhEl.textContent = cue.zh;
      lyricsEnEl.textContent = cue.en;
      lyricsBarEl.classList.remove('switching');
    }, 130);
  }
}

/** Sync the GPU Gaussian-Blur backdrop & delicate luminous Retina text card 1:1 with the 3D curved arc! */
function updateBlessingFocusOverlay() {
  if (!blessingFocusLayerEl || !blessingFocusBackdropEl || !blessingFocusCardEl || !blessingFocusTextEl) return;
  const st = sceneManager.getFocusedBlessingOverlay(camera);
  if (!st.visible) {
    if (lastFocusOverlayVisible) {
      lastFocusOverlayVisible = false;
      blessingFocusLayerEl.classList.add('hidden');
    }
    return;
  }
  if (!lastFocusOverlayVisible) {
    lastFocusOverlayVisible = true;
    blessingFocusLayerEl.classList.remove('hidden');
  }
  if (st.text !== lastFocusOverlayText) {
    lastFocusOverlayText = st.text;
    blessingFocusTextEl.textContent = st.text;
    // Delicate, warm luminous glow tuned so text glows gently WITHOUT losing crispness!
    const glowMain = st.isCustom ? 'rgba(253, 224, 71, 0.58)' : `${st.glowHex}88`;
    const glowSoft = st.isCustom ? 'rgba(251, 191, 36, 0.28)' : `${st.glowHex}40`;
    blessingFocusTextEl.style.setProperty('--focus-glow', glowMain);
    blessingFocusTextEl.style.setProperty('--focus-glow-soft', glowSoft);
  }
  const t = st.t;
  const scale = 0.54 + 0.46 * t;
  const cardAlpha = Math.min(1, t * 4.5);
  blessingFocusBackdropEl.style.opacity = (t * 0.96).toFixed(3);
  blessingFocusCardEl.style.opacity = cardAlpha.toFixed(3);
  blessingFocusCardEl.style.transform = `translate3d(${st.screenX.toFixed(1)}px, ${st.screenY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
}

let epilogueActive = false;
let epilogueTimers: number[] = [];

function clearEpilogueTimers() {
  for (const id of epilogueTimers) window.clearTimeout(id);
  epilogueTimers = [];
}

function cancelCosmicEpilogue() {
  clearEpilogueTimers();
  epilogueActive = false;
  soundEngine.setDucked(false);
  cosmicEpilogueEl?.classList.add('hidden');
  cosmicEpilogueEl?.classList.remove('warm-glow');
  epilogueAct1El?.classList.remove('show');
  epilogueAct2El?.classList.remove('show');
  epilogueAct3El?.classList.remove('show');
  epilogueDividerEl?.classList.remove('show');
  epilogueSigEl?.classList.remove('show');
  if (storyAct !== 'INTRO') dockRevealHandle?.classList.remove('hidden');
}

function finishCosmicEpilogueAndLoop() {
  if (!epilogueActive) return;
  clearEpilogueTimers();
  epilogueActive = false;
  soundEngine.setDucked(false);

  // Fade epilogue text softly out while the CAMERA FOLLOWS THE GOLDEN COMET in C² Third-Person POV
  // diving straight out of the Grand Cosmic Panorama back into Stage 2 Cosmic Blessing Star-Sea!
  cosmicEpilogueEl?.classList.add('hidden');
  cosmicEpilogueEl?.classList.remove('warm-glow');
  epilogueAct1El?.classList.remove('show');
  epilogueAct2El?.classList.remove('show');
  epilogueAct3El?.classList.remove('show');
  epilogueDividerEl?.classList.remove('show');
  epilogueSigEl?.classList.remove('show');

  if (sceneManager.getActiveScene() === 'meteor') {
    flyCometBackToStarSea(3.5, true);
  } else {
    dockRevealHandle?.classList.remove('hidden');
    glideToRealm('starfield', true);
  }
}

function startCosmicEpilogue() {
  if (epilogueActive) return;
  clearEpilogueTimers();
  epilogueActive = true;
  soundEngine.setDucked(true);
  updateMeteorSteerVisual(false);
  setDockOpen(false);
  dockRevealHandle?.classList.add('hidden');
  meteorTouchControls?.classList.add('hidden');
  codeCascadeEl?.classList.add('hidden');
  btnBackVillage.classList.add('hidden');
  setStatusPill('✨ 宇宙终章 · 敬畏星海，也热爱此刻人间');
  try {
    soundEngine.playChime();
  } catch {
    // ignore audio policy
  }

  cosmicEpilogueEl?.classList.remove('hidden');
  cosmicEpilogueEl?.classList.remove('warm-glow');
  epilogueAct1El?.classList.remove('show');
  epilogueAct2El?.classList.remove('show');
  epilogueAct3El?.classList.remove('show');
  epilogueDividerEl?.classList.remove('show');
  epilogueSigEl?.classList.remove('show');
  window.setTimeout(() => liquidGlass.refresh(), 80);

  // Act 1 (0.45s -> 4.1s): "930 亿光年之外，宇宙沉默无边。"
  epilogueTimers.push(window.setTimeout(() => epilogueAct1El?.classList.add('show'), 450));
  epilogueTimers.push(window.setTimeout(() => epilogueAct1El?.classList.remove('show'), 4050));

  // Act 2 (4.6s -> 8.5s): "望见宏大的尽头，不是为了自卑，而是终于可以释然。"
  epilogueTimers.push(
    window.setTimeout(() => {
      epilogueAct2El?.classList.add('show');
      try {
        soundEngine.playChime();
      } catch {
        // ignore
      }
    }, 4600)
  );
  epilogueTimers.push(window.setTimeout(() => epilogueAct2El?.classList.remove('show'), 8450));

  // Act 3 (9.0s -> 15.0s): Warm hearth glow + Editorial Serif Statement + Hairline Divider + Signature (ZERO overlap!)
  epilogueTimers.push(
    window.setTimeout(() => {
      cosmicEpilogueEl?.classList.add('warm-glow');
      epilogueAct3El?.classList.add('show');
    }, 9000)
  );
  epilogueTimers.push(
    window.setTimeout(() => {
      epilogueDividerEl?.classList.add('show');
      epilogueSigEl?.classList.add('show');
    }, 10500)
  );

  // Seamless one-take cinema glide back into Stage 2 Cosmic Blessing Star-Sea!
  epilogueTimers.push(window.setTimeout(() => finishCosmicEpilogueAndLoop(), 15200));
}

btnEpilogueReturn?.addEventListener('click', (e) => {
  e.stopPropagation();
  soundEngine.unlock();
  finishCosmicEpilogueAndLoop();
});

function updateMeteorSteerVisual(active: boolean, sx = 0, sy = 0) {
  if (!meteorSteerIndicator) return;
  meteorSteerIndicator.classList.toggle('hidden', !active);
  if (active && meteorSteerDot) {
    meteorSteerDot.style.transform = `translate(${(sx * 48).toFixed(1)}px, ${(sy * 48).toFixed(1)}px)`;
  }
}

const isMobileDevice =
  /Android|iPhone|iPad|iPod|Mobile|MicroMessenger|HarmonyOS/i.test(navigator.userAgent) ||
  window.innerWidth <= 768 ||
  (navigator.maxTouchPoints > 0 && Math.min(window.screen.width, window.screen.height) <= 920);

// ================= App & Story State =================
let storyAct: StoryAct = 'INTRO';
let introFistCharged = false;
let countdownTarget = 5;
let finaleFistCharged = false;
let storyTimers: number[] = [];

let activeSheep: SheepId = 'xiyangyang';
let sheepCycleIndex = 0; // Cycles through all 6 sheep automatically on every expand -> gather!
let shouldAdvanceSheepOnNextGather = false;
let isGatheredToSheep = false; // Gather (✊成羊) vs expand (🖐星海浏览)
let invertSwipe = false;
let toastTimer: number | null = null;
let autoFireworkTimer = 0;

const params: FireworkParams = {
  quality: isMobileDevice ? 'medium' : 'high',
  density: isMobileDevice ? 0.9 : 1.0,
  gravity: 1.0,
  speed: 1.0,
  trail: 1.0,
  palette: 'classic',
  autoFireworks: true,
  lanternsEnabled: true,
  sculptureEnabled: true,
};

const customConfig: CustomConfig = {
  recipient: IS_CLASSROOM_EDITION ? '期末汇报现场的老师与同学们' : '2027 丁未羊年星河旅人',
  signature: '来自青青草原的 2027 祝福',
  letter:
    '2027 丁未羊年，你好。\n愿你眼里有星河，心中有热爱，\n像喜羊羊般聪慧顺遂，奔赴的每一场山海都值得！',
  extraBlessings: [],
};

// ================= Three.js Core + HDR Cinema UnrealBloom Post-Processing =================
// antialias: false eliminates redundant 4x full-screen MSAA backbuffer resolve on OutputPass quad (huge GPU win!)
// On mobile TBDR GPUs (Adreno/Mali/Apple), preserveDrawingBuffer: false eliminates a full-frame GMEM->RAM copy every frame!
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  alpha: false,
  preserveDrawingBuffer: !isMobileDevice,
});
renderer.setClearColor(0x030616, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
// Unified ACES Filmic exposure across Desktop & Mobile so every scene looks 100% identical!
renderer.toneMappingExposure = 1.0;
initDiagnosticLogger(renderer.getContext());
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  setDiagEnv('WebGLContext', 'LOST');
  diagError('WEBGL', 'webglcontextlost triggered (likely mobile GPU VRAM pressure)');
});
canvas.addEventListener('webglcontextrestored', () => {
  setDiagEnv('WebGLContext', 'RESTORED');
  diagLog('WEBGL', 'webglcontextrestored');
});

const scene = new THREE.Scene();
// near = 1.0 (5x higher 24-bit Z-buffer depth precision at Wolf Castle -> ZERO architecture Z-fighting flicker!)
const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 1.0, 280);

// Use HalfFloatType ONLY when WebGL2 + EXT_color_buffer_half_float are genuinely supported on desktop;
// use UnsignedByteType on mobile & legacy WebGL1/WebView (100% compatible, zero HalfFloat black-screen!)
const canUseHalfFloatFbo =
  !isMobileDevice &&
  renderer.capabilities.isWebGL2 &&
  Boolean(renderer.extensions.has('EXT_color_buffer_half_float'));
const composerTarget = new THREE.WebGLRenderTarget(
  Math.max(1, window.innerWidth),
  Math.max(1, window.innerHeight),
  {
    type: canUseHalfFloatFbo ? THREE.HalfFloatType : THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  }
);
const composer = new EffectComposer(renderer, composerTarget);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * 0.5)), Math.max(1, Math.floor(window.innerHeight * 0.5))),
  0.34,
  0.36,
  0.86
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);
let composerHealthy = true;

// Mount Qyin Liquid Glass 3.0 (desktop: full live WebGL refraction; mobile: zero-stall GPU-composited Apple glass!)
const liquidGlass = initLiquidGlass(canvas, { lightweight: isMobileDevice });

let adaptiveDprCap = 1.5;
let lowFpsStreak = 0;

function applyQualityPixelRatio(quality: QualityLevel, resetAdaptive = true) {
  // Optimal DPR ceiling: keeps mobile Retina text sharp (1.45x medium, 1.5x high) while capping fillrate!
  const baseMaxDpr = quality === 'low' ? 1.05 : quality === 'medium' ? (isMobileDevice ? 1.45 : 1.3) : 1.5;
  if (resetAdaptive) {
    adaptiveDprCap = baseMaxDpr;
    lowFpsStreak = 0;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, Math.min(baseMaxDpr, adaptiveDprCap));
  renderer.setPixelRatio(dpr);
  composer.setPixelRatio(dpr);
  // CRITICAL: composer.setPixelRatio() resets all pass sizes to full-res; immediately keep bloomPass at 0.5x!
  // Gaussian bloom at half-res looks 100% identical while cutting UnrealBloomPass GPU cost by ~75%!
  bloomPass.setSize(
    Math.max(1, Math.floor(getViewW() * 0.5)),
    Math.max(1, Math.floor(getViewH() * 0.5))
  );
  bloomPass.strength = quality === 'low' ? 0.22 : quality === 'medium' ? 0.28 : 0.35;
  liquidGlass.setPublishInterval(quality === 'low' ? 110 : quality === 'medium' ? 80 : 64);
  fireworkSystem.setPixelRatio(dpr);
  hologramSystem.setPixelRatio(dpr);
  sceneManager.setPixelRatio(dpr);
}

// Smooth One-Take Camera State (continuous cinematic interpolation across ALL acts!)
const camState = {
  yaw: 0.28,
  targetYaw: 0.28,
  pitch: 0.20,
  targetPitch: 0.20,
  radius: 46,
  targetRadius: 46,
  lookX: 0,
  targetLookX: 0,
  lookY: 4.5,
  targetLookY: 4.5,
  lookZ: -10,
  targetLookZ: -10,
  lerpSpeed: 3.2,
  autoOrbit: false,
  velYaw: 0,
  velPitch: 0,
};

// ================= High-Likeness Sheep & Countdown Point Clouds =================
const sheepClouds: Record<SheepId, ShapeCloud> = {
  xiyangyang: { id: 'xiyangyang', points: [] },
  meiyangyang: { id: 'meiyangyang', points: [] },
  lanyangyang: { id: 'lanyangyang', points: [] },
  feiyangyang: { id: 'feiyangyang', points: [] },
  nuanyangyang: { id: 'nuanyangyang', points: [] },
  manyangyang: { id: 'manyangyang', points: [] },
  huitailang: { id: 'huitailang', points: [] },
};
const countdownClouds: Record<string, ShapeCloud> = {
  '5': generateTextCloud('5', '#60a5fa', '#38bdf8', 2400),
  '4': generateTextCloud('4', '#f472b6', '#fbcfe8', 2400),
  '3': generateTextCloud('3', '#fbbf24', '#fef08a', 2400),
  '2': generateTextCloud('2', '#fb923c', '#ef4444', 2400),
  '1': generateTextCloud('1', '#34d399', '#6ee7b7', 2400),
  '2027': generateTextCloud('2027', '#fbbf24', '#f472b6', 3400),
};

// ================= Subsystems =================
const soundEngine = new SoundEngine();
const sceneManager = new SceneManager(scene);
const fireworkSystem = new FireworkSystem(sheepClouds, {
  onLaunch: () => soundEngine.playLaunch(),
  onBurst: (intensity, colorHex) => {
    soundEngine.playBurst(intensity);
    sceneManager.triggerFireworkFlash(colorHex, intensity);
  },
});
const hologramSystem = new HologramSystem();
const gestureEngine = new GestureEngine(webcamVideo, handOverlay);

scene.add(fireworkSystem.group);
scene.add(hologramSystem.group);
hologramSystem.setAnchor(0, 22.4, -9.5, 4.8);
hologramSystem.setEnabled(false);

// ================= Fast Unified Preloader (1.15MB Meshopt Island+Castle + 7 Sheep + Local Gesture AI Pre-Init!) =================
let allAssetsReady = false;
let loadGlbPct = 0;
let loadSheepPct = 0;
let loadGesturePct = window.location.protocol === 'file:' ? 1 : 0;
let gestureStatusNote = '';
const introGestureBtn = document.getElementById('intro-gesture-btn') as HTMLButtonElement | null;

function syncIntroGestureBtn() {
  if (!introGestureBtn) return;
  if (window.location.protocol === 'file:') {
    introGestureBtn.style.display = 'none';
    return;
  }
  if (gestureEngine.isActive()) {
    introGestureBtn.disabled = false;
    introGestureBtn.classList.add('active');
    introGestureBtn.textContent = '✅ 手势已开启（可隔空拆封）';
  } else if (gestureEngine.isModelReady()) {
    introGestureBtn.disabled = false;
    introGestureBtn.classList.remove('active');
    introGestureBtn.textContent = '✋ 开启手势摄像头（已就绪）';
  } else if (loadGesturePct >= 1) {
    introGestureBtn.disabled = false;
    introGestureBtn.classList.remove('active');
    introGestureBtn.textContent = '✋ 重试开启手势摄像头';
  } else {
    introGestureBtn.disabled = true;
    introGestureBtn.classList.remove('active');
    introGestureBtn.textContent = `🤖 手势 AI 初始化 ${Math.round(loadGesturePct * 100)}%…`;
  }
}

function updatePreloadProgress() {
  syncIntroGestureBtn();
  if (allAssetsReady) return;
  const totalPct = Math.min(99, Math.round(loadGlbPct * 48 + loadSheepPct * 17 + loadGesturePct * 35));
  if (introLoaderBarEl) introLoaderBarEl.style.width = `${Math.max(5, totalPct)}%`;
  if (introLoaderTextEl) {
    let stageLabel = '正在加载 3D 羊村浮岛与狼堡模型';
    if (loadGlbPct >= 0.99 && loadSheepPct < 0.99) {
      stageLabel = '正在生成 7 位羊羊烟花星云';
    } else if (loadGlbPct >= 0.99 && loadGesturePct < 0.99) {
      stageLabel = gestureStatusNote || '正在初始化本地手势 AI 模型';
    }
    introLoaderTextEl.textContent = `${stageLabel}… ${totalPct}%`;
  }
}

async function tryAutoStartCameraOnIntro() {
  if (window.location.protocol === 'file:' || gestureEngine.isActive() || !gestureEngine.isModelReady()) return;
  if (!isMobileDevice) {
    await toggleGestureCamera(true);
    syncIntroGestureBtn();
    return;
  }
  try {
    const perms = navigator.permissions as Permissions | undefined;
    if (perms?.query) {
      const st = await perms.query({ name: 'camera' as PermissionName });
      if (st.state === 'granted') {
        await toggleGestureCamera(true);
        syncIntroGestureBtn();
      }
    }
  } catch {
    // Permissions API not supported on iOS Safari; intro gesture button handles 1-tap start cleanly
  }
}

function markAllAssetsReady() {
  if (allAssetsReady) return;
  allAssetsReady = true;
  if (introLoaderBarEl) introLoaderBarEl.style.width = '100%';
  if (introLoaderTextEl) {
    introLoaderTextEl.textContent = gestureEngine.isModelReady()
      ? '✦ 3D 浮岛与本地手势 AI 均已初始化完成！'
      : '✦ 3D 浮岛与烟花资源加载完成！';
  }
  window.setTimeout(() => introLoaderEl?.classList.add('done'), 320);
  envelopeBtn.classList.remove('loading');
  introStartBtn.disabled = false;
  introStartBtn.textContent = '✦ 拆封 2027 星河邀请函';
  syncIntroGestureBtn();

  // Start lazy background preloading of the 27 animated Nailong cutouts NOW (zero bandwidth theft from Castle & Gesture!)
  window.setTimeout(() => {
    void sceneManager.meteorOdyssey.startPreloading();
  }, 350);

  if (isMobileDevice) {
    introHintEl.textContent = gestureEngine.isModelReady()
      ? '✅ 手势 AI 已就绪！可点「✋ 开启手势」隔空拆封，或直接滑动丝带 / 轻触信封启幕'
      : '✨ 加载完毕！向右滑动撕开鎏金丝带或轻触信封启幕';
    setStatusPill('👆 单指拖拽旋转 · 双指缩放 · 手势 AI 已就绪');
    void tryAutoStartCameraOnIntro();
  } else {
    introHintEl.textContent = '✨ 加载完毕！✊ 握拳蓄力再 🖐 张开拆封 · 或滑动丝带 / 轻触启幕';
    window.setTimeout(() => {
      void sceneManager.warmUpGPU(renderer, camera);
      void tryAutoStartCameraOnIntro();
    }, 180);
  }
}

introGestureBtn?.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (gestureEngine.isActive()) {
    await toggleGestureCamera(false);
  } else {
    await toggleGestureCamera(true);
  }
  syncIntroGestureBtn();
});

// Preload & initialize local MediaPipe HandLandmarker model IMMEDIATELY on boot (BOTH mobile & desktop!)
const gestureReadyPromise: Promise<boolean> =
  window.location.protocol === 'file:'
    ? Promise.resolve(false)
    : Promise.race([
        gestureEngine
          .preloadModel((msg, pct) => {
            gestureStatusNote = msg;
            if (typeof pct === 'number') {
              loadGesturePct = Math.max(loadGesturePct, Math.min(0.99, pct / 100));
            }
            updatePreloadProgress();
          })
          .then((ok) => {
            loadGesturePct = 1;
            updatePreloadProgress();
            if (allAssetsReady && ok) {
              void tryAutoStartCameraOnIntro();
            }
            return ok;
          }),
        new Promise<boolean>((resolve) =>
          window.setTimeout(() => {
            if (loadGesturePct < 1) {
              diagWarn('GESTURE', 'Intro gesture pre-init exceeded 18s cap; unlocking envelope while gesture continues');
              loadGesturePct = 1;
              updatePreloadProgress();
            }
            resolve(false);
          }, 18000)
        ),
      ]);

// ================= Portrait-to-Landscape Mobile Guidance + Software Landscape Engine =================
const rotateGuideEl = document.getElementById('rotate-landscape-guide');
const btnExitSoftLandscape = document.getElementById('btn-exit-soft-landscape');
let landscapeGuideDismissed = false;

function setSoftLandscape(enabled: boolean) {
  if (softLandscapeActive === enabled) return;
  softLandscapeActive = enabled;
  document.documentElement.classList.toggle('soft-landscape', enabled);
  btnExitSoftLandscape?.classList.toggle('hidden', !enabled);
  // Reset any manually dragged PiP inline coordinates so it re-docks cleanly in the new orientation
  camPipDragged = false;
  camPip.style.left = '';
  camPip.style.top = '';
  camPip.style.right = '';
  camPip.style.bottom = '';
  resize();
  syncLandscapeGuide();
}

function syncLandscapeGuide() {
  // If user physically turned off system rotation lock and rotated into real landscape, auto-exit software landscape!
  if (softLandscapeActive && window.innerWidth > window.innerHeight) {
    setSoftLandscape(false);
    return;
  }
  if (!rotateGuideEl) return;
  const isPortraitPhone =
    !softLandscapeActive &&
    isMobileDevice &&
    window.innerWidth < window.innerHeight &&
    window.innerWidth <= 820;
  const showGuide = isPortraitPhone && !landscapeGuideDismissed;
  rotateGuideEl.classList.toggle('hidden', !showGuide);
  document.body.classList.toggle('has-rotate-guide', showGuide);
}

btnExitSoftLandscape?.addEventListener('click', (e) => {
  e.stopPropagation();
  setSoftLandscape(false);
  if (document.fullscreenElement && document.exitFullscreen) {
    void document.exitFullscreen().catch(() => {});
  }
});

document.getElementById('btn-dismiss-landscape')?.addEventListener('click', (e) => {
  e.stopPropagation();
  landscapeGuideDismissed = true;
  syncLandscapeGuide();
});

document.getElementById('btn-try-landscape')?.addEventListener('click', async (e) => {
  e.stopPropagation();
  // Layer 1: Try native fullscreen + OS orientation lock first
  try {
    const rootEl = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
    if (!document.fullscreenElement) {
      if (rootEl.requestFullscreen) await rootEl.requestFullscreen();
      else if (rootEl.webkitRequestFullscreen) rootEl.webkitRequestFullscreen();
    }
    const orient = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
    if (orient?.lock) {
      await orient.lock('landscape');
    }
  } catch {
    // Expected on iOS Safari, WeChat, or Android when System Rotation Lock is enabled!
  }

  // Layer 2: Verify after 280ms whether OS actually rotated; if still portrait (rotation lock ON / WeChat / iOS),
  // seamlessly engage Software Landscape Mode so the user STILL gets true widescreen landscape immediately!
  window.setTimeout(() => {
    if (window.innerWidth > window.innerHeight) {
      syncLandscapeGuide();
      resize();
    } else {
      setSoftLandscape(true);
      showWhisper('📱 已启用强制横屏（不受系统方向锁定影响，左上角可退回竖屏）', 2800);
    }
  }, 280);
});
syncLandscapeGuide();

const introDiagBarEl = document.getElementById('intro-diag-bar');
const introWeChatTipEl = document.getElementById('intro-wechat-tip');
if (introWeChatTipEl && isWeChatOrQQBrowser()) {
  introWeChatTipEl.classList.remove('hidden');
  diagLog('ENV', 'Detected WeChat/QQ built-in browser; showing system-browser guidance');
}

// Show compact diagnostic copy/retry helper under the loader ONLY if loading takes > 8s (zero clutter on fast loads!)
const slowLoadTimer = window.setTimeout(() => {
  if (!allAssetsReady) {
    introDiagBarEl?.classList.remove('hidden');
    diagWarn('LOAD', 'Asset preloading exceeded 8s; surfaced diagnostic copy/retry bar');
  }
}, 8000);

function startVillageModelLoad(): Promise<boolean> {
  return sceneManager
    .tryLoadBlenderModel(renderer, (ratio) => {
      loadGlbPct = ratio;
      updatePreloadProgress();
    })
    .then((ok) => {
      loadGlbPct = 1;
      updatePreloadProgress();
      if (!ok) {
        introDiagBarEl?.classList.remove('hidden');
      }
      return ok;
    })
    .catch((err) => {
      diagError('LOAD', 'startVillageModelLoad rejected', err);
      loadGlbPct = 1;
      updatePreloadProgress();
      introDiagBarEl?.classList.remove('hidden');
      return false;
    });
}

const glbReadyPromise = startVillageModelLoad();

// Clear slow-load timer as soon as preloader completes smoothly
Promise.all([glbReadyPromise]).then((results) => {
  if (results[0]) window.clearTimeout(slowLoadTimer);
});

let camPipDragged = false;

function clampCamPipToViewport() {
  if (!camPipDragged || camPip.classList.contains('hidden')) return;
  const vw = getViewW();
  const vh = getViewH();
  const pipW = camPip.offsetWidth || 144;
  const pipH = camPip.offsetHeight || 88;
  const curLeft = parseFloat(camPip.style.left) || 0;
  const curTop = parseFloat(camPip.style.top) || 0;
  const maxLeft = Math.max(8, vw - pipW - 8);
  const maxTop = Math.max(8, vh - pipH - 8);
  const nextLeft = THREE.MathUtils.clamp(curLeft, 8, maxLeft);
  const nextTop = THREE.MathUtils.clamp(curTop, 8, maxTop);
  camPip.style.left = `${Math.round(nextLeft)}px`;
  camPip.style.top = `${Math.round(nextTop)}px`;
  camPip.style.right = 'auto';
  camPip.style.bottom = 'auto';
}

function resize() {
  const w = getViewW();
  const h = getViewH();
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;
  // Adaptive Portrait FOV: widens smoothly on vertical phone screens so Island + Wolf Castle + Waterfalls fit 100%!
  camera.fov = aspect < 0.85 ? 64 : 54;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  applyQualityPixelRatio(params.quality);
  liquidGlass.refresh();
  syncLandscapeGuide();
  clampCamPipToViewport();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => window.setTimeout(resize, 150));
resize();

// ================= Spatial-Spreading Sky Firework Slot Picker (ZERO repeated spots!) =================
const SKY_FIREWORK_SECTORS: Array<{ xMin: number; xMax: number; yMin: number; yMax: number; zMin: number; zMax: number }> = [
  { xMin: -25.0, xMax: -16.5, yMin: 17.5, yMax: 24.5, zMin: -20.0, zMax: -11.5 }, // Far Left
  { xMin: 16.5, xMax: 25.0, yMin: 17.5, yMax: 24.5, zMin: -20.0, zMax: -11.5 },   // Far Right
  { xMin: -13.5, xMax: -5.5, yMin: 21.5, yMax: 27.5, zMin: -24.0, zMax: -14.0 },  // Mid-High Left
  { xMin: 5.5, xMax: 13.5, yMin: 21.5, yMax: 27.5, zMin: -24.0, zMax: -14.0 },    // Mid-High Right
  { xMin: -5.0, xMax: 5.0, yMin: 24.5, yMax: 29.0, zMin: -25.0, zMax: -16.0 },    // High Crown Center
  { xMin: -21.0, xMax: 21.0, yMin: 18.5, yMax: 25.5, zMin: -28.0, zMax: -22.0 },  // Deep Panoramic Arc
];
const recentFireworkSectors: number[] = [];

function pickVariedSkyTarget(): THREE.Vector3 {
  const candidates = SKY_FIREWORK_SECTORS.map((_, idx) => idx).filter(
    (idx) => !recentFireworkSectors.includes(idx)
  );
  const pickedIdx = candidates[Math.floor(Math.random() * candidates.length)];
  recentFireworkSectors.push(pickedIdx);
  if (recentFireworkSectors.length > 2) recentFireworkSectors.shift();

  const s = SKY_FIREWORK_SECTORS[pickedIdx];
  return new THREE.Vector3(
    s.xMin + Math.random() * (s.xMax - s.xMin),
    s.yMin + Math.random() * (s.yMax - s.yMin),
    s.zMin + Math.random() * (s.zMax - s.zMin)
  );
}

// ================= Helper Utilities =================
function showWhisper(text: string, durationMs = 2400) {
  stageToastTitle.textContent = text;
  stageToast.classList.remove('hidden');
  if (toastTimer !== null) clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => stageToast.classList.add('hidden'), durationMs);
}

function setStatusPill(text: string) {
  if (text === lastStatusPillText) return;
  lastStatusPillText = text;
  topPillText.textContent = text;
}

function clearStoryTimers() {
  for (const t of storyTimers) clearTimeout(t);
  storyTimers = [];
}

function screenNormTo3D(nx: number, ny: number, dist = 24): THREE.Vector3 {
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1)), camera);
  return camera.position.clone().addScaledVector(raycaster.ray.direction, dist);
}

function applyPalette(palette: PaletteId) {
  params.palette = palette;
  sceneManager.setPaletteMood(palette);
  document.querySelectorAll('#palette-switcher .color-dot').forEach((dot) => {
    dot.classList.toggle('active', (dot as HTMLElement).dataset.palette === palette);
  });
}

const REALM_ORDER: SceneId[] = ['village', 'starfield', 'meteor'];

/**
 * Video-2 Core Interaction:
 * - Gather (✊): Pulls surrounding blessings inward & converges central particles into glowing 3D Sheep!
 * - Expand (🖐): Blasts an expanding 3D shockwave ring + bursts sheep into fireworks + spreads all 36 unique blessings!
 */
function setGatheredState(gathered: boolean, withBurst = true) {
  const wasGathered = isGatheredToSheep;
  const inCosmos = sceneManager.getActiveScene() === 'starfield';
  isGatheredToSheep = gathered;
  sceneManager.setBlessingsGathered(gathered);
  btnMorphLabel.textContent = gathered ? '展开星海' : '收拢成羊';

  if (gathered) {
    sceneManager.clearFocusedBlessing();

    if (inCosmos) {
      // Auto-cycle sheep shape cleanly on every Expand -> Gather round (喜羊羊 -> 美羊羊 -> 懒羊羊 -> 沸羊羊 -> 暖羊羊 -> 慢羊羊)!
      if (shouldAdvanceSheepOnNextGather) {
        sheepCycleIndex = (sheepCycleIndex + 1) % MAIN_SHEEP_ORDER.length;
        activeSheep = MAIN_SHEEP_ORDER[sheepCycleIndex];
        btnSheepLabel.textContent = SHEEP_PROFILES[activeSheep].name;
        buildSheepPicker();
        shouldAdvanceSheepOnNextGather = false;
      }

      // PURE-TYPOGRAPHY 1296-TILE (44x44) PROTOTYPE SHEEP CALLIGRAM — ZERO blinding center explosion!
      sceneManager.syncBlessingTargetsToSheep(sheepClouds[activeSheep], 9.5);
      hologramSystem.setEnabled(false);
      camState.autoOrbit = false;
      camState.lerpSpeed = 3.2;
      camState.targetYaw = 0;
      camState.targetPitch = 0.03;
      // Clean kinetic dolly framing without any obscuring shockwave flash
      camState.targetRadius = 27.2;
      soundEngine.playChime();
      showWhisper(`✨ 千福成羊 · 祝福语拼成「${SHEEP_PROFILES[activeSheep].name}」（移动拳头可360°观赏）`, 2600);
    } else {
      hologramSystem.setEnabled(true);
      hologramSystem.morphToSheep(activeSheep, sheepClouds, 4.4);
      soundEngine.playChime();
      showWhisper(`🐑 星尘凝形「${SHEEP_PROFILES[activeSheep].name}」`, 1800);
    }
  } else {
    // Mark that the next Gather in Cosmic Star-Sea should reveal the next Sheep in rotation!
    if (inCosmos && wasGathered) {
      shouldAdvanceSheepOnNextGather = true;
    }
    if (withBurst) {
      if (!inCosmos) {
        const origin = new THREE.Vector3(0, 12.2, -4.5);
        hologramSystem.explodeOutward();
        fireworkSystem.burstSheepImmediate(activeSheep, origin, 6.2, camState.yaw, params);
      } else {
        // Pure silky expansion of all 369 blessings without any center explosion obstructing the sheep!
        hologramSystem.setEnabled(false);
        camState.autoOrbit = true;
        camState.lerpSpeed = 3.2;
        camState.targetRadius = 23.0;
        showWhisper('🌌 银河祝福绽放 · 满天不重样暖心短句（👌 OK 利落霸屏）', 2600);
      }
      window.setTimeout(() => {
        if (!isGatheredToSheep && storyAct === 'STAR_SEA') hologramSystem.setEnabled(false);
      }, 1060);
    } else {
      hologramSystem.setEnabled(false);
    }
  }
}

btnGotoScale?.addEventListener('click', () => {
  soundEngine.unlock();
  soundEngine.playCelebrationChord();
  sceneManager.meteorOdyssey.jumpToCosmicScalePhase((label) => {
    showWhisper(label, 3800);
    setStatusPill('🪐 流星正穿行宇宙尺度长廊 · 🖐 张手控向 · ✊ 曲速加速');
  });
});

function syncCodeCascadeVisibility() {
  if (!codeCascadeEl) return;
  const sc = sceneManager.getActiveScene();
  // Show subtle left-side scrolling code ONLY when enabled in Custom modal & in Village Castle / Meteor Odyssey
  const show =
    codeCascadeEnabled &&
    !hudMinimalMode &&
    !epilogueActive &&
    storyAct !== 'INTRO' &&
    storyAct !== 'INTRO_OPENING' &&
    (sc === 'village' || sc === 'meteor');
  codeCascadeEl.classList.toggle('hidden', !show);
}

function flyCometToStarSea(durationSec = 2.45, fromFireworks = false) {
  if (sceneManager.meteorOdyssey.isCometTransitionActive()) return;
  if (epilogueActive) cancelCosmicEpilogue();
  clearStoryTimers();
  storyAct = 'STAR_SEA';
  ceremonyHud.classList.add('hidden');
  isGatheredToSheep = false;
  shouldAdvanceSheepOnNextGather = false;
  sceneManager.setBlessingsGathered(false);
  btnMorphLabel.textContent = '收拢成羊';
  hologramSystem.setEnabled(false);
  meteorTouchControls?.classList.add('hidden');
  codeCascadeEl?.classList.add('hidden');
  updateMeteorSteerVisual(false);

  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const cometStart = fromFireworks
    ? new THREE.Vector3(-3.5, 16.5, -12.0)
    : camera.position.clone().addScaledVector(camFwd, 15.0).add(new THREE.Vector3(-2.5, 2.5, 0));
  const starSeaCenter = new THREE.Vector3(0, 32.0, -4.0);
  const portraitMul = camera.aspect < 0.85 ? 1.22 : 1.0;
  const targetR = 23.0 * portraitMul;
  const endCamPos = new THREE.Vector3(
    0,
    32.0 + Math.sin(0.04) * targetR,
    Math.cos(0.04) * targetR - 4.0 + 5.0
  );

  fireworkSystem.spawnInteractiveStardust(cometStart, 0x38bdf8, true);
  if (fromFireworks) {
    fireworkSystem.spawnShockwaveRing(cometStart, 0xfbbf24);
  }
  try {
    soundEngine.playChime();
  } catch {
    // ignore audio policy
  }

  meteorCamBlend = 1.0;
  showWhisper('☄️ 跟随金色彗星 · 一镜跃升进入 2027 宇宙祝福星海', 3200);
  setStatusPill('☄️ 金色彗星引航 · 正在跃升至宇宙祝福星海');

  sceneManager.beginVillageCometAscent(
    cometStart,
    camera.position.clone(),
    finalCamLook.clone(),
    starSeaCenter,
    endCamPos,
    () => {
      camState.yaw = camState.targetYaw = 0;
      camState.pitch = camState.targetPitch = 0.04;
      camState.radius = camState.targetRadius = 23.0;
      camState.lookX = camState.targetLookX = 0;
      camState.lookY = camState.targetLookY = 32.0;
      camState.lookZ = camState.targetLookZ = -4.0;
      meteorCamBlend = 0;
      glideToRealm('starfield', true);
      setGatheredState(false, false);
      fireworkSystem.spawnInteractiveStardust(starSeaCenter, 0xfef08a, true);
      try {
        soundEngine.playChime();
      } catch {
        // ignore audio policy
      }
      showWhisper('🌌 宇宙祝福星海 · 🖐 张手滑动 · 👌 OK 霸屏 · ✊ 握拳成羊 · 👍 进御星巡游', 4200);
      setStatusPill('🖐 张手滑动 | 👌 OK 霸屏 | ✊ 握拳成羊 | 👍 御星巡游 | 👎 回浮岛');
    },
    durationSec
  );
}

function flyCometBackToStarSea(durationSec = 2.35, fromEpilogue = false) {
  if (sceneManager.meteorOdyssey.isCometTransitionActive()) return;
  if (epilogueActive) cancelCosmicEpilogue();
  clearStoryTimers();
  storyAct = 'STAR_SEA';
  ceremonyHud.classList.add('hidden');
  isGatheredToSheep = false;
  shouldAdvanceSheepOnNextGather = false;
  sceneManager.setBlessingsGathered(false);
  btnMorphLabel.textContent = '收拢成羊';
  hologramSystem.setEnabled(false);
  meteorTouchControls?.classList.add('hidden');
  codeCascadeEl?.classList.add('hidden');
  updateMeteorSteerVisual(false);

  const starSeaCenter = new THREE.Vector3(0, 32.0, -4.0);
  const portraitMul = camera.aspect < 0.85 ? 1.22 : 1.0;
  const targetR = 23.0 * portraitMul;
  const endCamPos = new THREE.Vector3(
    0,
    32.0 + Math.sin(0.04) * targetR,
    Math.cos(0.04) * targetR - 4.0 + 5.0
  );

  try {
    soundEngine.playChime();
  } catch {
    // ignore audio policy
  }
  meteorCamBlend = 1.0;
  showWhisper(
    fromEpilogue
      ? '☄️ 跟随彗星视角 · 穿越浩瀚全景归返 2027 宇宙祝福星海'
      : '☄️ 跟随金色彗星 · 丝滑重返 2027 宇宙祝福星海',
    3200
  );
  setStatusPill('☄️ 彗星归航中 · 丝滑重返宇宙祝福星海');

  sceneManager.beginReturnToStarSea(
    starSeaCenter,
    endCamPos,
    durationSec,
    camera.position.clone(),
    finalCamLook.clone(),
    () => {
      camState.yaw = camState.targetYaw = 0;
      camState.pitch = camState.targetPitch = 0.04;
      camState.radius = camState.targetRadius = 23.0;
      camState.lookX = camState.targetLookX = 0;
      camState.lookY = camState.targetLookY = 32.0;
      camState.lookZ = camState.targetLookZ = -4.0;
      meteorCamBlend = 0;

      dockRevealHandle?.classList.remove('hidden');
      glideToRealm('starfield', true);
      fireworkSystem.spawnInteractiveStardust(starSeaCenter, 0xfef08a, true);
      try {
        soundEngine.playChime();
      } catch {
        // ignore audio policy
      }
      showWhisper(
        fromEpilogue
          ? '🌌 带着释然归来 · 欢迎回到 2027 宇宙祝福星海'
          : '🌌 宇宙祝福星海 · 🖐 张手滑屏 · 👌 OK 霸屏 · ✊ 握拳成羊',
        3400
      );
      setStatusPill('🌌 宇宙祝福星海 | 🖐 张手滑屏 | 👌 OK 霸屏 | ✊ 握拳成羊');
    }
  );
}

function flyCometBackToVillage() {
  if (sceneManager.meteorOdyssey.isCometTransitionActive()) return;
  if (epilogueActive) cancelCosmicEpilogue();
  clearStoryTimers();
  storyAct = 'STAR_SEA';
  ceremonyHud.classList.add('hidden');
  sceneManager.clearFocusedBlessing();
  isGatheredToSheep = false;
  sceneManager.setBlessingsGathered(false);
  btnMorphLabel.textContent = '收拢成羊';
  hologramSystem.setEnabled(false);
  btnBackVillage.classList.add('hidden');
  meteorTouchControls?.classList.add('hidden');
  codeCascadeEl?.classList.add('hidden');
  updateMeteorSteerVisual(false);

  const camFwd = new THREE.Vector3();
  camera.getWorldDirection(camFwd);
  const cometStart = camera.position.clone().addScaledVector(camFwd, 12.0);
  const villageTarget = new THREE.Vector3(0, 11.5, -10.0);
  const endLook = new THREE.Vector3(0, 5.4, -10.0);

  const portraitDistMul = camera.aspect < 0.85 ? 1.28 : 1.0;
  const effR = 40.5 * portraitDistMul;
  const endCamPos = new THREE.Vector3(
    Math.sin(0.14) * Math.cos(0.08) * effR,
    5.4 + Math.sin(0.08) * effR,
    Math.cos(0.14) * Math.cos(0.08) * effR - 10.0 + 5.0
  );

  fireworkSystem.spawnInteractiveStardust(cometStart, 0xfbbf24, true);
  try {
    soundEngine.playChime();
  } catch {
    // ignore audio policy
  }
  const descendingFromStarfield = sceneManager.getActiveScene() === 'starfield';
  meteorCamBlend = 1.0;
  showWhisper(
    descendingFromStarfield
      ? '☄️ 跟随金色彗星俯冲归返 · 直降脚下羊村大门与狼堡浮岛！'
      : '☄️ 跟随金色彗星归返 · 18,000 粒子光雕重塑天空浮岛与狼堡！',
    3200
  );
  setStatusPill(
    descendingFromStarfield
      ? '☄️ 金色彗星俯冲 · 丝滑回到天空浮岛'
      : '☄️ 金色彗星引航 · 粒子重塑天空浮岛与狼堡'
  );

  sceneManager.beginCometDescentToVillage(
    cometStart,
    camera.position.clone(),
    finalCamLook.clone(),
    villageTarget,
    endCamPos,
    endLook,
    () => {
      if (descendingFromStarfield) {
        // Island is already continuously visible below -> fire a warm golden starlight shockwave without hiding it!
        fireworkSystem.spawnShockwaveRing(new THREE.Vector3(0, 12.0, -10.0), 0xfbbf24);
      } else {
        // Returning from Stage 3 deep space -> ignite the full 18,000-particle cyber-blueprint reveal!
        sceneManager.triggerVillageMaterialization();
      }
      try {
        soundEngine.playChime();
      } catch {
        // ignore audio policy
      }
    },
    () => {
      camState.yaw = camState.targetYaw = 0.14;
      camState.pitch = camState.targetPitch = 0.08;
      camState.radius = camState.targetRadius = 40.5;
      camState.lookX = camState.targetLookX = 0;
      camState.lookY = camState.targetLookY = 5.4;
      camState.lookZ = camState.targetLookZ = -10.0;
      meteorCamBlend = 0;
      glideToRealm('village', true);
      showWhisper('🏰 欢迎回到羊村大门 × 狼堡天空浮岛（抬头即是祝福星海）', 2800);
      setStatusPill('🏰 天空浮岛（羊村 · 狼堡） | 点击夜空/孔明灯放烟花 | 👍 保持0.6秒去星海');
    }
  );
}

function glideToRealm(realm: SceneId, skipCometTransition = false) {
  const prevRealm = sceneManager.getActiveScene();
  // Prevent overlapping or interrupted transitions while a C² comet flight is already in progress!
  if (!skipCometTransition && sceneManager.meteorOdyssey.isCometTransitionActive()) {
    return;
  }

  // Unified One-Take Comet Transitions Across ALL 3 Scenes (ZERO hard cuts, ZERO jumps!):
  if (!skipCometTransition && storyAct !== 'INTRO' && storyAct !== 'INTRO_OPENING') {
    // 1) Stage 2 (Star-Sea) or Stage 3 (Meteor) -> Stage 1 (Village): Comet Descent + Particle Reveal
    if (realm === 'village' && (prevRealm === 'starfield' || prevRealm === 'meteor')) {
      flyCometBackToVillage();
      return;
    }
    // 2) Stage 1 (Village) -> Stage 2 (Star-Sea): Blazing Comet Ascent
    if (realm === 'starfield' && prevRealm === 'village') {
      flyCometToStarSea(2.4, false);
      return;
    }
    // 3) Stage 3 (Meteor) -> Stage 2 (Star-Sea): Smooth Comet Return Flight (ZERO 1-frame Nailong/Planet pop!)
    if (realm === 'starfield' && prevRealm === 'meteor') {
      flyCometBackToStarSea(2.35, false);
      return;
    }
  }

  if (epilogueActive) {
    cancelCosmicEpilogue();
  }
  // CRITICAL BUGFIX: Unconditionally dismiss Countdown/Ceremony HUD whenever leaving Village or entering any other realm!
  if (realm !== 'village') {
    clearStoryTimers();
    if (storyAct === 'COUNTDOWN' || storyAct === 'FINALE_CHARGE' || storyAct === 'FIREWORK_SHOW') {
      storyAct = 'STAR_SEA';
    }
    ceremonyHud.classList.add('hidden');
  }

  if (realm === 'meteor') {
    // Awaken the comet directly ahead of the live camera -> 0.000mm camera teleport, 0.000mm sky/galaxy jump!
    sceneManager.beginMeteorFromLiveCamera(camera.position.clone(), finalCamLook.clone());
    meteorCamBlend = 1.0;
  } else {
    sceneManager.setActiveScene(realm);
  }
  updateCeremonyUI();
  syncCodeCascadeVisibility();
  camState.lerpSpeed = 1.65;
  camState.targetLookX = 0;
  if (realm === 'village') {
    btnRealmLabel.textContent = '祝福星海';
    btnBackVillage.classList.add('hidden');
    meteorTouchControls?.classList.add('hidden');
    // Place countdown hologram high in clear sky cleanly ABOVE Wolf Castle's twin spires (zero occlusion on mobile!)
    hologramSystem.setAnchor(0, 22.4, -9.5, 4.8);
    camState.autoOrbit = false;
    camState.targetYaw = 0.14;
    camState.targetPitch = 0.08;
    camState.targetRadius = 40.5;
    camState.targetLookY = 5.4;
    camState.targetLookZ = -10.0;
  } else if (realm === 'starfield') {
    btnRealmLabel.textContent = '御星巡游';
    btnBackVillage.classList.remove('hidden');
    meteorTouchControls?.classList.add('hidden');
    hologramSystem.setEnabled(false);
    hologramSystem.setAnchor(0, 32.0, -4.0, 6.2);
    camState.autoOrbit = !isGatheredToSheep;
    camState.targetPitch = 0.04;
    camState.targetRadius = isGatheredToSheep ? 26.5 : 23.0;
    camState.targetLookY = 32.0;
    camState.targetLookZ = -4.0;
  } else {
    // Scene 3: Unified Continuous Meteor Odyssey (27 Animated Nailongs -> Zero-Cut Flight Through 12 High-Craft 3D Cosmic Scales!)
    btnRealmLabel.textContent = '天空浮岛';
    btnBackVillage.classList.remove('hidden');
    meteorTouchControls?.classList.remove('hidden');
    meteorWarpHeld = false;
    btnMeteorWarp?.classList.remove('active');
    sceneManager.clearFocusedBlessing();
    isGatheredToSheep = false;
    sceneManager.setBlessingsGathered(false);
    btnMorphLabel.textContent = '收拢成羊';
    hologramSystem.setEnabled(false);
    camState.autoOrbit = false;
    meteorFistTracking = false;
    sceneManager.meteorOdyssey.setSteeringInput(0, 0);
    sceneManager.meteorOdyssey.setWarpBoost(false);
    showWhisper(
      isMobileDevice
        ? '☄️ 御星巡游 · 单指拖动控向 · 27 只动图奶龙播完无缝穿越 12 级宇宙尺度！'
        : '☄️ 御星巡游 · 🖐 五指张开直控（手放哪边飞哪边）· ✊ 曲速加速 · 播完无缝穿越宇宙尺度！',
      4400
    );
    setStatusPill(
      isMobileDevice
        ? '☄️ 御星巡游 | 单指拖动控向 | ⚡ 曲速加速 | 🪐 跃迁宇宙尺度'
        : '☄️ 御星巡游 | 🖐 五指张开直控 | ✊ 曲速加速 | 👎 保持回星海'
    );
  }
  // Note: liveBackdrop.publish(nowMs) already updates visible Qyin Liquid Glass lenses seamlessly;
  // skipping unnecessary global liquidGlass.refresh() eliminates the simultaneous UI chrome blink on scene switch!
  if (realm !== 'meteor') updateMeteorSteerVisual(false);
}

// ================= SEAMLESS ONE-TAKE 4-ACT CINEMATIC CHOREOGRAPHY =================
const COUNTDOWN_META: Record<number, { sheep: SheepId; palette: PaletteId; hint: string }> = {
  5: { sheep: 'xiyangyang', palette: 'classic', hint: '比出 5（🖐 五指张开）' },
  4: { sheep: 'meiyangyang', palette: 'sakura', hint: '比出 4（🖖 四指）' },
  3: { sheep: 'lanyangyang', palette: 'classic', hint: '比出 3（🤟 三指）' },
  2: { sheep: 'feiyangyang', palette: 'crimson', hint: '比出 2（✌️ 两指）' },
  1: { sheep: 'manyangyang', palette: 'aurora', hint: '比出 1（☝️ 单指）' },
};

function updateCeremonyUI() {
  const inVillage = sceneManager.getActiveScene() === 'village';
  if (storyAct === 'COUNTDOWN' && inVillage) {
    ceremonyHud.classList.remove('hidden');
    const meta = COUNTDOWN_META[countdownTarget];
    ceremonyPrompt.textContent = isMobileDevice
      ? `倒计时 ${countdownTarget}：${meta.hint}`
      : `倒计时 ${countdownTarget}：请${meta.hint}（或按 ${countdownTarget}）`;
    document.querySelectorAll('#ceremony-steps .c-step').forEach((el) => {
      const s = Number((el as HTMLElement).dataset.step);
      el.classList.toggle('active', s === countdownTarget);
      el.classList.toggle('done', s > countdownTarget && s !== 0);
    });
  } else if (storyAct === 'FINALE_CHARGE' && inVillage) {
    ceremonyHud.classList.remove('hidden');
    ceremonyPrompt.textContent = finaleFistCharged
      ? '⚡ 蓄力完成！立刻 🖐 张开五指引爆烟花！'
      : '✊ 请握拳收拢蓄力 → 再 🖐 张开引爆烟花';
    document.querySelectorAll('#ceremony-steps .c-step').forEach((el) => {
      const s = Number((el as HTMLElement).dataset.step);
      el.classList.toggle('done', s >= 1);
      el.classList.toggle('active', s === 0);
    });
  } else {
    ceremonyHud.classList.add('hidden');
  }
}

function startCountdownAct() {
  clearStoryTimers();
  storyAct = 'COUNTDOWN';
  countdownTarget = 5;
  finaleFistCharged = false;
  isGatheredToSheep = false;
  meteorCamBlend = 0;
  sceneManager.setBlessingsGathered(false);
  glideToRealm('village', true);
  // Gently lift gaze so both Wolf Castle and the elevated sky countdown numerals above it sit symmetrically in view!
  camState.targetLookY = camera.aspect < 0.85 ? 10.6 : 7.2;
  hologramSystem.setEnabled(false);
  updateCeremonyUI();
  setStatusPill('🎆 倒计时 5→1');
}

function triggerCountdownStep(num: number) {
  if (storyAct !== 'COUNTDOWN' || num !== countdownTarget) return;
  soundEngine.unlock();
  const meta = COUNTDOWN_META[num];
  activeSheep = meta.sheep;

  soundEngine.playCountdownTick(num);
  applyPalette(meta.palette);
  hologramSystem.setEnabled(true);
  hologramSystem.morphToCloud(countdownClouds[String(num)], 'text', 5.6);
  showWhisper(`🎆 倒计时 ${num}`, 900);
  setStatusPill(`🎆 倒计时 ${num} → ${num > 1 ? num - 1 : '握拳蓄力'}`);

  fireworkSystem.launchClassicFirework(new THREE.Vector3(-10.5, 14.5, -10.5), meta.palette);
  fireworkSystem.launchClassicFirework(new THREE.Vector3(10.5, 14.5, -10.5), meta.palette);

  if (num > 1) {
    countdownTarget = num - 1;
    updateCeremonyUI();
  } else {
    // Keep the giant glowing "1" crisply intact while the user is still holding ☝️ 1!
    // Only collapse into the golden charge orb when the user actually clenches their fist (✊)!
    const t = window.setTimeout(() => {
      if (storyAct !== 'COUNTDOWN') return;
      storyAct = 'FINALE_CHARGE';
      finaleFistCharged = false;
      updateCeremonyUI();
      setStatusPill('✊ 握拳收拢蓄力 → 🖐 张开引爆');
    }, 650);
    storyTimers.push(t);
  }
}

/**
 * ACT 3 -> ACT 4 SEAMLESS ONE-TAKE FINALE:
 * 1) Blasts 2027 shockwave + Five-Sheep Fireworks while camera dynamically tracks & glides upward!
 * 2) Without ANY cut, camera continues ascending smoothly right into the 36-unique-blessing 3D Star-Sea!
 */
function runFireworkShowIntoStarSea() {
  clearStoryTimers();
  storyAct = 'FIREWORK_SHOW';
  finaleFistCharged = false;
  updateCeremonyUI();
  soundEngine.unlock();
  soundEngine.playCelebrationChord();
  applyPalette('classic');
  setStatusPill('🎆 2027 五羊烟花齐放');

  // 1. Shockwave + Giant 2027 burst soaring above Wolf Castle's twin spires!
  const burstOrigin = new THREE.Vector3(0, 21.5, -11.5);
  hologramSystem.explodeOutward();
  storyTimers.push(window.setTimeout(() => hologramSystem.setEnabled(false), 1020));
  fireworkSystem.spawnShockwaveRing(burstOrigin, 0xfbbf24);
  fireworkSystem.burstTextImmediate(countdownClouds['2027'], burstOrigin, 6.4, camState.yaw, params);
  showWhisper('🎆 HAPPY 2027 · 喜气羊羊', 3200);

  // Camera smoothly tilts up & begins tracking the panoramic sky show above Wolf Castle!
  camState.lerpSpeed = 2.2;
  camState.targetPitch = 0.05;
  camState.targetLookX = 0;
  camState.targetLookY = 18.2;
  camState.targetRadius = 35.0;

  // 2. Choreographed Neon Line + Particle 6-Sheep Hero Showcase across 6 DISTINCT Panoramic Sky Zones!
  const paradeTargets: Array<{ id: SheepId; x: number; y: number; z: number; yawFollow: number; lookX: number; lookY: number }> = [
    { id: 'xiyangyang', x: -19.5, y: 21.5, z: -14.0, yawFollow: -0.26, lookX: -8.0, lookY: 18.8 },
    { id: 'meiyangyang', x: 18.5, y: 23.5, z: -15.5, yawFollow: 0.25, lookX: 7.5, lookY: 20.2 },
    { id: 'lanyangyang', x: -9.5, y: 26.2, z: -19.0, yawFollow: -0.14, lookX: -4.0, lookY: 21.8 },
    { id: 'feiyangyang', x: 21.5, y: 20.5, z: -12.5, yawFollow: 0.28, lookX: 8.5, lookY: 18.5 },
    { id: 'nuanyangyang', x: -17.5, y: 25.0, z: -21.0, yawFollow: -0.22, lookX: -7.0, lookY: 21.2 },
    { id: 'manyangyang', x: 7.5, y: 26.8, z: -17.5, yawFollow: 0.12, lookX: 3.5, lookY: 22.4 },
  ];

  paradeTargets.forEach((item, idx) => {
    const t = window.setTimeout(() => {
      fireworkSystem.launchSheepFirework(item.id, new THREE.Vector3(item.x, item.y, item.z), 7.4);
      fireworkSystem.launchClassicFirework(
        new THREE.Vector3(-item.x * 0.9, item.y - 1.5, -16.5),
        params.palette
      );
      camState.lerpSpeed = 2.0;
      camState.targetYaw = item.yawFollow;
      camState.targetLookX = item.lookX;
      camState.targetLookY = item.lookY;
      camState.targetPitch = 0.06;
      camState.targetRadius = 31.0;
    }, 1050 + idx * 1450);
    storyTimers.push(t);
  });

  // 3. BLAZING COMET-POV ASCENT from Floating Sky Island straight into Stage 2 Cosmic Blessing Star-Sea (ZERO cut!)
  const ascentT = window.setTimeout(() => {
    flyCometToStarSea(3.4, true);
  }, 9650);
  storyTimers.push(ascentT);
}

function runAutoPlayCeremony() {
  clearStoryTimers();
  if (storyAct !== 'COUNTDOWN') startCountdownAct();
  const nums: number[] = [];
  for (let n = countdownTarget; n >= 1; n--) nums.push(n);
  nums.forEach((n, i) => {
    storyTimers.push(window.setTimeout(() => triggerCountdownStep(n), i * 1250));
  });
  storyTimers.push(
    window.setTimeout(() => {
      finaleFistCharged = true;
      hologramSystem.setChargeOrbMode();
      soundEngine.playChime();
      updateCeremonyUI();
    }, nums.length * 1250 + 500)
  );
  storyTimers.push(
    window.setTimeout(() => runFireworkShowIntoStarSea(), nums.length * 1250 + 1450)
  );
}

// ================= ACT 0: Midnight-Sapphire Velvet & Gold-Foil Ribbon Envelope (Drag-Tear Ribbon / Click Seal / ✊→🖐) =================
const ribbonTrack = document.getElementById('ribbon-track') as HTMLElement | null;
const ribbonFill = document.getElementById('ribbon-fill') as HTMLElement | null;
const ribbonCue = document.getElementById('ribbon-cue') as HTMLElement | null;
const waxSealKnob = document.getElementById('wax-seal-knob') as HTMLElement | null;
let ribbonProgress = 0;
let ribbonDragging = false;
let ribbonStartX = 0;
let ribbonMaxDrag = 240;

function setEnvelopeRibbonVisual(val: number) {
  ribbonProgress = THREE.MathUtils.clamp(val, 0, 1);
  if (ribbonFill) {
    ribbonFill.style.width = `${(ribbonProgress * 100).toFixed(1)}%`;
  }
  if (waxSealKnob) {
    const trackW = ribbonTrack ? Math.max(120, ribbonTrack.clientWidth - 96) : 220;
    waxSealKnob.style.transform = `translate(${(ribbonProgress * trackW).toFixed(1)}px, -50%) scale(${(1 + ribbonProgress * 0.08).toFixed(3)})`;
  }
  if (ribbonCue) {
    ribbonCue.style.opacity = String(Math.max(0, 0.94 - ribbonProgress * 1.4));
  }
  envelopeBtn.classList.toggle('charged', ribbonProgress > 0.25 || introFistCharged);
}

// 3D magnetic mouse tilt + smooth drag-to-tear golden silk ribbon!
envelopeBtn.addEventListener('pointermove', (e) => {
  if (storyAct !== 'INTRO') return;
  const pt = mapClientPoint(e.clientX, e.clientY);
  if (ribbonDragging) {
    const dx = Math.max(0, pt.x - ribbonStartX);
    const prog = THREE.MathUtils.clamp(dx / Math.max(90, ribbonMaxDrag * 0.65), 0, 1);
    setEnvelopeRibbonVisual(prog);
    if (prog >= 0.88) {
      ribbonDragging = false;
      void openInvitation();
    }
    return;
  }
  if (!softLandscapeActive) {
    const r = envelopeBtn.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -14;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 16;
    envelopeBtn.style.transform = `perspective(1000px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.02)`;
  }
});
envelopeBtn.addEventListener('pointerleave', () => {
  if (!ribbonDragging) envelopeBtn.style.transform = '';
});
envelopeBtn.addEventListener('pointerdown', (e) => {
  if (storyAct !== 'INTRO' || !allAssetsReady) return;
  const pt = mapClientPoint(e.clientX, e.clientY);
  ribbonDragging = true;
  ribbonStartX = pt.x;
  ribbonMaxDrag = ribbonTrack ? Math.max(120, ribbonTrack.clientWidth - 88) : 200;
});
const finishEnvelopePointer = (viewX?: number) => {
  if (!ribbonDragging) return;
  ribbonDragging = false;
  if (storyAct !== 'INTRO' || !allAssetsReady) return;
  // Zero deadzone! Any tap OR right-drag opens cleanly on iOS/Android/WeChat (only explicit left-cancel resets)
  const cancelledLeft = typeof viewX === 'number' && viewX - ribbonStartX < -32;
  if (!cancelledLeft) {
    openInvitation();
  }
};
window.addEventListener('pointerup', (e) => finishEnvelopePointer(mapClientPoint(e.clientX, e.clientY).x));
window.addEventListener('pointercancel', () => finishEnvelopePointer());
// Direct click & touchend safety fallbacks so mobile Safari/WeChat NEVER misses a tap!
envelopeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (storyAct === 'INTRO' && allAssetsReady) openInvitation();
});

function openInvitation() {
  if (storyAct !== 'INTRO' || !allAssetsReady) return;
  // Lock into INTRO_OPENING while the grand envelope unfolds so hand gesture '5' NEVER prematurely skips countdown 5!
  storyAct = 'INTRO_OPENING';
  ribbonDragging = false;
  setEnvelopeRibbonVisual(1.0);
  try {
    soundEngine.allowBgmAndStart();
    soundEngine.playCelebrationChord();
  } catch {
    // Never let mobile audio policy block opening the invitation!
  }

  envelopeBtn.classList.add('opening');
  camState.lerpSpeed = 1.6;
  camState.targetYaw = 0.14;
  camState.targetPitch = 0.08;
  camState.targetRadius = 40.5;
  camState.targetLookY = 5.4;
  camState.targetLookZ = -10.0;

  // Strictly wait until the giant velvet envelope has unfolded & revealed the 2027 golden card before
  // launching the single golden seed spark & 18,000-particle castle/island drawing animation!
  window.setTimeout(() => {
    introOverlay.classList.add('hidden');
    sceneManager.triggerVillageMaterialization();
    fireworkSystem.spawnShockwaveRing(new THREE.Vector3(0, 12.0, -10.0), 0xfbbf24);
    fireworkSystem.spawnShockwaveRing(new THREE.Vector3(0, 12.0, -10.0), 0x38bdf8);
    fireworkSystem.launchClassicFirework(pickVariedSkyTarget(), 'classic');
    fireworkSystem.launchClassicFirework(pickVariedSkyTarget(), 'aurora');
  }, 1900);

  window.setTimeout(() => {
    topPill.classList.remove('hidden');
    bottomDock.classList.remove('hidden');
    dockRevealHandle?.classList.remove('hidden');
    // Keep bottom dock cleanly retracted by default for pure cinema immersion (hover bottom edge or tap handle to summon!)
    setDockOpen(false);
    lastActionMs = performance.now() + 450; // Brief grace buffer so open-hand unseal never accidentally triggers 5
    startCountdownAct();
    window.setTimeout(() => liquidGlass.refresh(), 100);
    // On mobile, warm up cosmic GPU textures cleanly AFTER intro completes so opening tap is 100% instant!
    if (isMobileDevice) {
      window.setTimeout(() => void sceneManager.warmUpGPU(renderer, camera), 800);
    }
  }, 2200);
}

introStartBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  openInvitation();
});
introStartBtn.addEventListener(
  'touchend',
  (e) => {
    e.preventDefault();
    openInvitation();
  },
  { passive: false }
);

// Ceremony fallback buttons
document.querySelectorAll('#ceremony-steps .c-step').forEach((btn) => {
  btn.addEventListener('click', () => {
    const s = Number((btn as HTMLElement).dataset.step);
    if (storyAct === 'COUNTDOWN' && s === countdownTarget) triggerCountdownStep(s);
    else if (storyAct === 'FINALE_CHARGE' && s === 0) runFireworkShowIntoStarSea();
  });
});
btnCeremonyNext.addEventListener('click', () => {
  if (storyAct === 'COUNTDOWN') triggerCountdownStep(countdownTarget);
  else if (storyAct === 'FINALE_CHARGE') runFireworkShowIntoStarSea();
});
btnCeremonyAuto.addEventListener('click', () => runAutoPlayCeremony());
btnCeremonySkip.addEventListener('click', () => {
  clearStoryTimers();
  storyAct = 'STAR_SEA';
  ceremonyHud.classList.add('hidden');
  updateCeremonyUI();
  shouldAdvanceSheepOnNextGather = false;
  glideToRealm('starfield');
  setGatheredState(false, false);
  showWhisper('🌌 宇宙祝福星海 · 🖐 张手滑动 · 👌 OK 丝滑霸屏 · ✊ 握拳成羊可转视角 · 👎 返回浮岛', 3800);
  setStatusPill('🖐 张手滑动 | 👌 OK 霸屏 | ✊ 握拳成羊转视角 | 👎 返回浮岛');
});

// ================= Sheep Picker Popover =================
function buildSheepPicker() {
  sheepSelector.innerHTML = '';
  for (const id of ALL_CHARACTER_ORDER) {
    const profile = SHEEP_PROFILES[id];
    const cloud = sheepClouds[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sheep-chip ${activeSheep === id ? 'active' : ''}`;
    const iconHtml = cloud.avatarDataUrl
      ? `<img src="${cloud.avatarDataUrl}" alt="${profile.name}" />`
      : `<span>🐑</span>`;
    btn.innerHTML = `${iconHtml}<span>${profile.name}</span>`;
    btn.addEventListener('click', () => {
      activeSheep = id;
      const cyclePos = MAIN_SHEEP_ORDER.indexOf(id);
      if (cyclePos >= 0) sheepCycleIndex = cyclePos;
      shouldAdvanceSheepOnNextGather = false;
      btnSheepLabel.textContent = profile.name;
      sheepPopover.classList.add('hidden');
      buildSheepPicker();
      const inCosmos = sceneManager.getActiveScene() === 'starfield';
      sceneManager.syncBlessingTargetsToSheep(sheepClouds[id], 9.2);
      if (!inCosmos) {
        hologramSystem.setEnabled(true);
        hologramSystem.morphToSheep(id, sheepClouds, 4.4);
        fireworkSystem.launchSheepFirework(id, pickVariedSkyTarget(), 7.2);
      } else {
        hologramSystem.setEnabled(false);
        if (isGatheredToSheep) {
          fireworkSystem.spawnShockwaveRing(
            new THREE.Vector3(0, 32.0, -4.5),
            new THREE.Color(profile.primaryColor).getHex()
          );
          soundEngine.playChime();
        }
      }
      showWhisper(`🐑 丝滑切换为 ${profile.name}`, 1500);
    });
    sheepSelector.appendChild(btn);
  }
}

// Route left mascot image through Mainland-China CDN mirrors as well (when online)
const mascotImgEl = document.getElementById('code-cascade-mascot') as HTMLImageElement | null;
if (mascotImgEl && !mascotImgEl.src.startsWith('data:')) {
  const mascotUrls = getAcceleratedAssetUrls('nailong/nl_27_bobbaby.webp');
  if (mascotUrls.length > 1) {
    let mIdx = 0;
    mascotImgEl.onerror = () => {
      mIdx++;
      if (mIdx < mascotUrls.length) mascotImgEl.src = mascotUrls[mIdx];
    };
    mascotImgEl.src = mascotUrls[0];
  }
}

const sheepReadyPromise = loadAllSheepClouds((done, total) => {
  loadSheepPct = Math.min(0.98, done / Math.max(1, total));
  updatePreloadProgress();
}).then((loaded) => {
  for (const id of ALL_CHARACTER_ORDER) sheepClouds[id] = loaded[id];
  sceneManager.syncBlessingTargetsToSheep(sheepClouds[activeSheep], 9.2);
  buildSheepPicker();
  loadSheepPct = 1;
  updatePreloadProgress();
});

// Unlock opening envelope once 1.15MB Meshopt 3D Island+Castle, 7 Sheep & local Gesture AI pre-init complete!
Promise.all([glbReadyPromise, sheepReadyPromise, gestureReadyPromise]).then(() => markAllAssetsReady());
window.setTimeout(() => markAllAssetsReady(), 35000);

// ================= Pure-Skeleton Local Gesture Engine =================
const btnGesture = document.getElementById('btn-gesture')!;
const btnCamExpand = document.getElementById('btn-cam-expand');
const btnCamMirror = document.getElementById('btn-cam-mirror');
const camMirrorBadge = document.getElementById('cam-mirror-badge');

function syncCamMirrorUI(mirrorX: boolean, source?: string) {
  const isBackMode = !mirrorX;
  btnCamMirror?.classList.toggle('back-mode', isBackMode);
  camMirrorBadge?.classList.toggle('back-mode', isBackMode);
  if (camMirrorBadge) {
    camMirrorBadge.textContent = isMobileDevice
      ? isBackMode ? '同向' : '镜像'
      : isBackMode ? '手背·同向' : '手心·镜像';
  }
  if (btnCamMirror) {
    btnCamMirror.title = isBackMode
      ? '当前：手背/同向模式（点击切换为手心/镜像）'
      : '当前：手心/镜像模式（点击切换为手背/同向）';
  }
  if (source === 'auto-back') {
    showWhisper('🪞 已识别到拍手背朝向 · 自动锁定「同向」左右方向', 2400);
  }
}

gestureEngine.setOnMirrorChanged((mirrorX, source) => {
  syncCamMirrorUI(mirrorX, source);
});
syncCamMirrorUI(gestureEngine.getMirrorX());

btnCamMirror?.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
});
btnCamMirror?.addEventListener('click', (e) => {
  e.stopPropagation();
  const nextMirror = gestureEngine.toggleMirrorX();
  showWhisper(
    nextMirror ? '🪞 已切至「手心 · 镜像」模式（自拍/正拍）' : '🪞 已切至「手背 · 同向」模式（背拍）',
    2000
  );
});

let camPipDragging = false;
let camPipDragPointerId = -1;
let camPipStartClientX = 0;
let camPipStartClientY = 0;
let camPipStartLeft = 0;
let camPipStartTop = 0;

btnCamExpand?.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
});

btnCamExpand?.addEventListener('click', (e) => {
  e.stopPropagation();
  camPip.classList.toggle('expanded');
  btnCamExpand.textContent = camPip.classList.contains('expanded') ? '🗗' : '⛶';
  window.setTimeout(clampCamPipToViewport, 280);
});

camPip.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement)?.closest('#btn-cam-expand, #btn-cam-mirror')) return;
  e.stopPropagation();
  camPipDragging = true;
  camPipDragPointerId = e.pointerId;
  const pt = mapClientPoint(e.clientX, e.clientY);
  const startLeft = camPipDragged
    ? parseFloat(camPip.style.left) || 0
    : softLandscapeActive
      ? camPip.offsetLeft
      : camPip.getBoundingClientRect().left;
  const startTop = camPipDragged
    ? parseFloat(camPip.style.top) || 0
    : softLandscapeActive
      ? camPip.offsetTop
      : camPip.getBoundingClientRect().top;
  camPipStartClientX = pt.x;
  camPipStartClientY = pt.y;
  camPipStartLeft = startLeft;
  camPipStartTop = startTop;
  camPip.classList.add('dragging');
  try {
    camPip.setPointerCapture(e.pointerId);
  } catch {
    // ignore on older WebViews
  }
});

camPip.addEventListener('pointermove', (e) => {
  if (!camPipDragging || e.pointerId !== camPipDragPointerId) return;
  e.stopPropagation();
  const pt = mapClientPoint(e.clientX, e.clientY);
  const dx = pt.x - camPipStartClientX;
  const dy = pt.y - camPipStartClientY;
  if (!camPipDragged && Math.hypot(dx, dy) < 4) return;
  camPipDragged = true;
  const pipW = camPip.offsetWidth || 144;
  const pipH = camPip.offsetHeight || 88;
  const maxLeft = Math.max(8, getViewW() - pipW - 8);
  const maxTop = Math.max(8, getViewH() - pipH - 8);
  const nextLeft = THREE.MathUtils.clamp(camPipStartLeft + dx, 8, maxLeft);
  const nextTop = THREE.MathUtils.clamp(camPipStartTop + dy, 8, maxTop);
  camPip.style.left = `${Math.round(nextLeft)}px`;
  camPip.style.top = `${Math.round(nextTop)}px`;
  camPip.style.right = 'auto';
  camPip.style.bottom = 'auto';
});

const endCamPipDrag = (e: PointerEvent) => {
  if (!camPipDragging || e.pointerId !== camPipDragPointerId) return;
  e.stopPropagation();
  camPipDragging = false;
  camPipDragPointerId = -1;
  camPip.classList.remove('dragging');
  try {
    camPip.releasePointerCapture(e.pointerId);
  } catch {
    // ignore
  }
};
camPip.addEventListener('pointerup', endCamPipDrag);
camPip.addEventListener('pointercancel', endCamPipDrag);

async function toggleGestureCamera(forceOn?: boolean) {
  const wantOn = forceOn ?? !gestureEngine.isActive();
  if (!wantOn) {
    gestureEngine.stop();
    camPip.classList.add('hidden');
    btnGesture.classList.remove('active');
    setStatusPill('🖱️ 拖拽旋转 · 点击放烟花或点选祝福');
    return;
  }

  const ok = await gestureEngine.start((msg) => {
    setStatusPill(msg);
    if (storyAct === 'INTRO' && allAssetsReady && !isMobileDevice) introHintEl.textContent = msg;
  });
  if (ok) {
    camPip.classList.remove('hidden');
    btnGesture.classList.add('active');
    syncIntroGestureBtn();
    if (storyAct === 'INTRO' && allAssetsReady) {
      introHintEl.textContent = '✅ 手势已就绪：先 ✊ 握拳蓄力 → 再 🖐 张开拆封（或轻触信封）';
    }
  } else {
    camPip.classList.add('hidden');
    btnGesture.classList.remove('active');
    syncIntroGestureBtn();
    if (storyAct === 'INTRO' && allAssetsReady) {
      introHintEl.textContent = '✨ 轻触信封或向右滑动丝带，开启 2027 羊年星河盛典';
    }
  }
}

btnGesture.addEventListener('click', () => void toggleGestureCamera());

// ================= Rock-Solid 99.9% Reliable Palm-Center Gesture Controller =================
let prevGesture: GestureType = 'NONE';
let lastActionMs = 0;
let lastSceneSwitchMs = 0;
let pinchLocked = false;
let palmTracking = false;
let fistTracking = false;
let meteorFistTracking = false;
let meteorFistAnchorX = 0.5;
let meteorFistAnchorY = 0.5;
let meteorWarpHeld = false;
let prevPalmX = 0.5;
let prevPalmY = 0.5;
let lastTrailMs = 0;

// Deliberate Hold-to-Switch state machine (prevents accidental scene jumps when raising/moving hand!)
const SCENE_SWITCH_HOLD_MS = 580;
let sceneSwitchHoldGesture: 'THUMBS_UP' | 'THUMBS_DOWN' | null = null;
let sceneSwitchHoldStartMs = 0;
let sceneSwitchLockGesture: 'THUMBS_UP' | 'THUMBS_DOWN' | null = null;

function handleLiveGesture(nowMs: number) {
  // Stage-aware gesture whitelist: ONLY enable 1-5 digit counts during Countdown (zero gather false triggers in Star-Sea!)
  gestureEngine.setAllowDigitCounts(storyAct === 'COUNTDOWN');
  const g = gestureEngine.update(nowMs);
  if (!gestureEngine.isActive()) {
    palmTracking = false;
    fistTracking = false;
    sceneSwitchHoldGesture = null;
    sceneSwitchLockGesture = null;
    gestureEngine.setHoldProgress(0, null);
    return;
  }

  if (!g.detected) {
    if (lastCamGestureText !== '伸出手掌即可互动…') {
      lastCamGestureText = '伸出手掌即可互动…';
      camGestureLabel.textContent = lastCamGestureText;
    }
    palmTracking = false;
    fistTracking = false;
    meteorFistTracking = false;
    sceneSwitchHoldGesture = null;
    sceneSwitchLockGesture = null;
    gestureEngine.setHoldProgress(0, null);
    prevGesture = 'NONE';
    updateMeteorSteerVisual(false);
    if (sceneManager.getActiveScene() === 'meteor' && !pointerDown) {
      sceneManager.meteorOdyssey.setSteeringInput(0, 0);
      sceneManager.meteorOdyssey.setWarpBoost(meteorWarpHeld);
    }
    return;
  }

  const gLabel = GESTURE_LABELS[g.gesture];
  if (gLabel !== lastCamGestureText) {
    lastCamGestureText = gLabel;
    camGestureLabel.textContent = gLabel;
  }

  // Clear release lock once user drops thumb gesture
  if (sceneSwitchLockGesture && g.gesture !== sceneSwitchLockGesture) {
    sceneSwitchLockGesture = null;
  }

  if (storyAct === 'INTRO_OPENING') {
    prevGesture = g.gesture;
    return;
  }

  // ACT 0: INTRO (✊ 握拳蓄满丝带 -> 🖐 五指张开撕开丝带拆封!)
  if (storyAct === 'INTRO') {
    if (!allAssetsReady) {
      prevGesture = g.gesture;
      return;
    }
    if (g.gesture === 'FIST' && !introFistCharged) {
      introFistCharged = true;
      setEnvelopeRibbonVisual(0.92);
      soundEngine.playChime();
      introHintEl.textContent = '⚡ 鎏金丝带已蓄力！现在请 🖐 五指张开 拆封启幕！';
    } else if (g.gesture === 'OPEN_PALM' && introFistCharged) {
      introFistCharged = false;
      lastActionMs = nowMs;
      void openInvitation();
    }
    prevGesture = g.gesture;
    return;
  }

  // GLOBAL 3-SCENE SWITCHING (天空浮岛 village ↔ 宇宙祝福星海 starfield ↔ 御星巡游·宇宙尺度 meteor):
  // Requires deliberate 0.58s steady HOLD of 👍 or 👎 (NEVER triggers on Frame 1 or casual hand raise/PEACE_2!)
  if (storyAct !== 'FIREWORK_SHOW') {
    const curScene = sceneManager.getActiveScene();
    const curIdx = REALM_ORDER.indexOf(curScene);
    const isThumbSwitch =
      (g.gesture === 'THUMBS_UP' && curIdx < REALM_ORDER.length - 1) ||
      (g.gesture === 'THUMBS_DOWN' && curIdx > 0);

    if (
      isThumbSwitch &&
      g.gesture !== sceneSwitchLockGesture &&
      nowMs - lastSceneSwitchMs > 2200
    ) {
      const thumbG = g.gesture as 'THUMBS_UP' | 'THUMBS_DOWN';
      if (sceneSwitchHoldGesture !== thumbG) {
        sceneSwitchHoldGesture = thumbG;
        sceneSwitchHoldStartMs = nowMs;
      }
      const heldMs = nowMs - sceneSwitchHoldStartMs;
      const frac = Math.min(1, heldMs / SCENE_SWITCH_HOLD_MS);
      const pct = Math.min(100, Math.round(frac * 100));
      gestureEngine.setHoldProgress(frac, thumbG === 'THUMBS_UP' ? 'UP' : 'DOWN');
      if (heldMs >= 160 && heldMs < SCENE_SWITCH_HOLD_MS) {
        camGestureLabel.textContent =
          thumbG === 'THUMBS_UP'
            ? `👍 保持切换下一场景 ${pct}%…`
            : `👎 保持返回上一场景 ${pct}%…`;
      }
      if (heldMs >= SCENE_SWITCH_HOLD_MS) {
        const targetRealm: SceneId =
          thumbG === 'THUMBS_UP' ? REALM_ORDER[curIdx + 1] : REALM_ORDER[curIdx - 1];
        sceneSwitchHoldGesture = null;
        sceneSwitchLockGesture = thumbG;
        gestureEngine.setHoldProgress(0, null);
        lastSceneSwitchMs = nowMs;
        lastActionMs = nowMs;
        clearStoryTimers();
        storyAct = 'STAR_SEA';
        ceremonyHud.classList.add('hidden');
        updateCeremonyUI();
        hologramSystem.setEnabled(false);
        sceneManager.clearFocusedBlessing();
        shouldAdvanceSheepOnNextGather = false;
        setGatheredState(false, false);
        glideToRealm(targetRealm);
        soundEngine.playChime();

        if (targetRealm === 'starfield') {
          showWhisper('🌌 已切至宇宙祝福星海（🖐 滑屏 · 👌 霸屏 · ✊ 成羊 · 👍 长按切巡游）', 3200);
          setStatusPill('🖐 张手滑动 | 👌 OK 霸屏 | ✊ 握拳成羊 | 👍 保持0.6秒进巡游 | 👎 保持回浮岛');
        } else if (targetRealm === 'village') {
          showWhisper('🏰 已返回羊村大门 × 狼堡天空浮岛（👍 保持0.6秒去星海）', 3000);
          setStatusPill('🏰 天空浮岛（羊村 · 狼堡） | 👍 保持0.6秒切至祝福星海');
        }
        palmTracking = false;
        fistTracking = false;
        prevGesture = g.gesture;
        return;
      }
    } else {
      sceneSwitchHoldGesture = null;
      gestureEngine.setHoldProgress(0, null);
    }
  } else {
    sceneSwitchHoldGesture = null;
    gestureEngine.setHoldProgress(0, null);
  }

  // ACT 1: COUNTDOWN (5 -> 4 -> 3 -> 2 -> 1) — matches both stable gesture & exact 3D fingerCount!
  if (storyAct === 'COUNTDOWN') {
    if (nowMs - lastActionMs > 580) {
      const match =
        g.fingerCount === countdownTarget ||
        (countdownTarget === 5 && g.gesture === 'OPEN_PALM') ||
        (countdownTarget === 4 && g.gesture === 'FINGER_4') ||
        (countdownTarget === 3 && g.gesture === 'FINGER_3') ||
        (countdownTarget === 2 && g.gesture === 'PEACE_2') ||
        (countdownTarget === 1 && g.gesture === 'POINT_1');
      if (match) {
        lastActionMs = nowMs;
        triggerCountdownStep(countdownTarget);
      }
    }
    prevGesture = g.gesture;
    return;
  }

  // ACT 2: FINALE CHARGE (keeps glowing "1" intact while holding ☝️ 1 -> contracts into orb ONLY when user clenches ✊ -> bursts on 🖐!)
  if (storyAct === 'FINALE_CHARGE') {
    if (g.gesture === 'FIST' && !finaleFistCharged) {
      finaleFistCharged = true;
      hologramSystem.setChargeOrbMode();
      soundEngine.playChime();
      updateCeremonyUI();
      setStatusPill('⚡ 已收拢蓄力！立刻 🖐 张开五指引爆烟花');
    } else if (g.gesture === 'OPEN_PALM' && finaleFistCharged && nowMs - lastActionMs > 420) {
      lastActionMs = nowMs;
      runFireworkShowIntoStarSea();
    }
    prevGesture = g.gesture;
    return;
  }

  if (storyAct === 'FIREWORK_SHOW') {
    prevGesture = g.gesture;
    return;
  }

  // SCENE 3 (UNIFIED METEOR ODYSSEY -> COSMIC SCALE FLIGHT):
  // - 🖐 OPEN_PALM (or 4 fingers) = Direct 1:1 Screen-Position Flight Control (hand LEFT -> comet glides LEFT!)
  // - ✊ FIST = Warp Speed Boost
  if (sceneManager.getActiveScene() === 'meteor') {
    palmTracking = false;
    fistTracking = false;
    const mPhase = sceneManager.meteorOdyssey.getPhase();
    if (mPhase === 'EPILOGUE' || mPhase === 'RETURN_FLIGHT') {
      updateMeteorSteerVisual(false);
      prevGesture = g.gesture;
      return;
    }
    const sign = invertSwipe ? -1 : 1;

    if (g.gesture === 'OPEN_PALM' || g.gesture === 'FINGER_4') {
      // Unified 1:1 screen coordinates (auto-calibrated for BOTH front selfie & back-of-hand cameras!):
      // g.palmX < 0.5 (hand LEFT) -> sx < 0 (comet glides LEFT), g.palmX > 0.5 (hand RIGHT) -> sx > 0 (comet glides RIGHT)!
      const sx = THREE.MathUtils.clamp((g.palmX - 0.5) * 2.45 * sign, -1, 1);
      const sy = THREE.MathUtils.clamp((g.palmY - 0.5) * 2.55, -1, 1);
      sceneManager.meteorOdyssey.setSteeringInput(sx, sy);
      sceneManager.meteorOdyssey.setWarpBoost(meteorWarpHeld);
      updateMeteorSteerVisual(true, sx, sy);

      const dirLabel =
        Math.abs(sx) < 0.12 && Math.abs(sy) < 0.12
          ? '🎯 居中直飞'
          : `${sx > 0.12 ? '➡️ 向右飞行' : sx < -0.12 ? '⬅️ 向左飞行' : ''}${sy < -0.12 ? ' ⬆️ 爬升' : sy > 0.12 ? ' ⬇️ 俯冲' : ''}`;
      setStatusPill(`☄️ 🖐 五指张开直控：${dirLabel}（手放哪边流星飞哪边）`);
    } else if (g.gesture === 'FIST') {
      // Fist Warp Boost ALSO supports full 1:1 directional steering so you can curve & weave at warp speed!
      const sx = THREE.MathUtils.clamp((g.palmX - 0.5) * 2.45 * sign, -1, 1);
      const sy = THREE.MathUtils.clamp((g.palmY - 0.5) * 2.55, -1, 1);
      meteorFistTracking = true;
      sceneManager.meteorOdyssey.setSteeringInput(sx, sy);
      sceneManager.meteorOdyssey.setWarpBoost(true);
      updateMeteorSteerVisual(true, sx, sy);

      const dirLabel =
        Math.abs(sx) < 0.12 && Math.abs(sy) < 0.12
          ? '⚡ 居中曲速冲刺'
          : `${sx > 0.12 ? '➡️ 加速右偏' : sx < -0.12 ? '⬅️ 加速左偏' : ''}${sy < -0.12 ? ' ⬆️ 爬升' : sy > 0.12 ? ' ⬇️ 俯冲' : ''}`;
      setStatusPill(`☄️ ✊ 握拳曲速控向：${dirLabel}（移动拳头即可转向）`);
    } else {
      meteorFistTracking = false;
      updateMeteorSteerVisual(false);
      if (!pointerDown) {
        sceneManager.meteorOdyssey.setSteeringInput(0, 0);
        sceneManager.meteorOdyssey.setWarpBoost(meteorWarpHeld);
      }
    }
    prevGesture = g.gesture;
    return;
  }

  // ACT 4 (STAR_SEA / VILLAGE): STRICT GESTURE-OBEDIENT CONTROLLER!
  // 1) OPEN PALM (🖐 五指张开):
  //    - Smoothly returns any OK-zoomed blessing back to the star-sea!
  //    - If gathered as a Sheep, expands all unique blessings back across the organic 360° galaxy!
  //    - Sliding your OPEN PALM smoothly steers the 360° camera to browse & pick other blessings!
  const isOpenHand = g.gesture === 'OPEN_PALM' || g.gesture === 'FINGER_4';
  if (isOpenHand) {
    fistTracking = false;
    if (sceneManager.isFocusingBlessing()) {
      sceneManager.clearFocusedBlessing();
      lastActionMs = nowMs;
      setStatusPill('🖐 五指张开 · 祝福已丝滑归位，滑动视角挑选下一条');
    } else if (isGatheredToSheep && nowMs - lastActionMs > 280) {
      lastActionMs = nowMs;
      setStatusPill('🖐 五指张开 · 展开星海祝福（滑动浏览 · 👌 OK 霸屏 · 👍 御星巡游）');
      setGatheredState(false, true);
    }

    if (!palmTracking) {
      palmTracking = true;
      prevPalmX = g.palmX;
      prevPalmY = g.palmY;
    } else {
      const dx = g.palmX - prevPalmX;
      const dy = g.palmY - prevPalmY;
      if (Math.hypot(dx, dy) > 0.0022) {
        camState.autoOrbit = false;
        camState.lerpSpeed = 5.8;
        const sign = invertSwipe ? -1 : 1;
        const yawDelta = dx * 4.2 * sign;
        const pitchDelta = dy * 2.1;
        const minPitch = sceneManager.getActiveScene() === 'village' ? -0.22 : -0.42;
        camState.targetYaw += yawDelta;
        camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + pitchDelta, minPitch, 0.54);
        camState.velYaw = yawDelta * 0.45;
        camState.velPitch = pitchDelta * 0.38;

        if (nowMs - lastTrailMs > 45) {
          lastTrailMs = nowMs;
          fireworkSystem.spawnInteractiveStardust(screenNormTo3D(g.palmX, g.palmY, 18), 0xfef08a, false);
        }
      }
      prevPalmX = g.palmX;
      prevPalmY = g.palmY;
    }
  } else {
    palmTracking = false;
  }

  // 2) STRICT FIST (✊ held stably 5+ frames):
  //    - Gathers all blessings into the next rotating 44x44 Prototype Sheep!
  //    - Moving your clenched fist left/right/up/down smoothly orbits the 3D camera around the gathered Sheep!
  if (g.gesture === 'FIST') {
    if (!isGatheredToSheep && nowMs - lastActionMs > 280) {
      lastActionMs = nowMs;
      setGatheredState(true, false);
      setStatusPill(`✊ 握拳成羊「${SHEEP_PROFILES[activeSheep].name}」 · 移动拳头可360°旋转视角`);
      fistTracking = true;
      prevPalmX = g.palmX;
      prevPalmY = g.palmY;
    } else if (!fistTracking) {
      fistTracking = true;
      prevPalmX = g.palmX;
      prevPalmY = g.palmY;
    } else {
      const dx = g.palmX - prevPalmX;
      const dy = g.palmY - prevPalmY;
      // Subtle deadzone keeps Sheep steady when fist is still, smooth 360° orbit when moving fist!
      if (Math.hypot(dx, dy) > 0.0032) {
        camState.autoOrbit = false;
        camState.lerpSpeed = 5.4;
        const sign = invertSwipe ? -1 : 1;
        const yawDelta = dx * 3.8 * sign;
        const pitchDelta = dy * 1.9;
        const minPitch = sceneManager.getActiveScene() === 'village' ? -0.22 : -0.36;
        camState.targetYaw += yawDelta;
        camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + pitchDelta, minPitch, 0.46);
        camState.velYaw = yawDelta * 0.42;
        camState.velPitch = pitchDelta * 0.34;

        if (nowMs - lastTrailMs > 55) {
          lastTrailMs = nowMs;
          fireworkSystem.spawnInteractiveStardust(screenNormTo3D(g.palmX, g.palmY, 18), 0xfbbf24, false);
        }
      }
      prevPalmX = g.palmX;
      prevPalmY = g.palmY;
    }
  } else {
    fistTracking = false;
  }

  // 3) OK GESTURE (👌): Smoothly pluck & arc ONE pure glowing blessing right up to fill the screen ("霸屏")!
  if (g.gesture === 'PINCH' && !pinchLocked && !isGatheredToSheep && nowMs - lastActionMs > 420) {
    pinchLocked = true;
    lastActionMs = nowMs;
    if (sceneManager.getActiveScene() === 'starfield') {
      const picked = sceneManager.focusNearestBlessing(camera, g.palmX, g.palmY);
      if (picked) {
        camState.autoOrbit = false;
        soundEngine.playChime();
        fireworkSystem.spawnInteractiveStardust(picked.worldPos, 0xfef08a, true);
        setStatusPill(`👌 霸屏细赏：「${picked.text}」 · 🖐 张开五指丝滑归位`);
      }
    }
  } else if (g.gesture !== 'PINCH') {
    pinchLocked = false;
  }

  prevGesture = g.gesture;
}

// ================= Mouse/Touch Drag, Two-Finger Pinch Zoom, Scene 3 Touch Joystick & Keyboard =================
let pointerDown = false;
let pointerDragged = false;
let downX = 0;
let downY = 0;
let lastDragX = 0;
let lastDragY = 0;
let pinchStartDist = 0;
let pinchStartRadius = 32;

// Mobile Two-Finger Pinch-to-Zoom for Village & Cosmic Star-Sea!
canvas.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length === 2 && storyAct !== 'INTRO') {
      pointerDown = false;
      pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchStartRadius = camState.targetRadius;
    }
  },
  { passive: true }
);
canvas.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length === 2 && pinchStartDist > 10 && storyAct !== 'INTRO') {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = pinchStartDist / Math.max(10, dist);
      camState.targetRadius = THREE.MathUtils.clamp(pinchStartRadius * ratio, 14, 44);
    }
  },
  { passive: true }
);
canvas.addEventListener(
  'touchend',
  (e) => {
    if (e.touches.length < 2) pinchStartDist = 0;
  },
  { passive: true }
);

// Scene 3 On-Screen Flight Buttons (Warp Boost + Orbit Nailong — works seamlessly on phones & desktops!)
btnMeteorWarp?.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  soundEngine.unlock();
  meteorWarpHeld = true;
  btnMeteorWarp.classList.add('active');
  sceneManager.meteorOdyssey.setWarpBoost(true);
});
const releaseMeteorWarp = () => {
  if (!meteorWarpHeld) return;
  meteorWarpHeld = false;
  btnMeteorWarp?.classList.remove('active');
  sceneManager.meteorOdyssey.setWarpBoost(false);
};
window.addEventListener('pointerup', releaseMeteorWarp);
window.addEventListener('pointercancel', releaseMeteorWarp);

canvas.addEventListener('pointerdown', (e) => {
  if (storyAct === 'INTRO' || storyAct === 'INTRO_OPENING' || pinchStartDist > 0) return;
  soundEngine.unlock();
  sheepPopover.classList.add('hidden');
  const pt = mapClientPoint(e.clientX, e.clientY);
  pointerDown = true;
  pointerDragged = false;
  downX = pt.x;
  downY = pt.y;
  lastDragX = pt.x;
  lastDragY = pt.y;
});

window.addEventListener('pointermove', (e) => {
  if (pinchStartDist > 0) return;
  const pt = mapClientPoint(e.clientX, e.clientY);
  const vw = getViewW();
  const vh = getViewH();
  const nx = pt.x / Math.max(1, vw);
  const ny = pt.y / Math.max(1, vh);
  const now = performance.now();

  // In Scene 3 (Meteor Odyssey): Touch or Mouse Drag acts as an intuitive zero-anchored 4-way flight joystick!
  if (sceneManager.getActiveScene() === 'meteor' && storyAct === 'STAR_SEA') {
    const mPhase = sceneManager.meteorOdyssey.getPhase();
    if (pointerDown && mPhase !== 'EPILOGUE' && mPhase !== 'RETURN_FLIGHT') {
      const span = Math.max(80, Math.min(vw, vh) * 0.24);
      const sx = THREE.MathUtils.clamp((pt.x - downX) / span, -1, 1);
      const sy = THREE.MathUtils.clamp((pt.y - downY) / span, -1, 1);
      sceneManager.meteorOdyssey.setSteeringInput(sx, sy);
    }
    return;
  }

  if (storyAct === 'STAR_SEA' && now - lastTrailMs > 55) {
    lastTrailMs = now;
    fireworkSystem.spawnInteractiveStardust(screenNormTo3D(nx, ny, 20), 0x93c5fd, false);
  }

  if (!pointerDown) return;
  const dx = pt.x - lastDragX;
  const dy = pt.y - lastDragY;
  if (Math.hypot(pt.x - downX, pt.y - downY) > 6) {
    pointerDragged = true;
    if (sceneManager.isFocusingBlessing()) {
      sceneManager.clearFocusedBlessing();
    }
    camState.autoOrbit = false;
    camState.lerpSpeed = 6.0;
  }
  const minPitch = sceneManager.getActiveScene() === 'village' ? -0.22 : -0.42;
  camState.targetYaw -= dx * 0.0062;
  camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + dy * 0.0045, minPitch, 0.54);
  lastDragX = pt.x;
  lastDragY = pt.y;
});

let lanternSheepCycle = 0;
let clickSheepBag: SheepId[] = [];
let lastClickedSheep: SheepId | null = null;

function pickNextRandomClickSheep(): SheepId {
  if (clickSheepBag.length === 0) {
    clickSheepBag = [...MAIN_SHEEP_ORDER];
    // Fisher-Yates shuffle across all 6 Sheep so every sky click is a fresh surprise!
    for (let i = clickSheepBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = clickSheepBag[i];
      clickSheepBag[i] = clickSheepBag[j];
      clickSheepBag[j] = tmp;
    }
    if (lastClickedSheep && clickSheepBag[0] === lastClickedSheep && clickSheepBag.length > 1) {
      const swap = clickSheepBag[0];
      clickSheepBag[0] = clickSheepBag[1];
      clickSheepBag[1] = swap;
    }
  }
  const next = clickSheepBag.shift()!;
  lastClickedSheep = next;
  return next;
}

window.addEventListener('pointerup', (e) => {
  if (!pointerDown) return;
  pointerDown = false;
  if (sceneManager.getActiveScene() === 'meteor') {
    sceneManager.meteorOdyssey.setSteeringInput(0, 0);
    return;
  }
  if (pointerDragged || storyAct === 'INTRO') return;

  const pt = mapClientPoint(e.clientX, e.clientY);
  const nx = pt.x / Math.max(1, getViewW());
  const ny = pt.y / Math.max(1, getViewH());

  // 1) Clicking ANY drifting Sky Lantern (孔明灯) immediately detonates it into a Neon-Line + Particle Sheep Firework!
  const clickRay = new THREE.Raycaster();
  clickRay.setFromCamera(new THREE.Vector2(nx * 2 - 1, -(ny * 2 - 1)), camera);
  const lanternBurstPos = sceneManager.pickAndPopLantern(clickRay);
  if (lanternBurstPos) {
    const sheep = MAIN_SHEEP_ORDER[lanternSheepCycle % MAIN_SHEEP_ORDER.length];
    lanternSheepCycle++;
    fireworkSystem.spawnShockwaveRing(lanternBurstPos, 0xfbbf24);
    fireworkSystem.burstSheepImmediate(sheep, lanternBurstPos, 4.5, camState.yaw, params);
    showWhisper(`🏮 点燃孔明灯 · 绽放「${SHEEP_PROFILES[sheep].name}」霓虹烟花！`, 2200);
    return;
  }

  if (storyAct !== 'STAR_SEA') return;

  // 2) In Cosmic Star-Sea (expanded): EXACT mouse click picks the exact sentence under your cursor!
  if (sceneManager.getActiveScene() === 'starfield' && !isGatheredToSheep) {
    if (sceneManager.isFocusingBlessing()) {
      sceneManager.clearFocusedBlessing();
      setStatusPill('🖐 祝福已平滑归位 · 拖拽或张手继续滑动浏览');
      return;
    }
    const picked = sceneManager.focusExactBlessing(camera, nx, ny);
    if (picked) {
      camState.autoOrbit = false;
      soundEngine.playChime();
      fireworkSystem.spawnInteractiveStardust(picked.worldPos, 0xfbbf24, true);
      setStatusPill(`✨ 霸屏细赏：「${picked.text}」 · 拖拽或再次点击归位`);
      return;
    }
  }

  // 3) Otherwise (in Village mode ONLY) launch a RANDOM non-repeating Sheep Firework at majestic sky depth (fits 100% inside viewport!)
  if (sceneManager.getActiveScene() === 'village') {
    const target = screenNormTo3D(nx, ny, 48);
    target.y = THREE.MathUtils.clamp(target.y, 13, 27);
    const randSheep = pickNextRandomClickSheep();
    fireworkSystem.launchSheepFirework(randSheep, target, 4.4);
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (storyAct === 'INTRO') return;
    camState.targetRadius = THREE.MathUtils.clamp(camState.targetRadius + e.deltaY * 0.014, 14, 42);
  },
  { passive: true }
);

// Smooth Keyboard Flight Control for Meteor Odyssey (WASD / Arrow keys + Shift warp)
const meteorKeysDown = new Set<string>();
function applyMeteorKeyboardSteering() {
  if (sceneManager.getActiveScene() !== 'meteor') return;
  const mPhase = sceneManager.meteorOdyssey.getPhase();
  if (mPhase === 'EPILOGUE' || mPhase === 'RETURN_FLIGHT') return;
  let kx = 0;
  let ky = 0;
  if (meteorKeysDown.has('ArrowLeft') || meteorKeysDown.has('KeyA')) kx -= 1;
  if (meteorKeysDown.has('ArrowRight') || meteorKeysDown.has('KeyD')) kx += 1;
  if (meteorKeysDown.has('ArrowUp') || meteorKeysDown.has('KeyW')) ky -= 1;
  if (meteorKeysDown.has('ArrowDown') || meteorKeysDown.has('KeyS')) ky += 1;
  sceneManager.meteorOdyssey.setSteeringInput(kx, ky);
  sceneManager.meteorOdyssey.setWarpBoost(meteorWarpHeld || meteorKeysDown.has('ShiftLeft') || meteorKeysDown.has('ShiftRight'));
}

window.addEventListener('keyup', (e) => {
  if (meteorKeysDown.delete(e.code)) {
    applyMeteorKeyboardSteering();
  }
});

let hudMinimalMode = false;

window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (storyAct !== 'INTRO') {
    soundEngine.unlock();
  }

  // Meteor Odyssey keyboard flight steering (Arrow keys / WASD + Shift warp)
  if (
    sceneManager.getActiveScene() === 'meteor' &&
    (e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'KeyA' ||
      e.code === 'KeyD' ||
      e.code === 'KeyW' ||
      e.code === 'KeyS' ||
      e.code === 'ShiftLeft' ||
      e.code === 'ShiftRight')
  ) {
    e.preventDefault();
    meteorKeysDown.add(e.code);
    applyMeteorKeyboardSteering();
    return;
  }

  if (storyAct === 'INTRO_OPENING') return;
  if (storyAct === 'INTRO' && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    void openInvitation();
    return;
  }
  if (storyAct === 'COUNTDOWN' && e.key >= '1' && e.key <= '5') {
    triggerCountdownStep(Number(e.key));
    return;
  }
  if (storyAct === 'FINALE_CHARGE' && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    runFireworkShowIntoStarSea();
    return;
  }
  if (epilogueActive && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    finishCosmicEpilogueAndLoop();
    return;
  }

  if (e.key >= '1' && e.key <= '7') {
    const idx = Number(e.key) - 1;
    if (idx < ALL_CHARACTER_ORDER.length) {
      activeSheep = ALL_CHARACTER_ORDER[idx];
      const cyclePos = MAIN_SHEEP_ORDER.indexOf(activeSheep);
      if (cyclePos >= 0) sheepCycleIndex = cyclePos;
      shouldAdvanceSheepOnNextGather = false;
      btnSheepLabel.textContent = SHEEP_PROFILES[activeSheep].name;
      buildSheepPicker();
      const inCosmos = sceneManager.getActiveScene() === 'starfield';
      sceneManager.syncBlessingTargetsToSheep(sheepClouds[activeSheep], 9.2);
      if (!inCosmos) {
        hologramSystem.setEnabled(true);
        hologramSystem.morphToSheep(activeSheep, sheepClouds, 4.4);
        fireworkSystem.launchSheepFirework(activeSheep, pickVariedSkyTarget(), 7.2);
      } else {
        hologramSystem.setEnabled(false);
        if (isGatheredToSheep) {
          fireworkSystem.spawnShockwaveRing(
            new THREE.Vector3(0, 32.0, -4.5),
            new THREE.Color(SHEEP_PROFILES[activeSheep].primaryColor).getHex()
          );
          soundEngine.playChime();
        }
      }
    }
  } else if (e.code === 'Space') {
    e.preventDefault();
    // Guard: don't accidentally yank out of Meteor Odyssey or Epilogue when pressing Space!
    if (sceneManager.getActiveScene() === 'meteor') {
      const mPhase = sceneManager.meteorOdyssey.getPhase();
      if (mPhase === 'NAILONG') {
        btnGotoScale?.click();
      }
      return;
    }
    runFireworkShowIntoStarSea();
  } else if (e.key.toLowerCase() === 'f') {
    if (sceneManager.getActiveScene() !== 'meteor') {
      setGatheredState(!isGatheredToSheep, true);
    }
  } else if (e.key.toLowerCase() === 'c') {
    startCountdownAct();
  } else if (e.key.toLowerCase() === 'm') {
    document.getElementById('btn-music')?.click();
  } else if (e.key.toLowerCase() === 'g') {
    void toggleGestureCamera();
  } else if (e.key.toLowerCase() === 'b' && storyAct !== 'INTRO') {
    glideToRealm('village');
  } else if (e.key.toLowerCase() === 'v' && storyAct !== 'INTRO') {
    hudMinimalMode = !hudMinimalMode;
    topPill.classList.toggle('hidden', hudMinimalMode);
    if (hudMinimalMode) {
      setDockOpen(false);
      codeCascadeEl?.classList.add('hidden');
      showWhisper('🎬 已开启纯净演讲模式（再按 V 恢复界面）', 2000);
    } else {
      syncCodeCascadeVisibility();
      showWhisper('✨ 已恢复界面提示', 1600);
    }
  } else if (e.key.toLowerCase() === 'h') {
    dockPinned = !dockPinned;
    setDockOpen(dockPinned);
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const curIdx = REALM_ORDER.indexOf(sceneManager.getActiveScene());
    const nextRealm = REALM_ORDER[(curIdx + 1) % REALM_ORDER.length];
    if (nextRealm !== 'starfield') setGatheredState(false, false);
    glideToRealm(nextRealm);
  } else if (e.key === 'Escape') {
    sceneManager.clearFocusedBlessing();
    paramsDrawer.classList.add('hidden');
    customModal.classList.add('hidden');
    sheepPopover.classList.add('hidden');
    document.getElementById('diag-modal')?.classList.add('hidden');
  }
});

// ================= Minimalist Dock & Modal Wiring =================
document.querySelectorAll('#palette-switcher .color-dot').forEach((dot) => {
  dot.addEventListener('click', () => applyPalette((dot as HTMLElement).dataset.palette as PaletteId));
});

document.getElementById('btn-sheep-menu')!.addEventListener('click', () => {
  paramsDrawer.classList.add('hidden');
  sheepPopover.classList.toggle('hidden');
});

document.getElementById('btn-morph-toggle')!.addEventListener('click', () => {
  setGatheredState(!isGatheredToSheep, true);
});

document.getElementById('btn-realm-toggle')!.addEventListener('click', () => {
  const curIdx = REALM_ORDER.indexOf(sceneManager.getActiveScene());
  const nextRealm = REALM_ORDER[(curIdx + 1) % REALM_ORDER.length];
  if (nextRealm !== 'starfield') setGatheredState(false, false);
  glideToRealm(nextRealm);
});

btnBackVillage.addEventListener('click', () => {
  setGatheredState(false, false);
  glideToRealm('village');
});

document.getElementById('btn-replay')!.addEventListener('click', () => {
  startCountdownAct();
  sceneManager.prepareVillageForMaterialization();
  sceneManager.triggerVillageMaterialization();
  showWhisper('✨ 星火重燃 · 粒子螺旋重塑天空浮岛与狼堡！', 3200);
});

const btnMusic = document.getElementById('btn-music')!;
btnMusic.title = BGM_ENABLED_IN_EDITION ? '背景音乐与音效开关 (M)' : '烟花与交互音效开关 (M)';
btnMusic.addEventListener('click', () => {
  const next = !soundEngine.isEnabled();
  soundEngine.setEnabled(next);
  btnMusic.classList.toggle('active', next);
  btnMusic.textContent = next ? '🎵' : '🔇';
});

const btnFullscreen = document.getElementById('btn-fullscreen');
const introFullscreenBtn = document.getElementById('intro-fullscreen-btn');
const introFsIcon = introFullscreenBtn?.querySelector('.intro-fs-icon');
const introFsLabel = introFullscreenBtn?.querySelector('.intro-fs-label');

function isDocumentFullscreen(): boolean {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}

function syncFullscreenButtons() {
  const isFs = isDocumentFullscreen();
  if (introFsIcon) introFsIcon.textContent = isFs ? '🗗' : '⛶';
  if (introFsLabel) introFsLabel.textContent = isFs ? '退出全屏' : '全屏演示';
  if (btnFullscreen) {
    btnFullscreen.classList.toggle('active', isFs);
    btnFullscreen.title = isFs ? '退出全屏' : '全屏演示';
  }
}

function toggleFullscreen() {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  const rootEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  if (!isDocumentFullscreen()) {
    if (rootEl.requestFullscreen) void rootEl.requestFullscreen().catch(() => {});
    else if (rootEl.webkitRequestFullscreen) void rootEl.webkitRequestFullscreen();
  } else {
    if (document.exitFullscreen) void document.exitFullscreen().catch(() => {});
    else if (doc.webkitExitFullscreen) void doc.webkitExitFullscreen();
  }
}

btnFullscreen?.addEventListener('click', () => toggleFullscreen());
introFullscreenBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleFullscreen();
});
document.addEventListener('fullscreenchange', syncFullscreenButtons);
document.addEventListener('webkitfullscreenchange', syncFullscreenButtons);
syncFullscreenButtons();

// Parameter Drawer
document.getElementById('btn-params')!.addEventListener('click', () => {
  sheepPopover.classList.add('hidden');
  paramsDrawer.classList.toggle('hidden');
});
document.getElementById('close-params')!.addEventListener('click', () => paramsDrawer.classList.add('hidden'));

document.querySelectorAll('#quality-switcher .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const q = (btn as HTMLElement).dataset.quality as QualityLevel;
    params.quality = q;
    document.querySelectorAll('#quality-switcher .seg-btn').forEach((b) =>
      b.classList.toggle('active', b === btn)
    );
    document.getElementById('val-quality')!.textContent = q === 'low' ? '流畅' : q === 'medium' ? '均衡' : '绚丽';
    applyQualityPixelRatio(q);
  });
});

let lastSliderPreviewMs = 0;
function triggerSliderPreview() {
  const now = performance.now();
  if (now - lastSliderPreviewMs < 520) return;
  lastSliderPreviewMs = now;
  const yBase = sceneManager.getActiveScene() === 'starfield' ? 34.0 : 21.0;
  fireworkSystem.launchClassicFirework(
    new THREE.Vector3((Math.random() - 0.5) * 18, yBase + Math.random() * 3, -13),
    params.palette
  );
}

function bindSlider(id: string, valId: string, cb: (v: number) => void) {
  const el = document.getElementById(id) as HTMLInputElement;
  const valEl = document.getElementById(valId)!;
  el.addEventListener('input', () => {
    const v = parseFloat(el.value);
    valEl.textContent = `${v.toFixed(1)}x`;
    cb(v);
    triggerSliderPreview();
  });
}
bindSlider('slider-density', 'val-density', (v) => {
  params.density = v;
  sceneManager.setDensityScale(v);
});
bindSlider('slider-gravity', 'val-gravity', (v) => (params.gravity = v));
bindSlider('slider-speed', 'val-speed', (v) => {
  params.speed = v;
  sceneManager.setSpeedScale(v);
});
bindSlider('slider-trail', 'val-trail', (v) => (params.trail = v));

(document.getElementById('toggle-auto') as HTMLInputElement).addEventListener('change', (e) => {
  params.autoFireworks = (e.target as HTMLInputElement).checked;
});
(document.getElementById('toggle-lanterns') as HTMLInputElement).addEventListener('change', (e) => {
  params.lanternsEnabled = (e.target as HTMLInputElement).checked;
  sceneManager.setLanternsVisible(params.lanternsEnabled);
});
(document.getElementById('toggle-invert-swipe') as HTMLInputElement).addEventListener('change', (e) => {
  invertSwipe = (e.target as HTMLInputElement).checked;
});

// ================= Built-In Diagnostic Log Modal (One-Click Copy / Export .txt / Retry 3D Model) =================
const diagModalEl = document.getElementById('diag-modal');
const diagLogPreEl = document.getElementById('diag-log-pre');
const diagBadgeEl = document.getElementById('diag-badge-count');
const btnDiagCopy = document.getElementById('btn-diag-copy');
const btnDiagExport = document.getElementById('btn-diag-export');
const btnDiagRetry = document.getElementById('btn-diag-retry');

function refreshDiagModalContent() {
  const stats = getDiagStats();
  if (diagBadgeEl) {
    if (stats.errors > 0) {
      diagBadgeEl.textContent = `${stats.errors} 错误`;
      diagBadgeEl.classList.add('has-err');
    } else if (stats.warns > 0) {
      diagBadgeEl.textContent = `${stats.warns} 警告`;
      diagBadgeEl.classList.remove('has-err');
    } else {
      diagBadgeEl.textContent = `${stats.total} 条`;
      diagBadgeEl.classList.remove('has-err');
    }
  }
  if (diagLogPreEl && diagModalEl && !diagModalEl.classList.contains('hidden')) {
    diagLogPreEl.textContent = formatDiagnosticReport();
    diagLogPreEl.scrollTop = diagLogPreEl.scrollHeight;
  }
}

function openDiagModal() {
  sheepPopover.classList.add('hidden');
  paramsDrawer.classList.add('hidden');
  customModal.classList.add('hidden');
  diagModalEl?.classList.remove('hidden');
  refreshDiagModalContent();
}

onDiagUpdate(refreshDiagModalContent);
refreshDiagModalContent();

document.getElementById('btn-open-diag')?.addEventListener('click', openDiagModal);
document.getElementById('close-diag')?.addEventListener('click', () => diagModalEl?.classList.add('hidden'));
document.getElementById('btn-intro-open-diag')?.addEventListener('click', (e) => {
  e.stopPropagation();
  openDiagModal();
});

async function handleCopyDiag(triggerBtn?: HTMLElement | null) {
  const ok = await copyDiagnosticReport();
  if (triggerBtn) {
    const prev = triggerBtn.textContent;
    triggerBtn.textContent = ok ? '✅ 已复制，可粘贴发送' : '⚠️ 复制失败，请点查看/导出';
    window.setTimeout(() => {
      if (triggerBtn && prev) triggerBtn.textContent = prev;
    }, 2400);
  }
  showWhisper(ok ? '📋 诊断日志已复制到剪贴板，可直接粘贴发给我排查！' : '⚠️ 请在诊断窗口中手动复制或导出 .txt', 2800);
}

btnDiagCopy?.addEventListener('click', () => void handleCopyDiag(btnDiagCopy));
document.getElementById('btn-intro-copy-diag')?.addEventListener('click', (e) => {
  e.stopPropagation();
  void handleCopyDiag(e.currentTarget as HTMLElement);
});

btnDiagExport?.addEventListener('click', () => {
  downloadDiagnosticReport();
  showWhisper('💾 诊断日志 .txt 已开始下载！', 2200);
});

async function handleRetryVillageModel() {
  diagLog('USER', 'Manual retry 3D village model triggered');
  showWhisper('🔄 正在重新拉取 3D 羊村浮岛与狼堡模型…', 2600);
  const ok = await startVillageModelLoad();
  if (ok) {
    showWhisper('✅ 3D 羊村浮岛与狼堡模型加载成功！', 2600);
    if (storyAct !== 'INTRO' && storyAct !== 'INTRO_OPENING') {
      sceneManager.triggerVillageMaterialization();
    }
  } else {
    showWhisper('⚠️ 重试仍未成功，请点击「一键复制日志」发给我排查', 3400);
  }
  refreshDiagModalContent();
}

btnDiagRetry?.addEventListener('click', () => void handleRetryVillageModel());
document.getElementById('btn-intro-retry-glb')?.addEventListener('click', (e) => {
  e.stopPropagation();
  void handleRetryVillageModel();
});

// Clean VIP Golden Star-Wish Forge Modal (专属鎏金星愿匣 + 左侧代码展示实时开关)
const inputExtraEl = document.getElementById('input-extra-blessings') as HTMLInputElement;
const btnAddWishEl = document.getElementById('btn-add-wish')!;
const customWishTagsEl = document.getElementById('custom-wish-tags')!;
const toggleCodeCascadeEl = document.getElementById('toggle-code-cascade') as HTMLInputElement | null;
let customShowcaseTimer: number | null = null;

if (toggleCodeCascadeEl) {
  toggleCodeCascadeEl.checked = codeCascadeEnabled;
  toggleCodeCascadeEl.addEventListener('change', () => {
    codeCascadeEnabled = toggleCodeCascadeEl.checked;
    syncCodeCascadeVisibility();
    soundEngine.playChime();
    showWhisper(
      codeCascadeEnabled
        ? '💻 已开启左侧滚动代码与豆奶展示'
        : '🎬 已隐藏左侧滚动代码与豆奶展示',
      1800
    );
  });
}

function renderCustomWishTags() {
  customWishTagsEl.innerHTML = '';
  customConfig.extraBlessings.forEach((wish, idx) => {
    const tag = document.createElement('span');
    tag.className = 'custom-wish-tag';
    tag.innerHTML = `<span>✦ ${wish}</span><button type="button" aria-label="移除">✕</button>`;
    tag.querySelector('button')!.addEventListener('click', () => {
      customConfig.extraBlessings.splice(idx, 1);
      renderCustomWishTags();
    });
    customWishTagsEl.appendChild(tag);
  });
}

function addCustomWishItem(raw: string) {
  const parts = raw
    .split(/[,，、;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  let added = false;
  for (const p of parts) {
    if (!customConfig.extraBlessings.includes(p) && customConfig.extraBlessings.length < 18) {
      // Put newest custom wish right at index 0 so it showcases immediately!
      customConfig.extraBlessings.unshift(p);
      added = true;
    }
  }
  if (added) {
    soundEngine.playChime();
    renderCustomWishTags();
  }
}

btnAddWishEl.addEventListener('click', () => {
  if (!inputExtraEl.value.trim()) return;
  addCustomWishItem(inputExtraEl.value);
  inputExtraEl.value = '';
});
inputExtraEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (!inputExtraEl.value.trim()) return;
    addCustomWishItem(inputExtraEl.value);
    inputExtraEl.value = '';
  }
});

document.querySelectorAll('#wish-chips .wish-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const wish = (chip as HTMLElement).dataset.wish || '';
    if (wish) addCustomWishItem(wish);
  });
});

document.getElementById('btn-custom')!.addEventListener('click', () => {
  sheepPopover.classList.add('hidden');
  paramsDrawer.classList.add('hidden');
  if (toggleCodeCascadeEl) toggleCodeCascadeEl.checked = codeCascadeEnabled;
  renderCustomWishTags();
  customModal.classList.remove('hidden');
  window.setTimeout(() => liquidGlass.refresh(), 50);
});
document.getElementById('close-custom')!.addEventListener('click', () => customModal.classList.add('hidden'));

function applyCustomInputs() {
  // Also absorb any un-submitted text sitting in the input box!
  if (inputExtraEl.value.trim()) {
    addCustomWishItem(inputExtraEl.value);
    inputExtraEl.value = '';
  }
  sceneManager.buildStarfieldBlessings(
    [...customConfig.extraBlessings, ...UNIQUE_DEFAULT_BLESSINGS],
    customConfig.extraBlessings.length
  );
  sceneManager.syncBlessingTargetsToSheep(sheepClouds[activeSheep], 9.5);
}

document.getElementById('btn-apply-custom')!.addEventListener('click', () => {
  applyCustomInputs();
  customModal.classList.add('hidden');
  soundEngine.playCelebrationChord();
  fireworkSystem.launchSheepFirework(activeSheep, pickVariedSkyTarget(), 7.2);

  const wasInCosmos = sceneManager.getActiveScene() === 'starfield';
  if (!wasInCosmos) {
    storyAct = 'STAR_SEA';
    ceremonyHud.classList.add('hidden');
    glideToRealm('starfield');
    setGatheredState(false, true);
  } else if (isGatheredToSheep) {
    setGatheredState(false, true);
  }

  // Ceremonial VIP Golden Custom Wish Showcase: smoothly swoop your custom blessing straight to center-screen!
  if (customConfig.extraBlessings.length > 0) {
    if (customShowcaseTimer !== null) clearTimeout(customShowcaseTimer);
    const delayMs = wasInCosmos ? 480 : 2720;
    customShowcaseTimer = window.setTimeout(() => {
      const vip = sceneManager.focusFirstCustomWish(camera);
      if (vip) {
        camState.autoOrbit = false;
        soundEngine.playChime();
        fireworkSystem.spawnShockwaveRing(vip.worldPos, 0xfde047);
        setStatusPill(`✦ 专属鎏金星愿已放飞：「${vip.text}」（张手或点击继续漫游）`);
      }
    }, delayMs);
    showWhisper('🚀 你的专属鎏金星愿正在飞入星海中央！', 2600);
  } else {
    showWhisper('✨ 专属新年寄语与落款已更新！', 2200);
  }
});

// ================= Main Animation Loop =================
const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsLastSampleMs = performance.now();
let meteorCamBlend = 0;
const orbitalCamPos = new THREE.Vector3();
const orbitalCamLook = new THREE.Vector3();
const finalCamLook = new THREE.Vector3();

function animate(nowMs: number) {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  fpsFrames++;
  if (nowMs - fpsLastSampleMs >= 380) {
    const fps = Math.round((fpsFrames * 1000) / Math.max(1, nowMs - fpsLastSampleMs));
    if (fpsMeterEl) fpsMeterEl.textContent = `${fps} FPS`;
    fpsFrames = 0;
    fpsLastSampleMs = nowMs;

    // Silent Zero-Visual-Loss Adaptive Low-End GPU Governor:
    // If a low-end GPU drops below 28 FPS for ~1.5s, smoothly trim particle drawRange & gentle DPR step
    // while keeping high-DPR mobile screens >= 1.15x so 3D text stays razor-sharp!
    const dprFloor = (window.devicePixelRatio || 1) >= 2 ? 1.15 : 0.95;
    if (storyAct !== 'INTRO' && storyAct !== 'INTRO_OPENING' && !document.hidden) {
      if (fps < 28) {
        lowFpsStreak++;
        if (lowFpsStreak >= 4 && adaptiveDprCap > dprFloor) {
          lowFpsStreak = 0;
          adaptiveDprCap = Math.max(dprFloor, adaptiveDprCap - 0.18);
          applyQualityPixelRatio(params.quality, false);
          sceneManager.setAdaptivePerfScale(adaptiveDprCap <= dprFloor + 0.05 ? 0.64 : 0.80);
          liquidGlass.setPublishInterval(118);
        }
      } else {
        lowFpsStreak = Math.max(0, lowFpsStreak - 1);
      }
    }
  }

  handleLiveGesture(nowMs);

  // Relax envelope ribbon smoothly back to 0 if released early in ACT 0
  if (storyAct === 'INTRO' && !ribbonDragging && !introFistCharged && ribbonProgress > 0) {
    setEnvelopeRibbonVisual(ribbonProgress - dt * 2.8);
  }

  // Silky continuous camera flight & inertial damping
  const preScene = sceneManager.getActiveScene();
  const minPitch = preScene === 'village' ? -0.22 : -0.42;
  if (storyAct === 'INTRO') {
    camState.targetYaw = Math.sin(elapsed * 0.16) * 0.24;
  } else if (camState.autoOrbit) {
    camState.targetYaw += dt * 0.16;
  } else if (!palmTracking && !fistTracking && (Math.abs(camState.velYaw) > 0.0005 || Math.abs(camState.velPitch) > 0.0005)) {
    camState.targetYaw += camState.velYaw;
    camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + camState.velPitch, minPitch, 0.54);
    const decay = Math.pow(0.89, dt * 60);
    camState.velYaw *= decay;
    camState.velPitch *= decay;
  }
  camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch, minPitch, 0.54);

  const k = Math.min(1, dt * camState.lerpSpeed);
  camState.yaw += (camState.targetYaw - camState.yaw) * k;
  camState.pitch += (camState.targetPitch - camState.pitch) * k;
  camState.radius += (camState.targetRadius - camState.radius) * k;
  camState.lookX += (camState.targetLookX - camState.lookX) * k;
  camState.lookY += (camState.targetLookY - camState.lookY) * k;
  camState.lookZ += (camState.targetLookZ - camState.lookZ) * k;

  // Update scene & Meteor Odyssey FIRST so any comet transition completing on this frame updates camState,
  // activeScene & meteorCamBlend BEFORE computing final camera vectors (eliminates 1-frame stale-camera flash!)
  const baseBudget = params.quality === 'low' ? 6800 : params.quality === 'high' ? 14000 : 10500;
  const hologramBudget = Math.max(2000, Math.min(14000, Math.round(baseBudget * params.density)));
  sceneManager.update(
    dt,
    elapsed,
    camera,
    (worldPos) => {
      fireworkSystem.spawnInteractiveStardust(worldPos, 0xfef08a, false);
    },
    (label, worldPos, hex) => {
      soundEngine.playChime();
      fireworkSystem.spawnInteractiveStardust(worldPos, hex, true);
      showWhisper(`☄️ ${label}`, 2800);
    },
    () => {
      startCosmicEpilogue();
    }
  );

  // Read FRESH post-update scene & recompute orbitalCamPos from FRESH camState -> mathematically 0.000mm handoff error!
  const curScene = sceneManager.getActiveScene();
  const cosPitch = Math.cos(camState.pitch);
  const portraitDistMul = camera.aspect < 0.85 ? (curScene === 'village' ? 1.28 : 1.22) : 1.0;
  const effRadius = camState.radius * portraitDistMul;
  let camY = camState.lookY + Math.sin(camState.pitch) * effRadius;
  if (curScene === 'village') {
    camY = Math.max(-9.5, camY);
  }
  orbitalCamPos.set(
    camState.lookX + Math.sin(camState.yaw) * cosPitch * effRadius,
    camY,
    Math.cos(camState.yaw) * cosPitch * effRadius + camState.lookZ + 5
  );
  orbitalCamLook.set(camState.lookX, camState.lookY, camState.lookZ);

  // Silky one-take camera blend between Orbital Cosmos Camera & Third-Person Comet Chase Camera!
  const targetMeteorBlend = curScene === 'meteor' ? 1.0 : 0.0;
  meteorCamBlend += (targetMeteorBlend - meteorCamBlend) * Math.min(1, dt * 2.4);
  if (meteorCamBlend > 0.002) {
    const smoothB = meteorCamBlend * meteorCamBlend * (3 - 2 * meteorCamBlend);
    camera.position.lerpVectors(orbitalCamPos, sceneManager.meteorOdyssey.chaseCamPos, smoothB);
    finalCamLook.lerpVectors(orbitalCamLook, sceneManager.meteorOdyssey.chaseCamLook, smoothB);
    camera.lookAt(finalCamLook);
  } else {
    camera.position.copy(orbitalCamPos);
    finalCamLook.copy(orbitalCamLook);
    camera.lookAt(orbitalCamLook);
  }
  // Zero-lag post-camera backdrop lock & 3D plaque frustum sync (0-frame sky/galaxy/plaque lag!)
  camera.updateMatrixWorld();
  sceneManager.syncBackdropToCamera(camera, dt);
  if (curScene === 'meteor') {
    sceneManager.meteorOdyssey.syncPlaquesToCamera(camera, dt, elapsed);
  } else {
    sceneManager.cosmicScale.clearPlaqueHud();
  }
  updateCosmicPlaqueHud();

  // Ambient companion fireworks ONLY in Village mode — spread dynamically across all 6 panoramic sky zones!
  if (storyAct === 'STAR_SEA' && params.autoFireworks && curScene === 'village') {
    autoFireworkTimer += dt;
    const interval = params.quality === 'low' ? 4.2 : params.quality === 'high' ? 2.6 : 3.4;
    if (autoFireworkTimer >= interval) {
      autoFireworkTimer = 0;
      const spot = pickVariedSkyTarget();
      if (Math.random() < 0.48) {
        const randSheep = MAIN_SHEEP_ORDER[Math.floor(Math.random() * MAIN_SHEEP_ORDER.length)];
        fireworkSystem.launchSheepFirework(randSheep, spot, 7.0);
      } else {
        fireworkSystem.launchClassicFirework(spot, params.palette);
      }
    }
  }

  fireworkSystem.update(dt, camState.yaw, params);
  hologramSystem.update(dt, elapsed, hologramBudget, camState.yaw);
  updateBlessingFocusOverlay();
  updateBilingualLyricsOverlay(nowMs);

  // Unified HDR UnrealBloom + OutputPass rendering on BOTH Desktop & Mobile (with safe automatic fallback)
  if (composerHealthy) {
    try {
      composer.render();
    } catch {
      composerHealthy = false;
      renderer.render(scene, camera);
    }
  } else {
    renderer.render(scene, camera);
  }

  // Publish live rendered 3D WebGL frame to Qyin Liquid Glass 3.0 optical refraction lenses!
  liquidGlass.publishFrame(nowMs);
}

requestAnimationFrame(animate);
