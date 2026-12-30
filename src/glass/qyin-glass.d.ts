declare module './glass.css';
declare module './core.js';
declare module './optics.js';
declare module './surface.js';
declare module './button.js';

interface QyinLiveBackdrop {
  publish: (frameTime?: number) => void;
  pause: () => void;
  unavailable: () => void;
  dispose: () => void;
}

interface QyinGlassHandle {
  update: (opts: Record<string, unknown>) => void;
  destroy: () => void;
}

interface QyinGlassAPI {
  version?: string;
  configure: (opts: Record<string, unknown>) => void;
  liveBackdrop: (source: HTMLCanvasElement, opts?: { maxAge?: number }) => QyinLiveBackdrop;
  surface: (target: Element | string, opts?: Record<string, unknown>) => QyinGlassHandle;
  button: (target: Element | string, opts?: Record<string, unknown>) => QyinGlassHandle;
  refresh: () => void;
  destroy: () => void;
  inspect?: () => unknown;
}

declare global {
  interface Window {
    QyinGlass?: QyinGlassAPI;
  }
}

export {};
