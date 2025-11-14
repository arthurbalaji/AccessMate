import { useState, useEffect, useCallback } from 'react';
import { VoiceRecognitionState } from '../types';
import voiceRecognitionService from '../services/voiceRecognition';
import textToSpeechService from '../services/textToSpeech';

export const useVoiceRecognition = () => {
  const [state, setState] = useState<VoiceRecognitionState>({
    isListening: false,
    isSupported: voiceRecognitionService.isSupported(),
    transcript: '',
    confidence: 0
  });

  const [lastCommand, setLastCommand] = useState<string>('');

  useEffect(() => {
    voiceRecognitionService.setCallbacks({
      onStart: () => {
        setState(prev => ({ ...prev, isListening: true, error: undefined }));
      },
      onEnd: () => {
        setState(prev => ({ ...prev, isListening: false }));
      },
      onError: (error: string) => {
        setState(prev => ({ ...prev, isListening: false, error }));
      },
      onResult: (transcript: string, confidence: number) => {
        setState(prev => ({ ...prev, transcript, confidence }));
        setLastCommand(transcript);
      }
    });
  }, []);

  const startListening = useCallback(() => {
    voiceRecognitionService.startListening();
  }, []);

  const stopListening = useCallback(() => {
    voiceRecognitionService.stopListening();
  }, []);

  const startContinuous = useCallback((wakeWord?: string) => {
    voiceRecognitionService.startContinuousListening(wakeWord);
  }, []);

  const stopContinuous = useCallback(() => {
    voiceRecognitionService.stopContinuousListening();
  }, []);

  return {
    ...state,
    lastCommand,
    startListening,
    stopListening,
    startContinuous,
    stopContinuous
  };
};