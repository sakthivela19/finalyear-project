import { translations } from './translations';

class SpeechService {
  constructor() {
    this.audio = null; // HTML5 Audio instance for high-fidelity natural audio
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.currentUtterance = null;
    this.voices = [];
    this.activeSchemeCode = null;
    this.activeLang = null;
    this.isSpeaking = false;
    this.listeners = new Set();

    if (this.synth) {
      this.loadVoices();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    if (!this.synth) return;
    try {
      this.voices = this.synth.getVoices() || [];
    } catch (e) {
      console.warn('SpeechSynthesis voice loading error:', e);
    }
  }

  subscribe(callback) {
    this.listeners.add(callback);
    // Emit current state immediately to new subscriber
    callback({
      isSpeaking: this.isSpeaking,
      schemeCode: this.activeSchemeCode,
      lang: this.activeLang,
    });
    return () => this.listeners.delete(callback);
  }

  notify(state) {
    this.isSpeaking = !!state.isSpeaking;
    this.activeSchemeCode = state.schemeCode || null;
    this.activeLang = state.lang || null;
    this.listeners.forEach((cb) => cb(state));
  }

  getBestVoice(lang = 'en') {
    if (!this.voices || this.voices.length === 0) {
      this.loadVoices();
    }

    if (lang === 'ta') {
      // Look for Tamil voices (ta-IN, ta, etc.)
      const tamilVoice = this.voices.find(
        (v) =>
          v.lang.toLowerCase().includes('ta-in') ||
          v.lang.toLowerCase().startsWith('ta') ||
          v.name.toLowerCase().includes('tamil')
      );
      if (tamilVoice) return tamilVoice;
      // Do NOT return English voice for Tamil text!
      return null;
    }

    // Look for Indian English or standard English
    const engIndianVoice = this.voices.find(
      (v) => v.lang.toLowerCase().includes('en-in') || v.name.toLowerCase().includes('india')
    );
    if (engIndianVoice) return engIndianVoice;

    const engVoice = this.voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (engVoice) return engVoice;

    return this.voices[0] || null;
  }

  /**
   * Format the spoken text cleanly according to requested language.
   * If Tamil, ensures 100% Tamil vocabulary without fallback to raw English text.
   */
  formatSpeechText(scheme, lang = 'en') {
    if (!scheme) return '';

    const code = scheme.schemeCode;
    const cat = translations[lang]?.schemesCatalog?.[code] || {};

    if (lang === 'ta') {
      const name = cat.name || scheme.schemeName;
      const dept = cat.department || scheme.department;
      const desc = cat.description || scheme.description;

      const benefitText =
        scheme.benefitAmount > 0
          ? `பயன் தொகை ரூபாய் ${Number(scheme.benefitAmount).toLocaleString('ta-IN')}.`
          : 'இலவச அரசு நலத்திட்ட உதவி மற்றும் நிதி மானியம்.';

      return `${name}. துறை: ${dept}. ${benefitText} விவரம்: ${desc}`;
    } else {
      const name = cat.name || scheme.schemeName;
      const dept = cat.department || scheme.department;
      const desc = cat.description || scheme.description;

      const benefitText =
        scheme.benefitAmount > 0
          ? `Benefit amount rupees ${Number(scheme.benefitAmount).toLocaleString('en-IN')}.`
          : 'Free government welfare subsidy and benefit.';

      return `Scheme: ${name}. Department: ${dept}. ${benefitText} Details: ${desc}`;
    }
  }

  /**
   * Primary play method:
   * First tries high-fidelity MP3 stream from /api/tts (Google TTS audio proxy)
   * Falls back to browser Web Speech API if offline or blocked.
   */
  speak(scheme, lang = 'en') {
    if (!scheme) return false;

    // Stop any currently playing audio or speech synthesis
    this.stop();

    const normalizedLang = lang === 'ta' ? 'ta' : 'en';
    const textToSpeak = this.formatSpeechText(scheme, normalizedLang);
    if (!textToSpeak) return false;

    this.activeSchemeCode = scheme.schemeCode;
    this.activeLang = normalizedLang;
    this.isSpeaking = true;
    this.notify({ isSpeaking: true, schemeCode: scheme.schemeCode, lang: normalizedLang });

    // Method 1: Play via backend audio TTS API (/api/tts)
    try {
      const audioUrl = `/api/tts?text=${encodeURIComponent(textToSpeak)}&lang=${normalizedLang}`;
      const audio = new Audio(audioUrl);
      this.audio = audio;

      audio.onplay = () => {
        this.notify({ isSpeaking: true, schemeCode: scheme.schemeCode, lang: normalizedLang });
      };

      audio.onended = () => {
        this.stop();
      };

      audio.onerror = (e) => {
        console.warn('Backend audio playback error, falling back to Web Speech Synthesis:', e);
        this.fallbackSpeechSynthesis(textToSpeak, scheme.schemeCode, normalizedLang);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          // Autoplay policy or fetch error
          console.warn('Audio play() error, trying fallback:', err);
          this.fallbackSpeechSynthesis(textToSpeak, scheme.schemeCode, normalizedLang);
        });
      }

      return true;
    } catch (err) {
      console.warn('Audio initialization failed, using SpeechSynthesis fallback:', err);
      return this.fallbackSpeechSynthesis(textToSpeak, scheme.schemeCode, normalizedLang);
    }
  }

  /**
   * Primary play method for arbitrary text (e.g. ARIVU assistant spoken replies)
   */
  speakText(text, lang = 'en', onStart = null, onEnd = null) {
    if (!text) return false;
    this.stop();

    const normalizedLang = lang === 'ta' ? 'ta' : 'en';
    this.activeSchemeCode = 'ARIVU';
    this.activeLang = normalizedLang;
    this.isSpeaking = true;
    this.notify({ isSpeaking: true, schemeCode: 'ARIVU', lang: normalizedLang });

    try {
      const audioUrl = `/api/tts?text=${encodeURIComponent(text)}&lang=${normalizedLang}`;
      const audio = new Audio(audioUrl);
      this.audio = audio;

      audio.onplay = () => {
        this.notify({ isSpeaking: true, schemeCode: 'ARIVU', lang: normalizedLang });
        if (onStart) onStart();
      };

      audio.onended = () => {
        this.stop();
        if (onEnd) onEnd();
      };

      audio.onerror = (e) => {
        console.warn('Backend audio playback error, falling back to Web Speech Synthesis:', e);
        this.fallbackSpeechSynthesis(text, 'ARIVU', normalizedLang, onEnd);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Audio play() error, trying fallback:', err);
          this.fallbackSpeechSynthesis(text, 'ARIVU', normalizedLang, onEnd);
        });
      }

      return true;
    } catch (err) {
      console.warn('Audio initialization failed, using SpeechSynthesis fallback:', err);
      return this.fallbackSpeechSynthesis(text, 'ARIVU', normalizedLang, onEnd);
    }
  }

  /**
   * Fallback using browser SpeechSynthesis API
   */
  fallbackSpeechSynthesis(textToSpeak, schemeCode, lang, onEnd = null) {
    if (!this.synth) {
      this.stop();
      if (onEnd) onEnd();
      return false;
    }

    try {
      this.synth.cancel();

      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
      utterance.rate = lang === 'ta' ? 0.9 : 0.95;
      utterance.pitch = 1.0;

      const voice = this.getBestVoice(lang);
      if (voice) {
        utterance.voice = voice;
      }

      this.currentUtterance = utterance;

      utterance.onstart = () => {
        this.notify({ isSpeaking: true, schemeCode, lang });
      };

      utterance.onend = () => {
        this.stop();
        if (onEnd) onEnd();
      };

      utterance.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.error('SpeechSynthesis fallback error:', e);
        }
        this.stop();
        if (onEnd) onEnd();
      };

      this.synth.speak(utterance);
      return true;
    } catch (e) {
      console.error('SpeechSynthesis fallback failed:', e);
      this.stop();
      if (onEnd) onEnd();
      return false;
    }
  }

  /**
   * Cleanly stop all audio playback and speech synthesis
   */
  stop() {
    // 1. Stop HTML5 audio
    if (this.audio) {
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
        this.audio.removeAttribute('src');
        this.audio.load();
      } catch (e) {
        console.warn('Error clearing audio element:', e);
      }
      this.audio = null;
    }

    // 2. Stop browser speech synthesis
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch (e) {
        console.warn('Failed to cancel speech synthesis:', e);
      }
      this.currentUtterance = null;
    }

    this.activeSchemeCode = null;
    this.activeLang = null;
    this.isSpeaking = false;
    this.notify({ isSpeaking: false, schemeCode: null, lang: null });
  }

  isPlaying(schemeCode, lang = null) {
    if (!this.isSpeaking || !this.activeSchemeCode) return false;
    if (lang) {
      return this.activeSchemeCode === schemeCode && this.activeLang === lang;
    }
    return this.activeSchemeCode === schemeCode;
  }
}

export const speechService = new SpeechService();
export default speechService;
