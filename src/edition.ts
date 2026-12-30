export type AppEdition = 'web' | 'classroom';

declare const __APP_EDITION__: AppEdition | undefined;

export const APP_EDITION: AppEdition =
  (typeof __APP_EDITION__ !== 'undefined' ? __APP_EDITION__ : undefined) ??
  ((typeof window !== 'undefined'
    ? (window as unknown as { __APP_EDITION__?: AppEdition }).__APP_EDITION__
    : undefined)) ??
  'web';

/**
 * Edition Split:
 * - 'classroom' (课堂演示版): NO background music (bgm.mp3) and NO bilingual subtitles;
 *   retains interactive firework/countdown/chime SFX & classroom greeting on opening card.
 * - 'web' (网站版 — https://y2027.pages.dev): Full looping BGM + beat-synced bilingual subtitles,
 *   universal opening card without classroom teacher/student note.
 */
export const IS_CLASSROOM_EDITION = APP_EDITION === 'classroom';
export const BGM_ENABLED_IN_EDITION = !IS_CLASSROOM_EDITION;
export const LYRICS_ENABLED_IN_EDITION = !IS_CLASSROOM_EDITION;
