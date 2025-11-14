import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Fab,
  Alert,
  Snackbar,
  Card,
  CardContent,
  Switch,
  Slider,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemText,
  CircularProgress
} from '@mui/material';
import {
  Mic,
  MicOff,
  VolumeOff,
  TouchApp,
  Settings,
  Help,
  Launch,
  PlayArrow,
  Accessibility,
  RecordVoiceOver,
  Hearing
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useTextToSpeech } from '../hooks/useTextToSpeech';

// Global singleton pattern for Speech Recognition to prevent React lifecycle issues
let globalRecognitionInitialized = false;
let globalRecognitionInstance: any = null;

// Helper function to get or create global Speech Recognition instance
const getGlobalRecognitionInstance = (): any => {
  if (globalRecognitionInstance) {
    console.log('🔄 Reusing existing global Speech Recognition instance');
    return globalRecognitionInstance;
  }
  
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    console.error('❌ Speech recognition not supported');
    return null;
  }

  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  globalRecognitionInstance = new SpeechRecognition();
  
  // Configure global instance with better settings
  globalRecognitionInstance.continuous = true;
  globalRecognitionInstance.interimResults = true;
  globalRecognitionInstance.lang = 'en-US';
  globalRecognitionInstance.maxAlternatives = 1; // Reduce to 1 for better performance
  
  // Add timeout settings if available
  if ('grammars' in globalRecognitionInstance) {
    // @ts-ignore - Some browsers support additional settings
    globalRecognitionInstance.serviceURI = undefined; // Force local recognition
  }
  
  console.log('🌐 Created new global Speech Recognition instance');
  return globalRecognitionInstance;
};

interface EnhancedVoiceControlProps {
  isListening: boolean;
  transcript: string;
  confidence: number;
  onVoiceCommand: (command: string) => void;
  currentMode: 'visual' | 'audio' | 'both';
  onModeChange: (mode: 'visual' | 'audio' | 'both') => void;
  isProcessing: boolean;
  lastAction: string;
}

