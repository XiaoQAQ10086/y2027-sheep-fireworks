import { APP_EDITION } from '../edition';

export type DiagLevel = 'INFO' | 'WARN' | 'ERR';

interface DiagEntry {
  tMs: number;
  level: DiagLevel;
  tag: string;
  msg: string;
}

const BOOT_MS = typeof performance !== 'undefined' ? performance.now() : Date.now();
const BOOT_ISO = new Date().toISOString();
const MAX_ENTRIES = 360;

const entries: DiagEntry[] = [];
const envSummary: Record<string, string> = {};
let installedGlobalHooks = false;
let errorCount = 0;
let warnCount = 0;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

function fmtElapsed(tMs: number): string {
  return `+${(tMs / 1000).toFixed(2)}s`;
}

function serializeDetail(detail: unknown): string {
  if (detail === undefined || detail === null) return '';
  if (detail instanceof Error) {
    return `${detail.name}: ${detail.message}${detail.stack ? ` | ${detail.stack.split('\n').slice(0, 2).join(' ')}` : ''}`;
  }
  if (typeof detail === 'string') return detail;
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

function pushEntry(level: DiagLevel, tag: string, msg: string) {
  const tMs = Math.max(0, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - BOOT_MS);
  if (level === 'ERR') errorCount++;
  else if (level === 'WARN') warnCount++;
  entries.push({ tMs, level, tag, msg: msg.slice(0, 600) });
  if (entries.length > MAX_ENTRIES) {
    entries.splice(0, entries.length - MAX_ENTRIES);
  }
  notifyListeners();
}

export function diagLog(tag: string, msg: string, detail?: unknown) {
  const extra = detail !== undefined ? ` | ${serializeDetail(detail)}` : '';
  pushEntry('INFO', tag, `${msg}${extra}`);
}

export function diagWarn(tag: string, msg: string, detail?: unknown) {
  const extra = detail !== undefined ? ` | ${serializeDetail(detail)}` : '';
  pushEntry('WARN', tag, `${msg}${extra}`);
}

export function diagError(tag: string, msg: string, err?: unknown) {
  const extra = err !== undefined ? ` | ${serializeDetail(err)}` : '';
  pushEntry('ERR', tag, `${msg}${extra}`);
}

export function setDiagEnv(key: string, value: string) {
  envSummary[key] = value;
  notifyListeners();
}

export function getDiagStats(): { total: number; errors: number; warns: number } {
  return { total: entries.length, errors: errorCount, warns: warnCount };
}

export function onDiagUpdate(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isWeChatOrQQBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent);
}

/** Install lightweight global error, rejection & console hooks ONCE at startup (zero overhead in hot loops!) */
export function initDiagnosticLogger(gl?: WebGLRenderingContext | WebGL2RenderingContext | null) {
  if (!installedGlobalHooks && typeof window !== 'undefined') {
    installedGlobalHooks = true;

    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
    };
    envSummary['Edition'] = APP_EDITION;
    envSummary['URL'] = window.location.href;
    envSummary['BootTime'] = BOOT_ISO;
    envSummary['UA'] = navigator.userAgent;
    envSummary['Viewport'] = `${window.innerWidth}x${window.innerHeight} (screen ${window.screen?.width}x${window.screen?.height}, DPR=${window.devicePixelRatio})`;
    envSummary['Hardware'] = `cores=${navigator.hardwareConcurrency ?? '?'}, mem=${nav.deviceMemory ?? '?'}GB`;
    envSummary['Network'] = nav.connection
      ? `online=${navigator.onLine}, type=${nav.connection.effectiveType ?? '?'}, downlink=${nav.connection.downlink ?? '?'}Mbps, rtt=${nav.connection.rtt ?? '?'}ms`
      : `online=${navigator.onLine}`;
    envSummary['Features'] = [
      `DecompressionStream=${typeof DecompressionStream !== 'undefined'}`,
      `ReadableStream=${typeof ReadableStream !== 'undefined'}`,
      `CacheStorage=${'caches' in window}`,
      `getUserMedia=${Boolean(navigator.mediaDevices?.getUserMedia)}`,
      `WASM=${typeof WebAssembly !== 'undefined'}`,
      `WeChatOrQQ=${isWeChatOrQQBrowser()}`,
    ].join(', ');

    window.addEventListener('error', (ev) => {
      const loc = ev.filename ? `${ev.filename}:${ev.lineno}:${ev.colno}` : '';
      diagError('WIN_ERR', `${ev.message || 'Script error'} ${loc}`, ev.error);
    });
    window.addEventListener('unhandledrejection', (ev) => {
      diagError('PROMISE', 'Unhandled rejection', ev.reason);
    });

    // Non-destructive console.error / console.warn capture (forwards to native console)
    const origErr = console.error.bind(console);
    const origWarn = console.warn.bind(console);
    console.error = (...args: unknown[]) => {
      try {
        pushEntry('ERR', 'CONSOLE', args.map(serializeDetail).join(' '));
      } catch {
        // ignore
      }
      origErr(...args);
    };
    console.warn = (...args: unknown[]) => {
      try {
        pushEntry('WARN', 'CONSOLE', args.map(serializeDetail).join(' '));
      } catch {
        // ignore
      }
      origWarn(...args);
    };

    diagLog('BOOT', `Initialized (${APP_EDITION})`, envSummary['Viewport']);
  }

  if (gl) {
    try {
      const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererName = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const vendorName = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      const maxUnits = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
      envSummary['WebGL'] = `${isWebGL2 ? 'WebGL2' : 'WebGL1'} | ${vendorName} / ${rendererName} | MAX_TEX=${maxTex} | TEX_UNITS=${maxUnits}`;
      diagLog('WEBGL', envSummary['WebGL']);
    } catch (e) {
      diagWarn('WEBGL', 'Failed reading WebGL caps', e);
    }
  }
}

export function formatDiagnosticReport(): string {
  const lines: string[] = [
    '================ 2027 羊年星河盛典 · 设备诊断日志 ================',
    ...Object.entries(envSummary).map(([k, v]) => `${k}: ${v}`),
    `Summary: entries=${entries.length}, errors=${errorCount}, warns=${warnCount}`,
    '------------------------- 时间线明细 -------------------------',
  ];
  for (const e of entries) {
    lines.push(`[${fmtElapsed(e.tMs)}] [${e.level}] [${e.tag}] ${e.msg}`);
  }
  lines.push('============================================================');
  return lines.join('\n');
}

export async function copyDiagnosticReport(): Promise<boolean> {
  const text = formatDiagnosticReport();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below (required for iOS Safari / WeChat WebView / non-HTTPS)
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'true');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function downloadDiagnosticReport() {
  const text = formatDiagnosticReport();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const a = document.createElement('a');
  a.href = url;
  a.download = `y2027-diag-${stamp}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
