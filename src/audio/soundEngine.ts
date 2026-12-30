import { BGM_ENABLED_IN_EDITION } from '../edition';
import { getAcceleratedAssetUrls } from '../utils/cdnMirrors';
import { diagLog, diagWarn } from '../utils/diagLogger';

interface WeixinJSBridgeLike {
  invoke: (api: string, params: Record<string, unknown>, cb: () => void) => void;
}

/**
 * Audio Engine:
 * - Web Edition: Real high-clarity looping BGM playback (`./audio/bgm.mp3` — 《我们都有光明的未来》 / embedded base64)
 *   with WeChat (MicroMessenger) X5/WKWebView compatibility (no CORS crossOrigin block, playsinline, WeixinJSBridge unlock, stall failover)
 * - Classroom Edition: BGM completely disabled (never fetches/plays bgm.mp3); keeps crisp Web Audio firework/chime SFX
 * - Exposes exact playback timestamp `getBgmTime()` & `isBgmPlaying()` for beat-synced bilingual subtitles
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private bgmAllowed = false;
  private bgmAudio: HTMLAudioElement | null = null;
  private bgmFailed = false;
  private bgmCandidates: string[] = [];
  private bgmSourceIdx = 0;
  private bgmTargetVol = 0.56;
  private bgmStallTimer: number | null = null;
  private wechatHookInstalled = false;

  private isWeChatBrowser(): boolean {
    return /MicroMessenger/i.test(navigator.userAgent);
  }

  private clearBgmStallTimer() {
    if (this.bgmStallTimer !== null) {
      window.clearTimeout(this.bgmStallTimer);
      this.bgmStallTimer = null;
    }
  }

  private switchToNextBgmCandidate(reason: string) {
    this.clearBgmStallTimer();
    if (!this.bgmAudio) return;
    if (this.bgmSourceIdx + 1 < this.bgmCandidates.length) {
      this.bgmSourceIdx++;
      const nextSrc = this.bgmCandidates[this.bgmSourceIdx];
      diagWarn('AUDIO', `BGM failover (${reason}) -> #${this.bgmSourceIdx + 1}`, nextSrc);
      this.bgmAudio.src = nextSrc;
      this.bgmAudio.load();
      if (this.enabled && this.bgmAllowed) {
        this.attemptBgmPlay();
      }
    } else {
      diagWarn('AUDIO', `All BGM candidates exhausted (${reason})`);
      this.bgmFailed = true;
    }
  }

  private installWeChatAndGestureResumeHooks() {
    if (this.wechatHookInstalled) return;
    this.wechatHookInstalled = true;

    const tryResume = () => {
      if (!this.enabled || !this.bgmAllowed || !this.bgmAudio || this.bgmFailed) return;
      if (this.bgmAudio.paused || this.bgmAudio.ended) {
        this.attemptBgmPlay();
      }
    };

    document.addEventListener('WeixinJSBridgeReady', tryResume, false);
    window.addEventListener('touchstart', tryResume, { passive: true });
    window.addEventListener('click', tryResume, { passive: true });
  }

  private attemptBgmPlay() {
    const audio = this.bgmAudio;
    if (!audio || !this.enabled || !this.bgmAllowed || this.bgmFailed) return;
    audio.loop = true;
    audio.volume = this.bgmTargetVol;

    const runPlay = () => {
      if (!this.enabled || !this.bgmAllowed || !this.bgmAudio) return;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          diagWarn('AUDIO', 'bgm.play() deferred by browser policy', err);
        });
      }
    };

    // Official WeChat iOS/Android audio unlock via WeixinJSBridge.invoke('getNetworkType')
    const wxBridge = (window as unknown as { WeixinJSBridge?: WeixinJSBridgeLike }).WeixinJSBridge;
    if (this.isWeChatBrowser() && wxBridge?.invoke) {
      try {
        wxBridge.invoke('getNetworkType', {}, runPlay);
      } catch {
        runPlay();
      }
    } else {
      runPlay();
    }

    // Arm a 7s stall watchdog: if current CDN mirror stalls in WeChat/mobile, automatically fail over to the next mirror!
    this.clearBgmStallTimer();
    if (audio.readyState < 2 && this.bgmSourceIdx + 1 < this.bgmCandidates.length) {
      this.bgmStallTimer = window.setTimeout(() => {
        if (this.bgmAudio && this.bgmAudio.readyState < 2 && this.enabled && this.bgmAllowed) {
          this.switchToNextBgmCandidate('STALL_7S');
        }
      }, 7000);
    }
  }

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (!BGM_ENABLED_IN_EDITION || !this.bgmAllowed) return null;
    if (this.bgmFailed) return null;
    if (this.bgmAudio) return this.bgmAudio;

    this.installWeChatAndGestureResumeHooks();
    const embedded = (window as unknown as { __EMBEDDED_BGM_AUDIO__?: string }).__EMBEDDED_BGM_AUDIO__;
    this.bgmCandidates = embedded ? [embedded] : getAcceleratedAssetUrls('audio/bgm.mp3');
    const src = this.bgmCandidates[Math.min(this.bgmSourceIdx, this.bgmCandidates.length - 1)];

    // Mount real DOM <audio> WITHOUT crossOrigin='anonymous' (prevents WeChat X5/WKWebView silent CORS/Range rejection!)
    const audio = document.createElement('audio');
    audio.src = src;
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.bgmTargetVol;
    audio.setAttribute('playsinline', '');
    audio.setAttribute('webkit-playsinline', '');
    audio.style.display = 'none';
    document.body.appendChild(audio);

    audio.addEventListener('canplay', () => {
      this.clearBgmStallTimer();
      diagLog('AUDIO', 'BGM ready', `src=#${this.bgmSourceIdx + 1} dur=${Math.round(audio.duration || 0)}s`);
      if (this.enabled && this.bgmAllowed && audio.paused) {
        this.attemptBgmPlay();
      }
    });
    audio.addEventListener('playing', () => {
      this.clearBgmStallTimer();
    });
    audio.addEventListener('ended', () => {
      if (!this.enabled) return;
      try {
        audio.currentTime = 0;
      } catch {
        audio.load();
      }
      this.attemptBgmPlay();
    });
    audio.addEventListener('error', () => {
      this.switchToNextBgmCandidate('MEDIA_ERROR');
    });
    this.bgmAudio = audio;
    return audio;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public isBgmPlaying(): boolean {
    if (!BGM_ENABLED_IN_EDITION) return false;
    return Boolean(
      this.enabled &&
        this.bgmAudio &&
        !this.bgmFailed &&
        !this.bgmAudio.paused &&
        this.bgmAudio.readyState >= 2
    );
  }

  public getBgmTime(): number {
    if (!BGM_ENABLED_IN_EDITION || !this.bgmAudio || this.bgmFailed) return 0;
    const audio = this.bgmAudio;
    // Rock-solid loop guard for hosts or browsers where HTMLAudioElement.loop stalls at EOF
    if (
      this.enabled &&
      (audio.ended ||
        (!audio.paused &&
          Number.isFinite(audio.duration) &&
          audio.duration > 1.0 &&
          audio.currentTime >= audio.duration - 0.14))
    ) {
      try {
        audio.currentTime = 0;
      } catch {
        audio.load();
      }
      if (audio.paused || audio.ended) {
        void audio.play().catch(() => {});
      }
      return 0;
    }
    return audio.currentTime;
  }

  /** Gently soften BGM during the poetic Cosmic Epilogue so reflection feels extra cinematic */
  public setDucked(ducked: boolean) {
    this.bgmTargetVol = ducked ? 0.34 : 0.56;
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.bgmTargetVol;
    }
  }

  /** Explicitly arm & start BGM ONLY after the user unseals the opening invitation envelope! */
  public allowBgmAndStart() {
    this.bgmAllowed = true;
    this.unlock();
  }

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.enabled && this.bgmAllowed) {
      this.startBgm();
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.unlock();
      if (this.bgmAllowed) this.startBgm();
    } else {
      this.stopBgm();
    }
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 1.6;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private startBgm() {
    if (!BGM_ENABLED_IN_EDITION || !this.bgmAllowed || !this.enabled) return;
    const audio = this.ensureBgmAudio();
    if (!audio) return;
    if (audio.paused || audio.ended) {
      if (audio.ended) {
        try {
          audio.currentTime = 0;
        } catch {
          audio.load();
        }
      }
      this.attemptBgmPlay();
    }
  }

  private stopBgm() {
    if (this.bgmAudio && !this.bgmAudio.paused) {
      this.bgmAudio.pause();
    }
  }

  private playBellNote(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playLaunch() {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.42);
    filter.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.5);
  }

  public playBurst(intensity = 1.0) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(1.2, intensity);

    // 1. Warm sub-bass firework thump
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.34);
    subGain.gain.setValueAtTime(0.22 * vol, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.4);

    // 2. Crisp air-bloom & sparkling crackle
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.85);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.18 * vol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 0.95);
  }

  public playCountdownTick(num: number) {
    const notes: Record<number, number> = {
      5: 523.25,
      4: 587.33,
      3: 659.25,
      2: 783.99,
      1: 880.0,
    };
    const freq = notes[num] ?? 659.25;
    this.playBellNote(freq, 0.16, 0.85);
    this.playBellNote(freq * 1.5, 0.08, 0.7);
  }

  public playCelebrationChord() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      setTimeout(() => this.playBellNote(f, 0.14, 1.4), idx * 75);
    });
  }

  public playChime() {
    this.playBellNote(880, 0.11, 0.55);
    setTimeout(() => this.playBellNote(1174.66, 0.09, 0.65), 75);
  }
}
