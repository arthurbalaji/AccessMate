/**
 * Deepgram Voice Recognition Service
 * High-accuracy voice recognition using Deepgram API
 * With automatic fallback to Web Speech API
 */

interface DeepgramVoiceRecognitionOptions {
  apiKey: string;
  language?: string;
  model?: string;
  interimResults?: boolean;
  punctuate?: boolean;
  onResult?: (transcript: string, isFinal: boolean, confidence: number) => void;
  onError?: (error: string) => void;
  onStateChange?: (isListening: boolean) => void;
}

class DeepgramVoiceRecognition {
  private apiKey: string;
  private language: string;
  private model: string;
  private interimResults: boolean;
  private punctuate: boolean;
  private isListening: boolean = false;
  private websocket: WebSocket | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioStream: MediaStream | null = null;
  private onResultCallback: ((transcript: string, isFinal: boolean, confidence: number) => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onStateChangeCallback: ((isListening: boolean) => void) | null = null;
  private useDeepgram: boolean = true;
  private fallbackRecognition: any = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 3;

  constructor(options: DeepgramVoiceRecognitionOptions) {
    this.apiKey = options.apiKey;
    this.language = options.language || 'en-US';
    this.model = options.model || 'nova-2';
    this.interimResults = options.interimResults !== false;
    this.punctuate = options.punctuate !== false;
    this.onResultCallback = options.onResult || null;
    this.onErrorCallback = options.onError || null;
    this.onStateChangeCallback = options.onStateChange || null;
  }

  /**
   * Start voice recognition
   */
  async start(): Promise<void> {
    if (this.isListening) {
      console.log('⚠️ Already listening');
      return;
    }

    console.log('🎯 Starting Deepgram voice recognition...');

    try {
      if (this.useDeepgram && this.apiKey) {
        await this.startDeepgramRecognition();
      } else {
        await this.startFallbackRecognition();
      }
    } catch (error: any) {
      console.error('❌ Failed to start recognition:', error);
      this.onErrorCallback?.(error.message || 'Failed to start voice recognition');

      // Try fallback
      if (this.useDeepgram) {
        console.log('🔄 Falling back to Web Speech API...');
        this.useDeepgram = false;
        try {
          await this.startFallbackRecognition();
        } catch (fallbackError: any) {
          console.error('❌ Fallback also failed:', fallbackError);
          this.onErrorCallback?.('Voice recognition not available');
        }
      }
    }
  }

  /**
   * Stop voice recognition
   */
  stop(): void {
    if (!this.isListening) {
      return;
    }

    console.log('🛑 Stopping voice recognition...');
    this.isListening = false;
    this.onStateChangeCallback?.(false);

    // Close Deepgram WebSocket
    if (this.websocket) {
      try {
        this.websocket.close();
      } catch (err) {
        console.error('Error closing WebSocket:', err);
      }
      this.websocket = null;
    }

    // Stop MediaRecorder
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch (err) {
        console.error('Error stopping MediaRecorder:', err);
      }
    }

    // Stop audio stream
    if (this.audioStream) {
      this.audioStream.getTracks().forEach(track => track.stop());
      this.audioStream = null;
    }

    // Stop fallback recognition
    if (this.fallbackRecognition) {
      try {
        this.fallbackRecognition.stop();
      } catch (err) {
        console.error('Error stopping fallback recognition:', err);
      }
    }
  }

  /**
   * Check if currently listening
   */
  isActive(): boolean {
    return this.isListening;
  }

  /**
   * Start Deepgram WebSocket recognition
   */
  private async startDeepgramRecognition(): Promise<void> {
    // Get microphone access
    this.audioStream = await navigator.mediaDevices.getUserMedia({ 
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 16000
      } 
    });

    // Build Deepgram WebSocket URL
    const params = new URLSearchParams({
      model: this.model,
      language: this.language,
      punctuate: this.punctuate.toString(),
      interim_results: this.interimResults.toString(),
      endpointing: '300',
      smart_format: 'true',
      utterance_end_ms: '1000',
      vad_events: 'true'
    });

    const wsUrl = `wss://api.deepgram.com/v1/listen?${params.toString()}`;

    console.log('📡 Connecting to Deepgram WebSocket...');

    this.websocket = new WebSocket(wsUrl, ['token', this.apiKey]);

    this.websocket.onopen = () => {
      console.log('✅ Deepgram WebSocket connected');
      this.isListening = true;
      this.reconnectAttempts = 0;
      this.onStateChangeCallback?.(true);

      // Start recording and sending audio
      this.startAudioStreaming();
    };

