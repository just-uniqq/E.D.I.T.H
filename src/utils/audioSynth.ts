/**
 * Sci-Fi HUD Audio Synthesizer & Voice Synthesis Engine for E.D.I.T.H.
 */

export interface VoiceProfileConfig {
  id: string;
  name: string;
  category: 'Female' | 'Male' | 'Base / Standard' | 'Deep / Cinematic' | 'Character-Style';
  gender: 'female' | 'male' | 'neutral';
  pitchOffset: number; // Pitch multiplier / offset
  rateOffset: number;  // Speed multiplier
  voiceKeywords: string[];
}

export const VOICE_PROFILES: VoiceProfileConfig[] = [
  // Female
  { id: 'female-1', name: 'Female 1 (F.R.I.D.A.Y.)', category: 'Female', gender: 'female', pitchOffset: 1.15, rateOffset: 1.0, voiceKeywords: ['Samantha', 'Victoria', 'Karen', 'Zira', 'Female', 'Google UK English Female'] },
  { id: 'female-2', name: 'Female 2 (K.A.R.E.N.)', category: 'Female', gender: 'female', pitchOffset: 1.25, rateOffset: 1.05, voiceKeywords: ['Moira', 'Tessa', 'Female', 'Google US English'] },
  { id: 'female-3', name: 'Female 3 (Crisp AI)', category: 'Female', gender: 'female', pitchOffset: 1.05, rateOffset: 0.95, voiceKeywords: ['Fiona', 'Veena', 'Female'] },

  // Male
  { id: 'male-1', name: 'Male 1 (J.A.R.V.I.S. Classic)', category: 'Male', gender: 'male', pitchOffset: 0.95, rateOffset: 0.98, voiceKeywords: ['Daniel', 'George', 'Oliver', 'Male'] },
  { id: 'male-2', name: 'Male 2 (London RP)', category: 'Male', gender: 'male', pitchOffset: 0.90, rateOffset: 0.92, voiceKeywords: ['Arthur', 'Brian', 'Male'] },
  { id: 'male-3', name: 'Male 3 (Standard Male)', category: 'Male', gender: 'male', pitchOffset: 1.0, rateOffset: 1.0, voiceKeywords: ['David', 'Mark', 'Alex', 'Male'] },

  // Base / Standard
  { id: 'standard-edith', name: 'EDITH Standard', category: 'Base / Standard', gender: 'neutral', pitchOffset: 0.85, rateOffset: 0.95, voiceKeywords: ['David', 'Alex', 'Google US English'] },
  { id: 'calm-edith', name: 'EDITH Calm', category: 'Base / Standard', gender: 'neutral', pitchOffset: 0.78, rateOffset: 0.85, voiceKeywords: ['Daniel', 'Guy', 'Alex'] },
  { id: 'prof-edith', name: 'EDITH Professional', category: 'Base / Standard', gender: 'neutral', pitchOffset: 0.82, rateOffset: 0.92, voiceKeywords: ['Mark', 'David', 'Male'] },

  // Deep / Cinematic
  { id: 'deep-ai', name: 'Deep AI', category: 'Deep / Cinematic', gender: 'male', pitchOffset: 0.45, rateOffset: 0.85, voiceKeywords: ['Guy', 'David', 'Male'] },
  { id: 'deep-resonant', name: 'Deep Resonant', category: 'Deep / Cinematic', gender: 'male', pitchOffset: 0.35, rateOffset: 0.80, voiceKeywords: ['Mark', 'Daniel', 'Male'] },
  { id: 'command-voice', name: 'Command Voice', category: 'Deep / Cinematic', gender: 'male', pitchOffset: 0.25, rateOffset: 0.82, voiceKeywords: ['David', 'Guy', 'Male'] },

  // Character-Style
  { id: 'optimus-prime', name: 'Optimus Prime (Deep Bass)', category: 'Character-Style', gender: 'male', pitchOffset: 0.10, rateOffset: 0.78, voiceKeywords: ['David', 'Mark', 'Alex', 'Daniel', 'Male'] },
];

class SoundController {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private availableVoices: SpeechSynthesisVoice[] = [];
  private onSpeakingStateChange?: (isSpeaking: boolean) => void;

