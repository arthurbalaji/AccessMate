import React, { useState, useEffect, useRef } from 'react';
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
  Menu,
  MenuItem,
  Fab
} from '@mui/material';
import {
  ArrowBack,
  Refresh,
  VolumeUp,
  ZoomIn,
  ZoomOut,
  Summarize,
  Edit,
  Navigation,
  MoreVert,
  Accessibility
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import deepSeekAI from '../services/deepSeekAI';
import catalystService from '../services/catalyst';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useAccessibility } from '../hooks/useAccessibility';

interface WebViewerProps {
  url: string;
  onBack: () => void;
  onVoiceCommand?: (command: string) => void;
}

const WebViewer: React.FC<WebViewerProps> = ({ url, onBack, onVoiceCommand }) => {
  const [currentUrl, setCurrentUrl] = useState(url);
  const [loading, setLoading] = useState(false);

  // Debug: Log when WebViewer receives a new URL
  useEffect(() => {
    console.log(`🌐 WebViewer: Received URL: ${url}`);
    setCurrentUrl(url);
  }, [url]);
  const [content, setContent] = useState<string>('');
  const [summary, setSummary] = useState<string>('');
  const [forms, setForms] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [error, setError] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState(100);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [isFillingForm, setIsFillingForm] = useState(false);
  const [currentFormField, setCurrentFormField] = useState<string>('');
  const [formFieldValues, setFormFieldValues] = useState<Record<string, string>>({});

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const speech = useTextToSpeech();
  const accessibility = useAccessibility();

  useEffect(() => {
    if (url) {
      loadWebsite(url);
    }
  }, [url]);

  // Voice Command Handler
  const handleVoiceCommand = async (command: string) => {
    console.log('WebViewer: Processing voice command:', command);
    const lowerCommand = command.toLowerCase().trim();

    try {
      // Get AI-powered analysis with WebViewer context
      const aiResponse = await deepSeekAI.processVoiceCommand(command, {
        currentView: 'webviewer',
        hasSearchResults: false,
        searchResultsCount: 0,
        currentUrl: currentUrl,
        hasContent: !!content,
        hasSummary: !!summary,
        formsCount: forms.length,
        linksCount: links.length,
        isFillingForm: isFillingForm,
        currentFormField: currentFormField
      });

      console.log('WebViewer AI Response:', aiResponse);
      if (aiResponse.feedback) {
        speech.speak(aiResponse.feedback);
      }

      // Execute action based on AI decision
      switch (aiResponse.action) {
        case 'summarize_page':
          await handleGenerateSummary();
          break;

        case 'read_summary':
          handleReadSummary();
          break;

        case 'read_page':
        case 'read_content':
          handleReadContent();
          break;

        case 'navigate_link':
          if (aiResponse.parameters?.linkIndex !== undefined) {
            const linkIndex = aiResponse.parameters.linkIndex - 1; // Convert to 0-based
            if (linkIndex >= 0 && linkIndex < links.length) {
              const targetLink = links[linkIndex];
              speech.speak(`Navigating to ${targetLink.text}`);
              loadWebsite(targetLink.href);
            } else {
              speech.announceError(`Link ${aiResponse.parameters.linkIndex} not found. Available links: 1 to ${links.length}`);
            }
          }
          break;

        case 'show_links':
          handleShowLinks();
          break;

        case 'fill_form':
          await handleStartFormFilling();
          break;

        case 'submit_form':
          await handleSubmitForm();
          break;

        case 'scroll':
          handleScroll(aiResponse.parameters?.direction || 'down');
          break;

        case 'zoom':
          if (aiResponse.parameters?.direction === 'in') {
            handleZoomIn();
          } else if (aiResponse.parameters?.direction === 'out') {
            handleZoomOut();
          } else if (aiResponse.parameters?.level) {
            setZoomLevel(aiResponse.parameters.level);
          }
          break;

        case 'go_back':
          onBack();
          break;

        case 'refresh':
          loadWebsite(currentUrl);
          break;

        case 'navigate_url':
          if (aiResponse.parameters?.url) {
            loadWebsite(aiResponse.parameters.url);
          }
          break;

        case 'extract_forms':
          handleExtractForms();
          break;

        case 'click_element':
          if (aiResponse.parameters?.elementText) {
            await handleClickElement(aiResponse.parameters.elementText);
          }
          break;

        default:
          console.log('Unhandled WebViewer action:', aiResponse.action);
      }
    } catch (error) {
      console.error('Voice command processing error:', error);
      speech.announceError('Failed to process voice command');
    }
  };

  // Expose voice command handler to parent
  useEffect(() => {
    if (onVoiceCommand && typeof onVoiceCommand === 'function') {
      // This creates a bridge for parent component to send commands
      (window as any).webViewerVoiceCommand = handleVoiceCommand;
    }
    return () => {
      delete (window as any).webViewerVoiceCommand;
    };
  }, [onVoiceCommand, currentUrl, content, summary, forms, links, isFillingForm, currentFormField]);

  const loadWebsite = async (targetUrl: string) => {
    setLoading(true);
    setError('');
    let response: any = null;
    
    try {
      console.log('WebViewer: Loading website:', targetUrl);
      
      // Fetch content through backend
      response = await catalystService.fetchWebsiteContent(targetUrl);
      
      console.log('WebViewer: Received response:', {
        success: response.success,
        hasData: !!response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        contentLength: response.data?.content?.length || 0
      });
      
      if (response.success) {
        setContent(response.data.content);
        setForms(response.data.forms || []);
        setLinks(response.data.links || []);
        
        // Generate summary - handle fallback mode
        if (response.data.fallbackMode) {
          setSummary(`Fallback mode: Quick access to ${targetUrl}. Click the link to visit the website directly. Voice commands and accessibility features are still available.`);
          speech.announceNavigation('Fallback Mode', `Content loaded in compatibility mode for ${targetUrl}. Click the link to visit directly.`);
        } else {
          // Check if content exists and is not empty
          const websiteContent = response.data.content;
          if (websiteContent && websiteContent.trim().length > 0) {
            try {
              const summaryText = await deepSeekAI.summarizeContent(websiteContent);
              setSummary(summaryText);
              speech.announceNavigation('Website Loaded', `Content loaded for ${targetUrl}`);
            } catch (aiError) {
              console.error('AI summarization failed:', aiError);
              setSummary(`Website loaded: ${response.data.pageInfo?.title || targetUrl}. Content is available but AI summary failed.`);
              speech.announceNavigation('Website Loaded', `Content loaded for ${targetUrl} without AI summary`);
            }
          } else {
            setSummary(`Website loaded: ${response.data.pageInfo?.title || targetUrl}. No readable content found.`);
            speech.announceNavigation('Website Loaded', `${targetUrl} loaded but no readable content found`);
          }
        }
      } else {
        throw new Error(response.error || 'Failed to load website');
      }
    } catch (err: any) {
      let errorMessage = err.message;
      
      // Handle CORS errors specifically
      if (err.message?.includes('CORS') || response?.error === 'CORS_ERROR') {
        errorMessage = 'Website content cannot be loaded due to security restrictions. You can visit the website directly by clicking the link above.';
        speech.announceError('Website content cannot be loaded due to security restrictions. You can visit the website directly.');
      } else {
        speech.announceError('Failed to load website');
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUrl.trim()) {
      loadWebsite(currentUrl);
    }
  };

  const handleReadSummary = () => {
    if (summary) {
      speech.speak(summary);
    } else {
      speech.speak('No summary available yet.');
    }
  };

  const handleReadContent = () => {
    if (content) {
      const textContent = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      speech.readLongContent(textContent);
    } else {
      speech.speak('No content available to read.');
    }
  };

  const handleGenerateSummary = async () => {
    if (!content) {
      speech.speak('No content available to summarize.');
      return;
    }

    try {
      speech.speak('Generating summary...');
      const textContent = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      const summaryText = await deepSeekAI.summarizeContent(textContent, 300);
      setSummary(summaryText);
      speech.speak(summaryText);
    } catch (error) {
      console.error('Summary generation failed:', error);
      speech.announceError('Failed to generate summary');
    }
  };

  const handleShowLinks = () => {
    if (links.length === 0) {
      speech.speak('No links found on this page.');
      return;
    }

    const linksList = links.slice(0, 10).map((link, index) => 
      `Link ${index + 1}: ${link.text}`
    ).join('. ');

    const message = `Found ${links.length} links. Here are the first 10: ${linksList}. Say "click link" followed by the number to navigate.`;
    speech.speak(message);
  };

  const handleStartFormFilling = async () => {
    if (forms.length === 0) {
      speech.speak('No forms found on this page.');
      return;
    }

    setIsFillingForm(true);
    speech.speak(`Found ${forms.length} form${forms.length > 1 ? 's' : ''} on this page. I'll guide you through filling the first form. Please wait...`);

    // Get the first form and start filling fields
    const form = forms[0];
    const fields = form.fields || [];

    if (fields.length === 0) {
      speech.speak('This form has no fillable fields.');
      setIsFillingForm(false);
      return;
    }

    // Start with first field
    await fillFormFieldByField(fields, 0);
  };

  const fillFormFieldByField = async (fields: any[], fieldIndex: number) => {
    if (fieldIndex >= fields.length) {
      speech.speak('All fields filled. Say "submit form" to submit, or "cancel" to discard.');
      setIsFillingForm(false);
      return;
    }

    const field = fields[fieldIndex];
    setCurrentFormField(field.name || field.id || `field ${fieldIndex + 1}`);

    // Ask for input
    speech.speak(`Please say the value for ${currentFormField}. For example, if it's an email field, say your email address.`);

    // Note: In a real implementation, you would listen for the next voice input
    // and capture it as the field value. For now, we'll set up the state
    // and wait for the parent component to send the value via voice command
  };

  const handleFormFieldInput = (fieldName: string, value: string) => {
    setFormFieldValues(prev => ({
      ...prev,
      [fieldName]: value
    }));
    speech.speak(`Set ${fieldName} to ${value}`);
  };

  const handleSubmitForm = async () => {
    if (forms.length === 0) {
      speech.speak('No forms available to submit.');
      return;
    }

    if (Object.keys(formFieldValues).length === 0) {
      speech.speak('No form fields have been filled. Please fill the form first.');
      return;
    }

    try {
      speech.speak('Submitting form...');
      
      const response = await catalystService.executeFormAction({
        url: currentUrl,
        formData: formFieldValues,
        actionType: 'submit'
      });

      if (response.success) {
        speech.speak('Form submitted successfully!');
        setFormFieldValues({});
        setIsFillingForm(false);
        setCurrentFormField('');
        
        // Reload the page to see the result
        setTimeout(() => loadWebsite(currentUrl), 1000);
      } else {
        speech.announceError('Failed to submit form');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      speech.announceError('Error submitting form');
    }
  };

  const handleScroll = (direction: string) => {
    const container = document.querySelector('[data-webviewer-content]');
    if (!container) {
      speech.speak('Cannot scroll at this time.');
      return;
    }

    const scrollAmount = window.innerHeight * 0.8;
    
    switch (direction.toLowerCase()) {
      case 'up':
        container.scrollBy({ top: -scrollAmount, behavior: 'smooth' });
        speech.speak('Scrolling up');
        break;
      case 'down':
        container.scrollBy({ top: scrollAmount, behavior: 'smooth' });
        speech.speak('Scrolling down');
        break;
      case 'top':
        container.scrollTo({ top: 0, behavior: 'smooth' });
        speech.speak('Scrolling to top');
        break;
      case 'bottom':
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
        speech.speak('Scrolling to bottom');
        break;
      default:
        speech.speak('Unknown scroll direction');
    }
  };

  const handleExtractForms = () => {
    if (forms.length === 0) {
      speech.speak('No forms found on this page.');
      return;
    }

    const formsInfo = forms.map((form, index) => {
      const fieldCount = form.fields?.length || 0;
      return `Form ${index + 1}: ${form.name || 'Unnamed'} with ${fieldCount} fields`;
    }).join('. ');

    speech.speak(`Found ${forms.length} forms. ${formsInfo}. Say "fill form" to start filling the first form.`);
  };

  const handleClickElement = async (elementText: string) => {
    if (!content) {
      speech.speak('No page content available.');
      return;
    }

    try {
      // Search for the element in links first
      const matchingLink = links.find(link => 
        link.text.toLowerCase().includes(elementText.toLowerCase())
      );

      if (matchingLink) {
        speech.speak(`Clicking ${matchingLink.text}`);
        loadWebsite(matchingLink.href);
        return;
      }

      // If no link found, try to find in content
      speech.speak(`Looking for ${elementText} on the page...`);
      
      // In a real implementation, you might use the Catalyst service
      // to execute JavaScript on the page to click the element
      const response = await catalystService.executeFormAction({
        url: currentUrl,
        formData: { elementText },
        actionType: 'click'
      });

      if (response.success) {
        speech.speak(`Clicked ${elementText}`);
        setTimeout(() => loadWebsite(currentUrl), 500);
      } else {
        speech.announceError(`Could not find element: ${elementText}`);
      }
    } catch (error) {
      console.error('Click element error:', error);
      speech.announceError('Failed to click element');
    }
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(zoomLevel + 25, 300);
    setZoomLevel(newZoom);
    if (iframeRef.current) {
      iframeRef.current.style.transform = `scale(${newZoom / 100})`;
    }
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(zoomLevel - 25, 50);
    setZoomLevel(newZoom);
    if (iframeRef.current) {
      iframeRef.current.style.transform = `scale(${newZoom / 100})`;
    }
  };

  const handleFormFill = async (formData: any) => {
    try {
      const response = await catalystService.executeFormAction({
        url: currentUrl,
        formData,
        actionType: 'fill'
      });
      
      if (response.success) {
        speech.speak('Form filled successfully');
      } else {
        speech.announceError('Failed to fill form');
      }
    } catch (error) {
      speech.announceError('Form filling error');
    }
  };

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Navigation Toolbar */}
      <Paper sx={{ borderRadius: 0 }}>
        <Toolbar>
          <IconButton onClick={onBack} edge="start">
            <ArrowBack />
          </IconButton>

          <Box
            component="form"
            onSubmit={handleUrlSubmit}
            sx={{ display: 'flex', flex: 1, mx: 2, gap: 1 }}
          >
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
              startIcon={loading ? <CircularProgress size={16} /> : <Navigation />}
            >
              Go
            </Button>
          </Box>

          <IconButton onClick={() => loadWebsite(currentUrl)} disabled={loading}>
            <Refresh />
          </IconButton>

          <IconButton onClick={handleMenuClick}>
            <MoreVert />
          </IconButton>
        </Toolbar>
      </Paper>

      {/* Error Display */}
      {error && (
        <Alert severity="error" sx={{ m: 2 }}>
          {error}
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', padding: 4 }}>
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Loading website content...</Typography>
        </Box>
      )}

      {/* Content Area */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Main Content */}
        <Box 
          sx={{ flex: 1, position: 'relative', overflow: 'auto' }}
          data-webviewer-content
        >
          {content ? (
            <Box
              sx={{
                padding: 2,
                fontSize: `${accessibility.settings.fontSize}px`,
                lineHeight: 1.6,
                '& img': {
                  maxWidth: '100%',
                  height: 'auto',
                },
                '& a': {
                  color: 'primary.main',
                  textDecoration: 'underline',
                  '&:focus': {
                    outline: '3px solid',
                    outlineColor: 'primary.main',
                  },
                },
                transform: `scale(${zoomLevel / 100})`,
                transformOrigin: 'top left',
                width: `${10000 / zoomLevel}%`,
              }}
              dangerouslySetInnerHTML={{ __html: content }}
            />
          ) : (
            !loading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                <Typography variant="h6" color="text.secondary">
                  Enter a URL to view website content
                </Typography>
              </Box>
            )
          )}
        </Box>

        {/* Sidebar with Summary and Controls */}
        {content && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 350, opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Paper 
              sx={{ 
                width: 350, 
                height: '100%', 
                overflow: 'auto',
                borderLeft: 1,
                borderColor: 'divider',
                borderRadius: 0
              }}
            >
              {/* Summary Section */}
              <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Summarize />
                  Page Summary
                </Typography>
                
                {summary ? (
                  <>
                    <Typography variant="body2" sx={{ mb: 2, lineHeight: 1.4 }}>
                      {summary}
                    </Typography>
                    <Button
                      variant="outlined"
                      startIcon={<VolumeUp />}
                      onClick={handleReadSummary}
                      fullWidth
                      size="small"
                    >
                      Read Summary
                    </Button>
                  </>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    Generating summary...
                  </Typography>
                )}
              </Box>

              {/* Forms Section */}
              {forms.length > 0 && (
                <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Edit />
                    Forms ({forms.length})
                  </Typography>
                  
                  {forms.map((form, index) => (
                    <Chip
                      key={index}
                      label={form.name || `Form ${index + 1}`}
                      variant="outlined"
                      size="small"
                      sx={{ mr: 1, mb: 1 }}
                    />
                  ))}
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Use voice commands to fill forms: "Fill email with john@example.com"
                  </Typography>
                </Box>
              )}

              {/* Links Section */}
              {links.length > 0 && (
                <Box sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Navigation />
                    Links ({links.slice(0, 10).length})
                  </Typography>
                  
                  {links.slice(0, 10).map((link, index) => (
                    <Button
                      key={index}
                      variant="text"
                      size="small"
                      fullWidth
                      sx={{ justifyContent: 'flex-start', mb: 0.5, textAlign: 'left' }}
                      onClick={() => loadWebsite(link.href)}
                    >
                      {index + 1}. {link.text}
                    </Button>
                  ))}
                  
                  {links.length > 10 && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      ...and {links.length - 10} more links
                    </Typography>
                  )}
                </Box>
              )}
            </Paper>
          </motion.div>
        )}
      </Box>

      {/* Floating Action Buttons */}
      <Box
        sx={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <Fab color="primary" size="small" onClick={handleReadContent} aria-label="Read page content">
          <VolumeUp />
        </Fab>
        
        <Fab size="small" onClick={handleZoomIn} aria-label="Zoom in">
          <ZoomIn />
        </Fab>
        
        <Fab size="small" onClick={handleZoomOut} aria-label="Zoom out">
          <ZoomOut />
        </Fab>
      </Box>

      {/* Zoom Level Indicator */}
      {zoomLevel !== 100 && (
        <Chip
          label={`Zoom: ${zoomLevel}%`}
          size="small"
          sx={{
            position: 'fixed',
            bottom: 20,
            left: 20,
          }}
        />
      )}

      {/* Menu */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => { handleReadSummary(); handleMenuClose(); }}>
          <VolumeUp sx={{ mr: 1 }} />
          Read Summary
        </MenuItem>
        
        <MenuItem onClick={() => { handleReadContent(); handleMenuClose(); }}>
          <VolumeUp sx={{ mr: 1 }} />
          Read Full Content
        </MenuItem>
        
        <MenuItem onClick={handleMenuClose}>
          <Accessibility sx={{ mr: 1 }} />
          Accessibility Options
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default WebViewer;