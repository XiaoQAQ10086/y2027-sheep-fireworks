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

/** Returns ordered list of URLs to try for a file inside `public/` (e.g. `models/village.glb.gz`). */
export function getAcceleratedAssetUrls(publicRelPath: string): string[] {
  const clean = publicRelPath.replace(/^\.?\//, '');
  const sameOrigin = `./${clean}`;
  if (isLocalOrDomesticOrigin()) {
    return [sameOrigin];
  }
  return [...CHINA_GH_MIRRORS.map((base) => `${base}/${clean}`), sameOrigin];
}
