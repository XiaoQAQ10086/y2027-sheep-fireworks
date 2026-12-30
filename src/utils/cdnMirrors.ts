/**
 * Mainland-China Domestic CDN Mirror Accelerator for Large Static Assets:
 * - On localhost / LAN / file:// / Tencent EdgeOne: uses same-origin `./<path>` directly (0ms LAN / 7 MB/s domestic!)
 * - On overseas static hosts (e.g. Cloudflare *.pages.dev): cascades verified Mainland-China CDN mirrors
 *   (jsd.onmicrosoft.cn -> cdn.jsdmirror.com -> gcore.jsdelivr.net) backed by the public GitHub repo,
 *   with automatic same-origin fallback!
 */
export const GITHUB_PUBLIC_REPO = 'XiaoQAQ10086/y2027-sheep-fireworks@main';

const CHINA_GH_MIRRORS = [
  `https://jsd.onmicrosoft.cn/gh/${GITHUB_PUBLIC_REPO}/public`,
  `https://cdn.jsdmirror.com/gh/${GITHUB_PUBLIC_REPO}/public`,
  `https://gcore.jsdelivr.net/gh/${GITHUB_PUBLIC_REPO}/public`,
];

let preferredMirrorIdx = 0;

export function isLocalOrDomesticOrigin(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.location.protocol === 'file:') return true;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.') ||
    host.endsWith('.local') ||
    host.endsWith('.edgeone.run') ||
    host.endsWith('.edgeone.app') ||
    host.endsWith('.edgeone.site')
  );
}

/** Returns ordered list of URLs to try for a file inside `public/` (e.g. `models/village.glb.gz`), prioritizing the fastest proven China mirror! */
export function getAcceleratedAssetUrls(publicRelPath: string): string[] {
  const clean = publicRelPath.replace(/^\.?\//, '');
  const sameOrigin = `./${clean}`;
  if (isLocalOrDomesticOrigin()) {
    return [sameOrigin];
  }
  const orderedMirrors = [
    CHINA_GH_MIRRORS[preferredMirrorIdx],
    ...CHINA_GH_MIRRORS.filter((_, idx) => idx !== preferredMirrorIdx),
  ];
  return [...orderedMirrors.map((base) => `${base}/${clean}`), sameOrigin];
}

function loadSingleImageWithTimeout(url: string, timeoutMs: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      img.src = '';
      reject(new Error(`IMG_TIMEOUT:${url}`));
    }, timeoutMs);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(new Error(`IMG_ERR:${url}`));
    };
    img.src = url;
  });
}

/**
 * Loads an image from `public/` through Mainland-China CDN mirrors with per-mirror timeout & automatic fallback.
 * Passes `data:` / `blob:` / absolute URLs straight through so offline standalone HTML works with zero overhead.
 */
export async function loadAcceleratedImage(
  src: string,
  timeoutMs = 7000
): Promise<HTMLImageElement> {
  if (src.startsWith('data:') || src.startsWith('blob:') || /^https?:\/\//i.test(src)) {
    return loadSingleImageWithTimeout(src, Math.max(timeoutMs, 15000));
  }
  const urls = getAcceleratedAssetUrls(src);
  let lastErr: unknown = null;
  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    try {
      const img = await loadSingleImageWithTimeout(url, timeoutMs);
      // Remember which China CDN mirror responded fastest so subsequent assets hit it on attempt #1!
      const hitIdx = CHINA_GH_MIRRORS.findIndex((m) => url.startsWith(m));
      if (hitIdx >= 0) preferredMirrorIdx = hitIdx;
      return img;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error(`IMG_ALL_FAILED:${src}`);
}
