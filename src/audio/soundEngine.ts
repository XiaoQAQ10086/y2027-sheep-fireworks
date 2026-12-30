import { BGM_ENABLED_IN_EDITION } from '../edition';
import { getAcceleratedAssetUrls } from '../utils/cdnMirrors';

/**
 * Audio Engine:
 * - Web Edition: Real high-clarity looping BGM playback (`./audio/bgm.mp3` — 《我们都有光明的未来》 / embedded base64)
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
  private bgmSourceIdx = 0;
  private bgmTargetVol = 0.56;

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (!BGM_ENABLED_IN_EDITION || !this.bgmAllowed) return null;
    if (this.bgmFailed) return null;
    if (this.bgmAudio) return this.bgmAudio;

    const embedded = (window as unknown as { __EMBEDDED_BGM_AUDIO__?: string }).__EMBEDDED_BGM_AUDIO__;
    const candidates = embedded ? [embedded] : getAcceleratedAssetUrls('audio/bgm.mp3');
    const src = candidates[Math.min(this.bgmSourceIdx, candidates.length - 1)];
    const audio = new Audio(src);
    audio.crossOrigin = 'anonymous';
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.bgmTargetVol;
    audio.addEventListener('ended', () => {
      if (!this.enabled) return;
      try {
        audio.currentTime = 0;
      } catch {
        audio.load();
      }
      void audio.play().catch(() => {
        // retry on next interaction if blocked
      });
    });
    audio.addEventListener('error', () => {
      if (!embedded && this.bgmSourceIdx + 1 < candidates.length) {
        this.bgmSourceIdx++;
        audio.src = candidates[this.bgmSourceIdx];
        audio.load();
        if (this.enabled && this.bgmAllowed) {
          void audio.play().catch(() => {});
        }
      } else {
        this.bgmFailed = true;
        this.bgmAudio = null;
      }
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
    audio.loop = true;
    audio.volume = this.bgmTargetVol;
    if (audio.paused || audio.ended) {
      if (audio.ended) {
        try {
          audio.currentTime = 0;
        } catch {
          audio.load();
        }
      }
      void audio.play().catch(() => {
        // Browser autoplay policy — will start seamlessly on next tap/click/key!
      });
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
