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

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface VoiceNavigationProps {
  onVoiceCommand: (command: string) => void;
  onTextToSpeech?: (text: string) => void;
  enabled?: boolean;
  currentView?: string;
  searchResults?: any[];
}

const VoiceNavigation: React.FC<VoiceNavigationProps> = ({
  onVoiceCommand,
  onTextToSpeech,
  enabled = true,
  currentView = 'home',
  searchResults = []
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [currentCommand, setCurrentCommand] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [notification, setNotification] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const recognitionRef = useRef<any>(null);
  const lastCommandRef = useRef('');
  const lastCommandTimeRef = useRef(0);
  const commandTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const speech = useTextToSpeech();

  // Check for speech recognition support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  // Initialize speech recognition
  const initializeRecognition = useCallback(() => {
    if (!isSupported) return null;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log('🎤 Voice recognition started');
      setIsListening(true);
      setNotification('Listening... Speak now');
    };

    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        const confidence = event.results[i][0].confidence;

        if (event.results[i].isFinal) {
          finalTranscript = transcript.trim();
          console.log(`🎯 Final command: "${finalTranscript}" (confidence: ${confidence})`);
          
          // Clear any pending timeouts
          if (commandTimeoutRef.current) {
            clearTimeout(commandTimeoutRef.current);
            commandTimeoutRef.current = null;
          }

          if (finalTranscript.length > 0) {
            processCommand(finalTranscript, confidence);
            // Don't stop recognition, let it continue listening
          }
        } else {
          interimTranscript = transcript.trim();
          setCurrentCommand(interimTranscript);
          setConfidence(confidence || 0);
          
          // Set timeout to process command if user stops speaking
          if (commandTimeoutRef.current) {
            clearTimeout(commandTimeoutRef.current);
          }
          
          commandTimeoutRef.current = setTimeout(() => {
            if (interimTranscript.length > 5 && confidence > 0.7) {
              console.log(`⏰ Processing interim command after timeout: "${interimTranscript}"`);
              processCommand(interimTranscript, confidence);
            }
          }, 2000); // Wait 2 seconds after user stops speaking
        }
      }
    };

    recognition.onerror = (event: any) => {
      console.error('🚫 Speech recognition error:', event.error);
      setNotification(`Error: ${event.error}`);
      setIsListening(false);
      
      // Only restart on specific recoverable errors, not on 'aborted'
      if (enabled && event.error === 'no-speech') {
        console.log('🔄 Auto-restarting after no-speech...');
        setTimeout(() => {
          if (enabled) {
            startListening();
          }
        }, 2000);
      }
    };

    recognition.onend = () => {
      console.log('🔄 Voice recognition ended');
      setIsListening(false);
      setCurrentCommand('');
      // Only restart if we're still enabled and not manually stopped
      if (enabled && recognitionRef.current === recognition) {
        setTimeout(() => {
          if (enabled && recognitionRef.current === recognition) {
            console.log('🔄 Auto-restarting voice recognition...');
            startListening();
          }
        }, 1000);
      }
    };

    return recognition;
  }, [isSupported, enabled]);

  // Process voice commands with enhanced navigation detection
  const processCommand = (command: string, confidence: number) => {
    const normalizedCommand = command.toLowerCase().trim();
    
    // Prevent duplicate commands
    const now = Date.now();
    if (lastCommandRef.current === normalizedCommand && now - lastCommandTimeRef.current < 3000) {
      console.log(`🔄 Skipping duplicate command: "${normalizedCommand}"`);
      return;
    }

    lastCommandRef.current = normalizedCommand;
    lastCommandTimeRef.current = now;

    console.log(`🚀 Processing command: "${normalizedCommand}" (confidence: ${confidence})`);
    setNotification(`Executing: ${normalizedCommand}`);

    // Enhanced navigation patterns with more flexible matching
    const patterns = {
      // Number selection - much more flexible
      numbers: /(?:select|open|click|choose|pick|go to|visit|number|result)?\s*(?:number|result|link|option)?\s*(\d+)|(?:first|1st|one)|(?:second|2nd|two)|(?:third|3rd|three)|(?:fourth|4th|four)|(?:fifth|5th|five)/i,
      
      // Navigation patterns
      next: /(?:next|more|scroll|show more|continue|forward|load more)/i,
      back: /(?:back|previous|return|home|go back|main|start page|exit)/i,
      
      // Reading patterns  
      read: /(?:read|list|tell me|what are|show|describe|summarize|announce)/i,
      
      // Help patterns
      help: /(?:help|what can|commands|options|instructions)/i
    };

    // Handle navigation commands for search results
    if (currentView === 'search' && searchResults.length > 0) {
      console.log(`🔍 Processing navigation for ${searchResults.length} search results`);
      
      // Enhanced number detection
      let selectedNumber = -1;
      
      // Direct number detection
      const directNumber = normalizedCommand.match(/\b(\d+)\b/);
      if (directNumber) {
        selectedNumber = parseInt(directNumber[1]) - 1;
        console.log(`🔢 Direct number found: ${selectedNumber + 1}`);
      }
      
      // Word number mapping
      const wordToNumber: { [key: string]: number } = {
        'first': 0, 'one': 0, '1st': 0,
        'second': 1, 'two': 1, '2nd': 1, 
        'third': 2, 'three': 2, '3rd': 2,
        'fourth': 3, 'four': 3, '4th': 3,
        'fifth': 4, 'five': 4, '5th': 4,
        'sixth': 5, 'six': 5, '6th': 5,
        'seventh': 6, 'seven': 6, '7th': 6,
        'eighth': 7, 'eight': 7, '8th': 7,
        'ninth': 8, 'nine': 8, '9th': 8,
        'tenth': 9, 'ten': 9, '10th': 9
      };
      
      // Check for word numbers
      for (const [word, num] of Object.entries(wordToNumber)) {
        if (normalizedCommand.includes(word)) {
          selectedNumber = num;
          console.log(`🔤 Word number found: ${word} = ${selectedNumber + 1}`);
          break;
        }
      }
      
      // Check if it's a selection command
      const isSelectionCommand = /(?:select|open|click|choose|pick|go|visit|show|load)/i.test(normalizedCommand) || 
                                 directNumber || 
                                 Object.keys(wordToNumber).some(word => normalizedCommand.includes(word));
      
      // Execute selection if valid
      if (selectedNumber >= 0 && selectedNumber < searchResults.length && isSelectionCommand) {
        setSelectedIndex(selectedNumber);
        const result = searchResults[selectedNumber];
        speech.speak(`Opening result ${selectedNumber + 1}: ${result.title}`);
        console.log(`✅ Opening result ${selectedNumber + 1}: ${result.link}`);
        
        // Direct navigation
        window.open(result.link, '_blank');
        onVoiceCommand(`navigate_to_result:${selectedNumber}`);
        return;
      }
      
      // Handle invalid numbers
      if (directNumber && selectedNumber >= searchResults.length) {
        speech.speak(`Invalid number. Please say a number between 1 and ${searchResults.length}`);
        return;
      }

      // Navigation patterns
      if (patterns.next.test(normalizedCommand)) {
        console.log(`➡️ Next results command`);
        speech.speak('Loading more results');
        onVoiceCommand('next_results');
        return;
      }

      if (patterns.back.test(normalizedCommand)) {
        console.log(`⬅️ Back to home command`);
        speech.speak('Going back to home');
        onVoiceCommand('back_to_home');
        return;
      }

      // Reading commands
      if (patterns.read.test(normalizedCommand)) {
        console.log(`📖 Reading results command`);
        
        // Check if reading a specific result
        const readSpecific = normalizedCommand.match(/read (?:result |number )?(\d+)|(?:tell me about|describe) (?:result |number )?(\d+)/i);
        if (readSpecific) {
          const index = parseInt(readSpecific[1] || readSpecific[2]) - 1;
          if (index >= 0 && index < searchResults.length) {
            const result = searchResults[index];
            speech.speak(`Result ${index + 1}: ${result.title}. ${result.snippet}. From ${result.displayLink}. Say "select ${index + 1}" or just "${index + 1}" to open this result.`);
            return;
          }
        }
        
        // Read all results summary
        const resultsText = searchResults.slice(0, 3).map((result, index) => 
          `Result ${index + 1}: ${result.title}. ${result.snippet.substring(0, 100)}`
        ).join('. ');
        speech.speak(`Found ${searchResults.length} results. Here are the top 3: ${resultsText}. Say a number from 1 to ${Math.min(searchResults.length, 10)} to open a result, or say "more" for additional results.`);
        return;
      }

      // Help for search results
      if (patterns.help.test(normalizedCommand)) {
        speech.speak(`You can say: "Select 1" to open the first result, "Read results" to hear them again, "Back" to go home, or just say a number like "3" to open that result.`);
        return;
      }
    }

    // General navigation (any view)
    if (patterns.back.test(normalizedCommand) && currentView !== 'home') {
      console.log(`🏠 General back to home`);
      speech.speak('Going to home page');
      onVoiceCommand('back_to_home');
      return;
    }

    if (patterns.help.test(normalizedCommand)) {
      const helpText = currentView === 'search' && searchResults.length > 0
        ? 'Say a number to open a result, "read results" to hear them, or "back" to go home.'
        : 'Say "search for" followed by what you want to find, "help" for assistance, or "settings" for options.';
      speech.speak(helpText);
      return;
    }

    // Pass unknown commands to AI processor
    console.log(`🤖 Sending to AI processor: "${normalizedCommand}"`);
    onVoiceCommand(normalizedCommand);
    
    // Brief audio feedback
    speech.speak(`Processing ${normalizedCommand}`);
  };

  // Start voice recognition
  const startListening = () => {
    if (!isSupported) {
      setNotification('Speech recognition not supported');
      return;
    }

    // Stop any existing recognition first
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignore errors when stopping
      }
    }

    try {
      recognitionRef.current = initializeRecognition();
      if (recognitionRef.current && !isListening) {
        recognitionRef.current.start();
      }
    } catch (error) {
      console.error('Error starting recognition:', error);
      setNotification('Failed to start voice recognition');
    }
  };

  // Stop voice recognition
  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (commandTimeoutRef.current) {
      clearTimeout(commandTimeoutRef.current);
      commandTimeoutRef.current = null;
    }
    setIsListening(false);
    setCurrentCommand('');
    setNotification('Voice recognition stopped');
  };

  // Auto-start when enabled
  useEffect(() => {
    if (enabled && isSupported) {
      startListening();
    } else {
      stopListening();
    }

    return () => {
      stopListening();
    };
  }, [enabled, isSupported]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, []);

  if (!isSupported) {
    return (
      <Alert severity="warning">
        Speech recognition is not supported in your browser. Please try Chrome, Firefox, or Edge.
      </Alert>
    );
  }

  return (
    <Box sx={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1000 }}>
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Paper
          elevation={8}
          sx={{
            p: 2,
            backgroundColor: isListening ? 'primary.main' : 'background.paper',
            color: isListening ? 'primary.contrastText' : 'text.primary',
            borderRadius: 2,
            minWidth: 300,
            maxWidth: 400
          }}
        >
          {/* Status Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {isListening ? <Mic /> : <MicOff />}
              Voice Control
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <IconButton
                size="small"
                onClick={isListening ? stopListening : startListening}
                color="inherit"
              >
                {isListening ? <MicOff /> : <Mic />}
              </IconButton>
              <IconButton
                size="small"
                onClick={() => {
                  stopListening();
                  setTimeout(startListening, 500);
                }}
                color="inherit"
              >
                <RestartAlt />
              </IconButton>
            </Box>
          </Box>

          {/* Current Command Display */}
          <AnimatePresence>
            {currentCommand && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <Box sx={{ mb: 1, p: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 1 }}>
                  <Typography variant="body2">
                    🎤 "{currentCommand}"
                  </Typography>
                  <Typography variant="caption">
                    Confidence: {Math.round(confidence * 100)}%
                  </Typography>
                </Box>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notification */}
          {notification && (
            <Typography variant="body2" sx={{ mb: 1 }}>
              {notification}
            </Typography>
          )}

          {/* Voice Commands Help */}
          {currentView === 'search' && searchResults.length > 0 && (
            <Box sx={{ mt: 1, fontSize: '0.75rem', opacity: 0.8 }}>
              <Typography variant="caption" display="block">
                Voice commands ({searchResults.length} results):
              </Typography>
              <Typography variant="caption" display="block">
                • "Select 1" or "Open 1" - Open first result
              </Typography>
              <Typography variant="caption" display="block">
                • "Read results" - Hear search results
              </Typography>
              <Typography variant="caption" display="block">
                • "Back" or "Home" - Return to home
              </Typography>
              <Typography variant="caption" display="block">
                • "Next" - More results
              </Typography>
            </Box>
          )}

          {/* General Commands Help */}
          {currentView !== 'search' && (
            <Box sx={{ mt: 1, fontSize: '0.75rem', opacity: 0.8 }}>
              <Typography variant="caption" display="block">
                Try: "Search for...", "Open website", "Help"
              </Typography>
            </Box>
          )}

          {/* Loading Indicator */}
          {isListening && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
              <CircularProgress size={20} color="inherit" />
            </Box>
          )}
        </Paper>
      </motion.div>
    </Box>
  );
};

export default VoiceNavigation;