  constructor() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const initVoices = () => {
        this.availableVoices = window.speechSynthesis.getVoices() || [];
      };
      initVoices();
      window.speechSynthesis.onvoiceschanged = initVoices;
    }
  }

  public setSpeakingStateListener(listener: (isSpeaking: boolean) => void) {
    this.onSpeakingStateChange = listener;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  // Sci-Fi HUD Audio Effects
  public playBeep(freq = 880, duration = 0.08) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio autoplay policy fallback
    }
  }

  public playToggle(active = true) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startFreq = active ? 440 : 660;
      const endFreq = active ? 880 : 330;

      osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + 0.07);

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {}
  }

  public playActivation() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(950, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  }

  public playBassResonance() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const subOsc1 = ctx.createOscillator();
      const subOsc2 = ctx.createOscillator();
      const subGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, ctx.currentTime);
      filter.Q.setValueAtTime(5.0, ctx.currentTime);

      subOsc1.type = 'sawtooth';
      subOsc1.frequency.setValueAtTime(38, ctx.currentTime);
      subOsc1.frequency.exponentialRampToValueAtTime(65, ctx.currentTime + 0.25);

      subOsc2.type = 'sine';
      subOsc2.frequency.setValueAtTime(48, ctx.currentTime);
      subOsc2.frequency.exponentialRampToValueAtTime(75, ctx.currentTime + 0.25);

      subGain.gain.setValueAtTime(0.28, ctx.currentTime);
      subGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      subOsc1.connect(filter);
      subOsc2.connect(filter);
      filter.connect(subGain);
      subGain.connect(ctx.destination);

      subOsc1.start();
      subOsc2.start();
      subOsc1.stop(ctx.currentTime + 0.5);
      subOsc2.stop(ctx.currentTime + 0.5);
    } catch {}
  }

  /**
   * Find matching browser speech voice based on profile config
   */
  private matchVoice(profile: VoiceProfileConfig): SpeechSynthesisVoice | null {
    if (this.availableVoices.length === 0 && typeof window !== 'undefined' && window.speechSynthesis) {
      this.availableVoices = window.speechSynthesis.getVoices() || [];
    }

    const englishVoices = this.availableVoices.filter(v => v.lang.startsWith('en'));
    if (englishVoices.length === 0) return this.availableVoices[0] || null;

    // Search keywords
    for (const kw of profile.voiceKeywords) {
      const match = englishVoices.find(v => v.name.toLowerCase().includes(kw.toLowerCase()));
      if (match) return match;
    }

    // Gender fallback
    if (profile.gender === 'female') {
      const femaleMatch = englishVoices.find(v => v.name.toLowerCase().includes('female') || v.name.toLowerCase().includes('zira') || v.name.toLowerCase().includes('victoria') || v.name.toLowerCase().includes('samantha'));
      if (femaleMatch) return femaleMatch;
    }

    return englishVoices[0];
  }

  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private speechWatchdog: number | null = null;

  /**
   * Primary Speech Synthesis
   */
  public speak(
    text: string,
    profileName = 'Optimus Prime (Deep Bass)',
    userSpeed = 0.8,
    userPitch = 0.10,
    userVolume = 1.0,
    onEndCallback?: () => void
  ) {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      if (onEndCallback) setTimeout(onEndCallback, 800);
      return;
    }

    try {
      if (this.speechWatchdog) {
        clearTimeout(this.speechWatchdog);
        this.speechWatchdog = null;
      }
      window.speechSynthesis.cancel();
      this.playBassResonance();

      const cleanedText = sanitizeTextForTTS(text);
      const utterance = new SpeechSynthesisUtterance(cleanedText);
      this.activeUtterance = utterance; // Prevent Chrome GC bug

      // Find profile configuration
      const profile = VOICE_PROFILES.find(p => p.name === profileName || p.id === profileName) || VOICE_PROFILES[VOICE_PROFILES.length - 1];
      const selectedVoice = this.matchVoice(profile);

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      // Compute pitch, rate, volume based on user settings & profile offsets
      const finalPitch = Math.max(0.1, Math.min(2.0, userPitch * profile.pitchOffset));
      const finalRate = Math.max(0.5, Math.min(1.5, userSpeed * profile.rateOffset));
      const finalVolume = Math.max(0.0, Math.min(1.0, userVolume));

      utterance.pitch = finalPitch;
      utterance.rate = finalRate;
      utterance.volume = finalVolume;

      if (this.onSpeakingStateChange) {
        this.onSpeakingStateChange(true);
      }

      let isFinished = false;
      const finishSpeech = () => {
        if (isFinished) return;
        isFinished = true;
        if (this.speechWatchdog) {
          clearTimeout(this.speechWatchdog);
          this.speechWatchdog = null;
        }
        this.activeUtterance = null;
        if (this.onSpeakingStateChange) {
          this.onSpeakingStateChange(false);
        }
        if (onEndCallback) {
          onEndCallback();
        }
      };

      utterance.onend = finishSpeech;
      utterance.onerror = finishSpeech;

      // Watchdog timeout fallback (estimating ~200ms per word)
      const wordCount = cleanedText.split(/\s+/).length;
      const estimatedDurationMs = Math.max(1500, (wordCount / (finalRate * 2.5)) * 1000 + 1500);
      this.speechWatchdog = window.setTimeout(finishSpeech, estimatedDurationMs) as unknown as number;

      window.speechSynthesis.speak(utterance);
    } catch {
      if (this.onSpeakingStateChange) this.onSpeakingStateChange(false);
      if (onEndCallback) setTimeout(onEndCallback, 800);
    }
  }

  /**
   * Speak sample sentence for Settings Voice Preview
   */
  public speakSampleSentence(
    profileName: string,
    speed = 0.8,
    pitch = 0.10,
    volume = 1.0,
    onEnd?: () => void
  ) {
    const sampleText = "Good evening, sir. I am EDITH. Vocal synthesis matrix operational.";
    this.speak(sampleText, profileName, speed, pitch, volume, onEnd);
  }

  public cancelSpeech() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      if (this.onSpeakingStateChange) this.onSpeakingStateChange(false);
    }
  }
}

/**
 * Normalizes text to avoid TTS reading acronym dots out loud
 */
export function sanitizeTextForTTS(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bE\.D\.I\.T\.H\b\.?/gi, 'EDITH')
    .replace(/\bJ\.A\.R\.V\.I\.S\b\.?/gi, 'JARVIS')
    .replace(/\bG\.J\.V\b\.?/gi, 'G J V')
    .replace(/\b([A-Za-z])\.(?=[A-Za-z]\.|\s|$)/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const hudAudio = new SoundController();
