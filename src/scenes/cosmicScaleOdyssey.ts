import * as THREE from 'three';
import { createGlowParticleMaterial } from '../engine/shaders';

/**
 * Scene 4:「宇宙尺度巡礼 · IMAX 3D Cosmic Scale Odyssey」
 * - 12 high-detail, monumentally-scaled 3D procedural astrophysical entities (Moon -> Earth -> Sun -> Solar System ->
 *   Oort Cloud -> Orion Nebulae -> Milky Way -> Local Group -> Virgo Supercluster -> Laniakea -> Cosmic Web -> 93B ly Observable Universe).
 * - ZERO intrusive 2D HTML popups: every stage displays a glowing 3D Spatial Holographic Callout + 3D leader beam floating natively in 3D space!
 * - A blazing Makoto-Shinkai Guide Meteor continuously flies & weaves through ALL 12 cosmic monuments in one unbroken cinematic take!
 * - Surrounded by a 6,000-star Hubble Deep-Field panoramic cosmos sphere so the universe feels truly vast and awe-inspiring!
 */

export interface CosmicScaleStageInfo {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  scaleBadge: string;
  fact: string;
  accentHex: string;
  calloutOffset: [number, number, number];
  anchorPoint: [number, number, number];
  camRadius: number;
}

export const COSMIC_SCALE_STAGES: CosmicScaleStageInfo[] = [
  {
    id: 'moon',
    index: 0,
    title: '月球',
    subtitle: 'THE MOON',
    scaleBadge: '直径 3,474 km · 距地 38.4 万 km',
    fact: '布满环形山与暗色月海的寂静卫士，亿万年来默默牵引着地球潮汐与星夜。',
    accentHex: '#e2e8f0',
    calloutOffset: [10.6, 4.4, 2.2],
    anchorPoint: [3.8, 2.1, 2.6],
    camRadius: 21.5,
  },
  {
    id: 'earth',
    index: 1,
    title: '地球',
    subtitle: 'PLANET EARTH',
    scaleBadge: '直径 12,742 km · 蔚蓝生命摇篮',
    fact: '71% 被液态海洋覆盖，向阳面碧海云涛，背阳面闪烁着人类文明的万家灯火。',
    accentHex: '#38bdf8',
    calloutOffset: [11.4, 4.8, 2.2],
    anchorPoint: [4.4, 2.1, 2.8],
    camRadius: 22.5,
  },
  {
    id: 'sun',
    index: 2,
    title: '太阳',
    subtitle: 'THE SUN',
    scaleBadge: '直径 139 万 km · 109 倍地球直径',
    fact: '每秒将 6 亿吨氢聚变为氦的炽热恒星，体积可容纳 130 万颗地球，日珥烈焰冲霄。',
    accentHex: '#fbbf24',
    calloutOffset: [13.6, 5.8, 2.4],
    anchorPoint: [7.0, 2.4, 3.4],
    camRadius: 26.5,
  },
  {
    id: 'solar_system',
    index: 3,
    title: '太阳系',
    subtitle: 'THE SOLAR SYSTEM',
    scaleBadge: '海王星轨道直径 ~90 亿 km',
    fact: '八大行星、木星四大卫星、土星冰晶环、主小行星带与柯伊伯带共舞于太阳引力怀抱。',
    accentHex: '#f59e0b',
    calloutOffset: [12.5, 7.2, 2.5],
    anchorPoint: [7.2, 1.4, 3.2],
    camRadius: 31.0,
  },
  {
    id: 'oort_cloud',
    index: 4,
    title: '奥尔特云',
    subtitle: 'THE OORT CLOUD',
    scaleBadge: '直径 ~2 光年 · 太阳系真正疆界',
    fact: '数以万亿计的极寒冰冻彗星构成的巨型球壳，旅行者 1 号需飞 3 万年才能穿越。',
    accentHex: '#7dd3fc',
    calloutOffset: [11.8, 6.2, 2.2],
    anchorPoint: [6.8, 2.8, 3.0],
    camRadius: 28.5,
  },
  {
    id: 'orion_arm',
    index: 5,
    title: '太阳邻域 · 猎户旋臂',
    subtitle: 'ORION SPUR & NEBULAE',
    scaleBadge: '跨度 ~3,500 光年',
    fact: '太阳与天狼星、参宿四红超巨星、参宿七蓝超巨星共同栖息于璀璨的创生之柱星云中。',
    accentHex: '#f472b6',
    calloutOffset: [12.2, 6.4, 2.2],
    anchorPoint: [6.2, 2.8, 2.0],
    camRadius: 29.0,
  },
  {
    id: 'milky_way',
    index: 6,
    title: '银河系',
    subtitle: 'THE MILKY WAY GALAXY',
    scaleBadge: '直径 10.5 万光年 · 3,000 亿颗恒星',
    fact: '宏伟的四臂棒旋星系，太阳系位于距银心 2.6 万光年的旋臂边缘，绕银心一周需 2.3 亿年。',
    accentHex: '#60a5fa',
    calloutOffset: [13.2, 6.8, 2.0],
    anchorPoint: [6.2, 0.8, 2.6],
    camRadius: 31.5,
  },
  {
    id: 'local_group',
    index: 7,
    title: '本星系群',
    subtitle: 'THE LOCAL GROUP',
    scaleBadge: '直径 ~1,000 万光年 · 80+ 座星系',
    fact: '仙女座大星系（M31）与银河系遥相呼应，伴随三角座星系与大小麦哲伦星云缓缓奔赴。',
    accentHex: '#a78bfa',
    calloutOffset: [13.0, 6.8, 2.0],
    anchorPoint: [5.5, 1.5, 1.8],
    camRadius: 31.5,
  },
  {
    id: 'virgo_supercluster',
    index: 8,
    title: '室女座超星系团',
    subtitle: 'VIRGO SUPERCLUSTER',
    scaleBadge: '直径 ~1.1 亿光年 · 百余星系群',
    fact: '中央 M87 巨椭圆星系喷射出跨越数千光年的炽热相对论黑洞喷流，统御百座星系群。',
    accentHex: '#fb923c',
    calloutOffset: [13.2, 6.8, 2.0],
    anchorPoint: [4.8, 2.6, 1.6],
    camRadius: 31.0,
  },
  {
    id: 'laniakea',
    index: 9,
    title: '拉尼亚凯亚超星系团',
    subtitle: 'LANIAKEA SUPERCLUSTER',
    scaleBadge: '跨度 5.2 亿光年 · 10 万座星系',
    fact: '夏威夷语意为「无尽天堂」，十万星系化作璀璨羽毛状引力星河，奔涌汇入巨引源。',
    accentHex: '#fde047',
    calloutOffset: [13.4, 6.8, 2.0],
    anchorPoint: [5.6, 1.4, 1.6],
    camRadius: 31.5,
  },
  {
    id: 'cosmic_web',
    index: 10,
    title: '宇宙长城与大尺度纤维网',
    subtitle: 'COSMIC WEB & GREAT WALLS',
    scaleBadge: '跨度 10~100 亿光年 · 宇宙骨架',
    fact: '百亿光年尺度下，暗物质纤维如神经网络般串联万千超星系团，围拢出深邃宇宙空洞。',
    accentHex: '#c084fc',
    calloutOffset: [13.4, 7.0, 2.0],
    anchorPoint: [5.8, 2.2, 2.2],
    camRadius: 32.0,
  },
  {
    id: 'observable_universe',
    index: 11,
    title: '可观测宇宙',
    subtitle: 'THE OBSERVABLE UNIVERSE',
    scaleBadge: '直径 930 亿光年 · 已知最大宇宙视界',
    fact: '包裹大爆炸余晖（微波背景辐射 CMB）的终极视界，蕴含逾 2 万亿座星系。2027，心怀星海，步履生花！',
    accentHex: '#34d399',
    calloutOffset: [13.2, 6.8, 2.0],
    anchorPoint: [7.6, 2.8, 2.6],
    camRadius: 31.0,
  },
];

// ================= Math & Procedural Texture Helpers =================

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSoftFlareTex(inner: string, mid: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/** High-Detail Procedural Moon Albedo + Matching Relief Bump Map (1024x512) */
function makeMoonTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 1024, h = 512;
  const cAlb = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  cAlb.width = cBmp.width = w;
  cAlb.height = cBmp.height = h;
  const ctx = cAlb.getContext('2d')!;
  const btx = cBmp.getContext('2d')!;
  const rand = seededRand(1019);

  ctx.fillStyle = '#b4bcc8';
  ctx.fillRect(0, 0, w, h);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, w, h);

  // Multi-scale lunar regolith highlands
  for (let i = 0; i < 650; i++) {
    const x = rand() * w, y = rand() * h, r = 8 + rand() * 52;
    const bright = rand() > 0.48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, bright ? 'rgba(235,240,248,0.20)' : 'rgba(92,102,118,0.20)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();

    const bg = btx.createRadialGradient(x, y, 2, x, y, r);
    bg.addColorStop(0, bright ? 'rgba(215,215,215,0.24)' : 'rgba(55,55,55,0.24)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    btx.fillStyle = bg;
    btx.beginPath(); btx.arc(x, y, r, 0, Math.PI * 2); btx.fill();
  }

  // Realistic dark basalt lunar Maria (静海, 雨海, 风暴洋, 澄海)
  const maria = [
    [300, 185, 138, 98], [465, 200, 108, 82], [585, 250, 96, 72],
    [245, 285, 102, 74], [690, 190, 82, 62], [415, 312, 76, 56], [520, 140, 68, 48],
  ];
  for (const [mx, my, rx, ry] of maria) {
    const g = ctx.createRadialGradient(mx, my, 12, mx, my, rx);
    g.addColorStop(0, 'rgba(54,62,76,0.84)');
    g.addColorStop(0.68, 'rgba(72,80,96,0.56)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(mx, my); ctx.scale(1, ry / rx);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const bg = btx.createRadialGradient(mx, my, 10, mx, my, rx);
    bg.addColorStop(0, 'rgba(65,65,65,0.55)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    btx.save(); btx.translate(mx, my); btx.scale(1, ry / rx);
    btx.fillStyle = bg; btx.beginPath(); btx.arc(0, 0, rx, 0, Math.PI * 2); btx.fill();
    btx.restore();
  }

  // 420 multi-ring shaded impact craters (with true raised rim & depressed bowl in bump map!)
  for (let i = 0; i < 420; i++) {
    const cx = rand() * w, cy = 22 + rand() * (h - 44);
    const r = 2.0 + Math.pow(rand(), 2.9) * 32;
    ctx.fillStyle = 'rgba(48,55,68,0.46)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(244,247,252,0.62)';
    ctx.lineWidth = Math.max(0.9, r * 0.14);
    ctx.beginPath(); ctx.arc(cx - r * 0.08, cy - r * 0.08, r * 0.98, 0, Math.PI * 2); ctx.stroke();

    btx.fillStyle = 'rgba(22,22,22,0.72)';
    btx.beginPath(); btx.arc(cx, cy, r * 0.84, 0, Math.PI * 2); btx.fill();
    btx.strokeStyle = 'rgba(248,248,248,0.85)';
    btx.lineWidth = Math.max(1.2, r * 0.22);
    btx.beginPath(); btx.arc(cx, cy, r, 0, Math.PI * 2); btx.stroke();
  }

  // Iconic Tycho & Copernicus bright ejecta rays
  for (const [tx, ty, rays] of [[440, 380, 22], [355, 225, 14]] as Array<[number, number, number]>) {
    ctx.save(); ctx.translate(tx, ty);
    for (let a = 0; a < rays; a++) {
      const ang = (a / rays) * Math.PI * 2 + rand() * 0.22;
      const len = 48 + rand() * 115;
      const rg = ctx.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len);
      rg.addColorStop(0, 'rgba(250,252,255,0.68)');
      rg.addColorStop(1, 'rgba(250,252,255,0)');
      ctx.strokeStyle = rg;
      ctx.lineWidth = 1.4 + rand() * 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len); ctx.stroke();
    }
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(cAlb);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cBmp);
  return { map, bumpMap };
}