    this.websocket.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data);

        // Handle transcription results
        if (data.channel?.alternatives?.[0]) {
          const alternative = data.channel.alternatives[0];
          const transcript = alternative.transcript;

          if (transcript && transcript.trim()) {
            const isFinal = data.is_final || false;
            const confidence = alternative.confidence || 0.9;

            console.log(`📝 ${isFinal ? 'Final' : 'Interim'}: "${transcript}" (confidence: ${Math.round(confidence * 100)}%)`);
            
            this.onResultCallback?.(transcript, isFinal, confidence);
          }
        }

        // Handle speech events
        if (data.speech_final) {
          console.log('🎤 Speech segment ended');
        }

      } catch (error) {
        console.error('❌ Error parsing Deepgram message:', error);
      }
    };

    this.websocket.onerror = (error) => {
      console.error('❌ Deepgram WebSocket error:', error);
      this.onErrorCallback?.('Deepgram connection error');
      this.handleReconnect();
    };

    this.websocket.onclose = (event) => {
      console.log(`🔌 Deepgram WebSocket closed (code: ${event.code})`);
      
      if (this.isListening) {
        // Unexpected close, try to reconnect
        this.handleReconnect();
      }
    };
  }

  /**
   * Start streaming audio to Deepgram
   */
  private startAudioStreaming(): void {
    if (!this.audioStream || !this.websocket) {
      return;
    }

    try {
      this.mediaRecorder = new MediaRecorder(this.audioStream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && this.websocket?.readyState === WebSocket.OPEN) {
          this.websocket.send(event.data);
        }
      };

      this.mediaRecorder.onerror = (error: any) => {
        console.error('❌ MediaRecorder error:', error);
        this.onErrorCallback?.('Microphone error');
      };

      // Start recording - send data every 250ms
      this.mediaRecorder.start(250);
      console.log('🎙️ Audio streaming started');

    } catch (error) {
      console.error('❌ Failed to start audio streaming:', error);
      throw error;
    }
  }

  /**
   * Handle reconnection attempts
   */
  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('❌ Max reconnection attempts reached, falling back to Web Speech API');
      this.useDeepgram = false;
      this.stop();
      
      setTimeout(() => {
        if (this.isListening) {
          this.startFallbackRecognition();
        }
      }, 500);
      return;
    }

    this.reconnectAttempts++;
    console.log(`🔄 Reconnecting to Deepgram (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    setTimeout(() => {
      if (this.isListening) {
        this.stop();
        this.start();
      }
    }, 1000 * this.reconnectAttempts);
  }

  /**
   * Start Web Speech API as fallback
   */
  private async startFallbackRecognition(): Promise<void> {
    console.log('🎯 Starting Web Speech API (fallback)...');

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      throw new Error('Speech recognition not supported in this browser');
    }

    this.fallbackRecognition = new SpeechRecognition();
    this.fallbackRecognition.continuous = true;
    this.fallbackRecognition.interimResults = this.interimResults;
    this.fallbackRecognition.lang = this.language;
    this.fallbackRecognition.maxAlternatives = 3;

    this.fallbackRecognition.onstart = () => {
      console.log('✅ Web Speech API started');
      this.isListening = true;
      this.onStateChangeCallback?.(true);
    };

    this.fallbackRecognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence || 0.8;
        const isFinal = result.isFinal;

        if (transcript.trim()) {
          console.log(`📝 ${isFinal ? 'Final' : 'Interim'}: "${transcript}" (confidence: ${Math.round(confidence * 100)}%)`);
          this.onResultCallback?.(transcript, isFinal, confidence);
        }
      }
    };

    this.fallbackRecognition.onerror = (event: any) => {
      console.error('❌ Web Speech API error:', event.error);

      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        this.onErrorCallback?.(event.error);
      }
    };

    this.fallbackRecognition.onend = () => {
      console.log('🔌 Web Speech API ended');

      if (this.isListening) {
        // Auto-restart
        console.log('🔄 Auto-restarting Web Speech API...');
        setTimeout(() => {
          if (this.isListening && this.fallbackRecognition) {
            try {
              this.fallbackRecognition.start();
            } catch (err) {
              console.error('Failed to restart:', err);
            }
          }
        }, 100);
      }
    };

    this.fallbackRecognition.start();
  }
}

export default DeepgramVoiceRecognition;
