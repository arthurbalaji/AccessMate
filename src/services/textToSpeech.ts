import { TextToSpeechState } from '../types';

class TextToSpeechService {
  private synthesis: SpeechSynthesis;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private hasShownPermissionWarning: boolean = false;
  private settings = {
    rate: 1.0,
    pitch: 1.0,
    volume: 1.0,
    voice: null as SpeechSynthesisVoice | null
  };

  constructor() {
    this.synthesis = window.speechSynthesis;
    this.loadVoices();

    // Load voices when they become available
    if (speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = () => {
        this.loadVoices();
      };
    }
  }

  /**
   * Load available voices
   */
  private loadVoices(): void {
    this.voices = this.synthesis.getVoices();
    
    // Prefer English voices
    const englishVoices = this.voices.filter(voice => 
      voice.lang.startsWith('en')
    );

    if (englishVoices.length > 0) {
      this.settings.voice = englishVoices[0];
    } else if (this.voices.length > 0) {
      this.settings.voice = this.voices[0];
    }
  }

  /**
   * Check if text-to-speech is supported
   */
  isSupported(): boolean {
    return 'speechSynthesis' in window;
  }

  /**
   * Speak text aloud
   */
  speak(text: string, options: Partial<{
    rate: number;
    pitch: number;
    volume: number;
    voice: SpeechSynthesisVoice;
    onStart: () => void;
    onEnd: () => void;
    onError: (error: any) => void;
  }> = {}): void {
    
    // Stop current speech
    this.stop();

    if (!text.trim()) return;

    this.currentUtterance = new SpeechSynthesisUtterance(text);
    
    // Apply settings
    this.currentUtterance.rate = options.rate || this.settings.rate;
    this.currentUtterance.pitch = options.pitch || this.settings.pitch;
    this.currentUtterance.volume = options.volume || this.settings.volume;
    this.currentUtterance.voice = options.voice || this.settings.voice;

    // Set event handlers
    this.currentUtterance.onstart = () => {
      options.onStart?.();
    };

    this.currentUtterance.onend = () => {
      this.currentUtterance = null;
      options.onEnd?.();
    };

    this.currentUtterance.onerror = (event) => {
      // Only log error in development, suppress in production
      if (process.env.NODE_ENV === 'development') {
        console.warn('Speech synthesis error (this is normal in some browsers):', event.error);
      }
      
      // Show user-friendly message for permission issues
      if (event.error === 'not-allowed' && !this.hasShownPermissionWarning) {
        this.hasShownPermissionWarning = true;
        setTimeout(() => {
          alert('🔊 Audio feedback is disabled by your browser. Voice commands will still work, but you won\'t hear responses. To enable audio, please interact with the page first (click somewhere) then try again.');
        }, 1000);
      }
      
      this.currentUtterance = null;
      // Don't call onError for common browser issues
      if (event.error !== 'network' && event.error !== 'synthesis-failed' && event.error !== 'not-allowed') {
        options.onError?.(event);
      }
    };

    // Speak the text
    this.synthesis.speak(this.currentUtterance);
  }

  /**
   * Stop current speech
   */
  stop(): void {
    if (this.synthesis.speaking) {
      this.synthesis.cancel();
    }
    this.currentUtterance = null;
  }

  /**
   * Pause current speech
   */
  pause(): void {
    if (this.synthesis.speaking) {
      this.synthesis.pause();
    }
  }

  /**
   * Resume paused speech
   */
  resume(): void {
    if (this.synthesis.paused) {
      this.synthesis.resume();
    }
  }

  /**
   * Check if currently speaking
   */
  isSpeaking(): boolean {
    return this.synthesis.speaking;
  }

  /**
   * Check if paused
   */
  isPaused(): boolean {
    return this.synthesis.paused;
  }

  /**
   * Get current state
   */
  getState(): TextToSpeechState {
    return {
      isSpeaking: this.isSpeaking(),
      isSupported: this.isSupported(),
      voice: this.settings.voice || undefined,
      rate: this.settings.rate,
      pitch: this.settings.pitch,
      volume: this.settings.volume
    };
  }

  /**
   * Set voice settings
   */
  setSettings(settings: Partial<typeof this.settings>): void {
    this.settings = { ...this.settings, ...settings };
  }

  /**
   * Get available voices
   */
  getVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }

  /**
   * Set voice by name or language
   */
  setVoice(voiceName: string): boolean {
    const voice = this.voices.find(v => 
      v.name === voiceName || v.lang === voiceName
    );
    
    if (voice) {
      this.settings.voice = voice;
      return true;
    }
    return false;
  }

  /**
   * Speak with emphasis for important information
   */
  speakImportant(text: string): void {
    this.speak(text, {
      rate: 0.9,
      pitch: 1.1,
      volume: 1.0
    });
  }

  /**
   * Speak quickly for less important information
   */
  speakQuick(text: string): void {
    this.speak(text, {
      rate: 1.3,
      pitch: 0.9,
      volume: 0.8
    });
  }

  /**
   * Announce page navigation
   */
  announceNavigation(pageTitle: string, description?: string): void {
    let announcement = `Navigated to ${pageTitle}`;
    if (description) {
      announcement += `. ${description}`;
    }
    this.speakImportant(announcement);
  }

  /**
   * Announce search results
   */
  announceSearchResults(query: string, resultCount: number): void {
    const announcement = `Found ${resultCount} results for ${query}. Use voice commands to navigate the results.`;
    this.speak(announcement);
  }

  /**
   * Announce form detection
   */
  announceForm(formDescription: string): void {
    const announcement = `Form detected: ${formDescription}. You can fill it using voice commands.`;
    this.speak(announcement);
  }

  /**
   * Announce error
   */
  announceError(error: string): void {
    const announcement = `Error: ${error}. Please try again or say 'help' for assistance.`;
    this.speak(announcement, {
      rate: 0.8,
      pitch: 0.8
    });
  }

  /**
   * Read content in chunks for long text
   */
  readLongContent(text: string, chunkSize: number = 200): void {
    const chunks = this.splitIntoChunks(text, chunkSize);
    let currentChunk = 0;

    const readNextChunk = () => {
      if (currentChunk < chunks.length) {
        this.speak(chunks[currentChunk], {
          onEnd: () => {
            currentChunk++;
            // Small delay before next chunk
            setTimeout(readNextChunk, 500);
          }
        });
      }
    };

    readNextChunk();
  }

  /**
   * Split text into readable chunks
   */
  private splitIntoChunks(text: string, maxLength: number): string[] {
    const sentences = text.split(/[.!?]+/);
    const chunks: string[] = [];
    let currentChunk = '';

    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;

      if (currentChunk.length + trimmed.length > maxLength) {
        if (currentChunk) {
          chunks.push(currentChunk.trim());
          currentChunk = '';
        }
      }
      
      currentChunk += (currentChunk ? '. ' : '') + trimmed;
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }
}

const textToSpeechService = new TextToSpeechService();
export default textToSpeechService;