/** High-Detail Procedural Earth Day Map + Golden Night City Lights Map + Ocean Specular Mask (1024x512) */
function makeEarthTextures(): {
  dayMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
  specMap: THREE.CanvasTexture;
} {
  const w = 1024, h = 512;
  const cDay = document.createElement('canvas');
  const cNight = document.createElement('canvas');
  const cSpec = document.createElement('canvas');
  cDay.width = cNight.width = cSpec.width = w;
  cDay.height = cNight.height = cSpec.height = h;
  const dtx = cDay.getContext('2d')!;
  const ntx = cNight.getContext('2d')!;
  const stx = cSpec.getContext('2d')!;
  const rand = seededRand(2027);

  // Bathymetric deep sapphire oceans (high specular reflection!)
  const og = dtx.createLinearGradient(0, 0, 0, h);
  og.addColorStop(0, '#0f2b68');
  og.addColorStop(0.5, '#073b66');
  og.addColorStop(1, '#0f285e');
  dtx.fillStyle = og; dtx.fillRect(0, 0, w, h);
  ntx.fillStyle = '#020612'; ntx.fillRect(0, 0, w, h);
  stx.fillStyle = '#c8c8c8'; stx.fillRect(0, 0, w, h);

  // Subtle oceanic trenches & bathymetry
  for (let i = 0; i < 160; i++) {
    const x = rand() * w, y = rand() * h, r = 18 + rand() * 70;
    const g = dtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(14,116,144,0.22)' : 'rgba(15,23,62,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dtx.fillStyle = g;
    dtx.beginPath(); dtx.arc(x, y, r, 0, Math.PI * 2); dtx.fill();
  }

  const drawContinent = (
    pts: Array<[number, number]>,
    baseGreen: string,
    desertCol: string,
    cityClusters: Array<[number, number, number]>
  ) => {
    const trace = (c: CanvasRenderingContext2D) => {
      c.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? c.moveTo(px, py) : c.lineTo(px, py)));
      c.closePath();
    };

    // Day map: turquoise coral shelf glow + lush forest + golden deserts + mountain ridges
    dtx.save();
    trace(dtx);
    dtx.shadowColor = 'rgba(34, 211, 238, 0.85)';
    dtx.shadowBlur = 18;
    dtx.fillStyle = baseGreen;
    dtx.fill();
    dtx.shadowBlur = 0;
    dtx.clip();
    for (let k = 0; k < 48; k++) {
      const p = pts[Math.floor(rand() * pts.length)];
      const jx = p[0] + (rand() - 0.5) * 90;
      const jy = p[1] + (rand() - 0.5) * 65;
      const rad = 18 + rand() * 52;
      const g = dtx.createRadialGradient(jx, jy, 2, jx, jy, rad);
      g.addColorStop(0, k % 3 === 0 ? desertCol : 'rgba(22,101,52,0.58)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dtx.fillStyle = g;
      dtx.beginPath(); dtx.arc(jx, jy, rad, 0, Math.PI * 2); dtx.fill();
    }
    dtx.restore();

    // Specular map: land is matte (dark)
    stx.save(); trace(stx); stx.fillStyle = '#181818'; stx.fill(); stx.restore();

    // Night map: glowing golden metropolitan webs on land!
    ntx.save(); trace(ntx); ntx.clip();
    for (const [cx, cy, cnt] of cityClusters) {
      const glow = ntx.createRadialGradient(cx, cy, 2, cx, cy, 38);
      glow.addColorStop(0, 'rgba(251,191,36,0.55)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ntx.fillStyle = glow;
      ntx.beginPath(); ntx.arc(cx, cy, 38, 0, Math.PI * 2); ntx.fill();
      for (let i = 0; i < cnt; i++) {
        const px = cx + (rand() - 0.5) * 58;
        const py = cy + (rand() - 0.5) * 42;
        ntx.fillStyle = rand() > 0.3 ? 'rgba(254,240,138,0.95)' : 'rgba(251,146,60,0.88)';
        ntx.fillRect(px, py, 1.8, 1.8);
      }
    }
    ntx.restore();
  };

  // Eurasia (with East Asia, Europe, India glowing city networks!)
  drawContinent(
    [[458, 130], [505, 86], [625, 72], [755, 78], [860, 118], [880, 175], [820, 232], [755, 258], [690, 224], [645, 254], [595, 212], [538, 206], [492, 182]],
    '#276749', 'rgba(217, 175, 102, 0.65)',
    [[510, 140, 48], [785, 185, 62], [735, 205, 45], [640, 210, 38]]
  );
  // Africa
  drawContinent(
    [[472, 194], [552, 196], [598, 248], [608, 302], [556, 388], [516, 392], [490, 315], [454, 245]],
    '#2f855a', 'rgba(222, 166, 82, 0.78)',
    [[535, 208, 28], [545, 365, 18]]
  );
  // North America
  drawContinent(
    [[96, 112], [178, 76], [278, 88], [312, 142], [268, 202], [224, 238], [186, 236], [156, 196], [106, 160]],
    '#2c7a52', 'rgba(196, 162, 98, 0.52)',
    [[248, 155, 58], [160, 168, 34], [212, 208, 24]]
  );
  // South America
  drawContinent(
    [[232, 248], [292, 266], [336, 316], [312, 378], [276, 444], [248, 434], [244, 342], [214, 288]],
    '#1f7a44', 'rgba(164, 196, 88, 0.42)',
    [[302, 336, 34], [275, 382, 22]]
  );
  // Australia
  drawContinent(
    [[758, 316], [848, 308], [876, 366], [835, 398], [768, 382], [748, 348]],
    '#b86d38', 'rgba(64, 142, 72, 0.48)',
    [[848, 376, 24]]
  );

  // Crisp polar ice caps
  const iceTop = dtx.createLinearGradient(0, 0, 0, 48);
  iceTop.addColorStop(0, '#f8fafc'); iceTop.addColorStop(1, 'rgba(248,250,252,0)');
  dtx.fillStyle = iceTop; dtx.fillRect(0, 0, w, 48);
  const iceBot = dtx.createLinearGradient(0, h - 52, 0, h);
  iceBot.addColorStop(0, 'rgba(248,250,252,0)'); iceBot.addColorStop(1, '#f8fafc');
  dtx.fillStyle = iceBot; dtx.fillRect(0, h - 52, w, 52);

  const dayMap = new THREE.CanvasTexture(cDay);
  dayMap.colorSpace = THREE.SRGBColorSpace;
  const nightMap = new THREE.CanvasTexture(cNight);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  const specMap = new THREE.CanvasTexture(cSpec);
  return { dayMap, nightMap, specMap };
}

function makeEarthCloudsTexture(): THREE.CanvasTexture {
  const w = 1024, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(8881);
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const x = rand() * w, y = 26 + rand() * (h - 52);
    const rx = 20 + rand() * 78, ry = 5 + rand() * 18;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
    g.addColorStop(0, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.58, 'rgba(241,245,249,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.translate(x, y); ctx.rotate((rand() - 0.5) * 0.4); ctx.scale(1, ry / rx);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSaturnRingTexture(): THREE.CanvasTexture {
  const w = 512, h = 32;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < w; x++) {
    const t = x / (w - 1);
    let a = 0.0;
    let col = '#fde68a';
    if (t > 0.08 && t < 0.22) { a = 0.28; col = '#cbd5e1'; } // C Ring
    else if (t >= 0.22 && t < 0.58) { a = 0.85 * (0.78 + 0.22 * Math.sin(t * 140)); col = '#fef3c7'; } // B Ring
    else if (t >= 0.58 && t < 0.65) { a = 0.06; col = '#0f172a'; } // Cassini Division!
    else if (t >= 0.65 && t < 0.94) { a = 0.62 * (0.75 + 0.25 * Math.sin(t * 180)); col = '#fde68a'; } // A Ring
    ctx.fillStyle = col;
    ctx.globalAlpha = a;
    ctx.fillRect(x, 0, 1, h);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGasGiantTexture(bands: string[], hasRedSpot = false): THREE.CanvasTexture {
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  bands.forEach((col, i) => g.addColorStop(i / Math.max(1, bands.length - 1), col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const rand = seededRand(hasRedSpot ? 777 : 999);
  for (let i = 0; i < 140; i++) {
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(60,30,10,0.14)';
    ctx.fillRect(0, y, w, 1 + rand() * 4);
  }
  if (hasRedSpot) {
    const rg = ctx.createRadialGradient(310, 165, 3, 310, 165, 30);
    rg.addColorStop(0, '#9a3412');
    rg.addColorStop(0.55, '#ea580c');
    rg.addColorStop(0.85, '#fed7aa');
    rg.addColorStop(1, 'rgba(234,88,12,0)');
    ctx.save(); ctx.translate(310, 165); ctx.scale(1.5, 0.85);
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * REAL 3D Spatial Floating Holographic Callout Plaque (Zero 2D Popup Box!):
 * Floating directly in 3D space right beside each planet/star/galaxy with a glowing 3D pointer beam!
 */
function create3DSpatialPlaque(info: CosmicScaleStageInfo): THREE.Group {
  const container = new THREE.Group();

  // Strict Power-Of-Two 1024x512 canvas -> 100% WebGL1/WebGL2 mipmap-compliant with ZERO mobile NPOT downscaling!
  const w = 1024, h = 512;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // High-Contrast Obsidian Apple Liquid Glass Backing Card (100% readable even directly over a blazing Sun or Galaxy!)
  const rx = 20, ry = 20, rw = w - 40, rh = h - 40, r = 38;
  const drawRoundRect = (x: number, y: number, width: number, height: number, rad: number) => {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + width - rad, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + rad);
    ctx.lineTo(x + width, y + height - rad);
    ctx.quadraticCurveTo(x + width, y + height, x + width - rad, y + height);
    ctx.lineTo(x + rad, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  };

  ctx.save();
  // Deep obsidian backdrop blocks bright stars/sun glare completely
  drawRoundRect(rx, ry, rw, rh, r);
  const bgGrad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
  bgGrad.addColorStop(0, 'rgba(5, 10, 26, 0.93)');
  bgGrad.addColorStop(0.55, 'rgba(7, 13, 32, 0.90)');
  bgGrad.addColorStop(1, 'rgba(4, 8, 22, 0.94)');
  ctx.fillStyle = bgGrad;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 22;
  ctx.fill();

  // Subtle Apple Liquid Glass specular sheen at top edge
  ctx.shadowBlur = 0;
  ctx.save();
  ctx.clip();
  const sheenGrad = ctx.createLinearGradient(rx, ry, rx, ry + 120);
  sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.13)');
  sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(rx, ry, rw, 120);
  ctx.restore();

  // Luminous glass rim border
  drawRoundRect(rx + 1, ry + 1, rw - 2, rh - 2, r);
  const borderGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
  borderGrad.addColorStop(0, 'rgba(230, 240, 255, 0.44)');
  borderGrad.addColorStop(0.45, info.accentHex);
  borderGrad.addColorStop(1, 'rgba(230, 240, 255, 0.20)');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 3.0;
  ctx.stroke();

  // Left vertical glowing accent bar
  const barGrad = ctx.createLinearGradient(0, 56, 0, 452);
  barGrad.addColorStop(0, '#fde047');
  barGrad.addColorStop(0.5, info.accentHex);
  barGrad.addColorStop(1, 'rgba(56,189,248,0.22)');
  ctx.fillStyle = barGrad;
  ctx.shadowColor = info.accentHex;
  ctx.shadowBlur = 14;
  drawRoundRect(52, 60, 10, 392, 5);
  ctx.fill();

  // Step + Scale Badge
  ctx.shadowBlur = 6;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.94)';
  ctx.font = '800 34px ui-monospace, "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillStyle = '#f8df86';
  const stepStr = `${String(info.index + 1).padStart(2, '0')} / ${COSMIC_SCALE_STAGES.length}   ·   ${info.scaleBadge}`;
  ctx.fillText(stepStr, 86, 108);

  // Giant Razor-Sharp Title (luminance ~0.85 stays JUST under UnrealBloomPass threshold 0.86 -> ZERO stroke blur!)
  ctx.shadowBlur = 10;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.96)';
  ctx.font = '900 88px "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#e7effa';
  ctx.fillText(info.title, 84, 212);

  // English Documentary Subtitle
  ctx.shadowBlur = 5;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.94)';
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = info.accentHex;
  ctx.fillText(info.subtitle, 88, 262);

  // Crisp wrapped science description sized for effortless mobile & desktop reading
  ctx.shadowBlur = 6;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.98)';
  ctx.font = '600 38px "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#e2ecf8';
  const maxChars = 21;
  const lines: string[] = [];
  for (let start = 0; start < info.fact.length; start += maxChars) {
    lines.push(info.fact.slice(start, start + maxChars));
  }
  lines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, 86, 332 + idx * 54);
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;

  const plaqueMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(13.6, 6.8),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
    })
  );
  plaqueMesh.position.set(...info.calloutOffset);
  plaqueMesh.name = 'SpatialPlaqueMesh';
  plaqueMesh.renderOrder = 999;
  container.add(plaqueMesh);

  // Glowing 3D leader pointer line + pulsing target reticle anchored right onto the cosmic monument (NEVER occluded!)
  const pAnchor = new THREE.Vector3(...info.anchorPoint);
  const pKnee = new THREE.Vector3(
    info.calloutOffset[0] - 6.4,
    info.calloutOffset[1] - 0.5,
    info.calloutOffset[2]
  );
  const lineGeo = new THREE.BufferGeometry().setFromPoints([pAnchor, pKnee]);
  const line = new THREE.Line(
    lineGeo,
    new THREE.LineBasicMaterial({
      color: info.accentHex,
      transparent: true,
      opacity: 0.78,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  line.name = 'SpatialLeaderLine';
  line.renderOrder = 998;
  container.add(line);

  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.20, 0.32, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.94,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  reticle.position.copy(pAnchor);
  reticle.name = 'SpatialReticleMesh';
  reticle.renderOrder = 998;
  container.add(reticle);

  return container;
}

// ================= Infinite-Resolution Per-Pixel 3D GLSL Procedural Shaders (Moon, Earth, Clouds, Sun, CMB) =================

const PROC_MOON_VERT = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vObjPos = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PROC_MOON_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash33(i + vec3(0,0,0)).x; float n100 = hash33(i + vec3(1,0,0)).x;
    float n010 = hash33(i + vec3(0,1,0)).x; float n110 = hash33(i + vec3(1,1,0)).x;
    float n001 = hash33(i + vec3(0,0,1)).x; float n101 = hash33(i + vec3(1,0,1)).x;
    float n011 = hash33(i + vec3(0,1,1)).x; float n111 = hash33(i + vec3(1,1,1)).x;
    return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y),
               mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z);
  }
  float fbm3(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise3(p); p = p * 2.07 + vec3(1.3, 0.7, -0.9); a *= 0.5; }
    return v;
  }
  float craterLayer(vec3 p, float scale) {
    vec3 sp = p * scale;
    vec3 id = floor(sp);
    vec3 gv = fract(sp);
    float best = 10.0;
    for (int z = -1; z <= 1; z++)
      for (int y = -1; y <= 1; y++)
        for (int x = -1; x <= 1; x++) {
          vec3 off = vec3(float(x), float(y), float(z));
          vec3 rnd = hash33(id + off);
          vec3 diff = off + rnd * 0.85 - gv;
          best = min(best, length(diff));
        }
    // Realistic crater cross-section: flat depressed floor + crisp raised rim!
    float bowl = smoothstep(0.0, 0.36, best) - 1.0;
    float rim = exp(-pow((best - 0.38) * 10.0, 2.0)) * 0.42;
    return bowl * 0.65 + rim;
  }

  float moonBumpHeight(vec3 p) {
    return craterLayer(p, 4.2) * 0.48 + craterLayer(p, 10.5) * 0.42 + fbm3(p * 11.0) * 0.16;
  }

  void main() {
    vec3 p = normalize(vObjPos);
    float mare = fbm3(p * 2.1 + vec3(0.4, -0.2, 0.8));
    float micro = fbm3(p * 11.0);
    float cLarge = craterLayer(p, 4.2);
    float cMed = craterLayer(p, 10.5) * 0.55;

    // Pure analytical 3D tangent-space crater bump (ZERO dFdx/dFdy -> 100% compatible with iOS/Android/WeChat WebGL!)
    vec3 refAxis = abs(p.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T = normalize(cross(refAxis, p));
    vec3 B = normalize(cross(p, T));
    float eps = 0.012;
    float h0 = moonBumpHeight(p);
    float dhT = (moonBumpHeight(normalize(p + T * eps)) - h0) / eps;
    float dhB = (moonBumpHeight(normalize(p + B * eps)) - h0) / eps;
    vec3 wT = normalize(cross(abs(vWorldNormal.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), vWorldNormal));
    vec3 wB = normalize(cross(vWorldNormal, wT));
    vec3 N = normalize(vWorldNormal - (wT * dhT + wB * dhB) * 0.055);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    float ndotl = max(0.0, dot(N, L));
    // Basalt dark Maria vs silvery anorthosite highlands + bright crater ejecta rims!
    float isMare = smoothstep(0.54, 0.38, mare);
    vec3 highland = vec3(0.76, 0.78, 0.82) * (0.82 + 0.32 * micro);
    vec3 basalt = vec3(0.34, 0.37, 0.43) * (0.86 + 0.24 * micro);
    vec3 albedo = mix(highland, basalt, isMare);
    albedo += vec3(0.18) * max(0.0, cLarge + cMed);

    float rimLight = pow(1.0 - max(0.0, dot(normalize(vWorldNormal), V)), 3.0) * 0.22;
    vec3 col = albedo * (0.07 + 1.08 * ndotl) + vec3(0.75, 0.82, 0.92) * rimLight;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const PROC_EARTH_VERT = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vObjPos = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PROC_EARTH_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm3(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { v += a * noise3(p); p = p * 2.06 + vec3(0.7, -0.4, 1.1); a *= 0.5; }
    return v;
  }

  void main() {
    vec3 p = normalize(vObjPos);
    // Domain-warped 6-octave 3D fractal continents (infinite coastline sharpness — ZERO painted blobs!)
    vec3 warp = vec3(fbm3(p * 2.4), fbm3(p * 2.4 + vec3(3.1, 1.7, -2.2)), fbm3(p * 2.4 + vec3(-1.8, 2.5, 4.0)));
    float elev = fbm3(p * 2.6 + warp * 0.85);
    float moisture = fbm3(p * 4.5 + vec3(2.2, -1.5, 0.9));
    float detail = fbm3(p * 18.0);
    float lat = abs(p.y);

    float seaLevel = 0.495;
    float isLand = smoothstep(seaLevel - 0.012, seaLevel + 0.012, elev);
    float isIce = smoothstep(0.76, 0.86, lat + (elev - 0.5) * 0.18);

    // Bathymetric deep sapphire ocean + turquoise coastal shelves
    float shelf = smoothstep(seaLevel - 0.12, seaLevel, elev);
    vec3 deepSea = vec3(0.02, 0.13, 0.36);
    vec3 shallowSea = vec3(0.04, 0.46, 0.62);
    vec3 oceanCol = mix(deepSea, shallowSea, shelf * 0.72);

    // Biomes: emerald forests -> Sahara golden deserts -> rocky mountain peaks -> alpine snow!
    float desertMask = smoothstep(0.52, 0.32, moisture) * smoothstep(0.62, 0.15, lat);
    float mountainMask = smoothstep(0.64, 0.79, elev);
    float snowPeak = smoothstep(0.76, 0.84, elev);
    vec3 forest = mix(vec3(0.09, 0.34, 0.18), vec3(0.18, 0.48, 0.22), detail);
    vec3 desert = mix(vec3(0.74, 0.58, 0.32), vec3(0.86, 0.70, 0.44), detail);
    vec3 rock = vec3(0.42, 0.38, 0.35) * (0.8 + 0.4 * detail);
    vec3 landCol = mix(forest, desert, desertMask);
    landCol = mix(landCol, rock, mountainMask);
    landCol = mix(landCol, vec3(0.95, 0.97, 1.0), snowPeak);

    vec3 surface = mix(oceanCol, landCol, isLand);
    surface = mix(surface, vec3(0.94, 0.97, 1.0), isIce);

    // Pure analytical 3D tangent-space mountain relief normal (ZERO dFdx/dFdy -> 100% mobile WebGL safe!)
    vec3 refAxis = abs(p.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 T = normalize(cross(refAxis, p));
    vec3 B = normalize(cross(p, T));
    float eps = 0.015;
    float h0 = max(0.0, elev - seaLevel);
    float hT = max(0.0, fbm3(normalize(p + T * eps) * 2.6 + warp * 0.85) - seaLevel);
    float hB = max(0.0, fbm3(normalize(p + B * eps) * 2.6 + warp * 0.85) - seaLevel);
    vec3 wT = normalize(cross(abs(vWorldNormal.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), vWorldNormal));
    vec3 wB = normalize(cross(vWorldNormal, wT));
    vec3 N = normalize(vWorldNormal - (wT * (hT - h0) + wB * (hB - h0)) * (4.2 * isLand));
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotl = dot(N, L);
    float dayFactor = smoothstep(-0.14, 0.22, ndotl);

    // Crisp sun specular reflection exclusively on liquid ocean!
    vec3 H = normalize(L + V);
    float spec = pow(max(0.0, dot(N, H)), 42.0) * (1.0 - isLand) * (1.0 - isIce) * max(0.0, ndotl) * 0.85;
    vec3 litDay = surface * (0.14 + 1.02 * max(0.0, ndotl)) + vec3(0.9, 0.96, 1.0) * spec;

    // Night-side glowing golden metropolitan city lights clustered on coastal/temperate land!
    float cityNoise = noise3(p * 36.0) * noise3(p * 14.0 + vec3(1.4));
    float cities = smoothstep(0.42, 0.62, cityNoise) * isLand * (1.0 - isIce) * smoothstep(0.72, 0.12, lat);
    vec3 litNight = surface * 0.05 + vec3(1.0, 0.78, 0.34) * cities * 2.2;

    float twilight = exp(-pow(ndotl * 5.5, 2.0));
    float rim = pow(1.0 - max(0.0, dot(normalize(vWorldNormal), V)), 3.0);
    vec3 col = mix(litNight, litDay, dayFactor) + vec3(0.95, 0.42, 0.16) * twilight * 0.18;
    col += vec3(0.24, 0.72, 1.0) * rim * (0.25 + 0.75 * dayFactor);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const PROC_CLOUDS_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash31(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.23, 0.37));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i+vec3(1,0,0)), f.x), mix(hash31(i+vec3(0,1,0)), hash31(i+vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i+vec3(0,0,1)), hash31(i+vec3(1,0,1)), f.x), mix(hash31(i+vec3(0,1,1)), hash31(i+vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise3(p); p = p * 2.1 + vec3(0.3, 0.8, -0.5); a *= 0.5; }
    return v;
  }

  void main() {
    vec3 p = normalize(vObjPos);
    vec3 swirl = vec3(fbm(p * 3.0 + vec3(uTime * 0.03, 0.0, 0.0)), fbm(p * 3.0 + vec3(2.4)), 0.0);
    float c = fbm(p * 4.2 + swirl * 0.95);
    float cloud = smoothstep(0.50, 0.76, c);
    if (cloud < 0.02) discard;
    float ndotl = dot(normalize(vWorldNormal), normalize(uSunDir));
    float lit = 0.14 + 0.92 * smoothstep(-0.22, 0.35, ndotl);
    gl_FragColor = vec4(vec3(0.97, 0.99, 1.0) * lit, cloud * 0.76);
  }
`;

const EARTH_DAY_NIGHT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const EARTH_DAY_NIGHT_FRAG = /* glsl */ `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uSpecMap;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotl = dot(N, L);

    vec3 dayCol = texture2D(uDayMap, vUv).rgb;
    vec3 nightCol = texture2D(uNightMap, vUv).rgb;
    float oceanSpec = texture2D(uSpecMap, vUv).r;

    // Crisp sunlight + ocean glint on sunlit side; warm glowing city lights on shadow hemisphere!
    float dayFactor = smoothstep(-0.14, 0.24, ndotl);
    vec3 H = normalize(L + V);
    float spec = pow(max(0.0, dot(N, H)), 38.0) * oceanSpec * max(0.0, ndotl) * 0.65;

    vec3 litDay = dayCol * (0.18 + 0.96 * max(0.0, ndotl)) + vec3(0.85, 0.95, 1.0) * spec;
    vec3 litNight = nightCol * 1.65 + dayCol * 0.06;

    // Atmospheric twilight scatter band along the terminator!
    float twilight = exp(-pow(ndotl * 5.2, 2.0));
    vec3 col = mix(litNight, litDay, dayFactor) + vec3(0.95, 0.45, 0.18) * twilight * 0.16;

    // Rayleigh blue Fresnel limb glow
    float rim = pow(1.0 - max(0.0, dot(N, V)), 3.2);
    col += vec3(0.24, 0.68, 1.0) * rim * (0.25 + 0.65 * dayFactor);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const SUN_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.08 + vec3(0.3, -0.2, 0.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = normalize(vPos) * 4.4;
    float n1 = fbm(p + vec3(uTime * 0.20, -uTime * 0.14, uTime * 0.16));
    float n2 = fbm(p * 2.3 - vec3(uTime * 0.28, uTime * 0.21, 0.0));
    float plasma = clamp(n1 * 0.62 + n2 * 0.58, 0.0, 1.0);
    // Occasional dark magnetic sunspots!
    float spot = smoothstep(0.16, 0.28, n1);

    vec3 deepRed = vec3(0.68, 0.14, 0.02);
    vec3 brightGold = vec3(1.0, 0.62, 0.08);
    vec3 hotWhite = vec3(1.0, 0.96, 0.78);
    vec3 col = mix(deepRed, brightGold, smoothstep(0.20, 0.64, plasma));
    col = mix(col, hotWhite, smoothstep(0.64, 0.92, plasma)) * (0.45 + 0.55 * spot);

    float rim = 1.0 - max(0.0, dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)));
    col += vec3(1.0, 0.48, 0.08) * pow(rim, 2.0) * 0.95;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const ATMOS_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const ATMOS_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float rim = pow(clamp(1.0 - dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0), 2.5);
    gl_FragColor = vec4(uColor, rim * 0.92);
  }