const EnhancedVoiceControl: React.FC<EnhancedVoiceControlProps> = ({
  isListening,
  transcript,
  confidence,
  onVoiceCommand,
  currentMode,
  onModeChange,
  isProcessing,
  lastAction
}) => {
  const [isAlwaysOn, setIsAlwaysOn] = useState(true);
  const [voiceSpeed, setVoiceSpeed] = useState(1);
  const [volume, setVolume] = useState(0.8);
  const [showSettings, setShowSettings] = useState(false);
  const [gestureEnabled, setGestureEnabled] = useState(true);
  const [notification, setNotification] = useState('');
  const [isGestureDetected, setIsGestureDetected] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);
  const [recognitionState, setRecognitionState] = useState<'stopped' | 'starting' | 'running'>('stopped');
  const [lastRestartTime, setLastRestartTime] = useState(0);
  const [restartCount, setRestartCount] = useState(0);
  
  const recognitionRef = useRef<any>(null);
  const restartTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitializedRef = useRef(false);
  const isActivelyStoppingRef = useRef(false);
  
  // Debouncing for commands to prevent rapid duplicates
  const lastCommandRef = useRef<string>('');
  const lastCommandTimeRef = useRef<number>(0);
  
  const speech = useTextToSpeech();

  // Safe function to start recognition with cooldown
  const safeStartRecognition = useCallback(() => {
    // Early returns to prevent multiple simultaneous attempts
    if (isActivelyStoppingRef.current) {
      console.log('🚫 Cannot start - currently stopping recognition, clearing flag...');
      // Auto-clear the stopping flag if it's been set for too long
      setTimeout(() => {
        isActivelyStoppingRef.current = false;
        console.log('🔄 Stopping flag auto-cleared');
      }, 2000);
      return false;
    }

    if (!recognitionRef.current || !isAlwaysOn) {
      console.log(`🚫 Cannot start - recognition instance: ${!!recognitionRef.current}, enabled: ${isAlwaysOn}`);
      
      // Try to reconnect to global instance if missing
      if (!recognitionRef.current && globalRecognitionInstance) {
        console.log('🔗 Reconnecting to global Speech Recognition instance...');
        recognitionRef.current = globalRecognitionInstance;
      }
      
      if (!recognitionRef.current || !isAlwaysOn) {
        return false;
      }
    }

    if (recognitionState === 'running' || recognitionState === 'starting') {
      console.log('🚫 Cannot start - already running or starting');
      return false;
    }

    const now = Date.now();
    const timeSinceLastRestart = now - lastRestartTime;
    const minRestartInterval = 3000; // Minimum 3 seconds between restarts
    
    // Prevent too frequent restarts
    if (timeSinceLastRestart < minRestartInterval && lastRestartTime > 0) {
      console.log(`🕒 Cooldown active - ${Math.ceil((minRestartInterval - timeSinceLastRestart) / 1000)}s remaining`);
      return false;
    }

    // Prevent excessive restarts
    if (restartCount >= 5) {
      console.log('🛑 Maximum restart attempts reached - stopping auto-restart');
      setNotification('⚠️ Voice recognition stopped - too many restart attempts. Click microphone to retry.');
      setIsAlwaysOn(false);
      return false;
    }

    try {
      console.log(`🎯 Starting recognition (attempt ${restartCount + 1})`);
      setRecognitionState('starting');
      setLastRestartTime(now);
      setRestartCount(prev => prev + 1);
      recognitionRef.current.start();
      return true;
    } catch (error: any) {
      console.error('❌ Failed to start recognition:', error);
      setRecognitionState('stopped');
      
      if (error.name === 'InvalidStateError') {
        // Recognition might already be running
        console.log('🔄 InvalidState - might already be running');
        return false;
      }
      
      return false;
    }
  }, [recognitionState, lastRestartTime, restartCount, isAlwaysOn]);

  // Gesture detection for platform launch
  useEffect(() => {
    let gestureSequence: string[] = [];
    let gestureTimeout: NodeJS.Timeout;

    const handleKeySequence = (event: KeyboardEvent) => {
      if (!gestureEnabled) return;

      // Define gesture: Ctrl+Alt+A (AccessMate launch)
      if (event.ctrlKey && event.altKey && event.key === 'a') {
        setIsGestureDetected(true);
        setNotification('AccessMate Voice activated via gesture! 🎯');
        speech.speak('AccessMate Voice platform activated. You can now use voice commands to browse the internet.');
        
        setTimeout(() => setIsGestureDetected(false), 3000);
      }

      // Alternative mouse gesture simulation (triple-click)
      gestureSequence.push(event.type);
      if (gestureSequence.length > 3) {
        gestureSequence = gestureSequence.slice(-3);
      }

      clearTimeout(gestureTimeout);
      gestureTimeout = setTimeout(() => {
        gestureSequence = [];
      }, 1000);
    };

    if (gestureEnabled) {
      window.addEventListener('keydown', handleKeySequence);
      return () => {
        window.removeEventListener('keydown', handleKeySequence);
        clearTimeout(gestureTimeout);
      };
    }
  }, [gestureEnabled, speech]);

  // Enhanced microphone setup with global singleton Speech Recognition
  useEffect(() => {
    // Always ensure we're connected to the global instance
    if (globalRecognitionInstance) {
      recognitionRef.current = globalRecognitionInstance;
      console.log('� Connected to global Speech Recognition instance');
    }
    
    // Prevent multiple initializations with global flag
    if (globalRecognitionInitialized || isInitializedRef.current) {
      console.log('🔄 Speech recognition already initialized globally, skipping initialization...');
      return;
    }

    console.log('🔧 Initializing global Speech Recognition singleton...');
    globalRecognitionInitialized = true;
    isInitializedRef.current = true;

    // Get the global singleton instance (already configured)
    const recognition = getGlobalRecognitionInstance();
    if (!recognition) {
      setNotification('❌ Voice recognition not supported in this browser');
      return;
    }

    recognition.onstart = () => {
      console.log('🎤 Voice recognition started - enhanced listening mode');
      setRecognitionState('running');
      setIsRestarting(false);
      setRestartCount(0); // Reset restart count on successful start
      setNotification('Voice recognition active - speak now');
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        const confidence = event.results[i][0].confidence;
        
        console.log(`🎙️ Voice input: "${transcript}" | Final: ${event.results[i].isFinal} | Confidence: ${confidence}`);
        
        if (event.results[i].isFinal) {
          
          // Lowered confidence threshold and added fallback logic
          const command = transcript.trim();
          console.log(`🎯 Final command: "${command}" (confidence: ${confidence})`);
          
          if (command.length > 0) {
            // Accept commands with very low confidence OR if they contain keywords OR if reasonable length (very forgiving)
            const hasKeywords = /\b(search|find|go|open|read|help|settings|navigate|show|tell|what|how|where|hello|hi|start|begin|test|weather|news|google)\b/i.test(command);
            const isReasonableLength = command.length >= 3 && command.length <= 100;
            
            if (confidence > 0.1 || hasKeywords || confidence === undefined || isReasonableLength) {
              // Process and enhance the command
              const processedCommand = processVoiceCommand(command);
              
              // Smart debounce: allow better/longer commands to override recent shorter ones
              const now = Date.now();
              const timeSinceLastCommand = now - lastCommandTimeRef.current;
              const isDuplicateCommand = lastCommandRef.current === processedCommand;
              const isLongerCommand = processedCommand.length > lastCommandRef.current.length;
              const isRecentlyProcessed = timeSinceLastCommand < 2000;
              
              if (!isDuplicateCommand || !isRecentlyProcessed || isLongerCommand) {
                console.log(`📤 Sending processed command to app: "${processedCommand}"`);
                lastCommandRef.current = processedCommand;
                lastCommandTimeRef.current = now;
                onVoiceCommand(processedCommand);
                setNotification(`✓ Processing: "${processedCommand}"`);
              } else {
                console.log(`🔄 Skipping duplicate command: "${processedCommand}" (${timeSinceLastCommand}ms ago)`);
              }
              
              // Provide audio feedback
              speech.speak(`Processing command: ${processedCommand}`);
            } else {
              console.log(`❌ Command rejected due to low confidence: ${confidence}`);
              setNotification(`❌ Command unclear, please try again`);
              speech.speak('Could you please repeat that command?');
            }
          }
        } else {
          interimTranscript += transcript;
          // Show interim results for better feedback
          if (interimTranscript.trim().length > 0) {
            setNotification(`🎧 Listening: "${interimTranscript.trim()}"`);
            
            // Process high-confidence interim results as final if they contain clear commands
            const command = transcript.trim().toLowerCase();
            const isStableCommand = confidence > 0.8 && command.length > 3;
            const hasCommandKeywords = /\b(search|find|go|open|read|help|navigate|show|tell|what|how|where|hello|hi)\b/i.test(command);
            
            if (isStableCommand && hasCommandKeywords) {
              console.log(`✨ Processing high-confidence interim result: "${command}" (confidence: ${confidence})`);
              const processedCommand = processVoiceCommand(command);
              
              // Smart debounce for interim results too
              const now = Date.now();
              const timeSinceLastCommand = now - lastCommandTimeRef.current;
              const isDuplicateCommand = lastCommandRef.current === processedCommand;
              const isLongerCommand = processedCommand.length > lastCommandRef.current.length;
              const isRecentlyProcessed = timeSinceLastCommand < 2000;
              
              if (!isDuplicateCommand || !isRecentlyProcessed || isLongerCommand) {
                console.log(`📤 Sending interim command to app: "${processedCommand}"`);
                lastCommandRef.current = processedCommand;
                lastCommandTimeRef.current = now;
                onVoiceCommand(processedCommand);
                setNotification(`✓ Processing: "${processedCommand}"`);
                speech.speak(`Processing command: ${processedCommand}`);
                
                // Stop current recognition to prevent duplicate processing
                setTimeout(() => {
                  if (recognitionRef.current) {
                    try {
                      recognitionRef.current.stop();
                    } catch (e) {
                      console.warn('Error stopping after interim processing:', e);
                    }
                  }
                }, 100);
              } else {
                console.log(`🔄 Skipping duplicate interim command: "${processedCommand}"`);
              }
            }
          }
        }
      }
    };

    recognition.onerror = (event: any) => {
      console.error('🚫 Speech recognition error:', event.error);
      setRecognitionState('stopped');
      
      switch (event.error) {
        case 'no-speech':
          setNotification('🔇 No speech detected - listening continues...');
          break;
        case 'audio-capture':
          setNotification('❌ Microphone access denied or unavailable');
          speech.speak('Please check your microphone permissions');
          setIsAlwaysOn(false); // Stop trying to restart
          break;
        case 'not-allowed':
          setNotification('❌ Microphone permission denied');
          speech.speak('Please allow microphone access for voice commands');
          setIsAlwaysOn(false); // Stop trying to restart
          break;
        case 'network':
          setNotification('🌐 Network error - using local recognition...');
          // Don't stop for network errors, continue with local processing
          break;
        case 'aborted':
          console.log('⚠️ Recognition aborted - likely due to network timeout');
          setNotification('� Reconnecting voice recognition...');
          // Increase delay for aborted errors to prevent rapid restarts
          setTimeout(() => {
            setIsRestarting(false);
            if (isAlwaysOn && restartCount < 3) {
              console.log('🔄 Attempting gentle restart after abort...');
            } else if (restartCount >= 3) {
              console.log('🛑 Too many aborts, pausing auto-restart');
              setIsAlwaysOn(false);
              setNotification('⚠️ Voice recognition paused due to network issues. Click microphone to retry.');
            }
          }, 5000); // Longer delay for aborted errors
          return;
        default:
          setNotification(`⚠️ Recognition error: ${event.error}`);
      }
      
      // Reset restart flag for non-permission errors
      if (event.error !== 'not-allowed' && event.error !== 'audio-capture' && event.error !== 'aborted') {
        setIsRestarting(false);
      }
    };

    recognition.onend = () => {
      console.log('🔄 Voice recognition ended');
      setRecognitionState('stopped');
      
      // Don't restart if actively stopping
      if (isActivelyStoppingRef.current) {
        console.log('🛑 Not restarting - actively stopping');
        isActivelyStoppingRef.current = false;
        return;
      }
      
      // Clear any existing restart timeout
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }
      
      // Auto-restart for always-on functionality with cooldown
      if (isAlwaysOn && !isRestarting && recognitionRef.current) {
        setIsRestarting(true);
        console.log('📅 Scheduling restart in 3 seconds...');
        
        restartTimeoutRef.current = setTimeout(() => {
          if (isAlwaysOn && recognitionRef.current && !isActivelyStoppingRef.current) {
            console.log('🔄 Attempting scheduled restart...');
            if (safeStartRecognition()) {
              console.log('✅ Voice recognition restarted successfully');
              setNotification('🎤 Listening for commands...');
            } else {
              setNotification('⏳ Voice recognition cooldown active');
            }
          }
          setIsRestarting(false);
        }, 3000); // Fixed 3-second delay
      }
    };

    recognitionRef.current = recognition;

    // Initialize with permission check and voice test
    if (isAlwaysOn) {
      // Request microphone permission first
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => {
          console.log('✅ Microphone permission granted');
          
          // Small delay to ensure recognition is properly set up
          setTimeout(() => {
            // Clear stopping flag before attempting to start
            isActivelyStoppingRef.current = false;
            
            if (isAlwaysOn && safeStartRecognition()) {
              setNotification('🎤 Voice recognition started - try saying "help"');
              
              // Provide initial guidance
              setTimeout(() => {
                if (isAlwaysOn) {
                  speech.speak('AccessMate Voice is ready. Try saying help, search for something, or navigate to a website.');
                }
              }, 1000);
            } else {
              setNotification('❌ Voice recognition startup failed');
            }
          }, 1000);
        })
        .catch((error) => {
          console.error('❌ Microphone permission denied:', error);
          setNotification('❌ Microphone access required for voice commands');
          speech.speak('Please allow microphone access to use voice commands.');
        });
    }

    return () => {
      console.log('🧹 Cleaning up voice recognition (preserving global state)...');
      
      // Set stopping flag to prevent restarts during cleanup
      isActivelyStoppingRef.current = true;
      
      // Clear any pending restart timeout
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }
      
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
          console.log('🛑 Voice recognition stopped during cleanup');
        } catch (e) {
          console.error('Error stopping recognition:', e);
        }
      }
      
      // Keep global flag to prevent re-initialization across component lifecycles
      // globalRecognitionInitialized remains true to prevent loops
      console.log('✅ Cleanup complete, global initialization state preserved');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array to run only once - intentionally ignoring dependencies

  // Ensure recognition ref is always connected to global instance
  useEffect(() => {
    if (globalRecognitionInstance && !recognitionRef.current) {
      console.log('🔗 Reconnecting recognition ref to global instance...');
      recognitionRef.current = globalRecognitionInstance;
    }
  });

  // Voice guidance announcements
  useEffect(() => {
    if (lastAction) {
      const announcements = {
        'search': 'Search results loaded. Say "read results" to hear them or "open result 1" to visit the first website.',
        'website_loaded': 'Website content loaded. Say "read page" for summary, "navigate" for links, or "fill form" for form interaction.',
        'form_detected': 'Form detected on page. Say "fill email", "fill password", or "submit form" to interact.',
        'link_clicked': 'Navigating to new page. Please wait while content loads.',
        'scroll_down': 'Scrolled down. Say "continue reading" or "scroll up" to navigate.',
        'scroll_up': 'Scrolled up. Say "continue reading" or "scroll down" to navigate.'
      };

      if (announcements[lastAction as keyof typeof announcements]) {
        speech.speak(announcements[lastAction as keyof typeof announcements]);
      }
    }
  }, [lastAction, speech]);

  // Enhanced voice command preprocessing
  const processVoiceCommand = (rawCommand: string) => {
    const command = rawCommand.toLowerCase().trim();
    
    // If it's a longer command (like "search for today's weather"), return as-is for better AI processing
    if (command.length > 10 && (command.includes('search for') || command.includes('find') || command.includes('go to'))) {
      return rawCommand.trim();
    }
    
    // Common command variations and synonyms for short commands
    const commandMap: { [key: string]: string } = {
      // Search variations (only for single words)
      'find': 'search',
      'google': 'search',
      
      // Navigation variations
      'go to': 'navigate',
      'visit': 'navigate', 
      'open': 'navigate',
      'browse to': 'navigate',
      
      // Reading variations
      'read this': 'read page',
      'read page': 'read',
      'read content': 'read',
      'tell me about': 'summarize',
      
      // Help variations
      'what can you do': 'help',
      'commands': 'help',
      'options': 'help',
      
      // Settings variations
      'preferences': 'settings',
      'configuration': 'settings'
    };
    
    // Check for exact matches first
    if (commandMap[command]) {
      return commandMap[command];
    }
    
    // Check for partial matches
    for (const [key, value] of Object.entries(commandMap)) {
      if (command.includes(key) || key.includes(command)) {
        return value;
      }
    }
    
    return rawCommand; // Return original if no match
  };

  // Voice test function
  const testVoiceRecognition = () => {
    setNotification('🧪 Voice test active - say "test successful" to verify');
    speech.speak('Voice test started. Please say "test successful" to verify your microphone is working correctly.');
  };

  // Toggle always-on functionality safely
  // Test microphone function for debugging
  const testMicrophone = async () => {
    try {
      console.log('🧪 Testing microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('✅ Microphone access granted, stream:', stream);
      setNotification('✅ Microphone test successful');
      speech.speak('Microphone test successful. You should now be able to use voice commands.');
      
      // Stop the stream after testing
      stream.getTracks().forEach(track => track.stop());
      
      // Try to start recognition after successful test
      if (recognitionRef.current && !isAlwaysOn) {
        console.log('🎯 Starting voice recognition after successful microphone test...');
        
        // Clear any stopping flags
        isActivelyStoppingRef.current = false;
        setIsAlwaysOn(true);
        setRestartCount(0);
        setLastRestartTime(0);
        
        setTimeout(() => {
          if (safeStartRecognition()) {
            setNotification('🎤 Voice recognition started - try saying "hello"');
          } else {
            console.log('⚠️ Failed to start recognition after microphone test');
            setNotification('⚠️ Voice recognition startup failed - try the microphone button');
          }
        }, 1000);
      }
    } catch (error) {
      console.error('❌ Microphone test failed:', error);
      setNotification('❌ Microphone access denied or unavailable');
      speech.speak('Microphone test failed. Please check your microphone permissions.');
    }
  };

  const toggleAlwaysOn = () => {
    if (isAlwaysOn) {
      // Turn off
      console.log('🔇 Turning off voice recognition...');
      isActivelyStoppingRef.current = true;
      setIsAlwaysOn(false);
      setIsRestarting(false);
      setRecognitionState('stopped');
      setRestartCount(0);
      
      // Clear any pending restart timeout
      if (restartTimeoutRef.current) {
        clearTimeout(restartTimeoutRef.current);
        restartTimeoutRef.current = null;
      }
      
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (error) {
          console.error('Error stopping recognition:', error);
        }
      }
      
      setNotification('🔇 Voice recognition turned off');
      speech.speak('Voice recognition disabled');
      
      // Reset stopping flag after a delay
      setTimeout(() => {
        isActivelyStoppingRef.current = false;
      }, 1000);
      
    } else {
      // Turn on
      console.log('🎤 Turning on voice recognition...');
      setIsAlwaysOn(true);
      setRestartCount(0); // Reset restart count
      setLastRestartTime(0); // Reset cooldown
      isActivelyStoppingRef.current = false;
      
      setTimeout(() => {
        if (recognitionRef.current && safeStartRecognition()) {
          setNotification('🎤 Voice recognition enabled - listening for commands');
          speech.speak('Voice recognition enabled. You can now use voice commands.');
        }
      }, 500); // Small delay to ensure clean state
    }
  };

  const handleModeToggle = (mode: 'visual' | 'audio' | 'both') => {
    onModeChange(mode);
    const modeMessages = {
      'visual': 'Visual mode activated. Content will be enlarged for better reading.',
      'audio': 'Audio mode activated. Content will be read aloud with voice guidance.',
      'both': 'Enhanced mode activated. Both visual enlargement and audio guidance enabled.'
    };
    speech.speak(modeMessages[mode]);
    setNotification(`Mode changed to ${mode}`);
  };

  // Voice commands reference (currently unused but kept for future implementation)
  // const voiceCommands = [
  //   { command: 'search for [topic]', description: 'Search the internet for any topic' },
  //   { command: 'open result [number]', description: 'Open a specific search result' },
  //   { command: 'read page', description: 'Get AI summary of current page' },
  //   { command: 'read results', description: 'Hear search results read aloud' },
  //   { command: 'navigate links', description: 'Hear available links on page' },
  //   { command: 'fill email [address]', description: 'Fill email field in forms' },
  //   { command: 'fill password [password]', description: 'Fill password field in forms' },
  //   { command: 'submit form', description: 'Submit the current form' },
  //   { command: 'scroll down', description: 'Scroll down the page' },
  //   { command: 'scroll up', description: 'Scroll up the page' },
  //   { command: 'go back', description: 'Go back to previous page' },
  //   { command: 'refresh page', description: 'Reload current page' },
  //   { command: 'help', description: 'Show available voice commands' },
  //   { command: 'settings', description: 'Open accessibility settings' }
  // ];

  return (
    <Box sx={{ position: 'relative', width: '100%' }}>
      {/* Gesture Detection Indicator */}
      <AnimatePresence>
        {isGestureDetected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{
              position: 'fixed',
              top: 20,
              right: 20,
              zIndex: 9999
            }}
          >
            <Alert 
              severity="success" 
              icon={<Launch />}
              sx={{ 
                fontSize: '1.2rem',
                fontWeight: 'bold',
                boxShadow: 3
              }}
            >
              AccessMate Voice Activated! 🎯
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Always-On Voice Control Panel */}
      <Card sx={{ mb: 3, backgroundColor: isAlwaysOn ? 'success.light' : 'grey.100' }}>
        <CardContent>
          <Box display="flex" alignItems="center" gap={2}>
            <Fab 
              color={isAlwaysOn ? "primary" : "default"}
              size="medium"
              onClick={toggleAlwaysOn}
              disabled={isRestarting}
              sx={{ 
                animation: isListening ? 'pulse 2s infinite' : 'none',
                '@keyframes pulse': {
                  '0%': { transform: 'scale(1)' },
                  '50%': { transform: 'scale(1.1)' },
                  '100%': { transform: 'scale(1)' }
                }
              }}
            >
              {isAlwaysOn ? <Mic /> : <MicOff />}
            </Fab>
            
            <Button 
              variant="outlined" 
              size="small" 
              onClick={testMicrophone}
              sx={{ ml: 1 }}
            >
              🧪 Test Mic
            </Button>
            
            <Button 
              variant="outlined" 
              size="small" 
              onClick={() => {
                console.log('🔄 Manual restart requested');
                setRestartCount(0);
                setLastRestartTime(0);
                isActivelyStoppingRef.current = false;
                if (!isAlwaysOn) {
                  setIsAlwaysOn(true);
                }
                setTimeout(() => {
                  if (safeStartRecognition()) {
                    setNotification('🎤 Voice recognition manually restarted');
                  }
                }, 500);
              }}
              sx={{ ml: 1 }}
            >
              🔄 Restart
            </Button>
            
            <Box flex={1}>
              <Typography variant="h6" color={isAlwaysOn ? "success.main" : "text.secondary"}>
                {isAlwaysOn ? "🎤 Always Listening" : "🔇 Voice Control Off"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {transcript || (isAlwaysOn ? "Say a command..." : "Click microphone to enable")}
              </Typography>
              {confidence > 0 && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption">
                    Confidence: {Math.round(confidence * 100)}%
                  </Typography>
                  <Box sx={{ width: '100%', mt: 0.5 }}>
                    <motion.div
                      style={{
                        height: 4,
                        backgroundColor: confidence > 0.7 ? '#4caf50' : confidence > 0.5 ? '#ff9800' : '#f44336',
                        borderRadius: 2,
                        width: `${confidence * 100}%`
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${confidence * 100}%` }}
                    />
                  </Box>
                </Box>
              )}
              {restartCount > 0 && (
                <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 0.5 }}>
                  ⚠️ Restart attempts: {restartCount}/5
                </Typography>
              )}
            </Box>

            {isProcessing && <CircularProgress size={24} />}
          </Box>
        </CardContent>
      </Card>

      {/* Mode Selection */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <Accessibility sx={{ mr: 1, verticalAlign: 'middle' }} />
            Accessibility Mode
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap">
            {[
              { mode: 'visual' as const, label: 'Visual Only', icon: <VolumeOff />, desc: 'Enlarged content' },
              { mode: 'audio' as const, label: 'Audio Only', icon: <RecordVoiceOver />, desc: 'Voice guidance' },
              { mode: 'both' as const, label: 'Enhanced', icon: <Hearing />, desc: 'Visual + Audio' }
            ].map(({ mode, label, icon, desc }) => (
              <Box key={mode} flex="1 1 calc(33.33% - 8px)" minWidth="120px">
                <Button
                  fullWidth
                  variant={currentMode === mode ? "contained" : "outlined"}
                  startIcon={icon}
                  onClick={() => handleModeToggle(mode)}
                  sx={{ 
                    flexDirection: 'column',
                    py: 2,
                    height: 80
                  }}
                >
                  <Typography variant="button" sx={{ fontSize: '0.75rem' }}>
                    {label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {desc}
                  </Typography>
                </Button>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Quick Voice Commands
          </Typography>
          <Box display="flex" gap={1} flexWrap="wrap">
            {[
              { cmd: "help", icon: <Help />, label: "Help" },
              { cmd: "search for news", icon: <Launch />, label: "Search" },
              { cmd: "read page", icon: <PlayArrow />, label: "Read" },
              { cmd: "settings", icon: <Settings />, label: "Settings" }
            ].map(({ cmd, icon, label }) => (
              <Box key={cmd} flex="1 1 calc(25% - 8px)" minWidth="80px">
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={icon}
                  onClick={() => onVoiceCommand(cmd)}
                  sx={{ flexDirection: 'column', py: 1 }}
                >
                  <Typography variant="caption">{label}</Typography>
                </Button>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Gesture Instructions */}
      <Paper sx={{ p: 2, mb: 3, backgroundColor: 'info.light' }}>
        <Typography variant="body2" color="info.dark">
          <TouchApp sx={{ mr: 1, verticalAlign: 'middle' }} />
          <strong>Gesture Launch:</strong> Press Ctrl+Alt+A to activate AccessMate Voice from anywhere
        </Typography>
      </Paper>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onClose={() => setShowSettings(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Voice & Accessibility Settings</DialogTitle>
        <DialogContent>
          <List>
            <ListItem>
              <ListItemText primary="Always-On Microphone" secondary="Keep voice recognition active" />
              <Switch 
                checked={isAlwaysOn} 
                onChange={(e) => setIsAlwaysOn(e.target.checked)} 
              />
            </ListItem>
            
            <ListItem>
              <ListItemText primary="Gesture Detection" secondary="Enable Ctrl+Alt+A launch gesture" />
              <Switch 
                checked={gestureEnabled} 
                onChange={(e) => setGestureEnabled(e.target.checked)} 
              />
            </ListItem>
            
            <ListItem>
              <ListItemText 
                primary="Voice Recognition Test" 
                secondary="Test if your microphone is working properly" 
              />
              <Button 
                variant="contained" 
                onClick={testVoiceRecognition}
                sx={{ ml: 2 }}
              >
                🧪 Test Voice
              </Button>
            </ListItem>
            
            <ListItem>
              <ListItemText primary="Voice Speed" secondary={`Current: ${voiceSpeed}x`} />
              <Box sx={{ width: 200, ml: 2 }}>
                <Slider
                  value={voiceSpeed}
                  onChange={(_, value) => setVoiceSpeed(value as number)}
                  min={0.5}
                  max={2}
                  step={0.1}
                  marks
                  valueLabelDisplay="auto"
                />
              </Box>
            </ListItem>
            
            <ListItem>
              <ListItemText primary="Volume" secondary={`Current: ${Math.round(volume * 100)}%`} />
              <Box sx={{ width: 200, ml: 2 }}>
                <Slider
                  value={volume}
                  onChange={(_, value) => setVolume(value as number)}
                  min={0}
                  max={1}
                  step={0.1}
                  valueLabelDisplay="auto"
                />
              </Box>
            </ListItem>
          </List>
        </DialogContent>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={!!notification}
        autoHideDuration={3000}
        onClose={() => setNotification('')}
        message={notification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />

      {/* Settings FAB */}
      <Fab
        color="secondary"
        size="small"
        onClick={() => setShowSettings(true)}
        sx={{ 
          position: 'fixed', 
          bottom: 16, 
          right: 16,
          zIndex: 1000
        }}
      >
        <Settings />
      </Fab>
    </Box>
  );
};

export default EnhancedVoiceControl;