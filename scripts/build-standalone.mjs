import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const argEdition = process.argv.find((a) => a.startsWith('--edition='))?.split('=')[1];
const edition = argEdition === 'web' ? 'web' : 'classroom';
const isClassroom = edition === 'classroom';
const argOut = process.argv.find((a) => a.startsWith('--out='))?.split('=')[1];
const outPath = argOut
  ? path.resolve(root, argOut)
  : path.join(
      root,
      isClassroom
        ? '2027羊年烟花盛典_课堂演示版_双击直接运行.html'
        : '2027羊年烟花盛典_网站版_双击直接运行.html'
    );

const SHEEP_FILES = {
  xiyangyang: ['public/sheep/xiyangyang.webp', 'image/webp'],
  meiyangyang: ['public/sheep/meiyangyang.jpg', 'image/jpeg'],
  lanyangyang: ['public/sheep/lanyangyang.jpg', 'image/jpeg'],
  feiyangyang: ['public/sheep/feiyangyang.jpg', 'image/jpeg'],
  nuanyangyang: ['public/sheep/nuanyangyang.webp', 'image/webp'],
  manyangyang: ['public/sheep/manyangyang.webp', 'image/webp'],
  huitailang: ['public/sheep/huitailang.jpg', 'image/jpeg'],
};

async function buildStandalone() {
  console.log(`1) Bundling [${edition.toUpperCase()}] TypeScript + Three.js into classic offline IIFE (zero file:// CORS)...`);
  const glassCssPath = path.join(root, 'src/glass/glass.css');
  const glassCssContent = fs.existsSync(glassCssPath) ? fs.readFileSync(glassCssPath, 'utf8') : '';
  const cssContent = `${glassCssContent}\n${fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8')}`;

  const result = await esbuild.build({
    entryPoints: [path.join(root, 'src/main.ts')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
    minify: true,
    define: {
      __APP_EDITION__: JSON.stringify(edition),
    },
    loader: { '.css': 'empty' }, // We inline styles.css cleanly into <style>
  });

  const jsCode = result.outputFiles[0].text;

  console.log('2) Embedding all 7 sheep & all studio-cutout Nailong WebP assets as base64 data URIs...');
  const embeddedSheep = {};
  for (const [id, [rel, mime]] of Object.entries(SHEEP_FILES)) {
    const abs = path.join(root, rel);
    if (fs.existsSync(abs)) {
      embeddedSheep[id] = `data:${mime};base64,${fs.readFileSync(abs).toString('base64')}`;
    }
  }
  const embeddedNailong = {};
  const nailongDir = path.join(root, 'public/nailong');
  if (fs.existsSync(nailongDir)) {
    for (const fname of fs.readdirSync(nailongDir).sort()) {
      if (!fname.endsWith('.webp')) continue;
      const id = fname.slice(0, -5);
      embeddedNailong[id] = `data:image/webp;base64,${fs.readFileSync(path.join(nailongDir, fname)).toString('base64')}`;
    }
  }
  console.log(`   -> Embedded ${Object.keys(embeddedNailong).length} Nailong cutout assets.`);

  console.log(
    isClassroom
      ? '3) Embedding Blender 3D Laputa Floating Sky Island (village.glb) [Classroom Edition: NO BGM embedded]...'
      : '3) Embedding Blender 3D Laputa Floating Sky Island (village.glb) & BGM audio [Web Edition]...'
  );
  const glbPath = path.join(root, 'public/models/village.glb');
  const glbB64 = fs.existsSync(glbPath) ? fs.readFileSync(glbPath).toString('base64') : '';
  const bgmPath = path.join(root, 'public/audio/bgm.mp3');
  const bgmDataUri =
    !isClassroom && fs.existsSync(bgmPath)
      ? `data:audio/mpeg;base64,${fs.readFileSync(bgmPath).toString('base64')}`
      : '';

  console.log('4) Assembling zero-dependency double-clickable HTML...');
  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

  // Inject styles.css + glass.css inline inside <head>
  html = html.replace('</head>', `<style>\n${cssContent}\n</style>\n</head>`);

  // Replace <script type="module" src="/src/main.ts"></script> with embedded assets + classic IIFE script!
  // Escape </script> defensively in minified bundle
  const safeJs = jsCode.replace(/<\/script>/gi, '<\\/script>');
  const inlineBlock = [
    `<script>`,
    `window.__APP_EDITION__ = ${JSON.stringify(edition)};`,
    `window.__EMBEDDED_SHEEP_ASSETS__ = ${JSON.stringify(embeddedSheep)};`,
    `window.__EMBEDDED_NAILONG_ASSETS__ = ${JSON.stringify(embeddedNailong)};`,
    `window.__EMBEDDED_VILLAGE_GLB__ = ${JSON.stringify(glbB64)};`,
    `window.__EMBEDDED_BGM_AUDIO__ = ${JSON.stringify(bgmDataUri)};`,
    `</script>`,
    `<script>`,
    safeJs,
    `</script>`,
  ].join('\n');

  html = html.replace(/<script\s+type="module"\s+src="\/src\/main\.ts"><\/script>/i, () => inlineBlock);

  fs.writeFileSync(outPath, html, 'utf8');
  const sizeMB = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`STANDALONE_HTML_SUCCESS: ${outPath} (${sizeMB} MB)`);
}

buildStandalone().catch((err) => {
  console.error('Standalone build failed:', err);
  process.exit(1);
});
