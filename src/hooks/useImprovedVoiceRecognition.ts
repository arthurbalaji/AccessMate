/**
 * Improved Voice Recognition Hook
 * Uses enhanced recognition with better error handling and continuous listening
 */

import { useState, useEffect, useRef, useCallback } from 'react';

interface UseVoiceRecognitionOptions {
  continuous?: boolean;
  language?: string;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  autoStart?: boolean;
}

export const useImprovedVoiceRecognition = ({
  continuous = true,
  language = 'en-US',
  onResult,
  onError,
  autoStart = false
}: UseVoiceRecognitionOptions = {}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check browser support
  const isSupported = typeof window !== 'undefined' && 
    ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window);

  /**
   * Initialize speech recognition
   */
  const initRecognition = useCallback(() => {
    if (!isSupported) {
      console.error('❌ Speech recognition not supported in this browser');
      onError?.('Speech recognition not supported');
      return null;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    // Enhanced configuration for better accuracy
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.lang = language;
    recognition.maxAlternatives = 3; // Get multiple alternatives for better accuracy

    // Event handlers
    recognition.onstart = () => {
      console.log('🎤 Voice recognition started');
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      let interimText = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;

        if (result.isFinal) {
          finalText += text + ' ';
          setTranscript(prev => prev + text + ' ');
          onResult?.(text, true);
          console.log('✅ Final transcript:', text);
        } else {
          interimText += text;
          setInterimTranscript(text);
          onResult?.(text, false);
          console.log('📝 Interim:', text);
        }
      }
    };

    recognition.onerror = (event: any) => {
      console.error('❌ Recognition error:', event.error);
      
      // Handle specific errors
      switch (event.error) {
        case 'no-speech':
          console.log('⚠️ No speech detected, continuing...');
          break;
        case 'audio-capture':
          onError?.('Microphone access denied or unavailable');
          setIsListening(false);
          break;
        case 'not-allowed':
          onError?.('Microphone permission denied');
          setIsListening(false);
          break;
        case 'aborted':
          console.log('⚠️ Recognition aborted, restarting...');
          break;
        case 'network':
          onError?.('Network error occurred');
          break;
        default:
          onError?.(event.error);
      }
    };

    recognition.onend = () => {
      console.log('🔌 Recognition ended');
      
      // Auto-restart if continuous mode and still supposed to be listening
      if (continuous && isListening) {
        console.log('🔄 Auto-restarting recognition...');
        
        // Clear any existing restart timeout
        if (restartTimeoutRef.current) {
          clearTimeout(restartTimeoutRef.current);
        }
        
        // Restart after a short delay to avoid rapid restarts
        restartTimeoutRef.current = setTimeout(() => {
          if (recognitionRef.current && isListening) {
            try {
              recognitionRef.current.start();
            } catch (err) {
              console.error('❌ Failed to restart recognition:', err);
              setIsListening(false);
            }
          }
        }, 300);
      } else {
        setIsListening(false);
      }
    };

    return recognition;
  }, [continuous, language, onResult, onError, isSupported, isListening]);

  /**
   * Start listening
   */
  const startListening = useCallback(() => {
    if (!isSupported) {
      onError?.('Speech recognition not supported');
      return;
    }

    if (recognitionRef.current && isListening) {
      console.log('⚠️ Already listening');
      return;
    }

    try {
      // Stop any existing recognition
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {
          // Ignore errors when stopping
        }
      }

      // Create new recognition instance
      recognitionRef.current = initRecognition();
      
      if (recognitionRef.current) {
        recognitionRef.current.start();
        console.log('🎯 Starting recognition...');
      }
    } catch (error) {
      console.error('❌ Failed to start recognition:', error);
      onError?.('Failed to start voice recognition');
      setIsListening(false);
    }
  }, [isSupported, isListening, initRecognition, onError]);

  /**
   * Stop listening
   */
  const stopListening = useCallback(() => {
    if (!recognitionRef.current) {
      return;
    }

    try {
      // Clear restart timeout
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }

      setIsListening(false);
      recognitionRef.current.stop();
      console.log('🛑 Stopping recognition...');
    } catch (error) {
      console.error('❌ Error stopping recognition:', error);
    }
  }, []);

  /**
   * Reset transcript
   */
  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (err) {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  /**
   * Auto-start if requested
   */
  useEffect(() => {
    if (autoStart && isSupported) {
      startListening();
    }
  }, [autoStart, isSupported, startListening]);

  return {
    isListening,
    transcript,
    interimTranscript,
    isSupported,
    startListening,
    stopListening,
    resetTranscript
  };
};

export default useImprovedVoiceRecognition;
