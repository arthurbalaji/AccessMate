import { useState, useEffect, useCallback } from 'react';
import { TextToSpeechState } from '../types';
import textToSpeechService from '../services/textToSpeech';

export const useTextToSpeech = () => {
  const [state, setState] = useState<TextToSpeechState>(
    textToSpeechService.getState()
  );

  useEffect(() => {
    // Update state when speech synthesis events occur
    const updateState = () => {
      setState(textToSpeechService.getState());
    };

    const interval = setInterval(updateState, 100);
    return () => clearInterval(interval);
  }, []);

  const speak = useCallback((text: string, options?: any) => {
    textToSpeechService.speak(text, {
      ...options,
      onStart: () => {
        setState(prev => ({ ...prev, isSpeaking: true }));
        options?.onStart?.();
      },
      onEnd: () => {
        setState(prev => ({ ...prev, isSpeaking: false }));
        options?.onEnd?.();
      },
      onError: (error: any) => {
        setState(prev => ({ ...prev, isSpeaking: false }));
        options?.onError?.(error);
      }
    });
  }, []);

  const stop = useCallback(() => {
    textToSpeechService.stop();
    setState(prev => ({ ...prev, isSpeaking: false }));
  }, []);

  const pause = useCallback(() => {
    textToSpeechService.pause();
  }, []);

  const resume = useCallback(() => {
    textToSpeechService.resume();
  }, []);

  const setVoice = useCallback((voiceName: string) => {
    return textToSpeechService.setVoice(voiceName);
  }, []);

  const setSettings = useCallback((settings: any) => {
    textToSpeechService.setSettings(settings);
    setState(textToSpeechService.getState());
  }, []);

  const speakImportant = useCallback((text: string) => {
    textToSpeechService.speakImportant(text);
  }, []);

  const announceNavigation = useCallback((title: string, description?: string) => {
    textToSpeechService.announceNavigation(title, description);
  }, []);

  const announceError = useCallback((error: string) => {
    textToSpeechService.announceError(error);
  }, []);

  const readLongContent = useCallback((text: string, chunkSize?: number) => {
    textToSpeechService.readLongContent(text, chunkSize);
  }, []);

  return {
    ...state,
    speak,
    stop,
    pause,
    resume,
    setVoice,
    setSettings,
    speakImportant,
    announceNavigation,
    announceError,
    readLongContent,
    voices: textToSpeechService.getVoices()
  };
};