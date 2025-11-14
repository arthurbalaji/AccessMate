/**
 * Enhanced Voice Recognition Service
 * Uses Deepgram API for better accuracy and reliability
 * Fallback to Web Speech API if Deepgram is not available
 */

class EnhancedVoiceRecognition {
  private isListening: boolean = false;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private websocket: WebSocket | null = null;
  private useDeepgram: boolean = true;
  private deepgramApiKey: string = '';
  private onResultCallback: ((text: string, isFinal: boolean) => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onStateChangeCallback: ((isListening: boolean) => void) | null = null;
  private silenceTimer: NodeJS.Timeout | null = null;
  private silenceThreshold: number = 2000; // 2 seconds of silence

  constructor(useDeepgram: boolean = true, deepgramApiKey?: string) {
    this.useDeepgram = useDeepgram && !!deepgramApiKey;
    this.deepgramApiKey = deepgramApiKey || '';
  }

  /**
   * Set callback for results
   */
  onResult(callback: (text: string, isFinal: boolean) => void) {
    this.onResultCallback = callback;
  }

  /**
   * Set callback for errors
   */
  onError(callback: (error: string) => void) {
    this.onErrorCallback = callback;
  }

  /**
   * Set callback for state changes
   */
  onStateChange(callback: (isListening: boolean) => void) {
    this.onStateChangeCallback = callback;
  }

  /**
   * Start listening
   */
  async start(): Promise<void> {
    if (this.isListening) {
      console.log('🔴 Already listening');
      return;
    }

    try {
      if (this.useDeepgram && this.deepgramApiKey) {
        await this.startDeepgramRecognition();
      } else {
        await this.startWebSpeechRecognition();
      }
    } catch (error) {
      console.error('❌ Failed to start voice recognition:', error);
      this.onErrorCallback?.('Failed to start voice recognition');
      
      // Fallback to Web Speech API
      if (this.useDeepgram) {
        console.log('🔄 Falling back to Web Speech API');
        this.useDeepgram = false;
        await this.startWebSpeechRecognition();
      }
    }
  }

  /**
   * Stop listening
   */
  stop(): void {
    if (!this.isListening) {
      return;
    }

    this.isListening = false;
    this.onStateChangeCallback?.(false);

    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }

    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }

    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }

    console.log('🛑 Voice recognition stopped');
  }

  /**
   * Start Deepgram recognition
   */
  private async startDeepgramRecognition(): Promise<void> {
    console.log('🎯 Starting Deepgram recognition...');

    // Get microphone access
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    // Create WebSocket connection to Deepgram
    const wsUrl = `wss://api.deepgram.com/v1/listen?model=nova-2&language=en&punctuate=true&interim_results=true&endpointing=300`;
    
    this.websocket = new WebSocket(wsUrl, ['token', this.deepgramApiKey]);

    this.websocket.onopen = () => {
      console.log('✅ Deepgram WebSocket connected');
      this.isListening = true;
      this.onStateChangeCallback?.(true);

      // Start recording audio
      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && this.websocket?.readyState === WebSocket.OPEN) {
          this.websocket.send(event.data);
        }
      };

      this.mediaRecorder.start(250); // Send data every 250ms
      
      // Reset silence timer
      this.resetSilenceTimer();
    };

    this.websocket.onmessage = (message) => {
      const data = JSON.parse(message.data);
      
      if (data.channel?.alternatives?.[0]?.transcript) {
        const transcript = data.channel.alternatives[0].transcript;
        const isFinal = data.is_final || false;
        
        if (transcript.trim()) {
          console.log(`📝 ${isFinal ? 'Final' : 'Interim'}: "${transcript}"`);
          this.onResultCallback?.(transcript, isFinal);
          
          // Reset silence timer on speech
          this.resetSilenceTimer();
        }
      }
    };

    this.websocket.onerror = (error) => {
      console.error('❌ Deepgram WebSocket error:', error);
      this.onErrorCallback?.('Deepgram connection error');
      this.stop();
    };

    this.websocket.onclose = () => {
      console.log('🔌 Deepgram WebSocket closed');
      stream.getTracks().forEach(track => track.stop());
    };
  }

  /**
   * Start Web Speech API recognition (fallback)
   */
  private async startWebSpeechRecognition(): Promise<void> {
    console.log('🎯 Starting Web Speech API recognition...');

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      throw new Error('Speech recognition not supported');
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      console.log('✅ Web Speech API started');
      this.isListening = true;
      this.onStateChangeCallback?.(true);
      this.resetSilenceTimer();
    };

    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript;
      const isFinal = result.isFinal;

      if (transcript.trim()) {
        console.log(`📝 ${isFinal ? 'Final' : 'Interim'}: "${transcript}"`);
        this.onResultCallback?.(transcript, isFinal);
        
        // Reset silence timer on speech
        this.resetSilenceTimer();
      }
    };

    recognition.onerror = (event: any) => {
      console.error('❌ Web Speech API error:', event.error);
      
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        this.onErrorCallback?.(event.error);
      }
    };

    recognition.onend = () => {
      console.log('🔌 Web Speech API ended');
      if (this.isListening) {
        // Auto-restart if still supposed to be listening
        setTimeout(() => {
          if (this.isListening) {
            recognition.start();
          }
        }, 100);
      }
    };

    this.mediaRecorder = { stop: () => recognition.stop() } as any;
    recognition.start();
  }

  /**
   * Reset silence timer
   */
  private resetSilenceTimer(): void {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
    }

    this.silenceTimer = setTimeout(() => {
      console.log('⏰ Silence detected, auto-stopping...');
      // Don't stop, just notify - let the component decide
    }, this.silenceThreshold);
  }

  /**
   * Check if currently listening
   */
  isActive(): boolean {
    return this.isListening;
  }
}

export default EnhancedVoiceRecognition;