`;

const CMB_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.15 + vec3(0.4, 0.2, -0.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 n = normalize(vPos);
    float cmb = fbm(n * 5.2 + vec3(uTime * 0.025, 0.0, -uTime * 0.02));
    vec3 c1 = vec3(0.05, 0.12, 0.45);
    vec3 c2 = vec3(0.10, 0.68, 0.88);
    vec3 c3 = vec3(0.96, 0.82, 0.24);
    vec3 c4 = vec3(0.90, 0.24, 0.22);
    vec3 col = mix(c1, c2, smoothstep(0.24, 0.46, cmb));
    col = mix(col, c3, smoothstep(0.46, 0.68, cmb));
    col = mix(col, c4, smoothstep(0.68, 0.88, cmb));

    float rim = pow(1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))), 1.45);
    float alpha = 0.20 + rim * 0.62;
    gl_FragColor = vec4(col, alpha);
  }
`;

const GUIDE_RIBBON_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GUIDE_RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float edge = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float core = pow(max(0.0, edge), 2.0);
    float along = pow(max(0.0, 1.0 - vUv.x), 1.4);
    vec3 col = mix(vec3(1.0, 0.92, 0.62), vec3(0.32, 0.84, 1.0), smoothstep(0.05, 0.45, vUv.x));
    col = mix(col, vec3(0.76, 0.48, 0.98), smoothstep(0.45, 0.95, vUv.x));
    float a = (edge * 0.4 + core * 0.6) * along * 0.82;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
  }
