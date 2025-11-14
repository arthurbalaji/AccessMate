import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Chip,
  IconButton,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  Mic,
  MicOff,
  RestartAlt,
  VolumeUp,
  Settings
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import deepSeekAI from '../services/deepSeekAI';

interface SimpleVoiceControlProps {
  onVoiceCommand: (command: string) => void;
  onTextToSpeech?: (text: string) => void;
  enabled?: boolean;
  currentView?: string;
  searchResults?: Array<{ title: string; link: string; snippet: string }>;
  debug?: boolean;
}

const SimpleVoiceControl: React.FC<SimpleVoiceControlProps> = ({
  onVoiceCommand,
  onTextToSpeech,
  enabled = true,
  currentView = 'home',
  searchResults = [],
  debug = false
}) => {
  // Check if speech recognition is supported
  const isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  // State
  const [isListening, setIsListening] = useState(false);
  const [currentCommand, setCurrentCommand] = useState('');
  const [notification, setNotification] = useState('Voice control ready');
  const [confidence, setConfidence] = useState(0);

  // Refs for managing recognition and preventing stale closures
  const recognitionRef = useRef<any>(null);
  const isActiveRef = useRef(false);
  const lastCommandRef = useRef('');
  const lastCommandTimeRef = useRef(0);
  const searchResultsRef = useRef(searchResults);
  const currentViewRef = useRef(currentView);

  // Text-to-speech hook
  const speech = useTextToSpeech();

  // Keep refs synchronized with props
  useEffect(() => {
    searchResultsRef.current = searchResults;
    console.log(`🔄 Updated searchResultsRef: ${searchResults.length} results`);
  }, [searchResults]);

  useEffect(() => {
    currentViewRef.current = currentView;
    console.log(`🔄 Updated currentViewRef: ${currentView}`);
  }, [currentView]);

  // Process ALL voice commands through AI processor - Clean Universal Handler
  const processCommand = useCallback(async (command: string, confidence: number) => {
    const normalizedCommand = command.toLowerCase().trim();
    
    // Use refs to get latest values (prevents stale closure issues)
    const latestSearchResults = searchResultsRef.current;
    const latestCurrentView = currentViewRef.current;
    
    // Skip very short or unclear commands
    if (normalizedCommand.length < 2 || confidence < 0.3) {
      console.log(`❌ Skipping unclear command: "${normalizedCommand}" (confidence: ${confidence})`);
      setNotification('Command unclear - please speak clearly');
      return;
    }
    
    console.log(`🎤 Voice Command Received:`, {
      command: normalizedCommand,
      confidence: Math.round(confidence * 100) + '%',
      context: {
        searchResultsCount: latestSearchResults.length,
        currentView: latestCurrentView,
        hasResults: latestSearchResults.length > 0
      }
    });
    
    // Prevent duplicate commands
    const now = Date.now();
    if (lastCommandRef.current === normalizedCommand && now - lastCommandTimeRef.current < 2000) {
      console.log(`🔄 Skipping duplicate command: "${normalizedCommand}"`);
      return;
    }

    lastCommandRef.current = normalizedCommand;
    lastCommandTimeRef.current = now;

    setNotification(`✓ Processing: ${normalizedCommand}`);

    try {
      // ===== CHECK IF BROWSER VIEW IS ACTIVE AND ROUTE TO BROWSER =====
      if (latestCurrentView === 'website' && (window as any).browserVoiceCommand) {
        console.log(`🌐 Routing command to Browser...`);
        (window as any).browserVoiceCommand(command);
        setTimeout(() => restartListening(), 1500);
        return;
      }
      
      // ===== SEND EVERYTHING TO AI PROCESSOR =====
      console.log(`🤖 Sending to AI Processor...`);
      
      const aiResponse = await deepSeekAI.processVoiceCommand(command, {
        currentView: latestCurrentView,
        hasSearchResults: latestSearchResults.length > 0,
        searchResultsCount: latestSearchResults.length,
        currentUrl: window.location.href
      });

      console.log(`🎯 AI Response:`, aiResponse);

      // Speak the feedback
      if (aiResponse.feedback) {
        speech.speak(aiResponse.feedback);
        setNotification(`🔄 ${aiResponse.feedback}`);
      }

      // Handle the action determined by AI
      switch (aiResponse.action) {
        case 'select_result':
          if (aiResponse.parameters?.index !== undefined) {
            const index = aiResponse.parameters.index;
            if (index >= 0 && index < latestSearchResults.length) {
              const result = latestSearchResults[index];
              console.log(`✅ Opening result ${index + 1}:`, result.title);
              
              const command = `open_result:${index}:${result.link}`;
              onVoiceCommand(command);
              
              setTimeout(() => {
                setNotification(`✅ Opened "${result.title}" in web viewer`);
                restartListening();
              }, 2000);
            }
          }
          break;

        case 'search':
          if (aiResponse.parameters?.query) {
            console.log(`🔍 Searching for:`, aiResponse.parameters.query);
            onVoiceCommand(`search ${aiResponse.parameters.query}`);
            
            setTimeout(() => {
              restartListening();
            }, 2000);
          }
          break;

        case 'navigate_home':
          console.log(`🏠 Going back to home`);
          onVoiceCommand('back_to_home');
          
          setTimeout(() => {
            setNotification('✅ Back to home');
            restartListening();
          }, 1500);
          break;

        case 'navigate_url':
          if (aiResponse.parameters?.url) {
            console.log(`🌐 Navigating to URL:`, aiResponse.parameters.url);
            onVoiceCommand(`navigate ${aiResponse.parameters.url}`);
            
            setTimeout(() => {
              restartListening();
            }, 2000);
          }
          break;

        case 'read_results':
          if (latestSearchResults.length > 0) {
            const resultsText = latestSearchResults.slice(0, 3).map((result, index) => 
              `Result ${index + 1}: ${result.title}`
            ).join('. ');
            speech.speak(`Found ${latestSearchResults.length} results. ${resultsText}. Say a number to open a result.`);
            setNotification(`📖 Reading first ${Math.min(3, latestSearchResults.length)} results`);
            
            setTimeout(() => {
              restartListening();
            }, 4000);
          }
          break;

        case 'next_results':
          console.log(`➡️ Loading more results`);
          onVoiceCommand('next_results');
          
          setTimeout(() => {
            restartListening();
          }, 1500);
          break;

        case 'scroll':
          if (aiResponse.parameters?.direction) {
            console.log(`📜 Scrolling:`, aiResponse.parameters.direction);
            onVoiceCommand(`scroll_${aiResponse.parameters.direction}`);
            
            setTimeout(() => {
              restartListening();
            }, 1000);
          }
          break;

        case 'read_page':
          console.log(`📖 Reading page content`);
          onVoiceCommand('read_page');
          
          setTimeout(() => {
            restartListening();
          }, 2000);
          break;

        case 'adjust_font':
          if (aiResponse.parameters?.direction) {
            console.log(`🔤 Adjusting font:`, aiResponse.parameters.direction);
            onVoiceCommand(`font_${aiResponse.parameters.direction}`);
            
            setTimeout(() => {
              restartListening();
            }, 1000);
          }
          break;

        case 'change_theme':
          if (aiResponse.parameters?.mode) {
            console.log(`🎨 Changing theme:`, aiResponse.parameters.mode);
            onVoiceCommand(`theme_${aiResponse.parameters.mode}`);
            
            setTimeout(() => {
              restartListening();
            }, 1000);
          }
          break;

        case 'help':
          let helpText = '';
          if (latestCurrentView === 'search' && latestSearchResults.length > 0) {
            helpText = `You can say: Select 1 to ${latestSearchResults.length}, Read results, Back to home, or Next for more results.`;
          } else {
            helpText = 'You can say: Search for something, Navigate to a website, Help, or Settings.';
          }
          speech.speak(helpText);
          setNotification('📋 Help spoken');
          
          setTimeout(() => {
            restartListening();
          }, 5000);
          break;

        case 'settings':
          console.log(`⚙️ Opening settings`);
          onVoiceCommand('open_settings');
          
          setTimeout(() => {
            restartListening();
          }, 1500);
          break;

        case 'clarify':
        case 'unknown':
          // AI couldn't understand - already provided feedback via speech
          setTimeout(() => {
            setNotification('🎤 Listening...');
            restartListening();
          }, 3000);
          break;

        case 'error':
          console.error(`❌ AI processing error:`, aiResponse.parameters);
          setNotification(`❌ ${aiResponse.parameters?.message || 'Error processing command'}`);
          
          setTimeout(() => {
            setNotification('🎤 Listening...');
            restartListening();
          }, 3000);
          break;

        default:
          // For any other action, pass to parent
          console.log(`📤 Passing to parent app:`, aiResponse.action);
          onVoiceCommand(normalizedCommand);
          
          setTimeout(() => {
            restartListening();
          }, 2000);
      }

    } catch (error) {
      console.error(`❌ Error processing command:`, error);
      speech.speak('Sorry, I encountered an error processing that command');
      setNotification('❌ Processing error');
      
      setTimeout(() => {
        setNotification('🎤 Listening...');
        restartListening();
      }, 3000);
    }
  }, [searchResults, currentView, onVoiceCommand, speech]);

  // Initialize recognition
  const initializeRecognition = useCallback(() => {
    if (!isSupported) return null;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;
    
    // Set longer timeout for better continuous listening
    if ('speechTimeout' in recognition) {
      recognition.speechTimeout = 10000;
    }

    recognition.onstart = () => {
      console.log('🎤 Voice recognition started');
      setIsListening(true);
      setNotification('Listening... Speak now');
      isActiveRef.current = true;
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        const confidence = event.results[i][0].confidence;

        if (event.results[i].isFinal) {
          finalTranscript += transcript;
          
          // Only process final results to avoid word-by-word processing
          if (finalTranscript.length > 0) {
            setCurrentCommand('');
            console.log(`🔄 Stopping recognition to process final command: "${finalTranscript}"`);

            // Stop recognition to prevent interruption during processing
            if (recognitionRef.current) {
              recognitionRef.current.stop();
            }

            // Process the complete command
            setTimeout(() => {
              processCommand(finalTranscript, confidence);
            }, 100);
          }
        } else {
          // Show interim results but don't process them
          interimTranscript = transcript.trim();
          setCurrentCommand(interimTranscript);
          setConfidence(confidence || 0);
          console.log(`📝 Interim: "${interimTranscript}"`);
        }
      }
    };

    recognition.onerror = (event: any) => {
      console.error('🚫 Speech recognition error:', event.error);
      setIsListening(false);
      isActiveRef.current = false;

      // Handle different error types appropriately
      if (event.error === 'no-speech') {
        setNotification('No speech detected - continuing to listen...');
        // Restart immediately for no-speech (this is normal)
        setTimeout(() => {
          if (enabled) startListening();
        }, 500);
      } else if (event.error === 'audio-capture') {
        setNotification('Microphone access issue - please check permissions');
        // Don't auto-restart for audio issues
      } else if (event.error === 'not-allowed') {
        setNotification('Microphone permission denied - please allow access');
        // Don't auto-restart for permission issues
      } else if (event.error === 'aborted') {
        setNotification('Recognition was stopped');
        // Don't auto-restart if manually aborted
      } else {
        setNotification(`Error: ${event.error} - restarting...`);
        // Restart for other errors after a delay
        setTimeout(() => {
          if (enabled) startListening();
        }, 1000);
      }
    };

    recognition.onend = () => {
      console.log('🔄 Voice recognition ended - maintaining continuous listening...');
      setIsListening(false);
      setCurrentCommand('');
      isActiveRef.current = false;

      // Restart immediately to maintain always-on functionality
      if (enabled && recognitionRef.current === recognition) {
        const restartDelay = 50;
        setTimeout(() => {
          if (enabled && !isActiveRef.current && recognitionRef.current === recognition) {
            console.log('🔄 Restarting for continuous listening...');
            try {
              // Create fresh recognition instance to avoid conflicts
              recognitionRef.current = initializeRecognition();
              if (recognitionRef.current) {
                recognitionRef.current.start();
              }
            } catch (error) {
              console.error('Restart error:', error);
              // Fallback restart after longer delay
              setTimeout(() => {
                if (enabled) startListening();
              }, 1000);
            }
          }
        }, restartDelay);
      }
    };

    return recognition;
  }, [isSupported, enabled, processCommand]);

  // Start listening
  const startListening = useCallback(() => {
    if (!isSupported) {
      setNotification('Speech recognition not supported');
      return;
    }

    if (isActiveRef.current || isListening) {
      console.log('🚫 Already listening, ignoring start request');
      return;
    }

    console.log('🎯 Starting voice recognition...');

    try {
      // Clean up any existing recognition
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }

      console.log('🎯 Starting new recognition session...');
      recognitionRef.current = initializeRecognition();
      if (recognitionRef.current) {
        recognitionRef.current.start();
        setNotification('Starting voice recognition...');
      }
    } catch (error) {
      console.error('Error starting recognition:', error);
      setNotification('Failed to start voice recognition. Try again.');
      isActiveRef.current = false;
      setIsListening(false);
    }
  }, [isSupported, isListening, initializeRecognition]);

  // Stop listening
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setCurrentCommand('');
    setNotification('Voice recognition stopped');
    isActiveRef.current = false;
  }, []);

  // Enhanced restart with better reliability
  const restartListening = useCallback(() => {
    console.log('🔄 Restarting voice recognition...');

    // Stop current recognition cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {
        console.log('Note: Recognition already stopped');
      }
      recognitionRef.current = null;
    }

    // Reset state
    setIsListening(false);
    setCurrentCommand('');
    isActiveRef.current = false;

    // Start fresh recognition after a brief pause
    setTimeout(() => {
      if (enabled) {
        console.log('🎤 Starting fresh voice recognition...');
        startListening();
      }
    }, 800);
  }, [enabled, startListening]);

  // Auto-start effect for production - start once and maintain continuous listening
  useEffect(() => {
    let mounted = true;

    if (enabled && isSupported && mounted) {
      // Start after a brief delay to ensure component is fully mounted
      const startTimer = setTimeout(() => {
        if (mounted) {
          console.log('🚀 Auto-starting voice recognition...');
          startListening();
        }
      }, 1000);

      return () => {
        mounted = false;
        clearTimeout(startTimer);
      };
    }

    return () => {
      mounted = false;
    };
  }, [enabled, isSupported]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  if (!isSupported) {
    return (
      <Alert severity="warning" sx={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1000 }}>
        Speech recognition not supported. Please use Chrome, Firefox, or Edge.
      </Alert>
    );
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 1000,
        maxWidth: 400
      }}
    >
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
        >
          <Paper
            elevation={8}
            sx={{
              p: 2,
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              borderRadius: 2,
              border: isListening ? '2px solid #4CAF50' : '2px solid #ccc'
            }}
          >
            {/* Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {isListening ? (
                  <Mic color="success" sx={{ animation: 'pulse 1.5s infinite' }} />
                ) : (
                  <MicOff color="disabled" />
                )}
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Voice Control
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', gap: 1 }}>
                <IconButton
                  size="small"
                  onClick={restartListening}
                  title="Restart voice recognition"
                >
                  <RestartAlt />
                </IconButton>
              </Box>
            </Box>

            {/* Status */}
            <Box sx={{ mb: 2 }}>
              <Chip
                label={notification}
                color={isListening ? 'success' : 'default'}
                size="small"
                sx={{ mb: 1 }}
              />
              
              {currentCommand && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Hearing:
                  </Typography>
                  <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                    "{currentCommand}"
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Confidence: {Math.round(confidence * 100)}%
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Context Info */}
            {debug && (
              <Box sx={{ mt: 2, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
                <Typography variant="caption" display="block">
                  View: {currentView}
                </Typography>
                <Typography variant="caption" display="block">
                  Results: {searchResults.length}
                </Typography>
                <Typography variant="caption" display="block">
                  AI-Powered: ✅
                </Typography>
              </Box>
            )}

            {/* Controls */}
            <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
              {!isListening ? (
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<Mic />}
                  onClick={startListening}
                  fullWidth
                >
                  Start Listening
                </Button>
              ) : (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<MicOff />}
                  onClick={stopListening}
                  fullWidth
                >
                  Stop Listening
                </Button>
              )}
            </Box>
          </Paper>
        </motion.div>
      </AnimatePresence>

      {/* CSS for pulse animation */}
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
    </Box>
  );
};

export default SimpleVoiceControl;
