import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PUBLIC_MODELS_DIR = path.join(__dirname, 'public', 'models');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.gz': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function findVillageModelPath() {
  const candidates = [
    path.join(PUBLIC_MODELS_DIR, 'village.glb'),
    path.join(DIST_DIR, 'models', 'village.glb'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  }
  return null;
}

let hasClientConnected = false;
let lastHeartbeatMs = Date.now();
let shutdownTimer = null;

function scheduleCleanExit(reason) {
  if (shutdownTimer) return;
  shutdownTimer = setTimeout(() => {
    if (Date.now() - lastHeartbeatMs >= 2400) {
      console.log(`\n  [AUTO-EXIT] ${reason} - Closing server cleanly...`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 300);
    } else {
      shutdownTimer = null;
    }
  }, 2600);
}

// Watchdog: once browser connected, auto-close cleanly if browser closes without firing beacon!
setInterval(() => {
  if (hasClientConnected && Date.now() - lastHeartbeatMs > 7500) {
    console.log('\n  [AUTO-EXIT] Browser closed - Closing server cleanly...');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 300);
  }
}, 2000).unref();

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || '/').split('?')[0];

  if (reqUrl === '/api/heartbeat') {
    hasClientConnected = true;
    lastHeartbeatMs = Date.now();
    if (shutdownTimer) {
      clearTimeout(shutdownTimer);
      shutdownTimer = null;
    }
    res.writeHead(204, { 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (reqUrl === '/api/shutdown') {
    res.writeHead(204, { 'Cache-Control': 'no-store' });
    res.end();
    scheduleCleanExit('Browser tab closed');
    return;
  }

  // Zero-404 status endpoint so Three.js automatically loads Blender-exported village.glb when dropped in!
  if (reqUrl === '/api/model-status') {
    const modelPath = findVillageModelPath();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify({ hasVillageModel: Boolean(modelPath), url: modelPath ? '/models/village.glb' : null }));
    return;
  }

  // Live-serve Blender models directly from public/models/ without requiring a rebuild!
  if (reqUrl.startsWith('/models/')) {
    const rel = path.basename(reqUrl);
    const pubPath = path.join(PUBLIC_MODELS_DIR, rel);
    if (fs.existsSync(pubPath) && fs.statSync(pubPath).isFile()) {
      const ext = path.extname(pubPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      fs.createReadStream(pubPath).pipe(res);
      return;
    }
  }

  let filePath = path.join(DIST_DIR, reqUrl === '/' ? 'index.html' : reqUrl);
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // Return 204 cleanly for optional user-supplied audio so DevTools has 0 failed requests
    if (reqUrl.startsWith('/audio/')) {
      res.writeHead(204);
      res.end();
      return;
    }
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const stat = fs.statSync(filePath);
  const totalSize = stat.size;
  const contentType = MIME[ext] || 'application/octet-stream';
  const cacheControl = ext === '.wasm' || ext === '.task' ? 'public, max-age=86400' : 'no-cache';

  const rangeHeader = req.headers.range;
  if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
    const [startStr, endStr] = rangeHeader.replace(/^bytes=/, '').split('-');
    let start = startStr ? parseInt(startStr, 10) : 0;
    let end = endStr ? parseInt(endStr, 10) : totalSize - 1;
    if (Number.isNaN(start) || start < 0) start = 0;
    if (Number.isNaN(end) || end >= totalSize) end = totalSize - 1;
    if (start > end || start >= totalSize) {
      res.writeHead(416, { 'Content-Range': `bytes */${totalSize}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${totalSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Cache-Control': cacheControl,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': String(totalSize),
    'Accept-Ranges': 'bytes',
    'Cache-Control': cacheControl,
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  ✨ 2027 羊村星夜 · 3D 手势代码烟花盛典 已离线启动！`);
  console.log(`  👉 浏览器访问: http://127.0.0.1:${PORT}\n`);
  console.log(`  提示：如需自定义背景音乐，请将 MP3 放入 public/audio/bgm.mp3（或 dist/audio/bgm.mp3）。`);
  console.log(`  按 Ctrl+C 停止服务。\n`);
});
