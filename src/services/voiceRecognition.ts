import { VoiceCommand, VoiceRecognitionState } from '../types';

// Web Speech API type declarations
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

class VoiceRecognitionService {
  private recognition: SpeechRecognition | null = null;
  private isListening: boolean = false;
  private callbacks: {
    onResult: (transcript: string, confidence: number) => void;
    onError: (error: string) => void;
    onStart: () => void;
    onEnd: () => void;
  } = {
    onResult: () => {},
    onError: () => {},
    onStart: () => {},
    onEnd: () => {}
  };

  constructor() {
    this.initializeSpeechRecognition();
  }

  /**
   * Initialize Web Speech API
   */
  private initializeSpeechRecognition(): void {
    if ('webkitSpeechRecognition' in window) {
      this.recognition = new (window as any).webkitSpeechRecognition();
    } else if ('SpeechRecognition' in window) {
      this.recognition = new (window as any).SpeechRecognition();
    }

    if (this.recognition) {
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
      this.recognition.maxAlternatives = 3;

      this.recognition.onstart = () => {
        this.isListening = true;
        this.callbacks.onStart();
      };

      this.recognition.onresult = (event: SpeechRecognitionEvent) => {
        const result = event.results[event.results.length - 1];
        const transcript = result[0].transcript.trim();
        const confidence = result[0].confidence;
        
        if (result.isFinal) {
          this.callbacks.onResult(transcript, confidence);
        }
      };

      this.recognition.onerror = (event: any) => {
        this.isListening = false;
        this.callbacks.onError(event.error);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        this.callbacks.onEnd();
      };
    }
  }

  /**
   * Check if speech recognition is supported
   */
  isSupported(): boolean {
    return this.recognition !== null;
  }

  /**
   * Start listening for voice commands
   */
  startListening(): void {
    if (!this.recognition || this.isListening) {
      return;
    }

    try {
      this.recognition.start();
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      this.callbacks.onError('Failed to start speech recognition');
    }
  }

  /**
   * Stop listening for voice commands
   */
  stopListening(): void {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
    }
  }

  /**
   * Set event callbacks
   */
  setCallbacks(callbacks: Partial<typeof this.callbacks>): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Get current listening state
   */
  getState(): VoiceRecognitionState {
    return {
      isListening: this.isListening,
      isSupported: this.isSupported(),
      transcript: '',
      confidence: 0
    };
  }

  /**
   * Process wake word detection
   */
  startContinuousListening(wakeWord: string = 'hey accessmate'): void {
    if (!this.recognition) return;

    this.recognition.continuous = true;
    this.recognition.interimResults = true;

    const originalOnResult = this.callbacks.onResult;
    this.callbacks.onResult = (transcript: string, confidence: number) => {
      const lowerTranscript = transcript.toLowerCase();
      
      if (lowerTranscript.includes(wakeWord.toLowerCase())) {
        // Wake word detected, process the command after it
        const commandStart = lowerTranscript.indexOf(wakeWord.toLowerCase()) + wakeWord.length;
        const command = transcript.substring(commandStart).trim();
        
        if (command.length > 0) {
          originalOnResult(command, confidence);
        }
      }
    };

    this.startListening();
  }

  /**
   * Stop continuous listening
   */
  stopContinuousListening(): void {
    if (this.recognition) {
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
    }
    this.stopListening();
  }

  /**
   * Set language for recognition
   */
  setLanguage(language: string): void {
    if (this.recognition) {
      this.recognition.lang = language;
    }
  }

  /**
   * Process command with context
   */
  processCommand(transcript: string, context: any = {}): VoiceCommand {
    const command: VoiceCommand = {
      command_text: transcript,
      action_type: this.detectCommandType(transcript),
      timestamp: new Date()
    };

    return command;
  }

  /**
   * Detect command type from transcript
   */
  private detectCommandType(transcript: string): VoiceCommand['action_type'] {
    const lower = transcript.toLowerCase();

    // Search commands
    if (lower.includes('search') || lower.includes('find') || lower.includes('look for')) {
      return 'search';
    }

    // Navigation commands
    if (lower.includes('go to') || lower.includes('visit') || lower.includes('open')) {
      return 'navigate';
    }

    // Click commands
    if (lower.includes('click') || lower.includes('select') || lower.includes('choose')) {
      return 'click';
    }

    // Form filling commands
    if (lower.includes('fill') || lower.includes('enter') || lower.includes('type')) {
      return 'fill_form';
    }

    // Scroll commands
    if (lower.includes('scroll') || lower.includes('up') || lower.includes('down')) {
      return 'scroll';
    }

    // Read commands
    if (lower.includes('read') || lower.includes('speak')) {
      return 'read';
    }

    // Summary commands
    if (lower.includes('summarize') || lower.includes('summary') || lower.includes('overview')) {
      return 'summarize';
    }

    return 'navigate'; // Default action
  }

  /**
   * Extract parameters from command
   */
  extractParameters(transcript: string, actionType: string): any {
    const lower = transcript.toLowerCase();
    const params: any = {};

    switch (actionType) {
      case 'search':
        // Extract search query
        const searchPatterns = [
          /search (?:for )?(.+)/i,
          /find (.+)/i,
          /look for (.+)/i
        ];
        
        for (const pattern of searchPatterns) {
          const match = transcript.match(pattern);
          if (match) {
            params.query = match[1].trim();
            break;
          }
        }
        break;

      case 'navigate':
        // Extract URL or link text
        if (lower.includes('go to')) {
          params.target = transcript.replace(/go to /i, '').trim();
        }
        break;

      case 'scroll':
        // Extract direction and amount
        if (lower.includes('up')) params.direction = 'up';
        else if (lower.includes('down')) params.direction = 'down';
        
        const scrollMatch = lower.match(/(\d+)/);
        if (scrollMatch) {
          params.amount = parseInt(scrollMatch[1]);
        }
        break;

      case 'fill_form':
        // Extract field and value
        const fillMatch = transcript.match(/(?:fill|enter|type)\s+(.+?)\s+(?:in|into|with)\s+(.+)/i);
        if (fillMatch) {
          params.value = fillMatch[1].trim();
          params.field = fillMatch[2].trim();
        }
        break;
    }

    return params;
  }
}

const voiceRecognitionService = new VoiceRecognitionService();
export default voiceRecognitionService;