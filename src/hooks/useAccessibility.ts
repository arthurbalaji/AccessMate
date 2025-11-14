import { useState, useEffect, useCallback } from 'react';
import { AccessibilityEnhancements } from '../types';

const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilityEnhancements = {
  fontSize: 16,
  contrast: 'normal',
  focusIndicator: true,
  reduceMotion: false,
  screenReader: false
};

export const useAccessibility = () => {
  const [settings, setSettings] = useState<AccessibilityEnhancements>(() => {
    const saved = localStorage.getItem('accessmate-accessibility-settings');
    return saved ? JSON.parse(saved) : DEFAULT_ACCESSIBILITY_SETTINGS;
  });

  useEffect(() => {
    localStorage.setItem('accessmate-accessibility-settings', JSON.stringify(settings));
    applyAccessibilitySettings(settings);
  }, [settings]);

  const applyAccessibilitySettings = useCallback((settings: AccessibilityEnhancements) => {
    const root = document.documentElement;

    // Font size
    root.style.setProperty('--base-font-size', `${settings.fontSize}px`);

    // Contrast
    switch (settings.contrast) {
      case 'high':
        root.style.setProperty('--bg-color', '#000000');
        root.style.setProperty('--text-color', '#ffffff');
        root.style.setProperty('--border-color', '#ffffff');
        break;
      case 'inverted':
        root.style.setProperty('--bg-color', '#ffffff');
        root.style.setProperty('--text-color', '#000000');
        root.style.setProperty('--border-color', '#000000');
        break;
      default:
        root.style.setProperty('--bg-color', '#fafafa');
        root.style.setProperty('--text-color', '#333333');
        root.style.setProperty('--border-color', '#dddddd');
    }

    // Focus indicator
    if (settings.focusIndicator) {
      root.style.setProperty('--focus-outline', '3px solid #007bff');
    } else {
      root.style.setProperty('--focus-outline', 'none');
    }

    // Reduced motion
    if (settings.reduceMotion) {
      root.style.setProperty('--animation-duration', '0s');
      root.style.setProperty('--transition-duration', '0s');
    } else {
      root.style.setProperty('--animation-duration', '0.3s');
      root.style.setProperty('--transition-duration', '0.2s');
    }

    // Screen reader
    if (settings.screenReader) {
      document.body.setAttribute('aria-live', 'polite');
    } else {
      document.body.removeAttribute('aria-live');
    }
  }, []);

  const updateSetting = useCallback((key: keyof AccessibilityEnhancements, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const increaseFontSize = useCallback(() => {
    setSettings(prev => ({
      ...prev,
      fontSize: Math.min(prev.fontSize + 2, 32)
    }));
  }, []);

  const decreaseFontSize = useCallback(() => {
    setSettings(prev => ({
      ...prev,
      fontSize: Math.max(prev.fontSize - 2, 12)
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_ACCESSIBILITY_SETTINGS);
  }, []);

  const toggleHighContrast = useCallback(() => {
    setSettings(prev => ({
      ...prev,
      contrast: prev.contrast === 'high' ? 'normal' : 'high'
    }));
  }, []);

  const toggleReducedMotion = useCallback(() => {
    setSettings(prev => ({
      ...prev,
      reduceMotion: !prev.reduceMotion
    }));
  }, []);

  return {
    settings,
    updateSetting,
    increaseFontSize,
    decreaseFontSize,
    resetSettings,
    toggleHighContrast,
    toggleReducedMotion
  };
};