`;

function buildGrandSpiralGalaxy(
  starCount: number,
  radius: number,
  arms: number,
  coreHex: string,
  armHexA: string,
  armHexB: string,
  pixelRatioRef: { value: number },
  includeGlobularHalo = false
): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(Math.round(radius * 1000) + starCount);

  // Sculpted glowing galactic bar / core bulge
  const bulge = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.13, 24, 18),
    new THREE.MeshBasicMaterial({ color: coreHex, transparent: true, opacity: 0.92 })
  );
  bulge.scale.set(1.65, 0.45, 0.88);
  g.add(bulge);

  const coreHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSoftFlareTex('rgba(255,248,215,0.88)', 'rgba(251,191,36,0.28)'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreHalo.scale.set(radius * 0.82, radius * 0.56, 1);
  g.add(coreHalo);

  const totalPts = starCount + (includeGlobularHalo ? 900 : 0);
  const pos = new Float32Array(totalPts * 3);
  const col = new Float32Array(totalPts * 3);
  const size = new Float32Array(totalPts);
  const alpha = new Float32Array(totalPts);

  const cCore = new THREE.Color(coreHex);
  const cA = new THREE.Color(armHexA);
  const cB = new THREE.Color(armHexB);
  const cHii = new THREE.Color('#f472b6');
  const tmp = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const arm = i % arms;
    const rn = Math.pow(rand(), 0.76);
    const r = radius * (0.05 + rn * 0.95);
    const spin = rn * Math.PI * 3.85;
    const spread = (0.14 + rn * 0.48) * (rand() - 0.5) * 2.0;
    const ang = (arm / arms) * Math.PI * 2 + spin + spread;
    const y = (1 - rn * 0.68) * radius * 0.065 * (rand() - 0.5);
    pos[i * 3] = Math.cos(ang) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(ang) * r;

    if (rn < 0.22) tmp.copy(cCore).lerp(cA, rn / 0.22);
    else if (rand() < 0.08) tmp.copy(cHii); // Magenta H-II star-forming nurseries!
    else tmp.copy(arm % 2 === 0 ? cA : cB).lerp(cCore, (1 - rn) * 0.22);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    size[i] = 0.75 + Math.pow(rand(), 2.2) * 1.9;
    alpha[i] = 0.88;
  }

  // Spherical halo of ancient golden Globular Star Clusters
  if (includeGlobularHalo) {
    for (let i = starCount; i < totalPts; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const r = radius * (0.28 + rand() * 0.72);
      pos[i * 3] = sr * Math.cos(th) * r;
      pos[i * 3 + 1] = u * r * 0.52;
      pos[i * 3 + 2] = sr * Math.sin(th) * r;
      col[i * 3] = 1.0; col[i * 3 + 1] = 0.9; col[i * 3 + 2] = 0.65;
      size[i] = 1.2 + rand() * 1.5;
      alpha[i] = 0.65;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const mat = createGlowParticleMaterial(0.92, 1.18);
  mat.uniforms.uPixelRatio = pixelRatioRef;
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  g.add(pts);
  return g;
}

// ================= Main CosmicScaleOdysseySystem Class =================

interface SolarPlanetNode {
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  speed: number;
  spin: number;
}

export interface CosmicPlaqueHudState {
  visible: boolean;
  opacity: number;
  screenX: number;
  screenY: number;
  index: number;
  total: number;
  title: string;
  subtitle: string;
  scaleBadge: string;
  fact: string;
  accentHex: string;
}

export class CosmicScaleOdysseySystem {
  public readonly group = new THREE.Group();
  private readonly stageGroups: THREE.Group[] = [];
  private readonly plaqueMeshes: THREE.Object3D[] = [];
  private readonly reticleMeshes: THREE.Object3D[] = [];
  private readonly pixelRatioUniform = { value: Math.min(window.devicePixelRatio || 1, 1.5) };
  private readonly hudState: CosmicPlaqueHudState = {
    visible: false,
    opacity: 0,
    screenX: 70,
    screenY: 42,
    index: -1,
    total: COSMIC_SCALE_STAGES.length,
    title: '',
    subtitle: '',
    scaleBadge: '',
    fact: '',
    accentHex: '#38bdf8',
  };

  // Continuous Blazing Guide Meteor flying straight through ALL 12 cosmic scales!
  private readonly guideCometHead = new THREE.Group();
  private readonly guideRibbonHistory: THREE.Vector3[] = [];
  private readonly guideRibbonPosAttr: THREE.BufferAttribute;
  private readonly guideRibbonMat: THREE.ShaderMaterial;
  private readonly tmpTan = new THREE.Vector3();
  private readonly tmpToCam = new THREE.Vector3();
  private readonly tmpSide = new THREE.Vector3();
  private readonly tmpCometPos = new THREE.Vector3();
  private readonly tmpStageInvQuat = new THREE.Quaternion();
  private readonly tmpStageInvMatrix = new THREE.Matrix4();
  private readonly tmpCamForward = new THREE.Vector3();
  private readonly tmpCamRight = new THREE.Vector3();
  private readonly tmpCamUp = new THREE.Vector3();
  private readonly tmpPlanetWorld = new THREE.Vector3();
  private readonly tmpPlanetNdc = new THREE.Vector3();
  private readonly tmpDesiredPlaqueWorld = new THREE.Vector3();
  private readonly tmpPlaqueLocal = new THREE.Vector3();
  private readonly tmpEdgeWorld = new THREE.Vector3();
  private readonly tmpEdgeLocal = new THREE.Vector3();
  private readonly plaqueGroups: THREE.Group[] = [];
  private readonly plaqueLines: THREE.Line[] = [];
  private readonly plaqueSideSmooth: number[] = [];

  // Animated references across all 12 monumental stages
  private deepFieldStars!: THREE.Points;
  private moonMesh!: THREE.Mesh;
  private earthMesh!: THREE.Mesh;
  private earthClouds!: THREE.Mesh;
  private earthCloudsMat!: THREE.ShaderMaterial;
  private earthMoonPivot!: THREE.Group;
  private sunMat!: THREE.ShaderMaterial;
  private sunGroup!: THREE.Group;
  private solarPlanets: SolarPlanetNode[] = [];
  private asteroidBelt!: THREE.Points;
  private kuiperBelt!: THREE.Points;
  private oortGroup!: THREE.Group;
  private orionGroup!: THREE.Group;
  private milkyWayGroup!: THREE.Group;
  private milkySunBeacon!: THREE.Mesh;
  private localGroupRoot!: THREE.Group;
  private virgoRoot!: THREE.Group;
  private laniakeaRoot!: THREE.Group;
  private cosmicWebRoot!: THREE.Group;
  private universeRoot!: THREE.Group;
  private cmbMat!: THREE.ShaderMaterial;

  private active = false;
  private currentIndex = 0;
  private prevIndex = -1;
  private transitionT = 1.0;
  private transitionDir = 1;
  private autoPlay = true;
  private stageElapsed = 0;
  private readonly stageDurationSec = 7.8;
  private onStageChanged?: (info: CosmicScaleStageInfo) => void;

  constructor() {
    this.group.visible = false;
    this.group.position.set(0, 32.0, -4.0);

    // Dramatic astrophysical key lighting (crisp sunlit crescents & shadows!)
    const sunKey = new THREE.DirectionalLight(0xfff6e5, 2.6);
    sunKey.position.set(18, 10, 16);
    const fillLight = new THREE.HemisphereLight(0x60a5fa, 0x091024, 0.52);
    const rimLight = new THREE.PointLight(0x38bdf8, 9, 55, 1.3);
    rimLight.position.set(-16, -8, -14);
    this.group.add(sunKey, fillLight, rimLight);

    // 1) Grand Panoramic 6,000-Star Hubble Deep-Field Backdrop Sphere (makes space feel truly INFINITE!)
    this.deepFieldStars = this.buildDeepFieldBackdrop();
    this.group.add(this.deepFieldStars);

    // 2) Continuous Blazing Guide Meteor weaving right past every single planet, star & galaxy!
    const guideCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc })
    );
    const guideGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSoftFlareTex('rgba(255,253,235,0.92)', 'rgba(56,189,248,0.36)'),
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    guideGlow.scale.set(2.8, 2.8, 1);
    this.guideCometHead.add(guideCore, guideGlow);
    this.group.add(this.guideCometHead);

    const segs = 44;
    for (let i = 0; i < segs; i++) this.guideRibbonHistory.push(new THREE.Vector3(0, 0, 0));
    const rPos = new Float32Array(segs * 2 * 3);
    const rUv = new Float32Array(segs * 2 * 2);
    const rIdx: number[] = [];
    for (let i = 0; i < segs; i++) {
      const u = i / (segs - 1);
      rUv[i * 4] = u; rUv[i * 4 + 1] = 0; rUv[i * 4 + 2] = u; rUv[i * 4 + 3] = 1;
      if (i < segs - 1) {
        const a = i * 2;
        rIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const rGeo = new THREE.BufferGeometry();
    this.guideRibbonPosAttr = new THREE.BufferAttribute(rPos, 3);
    this.guideRibbonPosAttr.setUsage(THREE.DynamicDrawUsage);
    rGeo.setAttribute('position', this.guideRibbonPosAttr);
    rGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
    rGeo.setIndex(rIdx);
    this.guideRibbonMat = new THREE.ShaderMaterial({
      vertexShader: GUIDE_RIBBON_VERT,
      fragmentShader: GUIDE_RIBBON_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const rMesh = new THREE.Mesh(rGeo, this.guideRibbonMat);
    rMesh.frustumCulled = false;
    this.group.add(rMesh);

    // 3) Build ALL 12 Monumental 3D Astrophysical Entities + Real 3D Spatial Floating Callout Plaques!
    const builders = [
      () => this.buildStage1Moon(),
      () => this.buildStage2Earth(),
      () => this.buildStage3Sun(),
      () => this.buildStage4SolarSystem(),
      () => this.buildStage5OortCloud(),
      () => this.buildStage6OrionNeighborhood(),
      () => this.buildStage7MilkyWay(),
      () => this.buildStage8LocalGroup(),
      () => this.buildStage9VirgoSupercluster(),
      () => this.buildStage10Laniakea(),
      () => this.buildStage11CosmicWeb(),
      () => this.buildStage12ObservableUniverse(),
    ];

    builders.forEach((fn, idx) => {
      const sg = fn();
      const plaqueGroup = create3DSpatialPlaque(COSMIC_SCALE_STAGES[idx]);
      sg.add(plaqueGroup);
      this.plaqueGroups.push(plaqueGroup);
      const pm = plaqueGroup.getObjectByName('SpatialPlaqueMesh');
      const rm = plaqueGroup.getObjectByName('SpatialReticleMesh');
      const ln = plaqueGroup.getObjectByName('SpatialLeaderLine') as THREE.Line | undefined;
      if (pm) this.plaqueMeshes.push(pm);
      if (rm) this.reticleMeshes.push(rm);
      if (ln) this.plaqueLines.push(ln);
      this.plaqueSideSmooth.push(1);

      sg.visible = idx === 0;
      this.stageGroups.push(sg);
      this.group.add(sg);
    });
  }

  private buildDeepFieldBackdrop(): THREE.Points {
    const count = 6000;
    const rand = seededRand(202799);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const pal = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#bae6fd'),
      new THREE.Color('#fde68a'),
      new THREE.Color('#f9a8d4'),
      new THREE.Color('#c4b5fd'),
    ];
    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const r = 75 + rand() * 75;
      pos[i * 3] = sr * Math.cos(th) * r;
      pos[i * 3 + 1] = u * r;
      pos[i * 3 + 2] = sr * Math.sin(th) * r;
      const c = pal[i % pal.length];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      size[i] = 0.8 + Math.pow(rand(), 2.8) * 2.8;
      alpha[i] = 0.55 + rand() * 0.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = createGlowParticleMaterial(0.85, 1.1);
    mat.uniforms.uPixelRatio = this.pixelRatioUniform;
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  public setOnStageChanged(cb: (info: CosmicScaleStageInfo) => void) {
    this.onStageChanged = cb;
  }

  public setPixelRatio(ratio: number) {
    this.pixelRatioUniform.value = ratio;
  }

  public warmUpTextures(renderer: THREE.WebGLRenderer) {
    const maxAniso = Math.min(8, Math.max(1, renderer.capabilities.getMaxAnisotropy()));
    for (const pm of this.plaqueMeshes) {
      const mat = (pm as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (mat?.map) {
        mat.map.anisotropy = maxAniso;
        mat.map.needsUpdate = true;
        renderer.initTexture(mat.map);
      }
    }
  }

  public setActive(active: boolean) {
    if (active && !this.active) {
      this.currentIndex = 0;
      this.prevIndex = -1;
      this.transitionT = 1.0;
      this.stageElapsed = 0;
      this.autoPlay = true;
      this.stageGroups.forEach((sg, idx) => {
        sg.visible = idx === 0;
        sg.scale.setScalar(1);
      });
      for (const p of this.guideRibbonHistory) p.set(-9, 3, 6);
      this.onStageChanged?.(COSMIC_SCALE_STAGES[0]);
    }
    this.active = active;
    this.group.visible = active;
  }

  public isActive(): boolean {
    return this.active;
  }

  public isAutoPlaying(): boolean {
    return this.autoPlay;
  }

  public toggleAutoPlay(): boolean {
    this.autoPlay = !this.autoPlay;
    this.stageElapsed = 0;
    return this.autoPlay;
  }

  public getCurrentStage(): CosmicScaleStageInfo {
    return COSMIC_SCALE_STAGES[this.currentIndex];
  }

  public goToStage(nextIdx: number) {
    const clamped = THREE.MathUtils.clamp(nextIdx, 0, COSMIC_SCALE_STAGES.length - 1);
    if (clamped === this.currentIndex) return;
    this.prevIndex = this.currentIndex;
    this.transitionDir = clamped > this.currentIndex ? 1 : -1;
    this.currentIndex = clamped;
    this.transitionT = 0.0;
    this.stageElapsed = 0;
    this.stageGroups[this.currentIndex].visible = true;
    this.onStageChanged?.(COSMIC_SCALE_STAGES[this.currentIndex]);
  }

  public nextStage(): boolean {
    if (this.currentIndex >= COSMIC_SCALE_STAGES.length - 1) return false;
    this.goToStage(this.currentIndex + 1);
    return true;
  }

  public prevStage(): boolean {
    if (this.currentIndex <= 0) return false;
    this.goToStage(this.currentIndex - 1);
    return true;
  }

  // ==================== STAGE 1: HIGH-CRAFT PER-PIXEL VORONOI CRATER MOON + EARTHRISE ====================
  private buildStage1Moon(): THREE.Group {
    const g = new THREE.Group();
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 72, 54),
      new THREE.ShaderMaterial({
        vertexShader: PROC_MOON_VERT,
        fragmentShader: PROC_MOON_FRAG,
        uniforms: { uSunDir: { value: new THREE.Vector3(1.0, 0.32, 0.68).normalize() } },
      })
    );
    g.add(this.moonMesh);

    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(5.82, 44, 32),
      new THREE.ShaderMaterial({
        vertexShader: ATMOS_VERT,
        fragmentShader: ATMOS_FRAG,
        uniforms: { uColor: { value: new THREE.Color('#cbd5e1') } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    g.add(rim);
    return g;
  }

  // ==================== STAGE 2: HIGH-CRAFT PER-PIXEL 6-OCTAVE FRACTAL EARTH + LIVE CYCLONE CLOUDS + CITY LIGHTS ====================
  private buildStage2Earth(): THREE.Group {
    const g = new THREE.Group();

    this.earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(6.0, 72, 54),
      new THREE.ShaderMaterial({
        vertexShader: PROC_EARTH_VERT,
        fragmentShader: PROC_EARTH_FRAG,
        uniforms: { uSunDir: { value: new THREE.Vector3(1.0, 0.32, 0.68).normalize() } },
      })
    );
    this.earthMesh.rotation.z = 0.41;
    g.add(this.earthMesh);

    this.earthCloudsMat = new THREE.ShaderMaterial({
      vertexShader: PROC_EARTH_VERT,
      fragmentShader: PROC_CLOUDS_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(1.0, 0.32, 0.68).normalize() },
      },
      transparent: true,
      depthWrite: false,
    });
    this.earthClouds = new THREE.Mesh(new THREE.SphereGeometry(6.16, 56, 42), this.earthCloudsMat);
    this.earthClouds.rotation.z = 0.41;
    g.add(this.earthClouds);

    const atmos = new THREE.Mesh(
      new THREE.SphereGeometry(6.62, 48, 36),
      new THREE.ShaderMaterial({
        vertexShader: ATMOS_VERT,
        fragmentShader: ATMOS_FRAG,
        uniforms: { uColor: { value: new THREE.Color('#38bdf8') } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    g.add(atmos);

    const satTrack = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 7.24, 96),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    satTrack.rotation.set(1.15, 0.45, 0.3);
    g.add(satTrack);

    const lunarRing = new THREE.Mesh(
      new THREE.RingGeometry(10.6, 10.68, 96),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    lunarRing.rotation.x = Math.PI * 0.47;
    g.add(lunarRing);

    this.earthMoonPivot = new THREE.Group();
    const miniMoon = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 36, 26),
      new THREE.ShaderMaterial({
        vertexShader: PROC_MOON_VERT,
        fragmentShader: PROC_MOON_FRAG,
        uniforms: { uSunDir: { value: new THREE.Vector3(1.0, 0.32, 0.68).normalize() } },
      })
    );
    miniMoon.position.set(10.65, 0.5, 0);
    this.earthMoonPivot.add(miniMoon);
    g.add(this.earthMoonPivot);
    return g;
  }

  // ==================== STAGE 3: MONUMENTAL BOILING SUN + 8 PLASMA PROMINENCES ====================
  private buildStage3Sun(): THREE.Group {
    const g = new THREE.Group();
    this.sunGroup = g;
    this.sunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: { uTime: { value: 0 } },
    });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(8.2, 64, 48), this.sunMat));

    // 8 Giant 3D Magnetic Plasma Prominence Loops erupting from the Sun!
    const promMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.8 + (i % 3) * 0.65, 0.14, 10, 36, Math.PI), promMat);
      const ang = (i / 8) * Math.PI * 2 + 0.3;
      const lat = ((i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 1.1));
      arch.position.set(Math.cos(ang) * 7.6, lat, Math.sin(ang) * 7.6);
      arch.lookAt(0, 0, 0);
      arch.rotateY(Math.PI * 0.5);
      g.add(arch);
    }

    const corona = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSoftFlareTex('rgba(255,244,196,0.72)', 'rgba(249,115,22,0.30)'),
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    corona.scale.set(27.0, 27.0, 1);
    g.add(corona);
    return g;
  }

  // ==================== STAGE 4: MONUMENTAL 8-PLANET SOLAR SYSTEM + MOONS + KUIPER BELT ====================
  private buildStage4SolarSystem(): THREE.Group {
    const g = new THREE.Group();
    g.rotation.x = 0.32;

    const sun = new THREE.Mesh(new THREE.SphereGeometry(2.1, 36, 28), this.sunMat);
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSoftFlareTex('rgba(255,250,210,0.88)', 'rgba(251,146,60,0.36)'),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sunGlow.scale.set(8.6, 8.6, 1);
    g.add(sun, sunGlow);

    const jupTex = makeGasGiantTexture(['#d6bfa2', '#b45309', '#fef3c7', '#9a3412', '#e7d2b5', '#b45309'], true);
    const satTex = makeGasGiantTexture(['#fef08a', '#d97706', '#fde68a', '#ca8a04', '#fef3c7'], false);
    const satRingTex = makeSaturnRingTexture();
    const { dayMap: earthTex } = makeEarthTextures();
    const { map: mercTex } = makeMoonTextures();

    const specs: Array<{
      orbit: number; size: number; speed: number; color?: number; map?: THREE.CanvasTexture;
      saturnRing?: boolean; uranusRing?: boolean; moons?: number;
    }> = [
      { orbit: 3.4,  size: 0.24, speed: 1.85, map: mercTex },
      { orbit: 4.6,  size: 0.36, speed: 1.38, color: 0xfcd34d },
      { orbit: 5.9,  size: 0.42, speed: 1.08, map: earthTex, moons: 1 },
      { orbit: 7.2,  size: 0.32, speed: 0.86, color: 0xea580c },
      { orbit: 10.2, size: 1.15, speed: 0.52, map: jupTex, moons: 4 },
      { orbit: 13.4, size: 0.96, speed: 0.38, map: satTex, saturnRing: true, moons: 1 },
      { orbit: 16.0, size: 0.62, speed: 0.28, color: 0x67e8f9, uranusRing: true },
      { orbit: 18.2, size: 0.58, speed: 0.22, color: 0x2563eb, moons: 1 },
    ];

    specs.forEach((p, idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(p.orbit - 0.032, p.orbit + 0.032, 128),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      ring.rotation.x = Math.PI * 0.5;
      g.add(ring);

      const pivot = new THREE.Group();
      pivot.rotation.y = idx * 0.95 + 0.35;
      const mat = p.map
        ? new THREE.MeshPhongMaterial({ map: p.map, emissive: 0x111827, emissiveIntensity: 0.28, shininess: 18 })
        : new THREE.MeshPhongMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.22, shininess: 22 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(p.size, 32, 24), mat);
      mesh.position.set(p.orbit, 0, 0);
      pivot.add(mesh);

      if (p.saturnRing) {
        const ringGeo = new THREE.RingGeometry(1.28, 2.38, 96);
        // Map U radially 0->1 across Saturn's ring so Cassini Division renders crisp!
        const posA = ringGeo.attributes.position as THREE.BufferAttribute;
        const uvA = ringGeo.attributes.uv as THREE.BufferAttribute;
        for (let k = 0; k < posA.count; k++) {
          const r = Math.hypot(posA.getX(k), posA.getY(k));
          uvA.setXY(k, (r - 1.28) / (2.38 - 1.28), 0.5);
        }
        const sRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ map: satRingTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
        );
        sRing.rotation.x = Math.PI * 0.42;
        mesh.add(sRing);
      } else if (p.uranusRing) {
        const uRing = new THREE.Mesh(
          new THREE.RingGeometry(0.84, 1.12, 48),
          new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
        );
        uRing.rotation.y = 0.2;
        uRing.rotation.z = 1.4;
        mesh.add(uRing);
      }

      // Orbiting miniature moons (Earth's Moon, Jupiter's 4 Galilean Moons, Titan, Triton!)
      if (p.moons) {
        for (let m = 0; m < p.moons; m++) {
          const mDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.08 + (m === 0 ? 0.03 : 0), 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
          );
          const ang = (m / p.moons) * Math.PI * 2;
          const mRad = p.size * (1.75 + m * 0.42);
          mDot.position.set(Math.cos(ang) * mRad, (m % 2 - 0.5) * 0.15, Math.sin(ang) * mRad);
          mesh.add(mDot);
        }
      }

      g.add(pivot);
      this.solarPlanets.push({ pivot, mesh, speed: p.speed, spin: 0.8 + idx * 0.15 });
    });

    // 3,200-rock Main Asteroid Belt + 2,400-body Outer Kuiper Belt!
    const makeBelt = (count: number, rMin: number, rMax: number, tint: [number, number, number], seed: number) => {
      const rand = seededRand(seed);
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const size = new Float32Array(count);
      const alpha = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = rMin + rand() * (rMax - rMin);
        pos[i * 3] = Math.cos(ang) * rad;
        pos[i * 3 + 1] = (rand() - 0.5) * (rMax - rMin) * 0.42;
        pos[i * 3 + 2] = Math.sin(ang) * rad;
        col[i * 3] = tint[0]; col[i * 3 + 1] = tint[1]; col[i * 3 + 2] = tint[2];
        size[i] = 0.65 + rand() * 1.1;
        alpha[i] = 0.78;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
      const mat = createGlowParticleMaterial(0.85, 1.05);
      mat.uniforms.uPixelRatio = this.pixelRatioUniform;
      return new THREE.Points(geo, mat);
    };

    this.asteroidBelt = makeBelt(3200, 8.1, 9.0, [0.82, 0.76, 0.68], 404);
    this.kuiperBelt = makeBelt(2400, 19.6, 22.8, [0.58, 0.84, 1.0], 405);
    g.add(this.asteroidBelt, this.kuiperBelt);
    return g;
  }

  // ==================== STAGE 5: MONUMENTAL OORT CLOUD + INWARD COMETS ====================
  private buildStage5OortCloud(): THREE.Group {
    const g = new THREE.Group();
    this.oortGroup = g;
    const rand = seededRand(505);

    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSoftFlareTex('rgba(255,250,210,1)', 'rgba(251,191,36,0.48)'),
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    core.scale.set(3.2, 3.2, 1);
    g.add(core);

    g.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(12.2, 44, 32),
        new THREE.ShaderMaterial({
          vertexShader: ATMOS_VERT,
          fragmentShader: ATMOS_FRAG,
          uniforms: { uColor: { value: new THREE.Color('#7dd3fc') } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );

    // 7,200 icy comet nuclei
    const count = 7200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const r = 6.0 + Math.pow(rand(), 0.55) * 6.8;
      pos[i * 3] = sr * Math.cos(th) * r;
      pos[i * 3 + 1] = u * r;
      pos[i * 3 + 2] = sr * Math.sin(th) * r;
      const icy = rand();
      col[i * 3] = 0.52 + icy * 0.44; col[i * 3 + 1] = 0.82 + icy * 0.16; col[i * 3 + 2] = 1.0;
      size[i] = 0.7 + rand() * 1.5;
      alpha[i] = 0.75;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = createGlowParticleMaterial(0.86, 1.12);
    mat.uniforms.uPixelRatio = this.pixelRatioUniform;
    g.add(new THREE.Points(geo, mat));

    // 16 Glowing Long-Period Comets with cyan ion tails diving toward the Solar System!
    const tailMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
    for (let k = 0; k < 16; k++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const p1 = new THREE.Vector3(sr * Math.cos(th), u, sr * Math.sin(th)).multiplyScalar(7.5 + rand() * 4.5);
      const p2 = p1.clone().multiplyScalar(1.22);
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), tailMat));
    }
    return g;
  }

  // ==================== STAGE 6: ORION SPUR & 3D PILLARS OF CREATION NEBULA ====================
  private buildStage6OrionNeighborhood(): THREE.Group {
    const g = new THREE.Group();
    this.orionGroup = g;
    const rand = seededRand(606);

    const stars: Array<{ pos: [number, number, number]; r: number; col: number }> = [
      { pos: [0, 0, 0], r: 0.55, col: 0xfde047 },          // Sun
      { pos: [-6.4, 2.8, 2.4], r: 0.88, col: 0xbae6fd },   // Sirius
      { pos: [7.2, 4.0, -2.0], r: 1.75, col: 0xf97316 },   // Betelgeuse Red Supergiant!
      { pos: [-7.4, -3.8, -3.2], r: 1.25, col: 0x38bdf8 }, // Rigel Blue Supergiant!
      { pos: [4.5, -4.6, 4.2], r: 0.72, col: 0xe0f2fe },   // Vega
      { pos: [0.8, 6.8, -4.0], r: 0.92, col: 0xfef08a },   // Polaris
      { pos: [-3.2, 1.2, -6.5], r: 0.80, col: 0xf472b6 },  // Orion Trapezium
    ];

    const linePts: number[] = [];
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(s.r, 28, 20),
        new THREE.MeshBasicMaterial({ color: s.col })
      );
      mesh.position.set(...s.pos);
      const flare = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeSoftFlareTex('rgba(255,255,255,0.9)', 'rgba(186,230,253,0.34)'),
          color: s.col,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flare.scale.set(s.r * 5.8, s.r * 5.8, 1);
      mesh.add(flare);
      g.add(mesh);
      if (i > 0) linePts.push(0, 0, 0, ...s.pos);
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    g.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.36 })));

    // 8,500-particle 3D Volumetric Emission Nebula sculpted into Pillars of Creation + Cosmic Clouds!
    const count = 8500;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const cGold = new THREE.Color('#fbbf24');
    const cPink = new THREE.Color('#f472b6');
    const cTeal = new THREE.Color('#2dd4bf');
    const cViolet = new THREE.Color('#818cf8');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      if (i < 3200) {
        // 3 towering 3D Pillars of Creation columns!
        const pIdx = i % 3;
        const hNorm = rand();
        const px = (pIdx - 1) * 4.2 + Math.sin(hNorm * 4.0 + pIdx) * 0.8;
        const py = -5.5 + hNorm * (11.5 - pIdx * 1.8);
        const pz = -3.8 + (pIdx - 1) * 1.2;
        const rad = (1.8 - hNorm * 0.9) * Math.sqrt(rand());
        const a = rand() * Math.PI * 2;
        pos[i * 3] = px + Math.cos(a) * rad;
        pos[i * 3 + 1] = py;
        pos[i * 3 + 2] = pz + Math.sin(a) * rad;
        tmp.copy(cGold).lerp(cPink, hNorm);
        size[i] = 1.6 + rand() * 2.8;
        alpha[i] = 0.62;
      } else {
        const ang = rand() * Math.PI * 2;
        const rad = 2.5 + Math.pow(rand(), 0.72) * 12.5;
        pos[i * 3] = Math.cos(ang) * rad + (rand() - 0.5) * 3.2;
        pos[i * 3 + 1] = (rand() - 0.5) * 9.5;
        pos[i * 3 + 2] = Math.sin(ang) * rad + (rand() - 0.5) * 3.2;
        tmp.copy(i % 3 === 0 ? cPink : i % 3 === 1 ? cTeal : cViolet);
        size[i] = 1.1 + rand() * 2.5;
        alpha[i] = 0.52;
      }
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
    }
    const nebGeo = new THREE.BufferGeometry();
    nebGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    nebGeo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    nebGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    nebGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const nebMat = createGlowParticleMaterial(0.86, 1.16);
    nebMat.uniforms.uPixelRatio = this.pixelRatioUniform;
    g.add(new THREE.Points(nebGeo, nebMat));
    return g;
  }

  // ==================== STAGE 7: MONUMENTAL 20,000-STAR MILKY WAY ====================
  private buildStage7MilkyWay(): THREE.Group {
    const g = new THREE.Group();
    this.milkyWayGroup = buildGrandSpiralGalaxy(19000, 14.2, 4, '#fff4cc', '#60a5fa', '#c084fc', this.pixelRatioUniform, true);
    this.milkyWayGroup.rotation.set(0.54, 0.22, -0.22);

    this.milkySunBeacon = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.08, 12, 32),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    this.milkySunBeacon.rotation.x = Math.PI * 0.5;
    this.milkySunBeacon.position.set(6.5, 0.35, 2.8);
    this.milkySunBeacon.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    this.milkyWayGroup.add(this.milkySunBeacon);
    g.add(this.milkyWayGroup);
    return g;
  }

  // ==================== STAGE 8: MONUMENTAL LOCAL GROUP ====================
  private buildStage8LocalGroup(): THREE.Group {
    const g = new THREE.Group();
    this.localGroupRoot = g;

    const andromeda = buildGrandSpiralGalaxy(10000, 8.6, 4, '#fef08a', '#818cf8', '#f472b6', this.pixelRatioUniform, true);
    andromeda.position.set(-6.4, 2.6, -2.6);
    andromeda.rotation.set(0.75, 0.4, -0.48);
    g.add(andromeda);

    const mw = buildGrandSpiralGalaxy(7000, 6.2, 4, '#fffbeb', '#38bdf8', '#c084fc', this.pixelRatioUniform, false);
    mw.position.set(6.4, -2.4, 2.2);
    mw.rotation.set(0.42, -0.35, 0.28);
    g.add(mw);

    const m33 = buildGrandSpiralGalaxy(2800, 3.2, 3, '#e0f2fe', '#2dd4bf', '#60a5fa', this.pixelRatioUniform, false);
    m33.position.set(-1.8, -5.8, -4.4);
    m33.rotation.set(0.6, 0.2, 0.5);
    g.add(m33);

    // Sweeping gravitational tidal bridge + dwarf galaxies
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.4, 2.6, -2.6),
      new THREE.Vector3(-0.8, 1.2, 1.4),
      new THREE.Vector3(6.4, -2.4, 2.2),
    ]);
    g.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(bridgeCurve, 40, 0.11, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending })
      )
    );
    return g;
  }

  // ==================== STAGE 9: VIRGO SUPERCLUSTER + M87 RELATIVISTIC JETS ====================
  private buildStage9VirgoSupercluster(): THREE.Group {
    const g = new THREE.Group();
    this.virgoRoot = g;
    const rand = seededRand(909);

    // Colossal M87 Supergiant Elliptical Galaxy + Twin 26-unit Electric-Cyan Relativistic Black-Hole Jets!
    const m87 = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 28, 22),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.94 })
    );
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.34, 24.0, 14),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    jet.rotation.z = 0.68;
    const m87Halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSoftFlareTex('rgba(255,248,220,0.88)', 'rgba(251,146,60,0.34)'),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    m87Halo.scale.set(11.5, 11.5, 1);
    m87.add(jet, m87Halo);
    g.add(m87);

    const clusterColors = [0xfbbf24, 0x60a5fa, 0xc084fc, 0xf472b6, 0x38bdf8];
    for (let i = 0; i < 52; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = 3.4 + Math.pow(rand(), 0.72) * 11.2;
      const col = clusterColors[i % clusterColors.length];
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.4 + rand() * 0.72, 20),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      disc.position.set(Math.cos(ang) * dist, (rand() - 0.5) * 7.8, Math.sin(ang) * dist);
      disc.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      g.add(disc);
    }

    const count = 8000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const cGold = new THREE.Color('#fde047');
    const cBlue = new THREE.Color('#60a5fa');
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const r = Math.pow(rand(), 1.32) * 14.8;
      pos[i * 3] = sr * Math.cos(th) * r;
      pos[i * 3 + 1] = u * r * 0.58;
      pos[i * 3 + 2] = sr * Math.sin(th) * r;
      tmp.copy(cGold).lerp(cBlue, r / 14.8);
      col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      size[i] = 0.75 + rand() * 1.5;
      alpha[i] = 0.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    const mat = createGlowParticleMaterial(0.88, 1.15);
    mat.uniforms.uPixelRatio = this.pixelRatioUniform;
    g.add(new THREE.Points(geo, mat));
    return g;
  }

  // ==================== STAGE 10: MONUMENTAL LANIAKEA FEATHER RIVERS ====================
  private buildStage10Laniakea(): THREE.Group {
    const g = new THREE.Group();
    this.laniakeaRoot = g;
    const rand = seededRand(1010);

    const attractor = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb })
    );
    attractor.position.set(1.5, 0.2, 0);
    g.add(attractor);

    const beadPositions: number[] = [];
    const beadColors: number[] = [];
    const beadSizes: number[] = [];
    const beadAlphas: number[] = [];
    const cTip = new THREE.Color('#38bdf8');
    const cMid = new THREE.Color('#fde047');
    const cCore = new THREE.Color('#fb7185');
    const tmp = new THREE.Color();

    for (let s = 0; s < 56; s++) {
      const phi = (s / 56) * Math.PI * 2 + (rand() - 0.5) * 0.2;
      const elev = (rand() - 0.5) * 1.2;
      const outerR = 10.5 + rand() * 4.5;
      const p0 = new THREE.Vector3(Math.cos(phi) * Math.cos(elev) * outerR, Math.sin(elev) * outerR * 0.65, Math.sin(phi) * Math.cos(elev) * outerR);
      const p1 = p0.clone().multiplyScalar(0.62).add(new THREE.Vector3(Math.sin(phi) * 3.0, (rand() - 0.5) * 2.4, -Math.cos(phi) * 3.0));
      const p2 = p0.clone().multiplyScalar(0.28).add(new THREE.Vector3(1.0, 0.2, 0));
      const p3 = new THREE.Vector3(1.5, 0.2, 0);

      const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
      g.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 32, 0.05, 5, false),
          new THREE.MeshBasicMaterial({
            color: s % 3 === 0 ? 0xfde047 : s % 3 === 1 ? 0x38bdf8 : 0xf472b6,
            transparent: true,
            opacity: 0.44,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );

      for (let b = 0; b < 140; b++) {
        const t = rand();
        const pt = curve.getPoint(t);
        beadPositions.push(pt.x + (rand() - 0.5) * 0.6, pt.y + (rand() - 0.5) * 0.6, pt.z + (rand() - 0.5) * 0.6);
        if (t < 0.5) tmp.copy(cTip).lerp(cMid, t * 2);
        else tmp.copy(cMid).lerp(cCore, (t - 0.5) * 2);
        beadColors.push(tmp.r, tmp.g, tmp.b);
        beadSizes.push(0.8 + rand() * 1.45);
        beadAlphas.push(0.86);
      }
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(beadPositions, 3));
    bGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(beadColors, 3));
    bGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(beadSizes, 1));
    bGeo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(beadAlphas, 1));
    const bMat = createGlowParticleMaterial(0.9, 1.18);
    bMat.uniforms.uPixelRatio = this.pixelRatioUniform;
    g.add(new THREE.Points(bGeo, bMat));
    return g;
  }

  // ==================== STAGE 11 & 12: MONUMENTAL COSMIC WEB + 93B LY OBSERVABLE UNIVERSE ====================
  private buildCosmicWebLattice(radius: number, seed: number, nodeCount: number): THREE.Group {
    const g = new THREE.Group();
    const rand = seededRand(seed);

    const nodes: THREE.Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const u = rand() * 2 - 1;
      const th = rand() * Math.PI * 2;
      const sr = Math.sqrt(1 - u * u);
      const r = radius * (0.24 + Math.pow(rand(), 0.55) * 0.76);
      nodes.push(new THREE.Vector3(sr * Math.cos(th) * r, u * r, sr * Math.sin(th) * r));
    }

    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const filPos: number[] = [];
    const filCol: number[] = [];
    const filSize: number[] = [];
    const filAlpha: number[] = [];
    const cNode = new THREE.Color('#fde047');
    const cFil = new THREE.Color('#a78bfa');
    const cCyan = new THREE.Color('#38bdf8');
    const tmp = new THREE.Color();

    for (let i = 0; i < nodes.length; i++) {
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.2 + rand() * 0.18, 12, 10), nodeMat);
      hub.position.copy(nodes[i]);
      g.add(hub);

      const dists = nodes
        .map((n, j) => ({ j, d: nodes[i].distanceTo(n) }))
        .filter((x) => x.j > i)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);

      for (const { j, d } of dists) {
        if (d > radius * 0.88) continue;
        const mid = nodes[i]
          .clone()
          .add(nodes[j])
          .multiplyScalar(0.5)
          .add(new THREE.Vector3((rand() - 0.5) * 1.8, (rand() - 0.5) * 1.8, (rand() - 0.5) * 1.8));
        const curve = new THREE.QuadraticBezierCurve3(nodes[i], mid, nodes[j]);
        g.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(curve, 16, 0.055, 5, false),
            new THREE.MeshBasicMaterial({
              color: (i + j) % 2 === 0 ? 0xa78bfa : 0x38bdf8,
              transparent: true,
              opacity: 0.45,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          )
        );

        for (let k = 0; k < 65; k++) {
          const t = rand();
          const pt = curve.getPoint(t);
          filPos.push(pt.x + (rand() - 0.5) * 0.55, pt.y + (rand() - 0.5) * 0.55, pt.z + (rand() - 0.5) * 0.55);
          const endGlow = 1 - Math.abs(t - 0.5) * 2;
          tmp.copy((i + j) % 2 === 0 ? cFil : cCyan).lerp(cNode, (1 - endGlow) * 0.65);
          filCol.push(tmp.r, tmp.g, tmp.b);
          filSize.push(0.8 + rand() * 1.35);
          filAlpha.push(0.84);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(filPos, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(filCol, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(filSize, 1));
    geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(filAlpha, 1));
    const mat = createGlowParticleMaterial(0.88, 1.15);
    mat.uniforms.uPixelRatio = this.pixelRatioUniform;
    g.add(new THREE.Points(geo, mat));
    return g;
  }

  private buildStage11CosmicWeb(): THREE.Group {
    this.cosmicWebRoot = this.buildCosmicWebLattice(14.0, 1111, 52);
    return this.cosmicWebRoot;
  }

  private buildStage12ObservableUniverse(): THREE.Group {
    const g = new THREE.Group();
    this.universeRoot = g;

    g.add(this.buildCosmicWebLattice(9.2, 1212, 46));

    this.cmbMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: CMB_FRAG,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(10.6, 64, 48), this.cmbMat));

    // Glowing Astrophysical Horizon Astrolabe Rings (93-Billion-Light-Year Boundary!)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    const eqRing = new THREE.Mesh(new THREE.RingGeometry(11.1, 11.24, 128), ringMat);
    eqRing.rotation.x = Math.PI * 0.5;
    const merRing1 = new THREE.Mesh(new THREE.RingGeometry(11.1, 11.24, 128), ringMat);
    merRing1.rotation.y = Math.PI * 0.25;
    const merRing2 = new THREE.Mesh(new THREE.RingGeometry(11.1, 11.24, 128), ringMat);
    merRing2.rotation.y = -Math.PI * 0.25;
    g.add(eqRing, merRing1, merRing2);
    return g;
  }

  /**
   * Expose any of the 12 high-craft 3D cosmic monuments for seamless inline meteor fly-by inside MeteorOdysseySystem!
   * Positions the stage group cleanly at the target 3D world position right ahead of the flying comet!
   */
  public getStageGroup(index: number): THREE.Group | null {
    return this.stageGroups[index] ?? null;
  }

  public getStageCount(): number {
    return this.stageGroups.length;
  }

  public animateStageInline(
    index: number,
    dt: number,
    elapsed: number,
    camera: THREE.Camera,
    options?: { hidePlaque?: boolean; plaqueOpacity?: number; skipPlaqueSync?: boolean }
  ) {
    const clampedDt = Math.min(dt, 0.05);

    if (index === 0) this.moonMesh.rotation.y += clampedDt * 0.22;
    else if (index === 1) {
      this.earthMesh.rotation.y += clampedDt * 0.25;
      this.earthClouds.rotation.y += clampedDt * 0.34;
      this.earthCloudsMat.uniforms.uTime.value = elapsed;
      this.earthMoonPivot.rotation.y += clampedDt * 0.55;
    } else if (index === 2) {
      this.sunMat.uniforms.uTime.value = elapsed;
      this.sunGroup.rotation.y += clampedDt * 0.12;
    } else if (index === 3) {
      this.sunMat.uniforms.uTime.value = elapsed;
      for (const p of this.solarPlanets) {
        p.pivot.rotation.y += clampedDt * p.speed * 0.52;
        p.mesh.rotation.y += clampedDt * p.spin;
      }
      this.asteroidBelt.rotation.y += clampedDt * 0.08;
      this.kuiperBelt.rotation.y += clampedDt * 0.04;
    } else if (index === 4) {
      this.oortGroup.rotation.y += clampedDt * 0.07;
    } else if (index === 5) {
      this.orionGroup.rotation.y += clampedDt * 0.08;
    } else if (index === 6) {
      this.milkyWayGroup.rotation.y += clampedDt * 0.12;
      this.milkySunBeacon.scale.setScalar(1.0 + Math.sin(elapsed * 4.5) * 0.25);
    } else if (index === 7) {
      this.localGroupRoot.rotation.y += clampedDt * 0.09;
    } else if (index === 8) {
      this.virgoRoot.rotation.y += clampedDt * 0.09;
    } else if (index === 9) {
      this.laniakeaRoot.rotation.y += clampedDt * 0.11;
    } else if (index === 10) {
      this.cosmicWebRoot.rotation.y += clampedDt * 0.08;
    } else if (index === 11) {
      this.cmbMat.uniforms.uTime.value = elapsed;
      this.universeRoot.rotation.y += clampedDt * 0.09;
    }

    // Avoid duplicate per-frame plaque matrix inversion when post-lookAt syncPlaquesToCamera handles it!
    if (!options?.skipPlaqueSync || options?.hidePlaque) {
      this.syncInlinePlaqueToCamera(index, clampedDt, elapsed, camera, options);
    }
  }

  /**
   * Frustum-Locked 3D Spatial Plaque Framing:
   * No matter how freely the user steers left/right/up/down, the 3D Liquid Glass description plaque
   * ALWAYS glides smoothly inside the unobstructed safe viewport region, faces the audience squarely,
   * stays at constant razor-sharp reading size, and tethers its glowing laser pointer directly to the celestial body!
   */
  public getActivePlaqueHudState(): CosmicPlaqueHudState {
    return this.hudState;
  }

  public clearPlaqueHud() {
    this.hudState.visible = false;
    this.hudState.opacity = 0;
  }

  public syncInlinePlaqueToCamera(
    index: number,
    dt: number,
    elapsed: number,
    camera: THREE.Camera,
    options?: { hidePlaque?: boolean; plaqueOpacity?: number }
  ) {
    const sg = this.stageGroups[index];
    const pg = this.plaqueGroups[index];
    const pm = this.plaqueMeshes[index] as THREE.Mesh | undefined;
    const rm = this.reticleMeshes[index] as THREE.Mesh | undefined;
    const ln = this.plaqueLines[index];
    const info = COSMIC_SCALE_STAGES[index];
    if (!sg || !pg || !pm || !info) return;

    if (options?.hidePlaque) {
      pg.visible = false;
      if (this.hudState.index === index) {
        this.hudState.visible = false;
        this.hudState.opacity = 0;
      }
      return;
    }
    pg.visible = true;
    // Hide WebGL FBO plaque plane and render via 3D-laser-tethered Native 3x Retina DOM Liquid Glass card!
    pm.visible = false;

    const fadeOp = THREE.MathUtils.clamp(options?.plaqueOpacity ?? 1.0, 0, 1);
    const clampedDt = Math.min(Math.max(dt, 0.001), 0.05);

    sg.updateWorldMatrix(true, false);
    camera.updateMatrixWorld(true);
    sg.getWorldPosition(this.tmpPlanetWorld);

    // Determine which side of the viewport keeps the plaque 100% unobstructed by the planet & UI!
    this.tmpPlanetNdc.copy(this.tmpPlanetWorld).project(camera);
    const persp = camera as THREE.PerspectiveCamera;
    const softLand = document.documentElement.classList.contains('soft-landscape');
    const effVw = softLand ? window.innerHeight : window.innerWidth;
    const effVh = softLand ? window.innerWidth : window.innerHeight;
    const aspect = persp.aspect || effVw / Math.max(1, effVh);
    const isPortrait = !softLand && aspect < 0.85;
    const targetSide = isPortrait ? 0 : this.tmpPlanetNdc.x <= 0.16 ? 1 : -1;
    this.plaqueSideSmooth[index] =
      (this.plaqueSideSmooth[index] ?? 1) +
      (targetSide - (this.plaqueSideSmooth[index] ?? 1)) * Math.min(1, clampedDt * 4.5);

    camera.getWorldDirection(this.tmpCamForward);
    this.tmpCamRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
    this.tmpCamUp.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();

    const readDist = isPortrait ? 25.0 : 21.0;
    const fovRad = THREE.MathUtils.degToRad(persp.fov || 58);
    const halfH = Math.tan(fovRad * 0.5) * readDist;
    const halfW = halfH * aspect;

    // Safe screen anchor: well clear of top pills, left code cascade, and bottom lyrics!
    const isCompactLandscape = !isPortrait && effVh <= 540;
    const offX = isPortrait ? 0 : halfW * (isCompactLandscape ? 0.40 : 0.44) * this.plaqueSideSmooth[index];
    const offY = isPortrait ? halfH * 0.36 : halfH * (isCompactLandscape ? 0.06 : 0.12);

    this.tmpDesiredPlaqueWorld
      .copy(camera.position)
      .addScaledVector(this.tmpCamForward, readDist)
      .addScaledVector(this.tmpCamRight, offX)
      .addScaledVector(this.tmpCamUp, offY);

    // Exact NDC projection for the native Retina DOM card center (0-frame lag!)
    const ndcX = offX / Math.max(0.001, halfW);
    const ndcY = offY / Math.max(0.001, halfH);
    this.hudState.visible = fadeOp > 0.015;
    this.hudState.opacity = fadeOp;
    this.hudState.screenX = (ndcX * 0.5 + 0.5) * 100;
    this.hudState.screenY = (-ndcY * 0.5 + 0.5) * 100;
    this.hudState.index = index;
    this.hudState.total = COSMIC_SCALE_STAGES.length;
    this.hudState.title = info.title;
    this.hudState.subtitle = info.subtitle;
    this.hudState.scaleBadge = info.scaleBadge;
    this.hudState.fact = info.fact;
    this.hudState.accentHex = info.accentHex;

    // Transform desired world position & orientation into sg local space for 3D reticle + glowing laser tether
    pg.quaternion.identity();
    this.tmpStageInvMatrix.copy(sg.matrixWorld).invert();
    sg.getWorldQuaternion(this.tmpStageInvQuat).invert();
    const invS = 1.0 / Math.max(0.05, sg.scale.x);

    // Check whether the celestial body is still in front of the camera for the glowing 3D laser leader line
    const toPlanetDot = this.tmpEdgeWorld
      .copy(this.tmpPlanetWorld)
      .sub(camera.position)
      .dot(this.tmpCamForward);
    const planetInFront = THREE.MathUtils.smoothstep(toPlanetDot, 2.5, 10.0);

    if (rm) {
      rm.position.set(...info.anchorPoint);
      rm.quaternion.copy(this.tmpStageInvQuat).multiply(camera.quaternion);
      rm.scale.setScalar((1.0 + Math.sin(elapsed * 5.0) * 0.22) * invS * 0.85);
      (rm.material as THREE.MeshBasicMaterial).opacity = fadeOp * 0.92 * planetInFront;
    }

    if (ln) {
      // Map the actual responsive Retina HUD card half-extents into world units at readDist so the 3D laser touches its rim!
      const vw = Math.max(320, effVw);
      const vh = Math.max(320, effVh);
      const cardPxW = isPortrait ? Math.min(340, vw * 0.88) : isCompactLandscape ? Math.min(316, vw * 0.44) : Math.min(410, vw * 0.36);
      const cardPxH = isPortrait ? 132 : isCompactLandscape ? 122 : 162;
      const halfCardWorldW = (cardPxW / vw) * halfW;
      const halfCardWorldH = (cardPxH / vh) * halfH;

      const edgeDir = isPortrait ? 0 : this.plaqueSideSmooth[index] >= 0 ? -1 : 1;
      this.tmpEdgeWorld
        .copy(this.tmpDesiredPlaqueWorld)
        .addScaledVector(this.tmpCamRight, edgeDir * halfCardWorldW)
        .addScaledVector(this.tmpCamUp, isPortrait ? -halfCardWorldH : -halfCardWorldH * 0.12);
      this.tmpEdgeLocal.copy(this.tmpEdgeWorld).applyMatrix4(this.tmpStageInvMatrix);

      const posAttr = ln.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, info.anchorPoint[0], info.anchorPoint[1], info.anchorPoint[2]);
      posAttr.setXYZ(1, this.tmpEdgeLocal.x, this.tmpEdgeLocal.y, this.tmpEdgeLocal.z);
      posAttr.needsUpdate = true;
      (ln.material as THREE.LineBasicMaterial).opacity = fadeOp * 0.72 * planetInFront;
    }
  }

  // ==================== Real-Time Animation, 3D Spatial Billboarding & Continuous Guide Meteor ====================
  public update(dt: number, elapsed: number, camera?: THREE.Camera) {
    if (!this.active) return;
    const clampedDt = Math.min(dt, 0.05);

    this.deepFieldStars.rotation.y += clampedDt * 0.012;

    // Auto-advance documentary journey cleanly (stops gracefully on Stage 12 Observable Universe!)
    if (this.autoPlay && this.transitionT >= 0.99 && this.currentIndex < COSMIC_SCALE_STAGES.length - 1) {
      this.stageElapsed += clampedDt;
      if (this.stageElapsed >= this.stageDurationSec) {
        this.nextStage();
      }
    }

    // Silky Logarithmic Zoom-Out / Zoom-In Scale Morph!
    if (this.transitionT < 1.0) {
      this.transitionT = Math.min(1.0, this.transitionT + clampedDt * 1.05);
      const ease = 1 - Math.pow(1 - this.transitionT, 3);
      const curGroup = this.stageGroups[this.currentIndex];
      if (this.transitionDir > 0) {
        curGroup.scale.setScalar(3.6 - 2.6 * ease);
        if (this.prevIndex >= 0) {
          const oldG = this.stageGroups[this.prevIndex];
          oldG.scale.setScalar(Math.max(0.02, 1.0 - 0.96 * ease));
          if (this.transitionT >= 1.0) {
            oldG.visible = false;
            oldG.scale.setScalar(1);
          }
        }
      } else {
        curGroup.scale.setScalar(0.08 + 0.92 * ease);
        if (this.prevIndex >= 0) {
          const oldG = this.stageGroups[this.prevIndex];
          oldG.scale.setScalar(1.0 + 2.6 * ease);
          if (this.transitionT >= 1.0) {
            oldG.visible = false;
            oldG.scale.setScalar(1);
          }
        }
      }
    }

    // Orient ALL 3D Spatial Floating Callout Plaques & Reticles smoothly toward the live camera!
    if (camera) {
      for (const pm of this.plaqueMeshes) {
        if (pm.parent?.parent?.visible) {
          pm.quaternion.copy(camera.quaternion);
        }
      }
      for (const rm of this.reticleMeshes) {
        if (rm.parent?.parent?.visible) {
          rm.quaternion.copy(camera.quaternion);
          const s = 1.0 + Math.sin(elapsed * 5.0) * 0.22;
          rm.scale.setScalar(s);
        }
      }
    }

    // Animate Continuous Blazing Guide Meteor sweeping gracefully through the active cosmic monument!
    const orbitR = this.currentIndex <= 2 ? 9.8 : 14.5;
    const tC = elapsed * 0.68;
    this.tmpCometPos.set(
      Math.cos(tC) * orbitR,
      Math.sin(tC * 1.5) * (orbitR * 0.36),
      Math.sin(tC) * orbitR * 0.85
    );
    this.guideCometHead.position.copy(this.tmpCometPos);
    for (let i = this.guideRibbonHistory.length - 1; i > 0; i--) {
      this.guideRibbonHistory[i].lerp(this.guideRibbonHistory[i - 1], Math.min(1, clampedDt * 24.0));
    }
    this.guideRibbonHistory[0].copy(this.tmpCometPos);

    const camLocal = camera
      ? camera.position.clone().sub(this.group.position)
      : new THREE.Vector3(0, 4, 28);
    for (let i = 0; i < this.guideRibbonHistory.length; i++) {
      const u = i / (this.guideRibbonHistory.length - 1);
      const p = this.guideRibbonHistory[i];
      if (i === 0) this.tmpTan.subVectors(p, this.guideRibbonHistory[1]);
      else this.tmpTan.subVectors(this.guideRibbonHistory[i - 1], p);
      if (this.tmpTan.lengthSq() < 1e-6) this.tmpTan.set(1, 0, 0);
      else this.tmpTan.normalize();

      this.tmpToCam.subVectors(camLocal, p).normalize();
      this.tmpSide.crossVectors(this.tmpTan, this.tmpToCam);
      if (this.tmpSide.lengthSq() < 1e-6) this.tmpSide.set(0, 1, 0);
      else this.tmpSide.normalize();

      const w = 0.28 * Math.sin(Math.min(1, u * 5.0) * Math.PI * 0.5) * Math.pow(1 - u, 0.85);
      const v0 = i * 2;
      this.guideRibbonPosAttr.setXYZ(v0, p.x + this.tmpSide.x * w, p.y + this.tmpSide.y * w, p.z + this.tmpSide.z * w);
      this.guideRibbonPosAttr.setXYZ(v0 + 1, p.x - this.tmpSide.x * w, p.y - this.tmpSide.y * w, p.z - this.tmpSide.z * w);
    }
    this.guideRibbonPosAttr.needsUpdate = true;
    this.guideRibbonMat.uniforms.uTime.value = elapsed;

    // Animate whichever 3D astrophysical entities are currently visible!
    if (this.stageGroups[0].visible) this.moonMesh.rotation.y += clampedDt * 0.2;
    if (this.stageGroups[1].visible) {
      this.earthMesh.rotation.y += clampedDt * 0.24;
      this.earthClouds.rotation.y += clampedDt * 0.31;
      this.earthCloudsMat.uniforms.uTime.value = elapsed;
      this.earthMoonPivot.rotation.y += clampedDt * 0.52;
    }
    if (this.stageGroups[2].visible || this.stageGroups[3].visible) {
      this.sunMat.uniforms.uTime.value = elapsed;
    }
    if (this.stageGroups[2].visible) this.sunGroup.rotation.y += clampedDt * 0.12;
    if (this.stageGroups[3].visible) {
      for (const p of this.solarPlanets) {
        p.pivot.rotation.y += clampedDt * p.speed * 0.52;
        p.mesh.rotation.y += clampedDt * p.spin;
      }
      this.asteroidBelt.rotation.y += clampedDt * 0.08;
      this.kuiperBelt.rotation.y += clampedDt * 0.04;
    }
    if (this.stageGroups[4].visible) {
      this.oortGroup.rotation.y += clampedDt * 0.07;
      this.oortGroup.rotation.x = Math.sin(elapsed * 0.2) * 0.1;
    }
    if (this.stageGroups[5].visible) this.orionGroup.rotation.y += clampedDt * 0.08;
    if (this.stageGroups[6].visible) {
      this.milkyWayGroup.rotation.y += clampedDt * 0.12;
      this.milkySunBeacon.scale.setScalar(1.0 + Math.sin(elapsed * 4.5) * 0.25);
    }
    if (this.stageGroups[7].visible) this.localGroupRoot.rotation.y += clampedDt * 0.09;
    if (this.stageGroups[8].visible) this.virgoRoot.rotation.y += clampedDt * 0.09;
    if (this.stageGroups[9].visible) this.laniakeaRoot.rotation.y += clampedDt * 0.11;
    if (this.stageGroups[10].visible) {
      this.cosmicWebRoot.rotation.y += clampedDt * 0.08;
      this.cosmicWebRoot.rotation.x = Math.sin(elapsed * 0.18) * 0.14;
    }
    if (this.stageGroups[11].visible) {
      this.cmbMat.uniforms.uTime.value = elapsed;
      this.universeRoot.rotation.y += clampedDt * 0.09;
    }
  }
}
