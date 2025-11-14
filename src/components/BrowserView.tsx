import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  IconButton,
  Toolbar,
  TextField,
  Alert,
  CircularProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  Fab,
  Card,
  CardContent
} from '@mui/material';
import {
  ArrowBack,
  Refresh,
  VolumeUp,
  OpenInBrowser,
  Close,
  Link as LinkIcon,
  Description,
  CheckCircle
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import browserControl from '../services/browserControl';
import deepSeekAI from '../services/deepSeekAI';
import { useTextToSpeech } from '../hooks/useTextToSpeech';

interface BrowserViewProps {
  url?: string;
  onBack: () => void;
}

const BrowserView: React.FC<BrowserViewProps> = ({ url: initialUrl = '', onBack }) => {
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [browserRunning, setBrowserRunning] = useState(false);
  const [error, setError] = useState<string>('');
  const [pageInfo, setPageInfo] = useState<any>(null);
  const [links, setLinks] = useState<any[]>([]);
  const [isFillingForm, setIsFillingForm] = useState(false);
  const [currentFormField, setCurrentFormField] = useState<string>('');

  const speech = useTextToSpeech();

  // Check browser status on mount
  useEffect(() => {
    checkBrowserStatus();
  }, []);

  // Launch browser when URL is provided
  useEffect(() => {
    if (initialUrl && !browserRunning) {
      handleLaunchBrowser(initialUrl);
    }
  }, [initialUrl]);

  // Expose voice command handler
  useEffect(() => {
    (window as any).browserVoiceCommand = handleVoiceCommand;
    return () => {
      delete (window as any).browserVoiceCommand;
    };
  }, [currentUrl, browserRunning, pageInfo, links, isFillingForm, currentFormField]);

  const checkBrowserStatus = async () => {
    const status = await browserControl.getStatus();
    if (status.success) {
      setBrowserRunning(status.running);
      if (status.currentUrl) {
        setCurrentUrl(status.currentUrl);
      }
    }
  };

  const handleLaunchBrowser = async (url: string) => {
    setLoading(true);
    setError('');
    
    try {
      speech.speak(`Launching Chrome browser with ${url}`);
      const result = await browserControl.launchBrowser(url);
      
      if (result.success) {
        setBrowserRunning(true);
        setCurrentUrl(url);
        speech.speak(`Browser launched successfully. You can now interact with ${result.title || url} using voice commands.`);
        
        // Get page info
        await loadPageInfo();
      } else {
        setError(result.error || 'Failed to launch browser');
        speech.announceError('Failed to launch browser');
      }
    } catch (err: any) {
      setError(err.message);
      speech.announceError('Error launching browser');
    } finally {
      setLoading(false);
    }
  };

  const handleNavigate = async (url: string) => {
    if (!browserRunning) {
      await handleLaunchBrowser(url);
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      speech.speak(`Navigating to ${url}`);
      const result = await browserControl.navigate(url);
      
      if (result.success) {
        setCurrentUrl(url);
        speech.speak(`Navigated to ${result.title || url}`);
        await loadPageInfo();
      } else {
        setError(result.error || 'Navigation failed');
        speech.announceError('Navigation failed');
      }
    } catch (err: any) {
      setError(err.message);
      speech.announceError('Error navigating');
    } finally {
      setLoading(false);
    }
  };

  const loadPageInfo = async () => {
    try {
      const [summaryResult, linksResult] = await Promise.all([
        browserControl.getPageSummary(),
        browserControl.getLinks()
      ]);

      if (summaryResult.success) {
        setPageInfo(summaryResult.data);
      }

      if (linksResult.success) {
        setLinks(linksResult.data);
      }

      // Get AI-powered command suggestions
      try {
        const suggestions = await browserControl.getCommandSuggestions();
        if (suggestions.success && suggestions.suggestedCommands) {
          console.log('💡 AI Suggestions:', suggestions.suggestedCommands);
          // Optionally speak suggestions
          // speech.speak(`You can say: ${suggestions.suggestedCommands.slice(0, 3).join(', ')}`);
        }
      } catch (error) {
        console.log('⚠️ Could not load AI suggestions:', error);
      }
    } catch (error) {
      console.error('Error loading page info:', error);
    }
  };

  const handleVoiceCommand = async (command: string) => {
    console.log('🎤 BrowserView: Processing voice command:', command);

    if (!browserRunning) {
      speech.speak('Browser is not running. Please provide a URL to launch the browser first.');
      return;
    }

    try {
      // Use AI-powered voice command endpoint
      const result = await browserControl.processVoiceCommand(command, true);
      
      console.log('✅ AI Voice command result:', result);

      if (result.success) {
        // Success - speak the message
        speech.speak(result.message || 'Action completed');
        
        // Refresh page info after actions that might change the page
        if (result.parsedCommand?.action === 'click' || 
            result.parsedCommand?.action === 'navigate' ||
            result.parsedCommand?.action === 'search') {
          setTimeout(() => loadPageInfo(), 1000);
        }
      } else if (result.needsConfirmation) {
        // Low confidence - ask for confirmation
        speech.speak(result.message);
        // TODO: Add confirmation flow
      } else {
        // Error
        speech.announceError(result.error || result.message || 'Action failed');
      }

      // Show confidence if available
      if (result.confidence && result.confidence < 0.8) {
        console.log(`⚠️ Low confidence: ${(result.confidence * 100).toFixed(0)}%`);
      }

    } catch (error) {
      console.error('❌ Voice command error:', error);
      speech.announceError('Failed to process voice command');
    }
  };

  const handleClick = async (identifier: string) => {
    const result = await browserControl.clickElement(identifier);
    if (result.success) {
      speech.speak(result.message);
      setTimeout(() => loadPageInfo(), 1000);
    } else {
      speech.announceError(result.error);
    }
  };

  const handleFillField = async (field: string, value: string) => {
    const result = await browserControl.fillField(field, value);
    if (result.success) {
      speech.speak(result.message);
    } else {
      speech.announceError(result.error);
    }
  };

  const handleSubmitForm = async () => {
    const result = await browserControl.submitForm();
    if (result.success) {
      speech.speak('Form submitted successfully');
      setTimeout(() => loadPageInfo(), 2000);
    } else {
      speech.announceError(result.error);
    }
  };

  const handleStartFormFilling = async () => {
    if (!pageInfo?.forms || pageInfo.forms.length === 0) {
      speech.speak('No forms found on this page');
      return;
    }

    setIsFillingForm(true);
    const form = pageInfo.forms[0];
    speech.speak(`Found ${pageInfo.forms.length} form${pageInfo.forms.length > 1 ? 's' : ''}. I'll help you fill the first form. It has ${form.fields.length} fields. You can say things like "Fill email with john@example.com" or "Fill name with John Doe".`);
  };

  const handleClickLink = async (index: number) => {
    if (index < 0 || index >= links.length) {
      speech.speak(`Link ${index + 1} not found. Available links: 1 to ${links.length}`);
      return;
    }

    const link = links[index];
    speech.speak(`Clicking ${link.text}`);
    await handleClick(link.text);
  };

  const handleShowLinks = () => {
    if (links.length === 0) {
      speech.speak('No links found on this page');
      return;
    }

    const linksList = links.slice(0, 10).map((link, index) => 
      `Link ${index + 1}: ${link.text}`
    ).join('. ');

    speech.speak(`Found ${links.length} links. Here are the first 10: ${linksList}. Say "click link" followed by the number to navigate.`);
  };

  const handleScroll = async (direction: string) => {
    const result = await browserControl.scroll(direction as any);
    if (result.success) {
      speech.speak(result.message);
    } else {
      speech.announceError(result.error);
    }
  };

  const handleReadPage = async () => {
    const result = await browserControl.getPageContent();
    if (result.success) {
      speech.readLongContent(result.data);
    } else {
      speech.announceError('Failed to read page content');
    }
  };

  const handleReadSummary = () => {
    if (!pageInfo) {
      speech.speak('No page information available');
      return;
    }

    const summary = `Page title: ${pageInfo.title}. ${pageInfo.headings.length} headings found. ${links.length} links available. ${pageInfo.forms?.length || 0} forms on this page.`;
    speech.speak(summary);
  };

  const handleRefresh = async () => {
    const result = await browserControl.refresh();
    if (result.success) {
      speech.speak('Page refreshed');
      await loadPageInfo();
    } else {
      speech.announceError('Failed to refresh page');
    }
  };

  const handleGoBack = async () => {
    const result = await browserControl.goBack();
    if (result.success) {
      speech.speak('Navigated back');
      await loadPageInfo();
    } else {
      speech.announceError('Failed to go back');
    }
  };

  const handleCloseBrowser = async () => {
    const result = await browserControl.closeBrowser();
    if (result.success) {
      setBrowserRunning(false);
      setPageInfo(null);
      setLinks([]);
      speech.speak('Browser closed');
    } else {
      speech.announceError('Failed to close browser');
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUrl.trim()) {
      handleNavigate(currentUrl);
    }
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      {/* Toolbar */}
      <Paper sx={{ borderRadius: 0 }} elevation={2}>
        <Toolbar>
          <IconButton onClick={onBack} edge="start">
            <ArrowBack />
          </IconButton>

          <Box component="form" onSubmit={handleUrlSubmit} sx={{ display: 'flex', flex: 1, mx: 2, gap: 1 }}>
            <TextField
              fullWidth
              value={currentUrl}
              onChange={(e) => setCurrentUrl(e.target.value)}
              placeholder="Enter website URL..."
              size="small"
              variant="outlined"
              disabled={loading}
            />
            
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={16} /> : <OpenInBrowser />}
            >
              {browserRunning ? 'Navigate' : 'Launch'}
            </Button>
          </Box>

          {browserRunning && (
            <>
              <IconButton onClick={handleRefresh} disabled={loading} title="Refresh">
                <Refresh />
              </IconButton>
              
              <IconButton onClick={handleCloseBrowser} color="error" title="Close Browser">
                <Close />
              </IconButton>
            </>
          )}
        </Toolbar>
      </Paper>

      {/* Status Bar */}
      {browserRunning && (
        <Alert severity="success" sx={{ borderRadius: 0 }}>
          <CheckCircle sx={{ mr: 1 }} />
          Cloud browser is running on Catalyst SmartBrowz. Use voice commands to interact with the page.
        </Alert>
      )}

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ m: 2 }}>
          {error}
        </Alert>
      )}

      {/* Main Content */}
      <Box sx={{ flex: 1, p: 3, overflow: 'auto' }}>
        <AnimatePresence mode="wait">
          {!browserRunning ? (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Box sx={{ textAlign: 'center', mt: 8 }}>
                <OpenInBrowser sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
                <Typography variant="h4" gutterBottom>
                  Voice-Controlled Cloud Browser
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 2, maxWidth: 600, mx: 'auto' }}>
                  Enter a URL above to launch a cloud-based Chrome browser. Once launched, you can control any website using voice commands:
                  click buttons, fill forms, navigate links, scroll, and more!
                </Typography>
                <Alert severity="info" sx={{ maxWidth: 600, mx: 'auto', mb: 4 }}>
                  <strong>Cloud Browser:</strong> The browser runs remotely (headless mode). 
                  You won't see a window, but you'll get real-time feedback through voice and this interface.
                </Alert>
                
                <Card sx={{ maxWidth: 700, mx: 'auto', mt: 4 }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Voice Commands You Can Use:
                    </Typography>
                    <List dense>
                      <ListItem>
                        <ListItemText 
                          primary="Click [button name]" 
                          secondary="Click any button or link on the page"
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText 
                          primary="Fill [field] with [value]" 
                          secondary="Fill form fields: 'Fill email with john@example.com'"
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText 
                          primary="Submit form" 
                          secondary="Submit the current form"
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText 
                          primary="Show links" 
                          secondary="List all available links on the page"
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText 
                          primary="Read page" 
                          secondary="Read the page content aloud"
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemText 
                          primary="Scroll down/up" 
                          secondary="Scroll through the page"
                        />
                      </ListItem>
                    </List>
                  </CardContent>
                </Card>
              </Box>
            </motion.div>
          ) : (
            <motion.div
              key="browser-active"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Box sx={{ display: 'flex', gap: 3 }}>
                {/* Page Info */}
                <Box sx={{ flex: 1 }}>
                  {pageInfo && (
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          <Description sx={{ mr: 1, verticalAlign: 'middle' }} />
                          Page Information
                        </Typography>
                        
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                          {pageInfo.title}
                        </Typography>

                        {pageInfo.headings && pageInfo.headings.length > 0 && (
                          <>
                            <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2, mb: 1 }}>
                              Main Headings:
                            </Typography>
                            {pageInfo.headings.map((heading: string, index: number) => (
                              <Chip key={index} label={heading} size="small" sx={{ mr: 1, mb: 1 }} />
                            ))}
                          </>
                        )}

                        {pageInfo.forms && pageInfo.forms.length > 0 && (
                          <Typography variant="body2" sx={{ mt: 2 }}>
                            📋 {pageInfo.forms.length} form{pageInfo.forms.length > 1 ? 's' : ''} detected
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </Box>

                {/* Links Sidebar */}
                {links.length > 0 && (
                  <Card sx={{ width: 350, maxHeight: 600, overflow: 'auto' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        <LinkIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                        Links ({links.length})
                      </Typography>
                      
                      <List dense>
                        {links.slice(0, 20).map((link, index) => (
                          <ListItem 
                            key={index}
                            sx={{ 
                              cursor: 'pointer',
                              '&:hover': { bgcolor: 'action.hover' }
                            }}
                            onClick={() => handleClickLink(index)}
                          >
                            <ListItemText 
                              primary={`${index + 1}. ${link.text}`}
                              secondary={link.href.substring(0, 50) + '...'}
                              primaryTypographyProps={{ noWrap: true }}
                            />
                          </ListItem>
                        ))}
                      </List>

                      {links.length > 20 && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          ...and {links.length - 20} more links
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                )}
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>

      {/* Floating Voice Hint */}
      {browserRunning && (
        <Fab
          variant="extended"
          color="primary"
          sx={{
            position: 'fixed',
            bottom: 20,
            right: 20,
          }}
        >
          <VolumeUp sx={{ mr: 1 }} />
          Use Voice Commands
        </Fab>
      )}
    </Box>
  );
};

export default BrowserView;
