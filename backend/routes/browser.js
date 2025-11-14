const express = require('express');
const router = express.Router();
const browserAutomation = require('../services/browserAutomation');
const aiCommandProcessor = require('../services/aiCommandProcessor');
const aiElementFinder = require('../services/aiElementFinder');
const aiPageAnalyzer = require('../services/aiPageAnalyzer');
const enhancedAIProcessor = require('../services/enhancedAIProcessor');

/**
 * Launch browser with URL
 * POST /api/browser/launch
 */
router.post('/launch', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }

    const result = await browserAutomation.launchBrowser(url);
    res.json(result);
  } catch (error) {
    console.error('Launch browser error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Navigate to URL
 * POST /api/browser/navigate
 */
router.post('/navigate', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }

    const result = await browserAutomation.navigateToUrl(url);
    res.json(result);
  } catch (error) {
    console.error('Navigate error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Click an element
 * POST /api/browser/click
 */
router.post('/click', async (req, res) => {
  try {
    const { identifier } = req.body;
    
    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: 'Element identifier is required'
      });
    }

    const result = await browserAutomation.clickElement(identifier);
    res.json(result);
  } catch (error) {
    console.error('Click error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Fill a form field
 * POST /api/browser/fill
 */
router.post('/fill', async (req, res) => {
  try {
    const { field, value } = req.body;
    
    if (!field || value === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Field and value are required'
      });
    }

    const result = await browserAutomation.fillField(field, value);
    res.json(result);
  } catch (error) {
    console.error('Fill field error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Submit form
 * POST /api/browser/submit
 */
router.post('/submit', async (req, res) => {
  try {
    const { formId } = req.body;
    const result = await browserAutomation.submitForm(formId);
    res.json(result);
  } catch (error) {
    console.error('Submit form error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Scroll page
 * POST /api/browser/scroll
 */
router.post('/scroll', async (req, res) => {
  try {
    const { direction } = req.body;
    
    if (!direction) {
      return res.status(400).json({
        success: false,
        error: 'Direction is required (up, down, top, bottom)'
      });
    }

    const result = await browserAutomation.scroll(direction);
    res.json(result);
  } catch (error) {
    console.error('Scroll error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get page summary
 * GET /api/browser/summary
 */
router.get('/summary', async (req, res) => {
  try {
    const result = await browserAutomation.getPageSummary();
    res.json(result);
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get all links
 * GET /api/browser/links
 */
router.get('/links', async (req, res) => {
  try {
    const result = await browserAutomation.getLinks();
    res.json(result);
  } catch (error) {
    console.error('Get links error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * NEW: Get all interactive elements (buttons, forms, links)
 * GET /api/browser/interactive
 */
router.get('/interactive', async (req, res) => {
  try {
    const result = await browserAutomation.getInteractiveElements();
    res.json(result);
  } catch (error) {
    console.error('Get interactive elements error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get page content
 * GET /api/browser/content
 */
router.get('/content', async (req, res) => {
  try {
    const result = await browserAutomation.getPageContent();
    res.json(result);
  } catch (error) {
    console.error('Get content error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Go back
 * POST /api/browser/back
 */
router.post('/back', async (req, res) => {
  try {
    const result = await browserAutomation.goBack();
    res.json(result);
  } catch (error) {
    console.error('Go back error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Refresh page
 * POST /api/browser/refresh
 */
router.post('/refresh', async (req, res) => {
  try {
    const result = await browserAutomation.refresh();
    res.json(result);
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Close browser
 * POST /api/browser/close
 */
router.post('/close', async (req, res) => {
  try {
    const result = await browserAutomation.closeBrowser();
    res.json(result);
  } catch (error) {
    console.error('Close browser error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Check browser status
 * GET /api/browser/status
 */
router.get('/status', (req, res) => {
  try {
    const isRunning = browserAutomation.isRunning();
    res.json({
      success: true,
      running: isRunning,
      currentUrl: browserAutomation.currentUrl || null
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DEBUG: Get detailed page elements for debugging
 * GET /api/browser/debug-elements
 */
router.get('/debug-elements', async (req, res) => {
  try {
    if (!browserAutomation.isRunning()) {
      return res.json({
        success: false,
        message: 'Browser not running'
      });
    }

    const [summary, interactive] = await Promise.all([
      browserAutomation.getPageSummary(),
      browserAutomation.getInteractiveElements()
    ]);

    res.json({
      success: true,
      summary: {
        title: summary.title,
        url: summary.url,
        headings: summary.headings,
        buttonCount: summary.buttons?.length || 0,
        formFieldCount: summary.formFields?.length || 0,
        linkCount: summary.links?.length || 0
      },
      interactive: {
        totalButtons: interactive.data?.totalButtons || 0,
        totalFormFields: interactive.data?.totalFormFields || 0,
        totalLinks: interactive.data?.totalLinks || 0,
        sampleButtons: interactive.data?.buttons?.slice(0, 5) || [],
        sampleFormFields: interactive.data?.formFields?.slice(0, 5) || [],
        sampleLinks: interactive.data?.links?.slice(0, 5) || []
      }
    });

  } catch (error) {
    console.error('❌ Debug elements error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * AI-POWERED: Process voice command (STRICT MODE - Only uses actual page elements)
 * POST /api/browser/voice-command
 */
router.post('/voice-command', async (req, res) => {
  try {
    const { command, useAI = true } = req.body;
    
    if (!command) {
      return res.status(400).json({
        success: false,
        error: 'Voice command is required'
      });
    }

    console.log(`\n${'='.repeat(80)}`);
    console.log(`🎤 VOICE COMMAND: "${command}"`);
    console.log(`${'='.repeat(80)}`);

    if (!browserAutomation.isRunning()) {
      return res.json({
        success: false,
        error: 'Browser not running. Please launch browser first.'
      });
    }

    // STEP 1: Get ALL actual page elements first
    console.log(`📊 STEP 1: Fetching actual page elements...`);
    const interactiveResult = await browserAutomation.getInteractiveElements();
    
    if (!interactiveResult.success) {
      return res.json({
        success: false,
        error: 'Could not analyze page elements'
      });
    }

    const pageElements = interactiveResult.data;
    console.log(`✅ Found: ${pageElements.totalButtons} buttons, ${pageElements.totalFormFields} fields, ${pageElements.totalLinks} links`);

    // STEP 2: Use ENHANCED AI to process command with intelligence
    console.log(`\n🧠 STEP 2: Processing with Enhanced AI...`);
    const validation = await enhancedAIProcessor.processCommand(command, pageElements);

    if (!validation.valid) {
      console.log(`❌ Validation failed: ${validation.reason}`);
      
      // Show what elements ARE available
      if (validation.availableElements) {
        console.log(`   Available buttons:`, validation.availableElements.buttons?.slice(0, 10) || []);
        console.log(`   Available fields:`, validation.availableElements.fields?.slice(0, 10) || []);
        console.log(`   Available links:`, validation.availableElements.links?.slice(0, 10) || []);
      }
      
      const errorMessage = aiPageAnalyzer.generateErrorMessage(validation);
      
      return res.json({
        success: false,
        message: errorMessage,
        availableElements: validation.availableElements
      });
    }

    console.log(`✅ Validation passed!`);
    console.log(`   Action: ${validation.action}`);
    console.log(`   Element: "${validation.identifier}"`);
    console.log(`   Confidence: ${(validation.confidence * 100).toFixed(0)}%`);
    console.log(`   Match: ${validation.element.matchDetails || 'N/A'}`);

    // STEP 3: Execute the validated command
    console.log(`\n⚡ STEP 3: Executing validated action...`);
    let result;

    switch (validation.action) {
      case 'click':
        console.log(`🖱️  Clicking: "${validation.identifier}"`);
        result = await browserAutomation.clickElement(validation.identifier);
        break;
      
      case 'fill':
        console.log(`📝 Filling "${validation.identifier}" with "${validation.value}"`);
        result = await browserAutomation.fillField(validation.identifier, validation.value);
        break;
      
      case 'search':
        console.log(`🔍 Searching for: "${validation.value}"`);
        // Find search field
        const searchField = pageElements.formFields?.find(f =>
          (f.type === 'search') ||
          (f.placeholder && f.placeholder.toLowerCase().includes('search')) ||
          (f.name && f.name.toLowerCase().includes('search')) ||
          (f.descriptor && f.descriptor.toLowerCase().includes('search'))
        );

        if (!searchField) {
          result = {
            success: false,
            message: 'No search field found on page'
          };
          break;
        }

        const searchIdentifier = searchField.descriptor || searchField.placeholder || searchField.name;
        console.log(`   Using search field: "${searchIdentifier}"`);
        
        // Fill search field
        result = await browserAutomation.fillField(searchIdentifier, validation.value);
        
        // Try to click search button
        if (result.success) {
          await new Promise(resolve => setTimeout(resolve, 300));
          
          const searchButton = pageElements.buttons?.find(b =>
            (b.text && b.text.toLowerCase().includes('search')) ||
            (b.ariaLabel && b.ariaLabel.toLowerCase().includes('search'))
          );

          if (searchButton) {
            const buttonIdentifier = searchButton.descriptor || searchButton.text;
            console.log(`   Clicking search button: "${buttonIdentifier}"`);
            await browserAutomation.clickElement(buttonIdentifier);
          }
        }
        break;
      
      case 'scroll':
        const direction = validation.value || 'down';
        console.log(`📜 Scrolling: ${direction}`);
        result = await browserAutomation.scroll(direction);
        break;
      
      case 'navigate':
        console.log(`🌐 Navigating to: ${validation.value}`);
        result = await browserAutomation.navigateToUrl(validation.value);
        break;
      
      default:
        result = {
          success: false,
          message: `Unknown action: ${validation.action}`
        };
    }

    console.log(`\n${result.success ? '✅ SUCCESS' : '❌ FAILED'}: ${result.message || result.error}`);
    console.log(`${'='.repeat(80)}\n`);

    res.json({
      success: result.success,
      message: result.message || result.error,
      action: validation.action,
      element: validation.identifier,
      confidence: validation.confidence
    });

  } catch (error) {
    console.error('❌ Voice command error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * AI-POWERED: Get command suggestions for current page
 * GET /api/browser/suggestions
 */
router.get('/suggestions', async (req, res) => {
  try {
    if (!browserAutomation.isRunning()) {
      return res.json({
        success: false,
        message: 'Browser not running'
      });
    }

    // Get page context
    const summary = await browserAutomation.getPageSummary();
    const pageContext = {
      title: summary.title,
      url: summary.url,
      headings: summary.headings,
      links: summary.links?.slice(0, 10),
      forms: summary.formFields?.slice(0, 5),
      buttons: summary.buttons?.slice(0, 10)
    };

    // Get AI suggestions
    const suggestions = await aiCommandProcessor.suggestCommands(pageContext);
    
    res.json({
      success: true,
      ...suggestions
    });

  } catch (error) {
    console.error('❌ Get suggestions error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Helper: Handle AI-powered click
 */
async function handleAIClick(parsed) {
  try {
    // Try direct click first
    try {
      return await browserAutomation.clickElement(parsed.target);
    } catch (directError) {
      console.log('⚠️ Direct click failed, trying AI element finder');
    }

    // Get all interactive elements
    const interactiveResult = await browserAutomation.getInteractiveElements();
    if (!interactiveResult.success) {
      return {
        success: false,
        message: 'Could not get interactive elements from page'
      };
    }

    const interactive = interactiveResult.data;
    const buttons = interactive.buttons || [];
    const links = interactive.links || [];
    const allClickable = [...buttons, ...links];

    console.log(`🔍 Found ${allClickable.length} clickable elements (${buttons.length} buttons, ${links.length} links)`);

    if (allClickable.length === 0) {
      return {
        success: false,
        message: 'No clickable elements found on page'
      };
    }

    // Use AI to find best match
    const match = await aiElementFinder.findBestMatch(
      parsed.target,
      allClickable,
      'clickable element'
    );

    if (!match.found) {
      return {
        success: false,
        message: match.message || `Could not find element matching "${parsed.target}"`
      };
    }

    if (match.confidence < 0.7) {
      return {
        success: false,
        needsConfirmation: true,
        message: `Found possible match: "${match.element.text || match.element.ariaLabel}". Confidence: ${Math.round(match.confidence * 100)}%. Say "yes" to confirm.`,
        confidence: match.confidence,
        elementPreview: match.element.text || match.element.ariaLabel
      };
    }

    // Click the AI-found element
    // Use the descriptor field which has the best identifier
    const elementId = match.element.descriptor || 
                      match.element.text || 
                      match.element.ariaLabel || 
                      match.element.title ||
                      match.element.id;
    
    console.log(`🎯 Clicking element with identifier: "${elementId}"`);
    const clickResult = await browserAutomation.clickElement(elementId);
    
    if (clickResult.success) {
      return {
        success: true,
        message: `Clicked: ${elementId}`,
        confidence: match.confidence
      };
    } else {
      return {
        success: false,
        message: `Found element but click failed: ${clickResult.error}`
      };
    }

  } catch (error) {
    console.error('❌ AI click error:', error);
    return {
      success: false,
      message: `Click error: ${error.message}`
    };
  }
}

/**
 * Helper: Handle AI-powered fill
 */
async function handleAIFill(parsed) {
  try {
    // Try direct fill first
    try {
      return await browserAutomation.fillField(parsed.target, parsed.value);
    } catch (directError) {
      console.log('⚠️ Direct fill failed, trying AI element finder');
    }

    // Get form fields
    const summary = await browserAutomation.getPageSummary();
    const fields = summary.formFields || [];

    if (fields.length === 0) {
      return {
        success: false,
        message: 'No form fields found on page'
      };
    }

    // Use AI to find best match
    const match = await aiElementFinder.findBestMatch(
      parsed.target,
      fields,
      'form field'
    );

    if (!match.found) {
      return {
        success: false,
        message: match.message || `Could not find field matching "${parsed.target}"`
      };
    }

    // Fill the AI-found field
    // Use the descriptor field or fallback to specific attributes
    const fieldId = match.element.descriptor ||
                    match.element.labelText ||
                    match.element.placeholder || 
                    match.element.name || 
                    match.element.id ||
                    match.element.ariaLabel;
    
    console.log(`🎯 Filling field with identifier: "${fieldId}" with value: "${parsed.value}"`);
    const fillResult = await browserAutomation.fillField(fieldId, parsed.value);
    
    if (fillResult.success) {
      return {
        success: true,
        message: `Filled field "${fieldId}" with "${parsed.value}"`,
        confidence: match.confidence
      };
    } else {
      return {
        success: false,
        message: `Found field but fill failed: ${fillResult.error}`
      };
    }

  } catch (error) {
    console.error('❌ AI fill error:', error);
    return {
      success: false,
      message: `Fill error: ${error.message}`
    };
  }
}

/**
 * Helper: Handle AI-powered search
 */
async function handleAISearch(parsed) {
  try {
    const searchTerm = parsed.value || parsed.target;
    
    // Get form fields
    const summary = await browserAutomation.getPageSummary();
    const fields = summary.formFields || [];

    // Find search field
    const searchField = fields.find(f => 
      f.type === 'search' ||
      (f.name && f.name.toLowerCase().includes('search')) ||
      (f.id && f.id.toLowerCase().includes('search')) ||
      (f.placeholder && f.placeholder.toLowerCase().includes('search')) ||
      (f.placeholder && f.placeholder.toLowerCase().includes('city'))
    );

    if (!searchField) {
      return {
        success: false,
        message: 'No search field found on page'
      };
    }

    // Fill search field
    const fieldId = searchField.name || searchField.id || searchField.placeholder;
    const fillResult = await browserAutomation.fillField(fieldId, searchTerm);
    
    if (!fillResult.success) {
      return fillResult;
    }

    // Try to find and click search button
    await new Promise(resolve => setTimeout(resolve, 500)); // Small delay
    
    try {
      const searchButton = summary.buttons?.find(b => 
        (b.text && b.text.toLowerCase().includes('search')) ||
        (b.ariaLabel && b.ariaLabel.toLowerCase().includes('search'))
      );

      if (searchButton) {
        const buttonId = searchButton.text || searchButton.ariaLabel;
        await browserAutomation.clickElement(buttonId);
      }
    } catch (clickError) {
      console.log('⚠️ Could not click search button:', clickError.message);
      // Search field filled, just no button clicked
    }

    return {
      success: true,
      message: `Searched for "${searchTerm}"`
    };

  } catch (error) {
    return {
      success: false,
      message: `Search error: ${error.message}`
    };
  }
}

module.exports = router;
