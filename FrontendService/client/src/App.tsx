import React, { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box } from '@mui/material';
import SearchInterface from './components/SearchInterface';
import BrowserView from './components/BrowserView';
import AccessibilityControls from './components/AccessibilityControls';
import SimpleVoiceControl from './components/SimpleVoiceControl';
import { useVoiceRecognition } from './hooks/useVoiceRecognition';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { useAccessibility } from './hooks/useAccessibility';
import deepSeekAI from './services/deepSeekAI';
import './App.css';

function App() {
  const [currentView, setCurrentView] = useState<'home' | 'search' | 'website'>('home');
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [accessibilityMode, setAccessibilityMode] = useState<'visual' | 'audio' | 'both'>('both');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastAction, setLastAction] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // Wrapper to track when setSearchResults is called
  const setSearchResultsWithLogging = (results: any[]) => {
    console.log(`🔄 SETTING SEARCH RESULTS:`, {
      newCount: results.length,
      oldCount: searchResults.length,
      isEmpty: results.length === 0,
      stackTrace: new Error().stack?.split('\n')[2] // Show where this was called from
    });
    setSearchResults(results);
  };

  // Debug searchResults changes
  useEffect(() => {
    console.log(`🎯 APP: searchResults state changed:`, {
      count: searchResults.length,
      currentView: currentView,
      isEmpty: searchResults.length === 0,
      results: searchResults.length > 0 ? searchResults.map((r, i) => ({ index: i + 1, title: r.title?.substring(0, 30) || 'No title' })) : 'EMPTY ARRAY'
    });
  }, [searchResults, currentView]);

  // Debug currentView changes
  useEffect(() => {
    console.log(`🎯 APP: currentView changed to:`, currentView);
  }, [currentView]);

  const voice = useVoiceRecognition();
  const speech = useTextToSpeech();
  const accessibility = useAccessibility();

  // Create theme with accessibility settings
  const theme = createTheme({
    typography: {
      fontSize: accessibility.settings.fontSize,
    },
    palette: {
      mode: accessibility.settings.contrast === 'high' ? 'dark' : 'light',
      background: {
        default: accessibility.settings.contrast === 'high' ? '#000000' : '#fafafa',
      },
      text: {
        primary: accessibility.settings.contrast === 'high' ? '#ffffff' : '#333333',
      },
    },
  });

  // Handle enhanced voice commands
  const handleEnhancedVoiceCommand = async (command: string) => {
    console.log('🎯 === APP RECEIVED VOICE COMMAND ===');
    console.log('📥 Command:', command);
    console.log('📍 Current View:', currentView);
    console.log('📊 Search Results Count:', searchResults.length);
    console.log('=====================================');
    setIsProcessing(true);
    
    try {
      // Handle direct navigation commands first - Enhanced for WebViewer
      if (command.startsWith('open_result:')) {
        const parts = command.split(':');
        const index = parseInt(parts[1]);
        const url = parts.slice(2).join(':'); // Handle URLs with multiple colons
        
        console.log(`🌐 === PROCESSING OPEN_RESULT COMMAND ===`);
        console.log(`📊 Command parts:`, parts);
        console.log(`📍 Index: ${index + 1}`);
        console.log(`🔗 URL: "${url}"`);
        console.log(`🔗 URL length: ${url.length}`);
        console.log(`🔗 URL type: ${typeof url}`);
        console.log(`=======================================`);
        
        if (!url || url.length < 5) {
          console.log(`❌ Invalid URL: "${url}"`);
          setIsProcessing(false);
          return;
        }
        
        setCurrentUrl(url);
        setCurrentView('website');
        setLastAction(`Voice: Opened search result ${index + 1} in web viewer`);
        
        console.log(`✅ Navigation successful - URL set to: "${url}"`);
        console.log(`✅ View changed to: website`);
        
        // Announce that we're opening in the web viewer
        if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
          speech.announceNavigation('Web Viewer', `Opening search result ${index + 1} in integrated web viewer`);
        }
        
        setIsProcessing(false);
        return;
      }
      
      if (command.startsWith('select_result:')) {
        const index = parseInt(command.split(':')[1]);
        console.log(`🎯 App handling result selection: ${index}`);
        // This is now handled directly by SimpleVoiceControl
        setIsProcessing(false);
        return;
      }

      if (command.startsWith('navigate_to_result:')) {
        const index = parseInt(command.split(':')[1]);
        console.log(`🌐 App handling navigation to result: ${index}`);
        setIsProcessing(false);
        return;
      }
      
      if (command === 'back_to_home' || command === 'home' || command === 'back') {
        console.log('🏠 Navigating back to home');
        setCurrentView('home');
        setSearchQuery('');
        setSearchResultsWithLogging([]);
        setLastAction('Returned to home');
        speech.announceNavigation('Home', 'Returned to home page');
        setIsProcessing(false);
        return;
      }
      
      if (command === 'next_results' || command === 'more results') {
        console.log('➡️ Loading more results');
        setLastAction('Loading more results...');
        speech.speak('Loading more search results');
        setIsProcessing(false);
        return;
      }
      
      console.log('📡 Processing command with DeepSeek AI...');
      const result = await deepSeekAI.processVoiceCommand(command);
      console.log('✅ AI processing result:', result);
      
      switch (result.action) {
        case 'search':
          if (result.parameters.query && result.parameters.query.length > 2) {
            setSearchQuery(result.parameters.query);
            setCurrentView('search');
            setLastAction(`Searching for: ${result.parameters.query}`);
            if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
              speech.announceNavigation('Search Results', `Searching for ${result.parameters.query}`);
            }
          } else {
            setLastAction('Please specify what to search for');
            speech.announceError('Please specify what you want to search for');
          }
          break;
          
        case 'navigate':
          if (result.parameters.target) {
            setCurrentUrl(result.parameters.target);
            setCurrentView('website');
            setLastAction(`Navigated to: ${result.parameters.target}`);
            if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
              speech.announceNavigation('Website', `Navigating to ${result.parameters.target}`);
            }
          }
          break;
          
        case 'read':
          setLastAction('Reading current page...');
          if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
            speech.speak('Reading current page content...');
          }
          break;
          
        case 'summarize':
          setLastAction('Generating page summary...');
          if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
            speech.speak('Generating page summary...');
          }
          break;
          
        case 'settings':
          setLastAction('Opened accessibility settings');
          if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
            speech.speak('Opening accessibility settings');
          }
          break;
          
        default:
          setLastAction('Command not recognized');
          if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
            speech.announceError('Command not recognized. Please try again.');
          }
      }

      // Ask "What next?" after each action
      setTimeout(() => {
        if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
          speech.speak('What would you like to do next?');
        }
      }, 2000);

    } catch (error) {
      console.error('❌ Voice command processing error:', error);
      setLastAction(`Command processing failed: ${command}`);
      if (accessibilityMode === 'audio' || accessibilityMode === 'both') {
        speech.announceError(`Failed to process command: ${command}. Please try again.`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle voice commands (legacy support)
  useEffect(() => {
    if (voice.lastCommand) {
      handleEnhancedVoiceCommand(voice.lastCommand);
    }
  }, [voice.lastCommand]);

  // Welcome message on first load
  useEffect(() => {
    const hasSeenWelcome = localStorage.getItem('accessmate-welcome-shown');
    if (!hasSeenWelcome) {
      setTimeout(() => {
        speech.speak(
          'Welcome to AccessMate Voice! Your voice-controlled web accessibility platform. ' +
          'You can search the web, navigate websites, and interact with content using only voice commands. ' +
          'Say "Hey AccessMate" followed by your command, or use the microphone button to start.'
        );
        localStorage.setItem('accessmate-welcome-shown', 'true');
      }, 1000);
    }
  }, [speech]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setCurrentView('search');
  };

  const handleNavigateToSite = (url: string) => {
    setCurrentUrl(url);
    setCurrentView('website');
  };

  const handleBackToHome = () => {
    setCurrentView('home');
    speech.announceNavigation('Home', 'Back to AccessMate Voice homepage');
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box 
        className="App"
        sx={{
          minHeight: '100vh',
          backgroundColor: 'background.default',
          color: 'text.primary',
          fontSize: `${accessibility.settings.fontSize}px`,
        }}
      >
        {/* Accessibility Controls */}
        <AccessibilityControls 
          settings={accessibility.settings}
          onUpdateSetting={accessibility.updateSetting}
        />

        {/* Simple Voice Control */}
        <SimpleVoiceControl
          onVoiceCommand={handleEnhancedVoiceCommand}
          onTextToSpeech={speech.speak}
          enabled={true}
          currentView={currentView}
          searchResults={searchResults}
          debug={true}
        />

        {/* Main Content */}
        <Box sx={{ pt: 2, pb: 2 }}>
          {currentView === 'home' && (
            <Box 
              sx={{ 
                textAlign: 'center', 
                maxWidth: 800, 
                margin: '0 auto', 
                padding: 3 
              }}
            >
              <h1>AccessMate Voice</h1>
              <p>Full Voice-Controlled Web Accessibility Platform</p>
              <SearchInterface 
                onSearch={handleSearch}
                onResultsChange={setSearchResultsWithLogging}
              />
            </Box>
          )}

          {currentView === 'search' && (
            <SearchInterface 
              initialQuery={searchQuery}
              onSearch={handleSearch}
              onNavigateToSite={handleNavigateToSite}
              onBack={handleBackToHome}
              onResultsChange={setSearchResultsWithLogging}
            />
          )}

          {currentView === 'website' && (
            <BrowserView 
              url={currentUrl}
              onBack={handleBackToHome}
            />
          )}
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
