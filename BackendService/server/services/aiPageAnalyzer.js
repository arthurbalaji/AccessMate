const axios = require('axios');

/**
 * AI-Powered Page Analyzer
 * Analyzes page structure and validates commands against actual page elements
 */
class AIPageAnalyzer {
  constructor() {
    this.deepseekApiKey = process.env.DEEPSEEK_API_KEY;
    this.deepseekApiUrl = 'https://api.deepseek.com/v1/chat/completions';
  }

  /**
   * Validate command against actual page elements
   * Returns the actual element to use or null if not found
   */
  async validateAndMapCommand(command, pageElements) {
    try {
      const buttonCount = pageElements.buttons?.length || 0;
      const fieldCount = pageElements.formFields?.length || 0;
      const linkCount = pageElements.links?.length || 0;
      
      console.log(`🔍 Validating: "${command}"`);
      console.log(`   Page has: ${buttonCount} buttons, ${fieldCount} fields, ${linkCount} links`);

      // Extract action and target from command
      const parsed = this.parseCommand(command);
      console.log(`📋 Parsed: action="${parsed.action}", target="${parsed.target}", value="${parsed.value}"`);

      // Find matching element based on action type
      let matchedElement = null;
      let elementType = '';

      if (parsed.action === 'click') {
        // Search in buttons and links
        const clickables = [
          ...(pageElements.buttons || []).map(b => ({...b, elementType: 'button', source: 'button'})),
          ...(pageElements.links || []).map(l => ({...l, elementType: 'link', source: 'link'}))
        ];
        
        console.log(`   Searching in ${clickables.length} clickable elements...`);
        matchedElement = this.findBestMatch(parsed.target, clickables);
        elementType = 'clickable';
        
      } else if (parsed.action === 'fill') {
        // Search in form fields
        const fields = pageElements.formFields || [];
        console.log(`   Searching in ${fields.length} form fields...`);
        matchedElement = this.findBestMatch(parsed.target, fields);
        elementType = 'field';
        
      } else if (parsed.action === 'search') {
        // For search, we need both field and button
        const fields = pageElements.formFields || [];
        console.log(`   Searching for search field in ${fields.length} fields...`);
        
        // Find any field that looks like a search field
        matchedElement = this.findBestMatch('search', fields);
        elementType = 'field';
      }

      if (matchedElement) {
        const identifier = matchedElement.descriptor || matchedElement.text || matchedElement.ariaLabel || matchedElement.placeholder;
        console.log(`✅ Match found!`);
        console.log(`   Type: ${matchedElement.source || elementType}`);
        console.log(`   Identifier: "${identifier}"`);
        console.log(`   Confidence: ${(matchedElement.confidence * 100).toFixed(0)}%`);
        
        return {
          valid: true,
          action: parsed.action,
          element: matchedElement,
          elementType,
          identifier,
          value: parsed.value,
          confidence: matchedElement.confidence || 0.8
        };
      } else {
        console.log(`❌ No match found for "${parsed.target}"`);
        
        // Show samples of what IS available
        const summary = this.getAvailableElementsSummary(pageElements);
        console.log(`   Available buttons:`, summary.buttons);
        console.log(`   Available fields:`, summary.fields);
        console.log(`   Available links:`, summary.links);
        
        return {
          valid: false,
          reason: `No ${elementType} found matching "${parsed.target}"`,
          availableElements: summary,
          parsedTarget: parsed.target,
          parsedAction: parsed.action
        };
      }

    } catch (error) {
      console.error('❌ Validation error:', error);
      return {
        valid: false,
        reason: error.message
      };
    }
  }

  /**
   * Parse command to extract action, target, and value
   */
  parseCommand(command) {
    const lower = command.toLowerCase().trim();
    const original = command.trim();
    
    // Detect action
    let action = 'unknown';
    let target = '';
    let value = '';

    // Pattern 1: "fill [field] with [value]" or "enter [value] in [field]"
    const fillMatch1 = lower.match(/(?:fill|type|write|input)\s+(.+?)\s+(?:with|as|to)\s+(.+)/);
    if (fillMatch1) {
      action = 'fill';
      target = fillMatch1[1].trim();
      value = fillMatch1[2].trim();
      return { action, target, value };
    }

    // Pattern 1b: "enter [value] in [field]" - REVERSE ORDER
    const fillMatch2 = lower.match(/(?:enter|type|write|input)\s+(.+?)\s+(?:in|into|to)\s+(.+)/);
    if (fillMatch2) {
      action = 'fill';
      value = fillMatch2[1].trim(); // Value comes first
      target = fillMatch2[2].trim(); // Field comes second
      
      // Clean up common instruction words from target
      target = target.replace(/\b(field|box|input|textbox|text box|area)\b/gi, '').trim();
      
      // Clean up common instruction words from value
      value = value.replace(/\b(the|a|an)\b/gi, '').trim();
      
      return { action, target, value };
    }

    // Pattern 2: "search for [value]"
    const searchMatch = lower.match(/(?:search|find|look)\s+(?:for\s+)?(.+)/);
    if (searchMatch) {
      action = 'search';
      target = 'search';
      value = searchMatch[1].trim();
      return { action, target, value };
    }

    // Pattern 3: "click [element]" or "select [element]" or "press [element]"
    const clickMatch = lower.match(/^(?:click|press|tap|select|choose)(?:\s+(?:the|on|to))?\s+(.+)$/);
    if (clickMatch) {
      action = 'click';
      target = clickMatch[1].trim();
      
      // Clean up common words
      target = target.replace(/\b(button|link|tab|icon|menu|option)\b/gi, '').trim();
      
      return { action, target, value };
    }

    // Pattern 4: "navigate to [element]" - treat as click for navigation within page
    // Only treat as URL navigation if it looks like a URL
    const navMatch = lower.match(/^(?:navigate|go|open)(?:\s+to)?\s+(.+)$/);
    if (navMatch) {
      const destination = navMatch[1].trim();
      
      // Check if it's a URL (has .com, .org, http, www, etc.)
      if (destination.match(/^(https?:\/\/|www\.|.*\.(com|org|net|edu|gov|io|co|app))/i)) {
        action = 'navigate';
        value = destination;
      } else {
        // It's a page element, treat as click
        action = 'click';
        target = destination;
        
        // Clean up common words
        target = target.replace(/\b(page|tab|section|view|button|link)\b/gi, '').trim();
      }
      return { action, target, value };
    }

    // Pattern 5: "scroll [direction]"
    const scrollMatch = lower.match(/^(scroll|swipe|move)\s+(up|down|top|bottom)$/);
    if (scrollMatch) {
      action = 'scroll';
      value = scrollMatch[2].trim();
      return { action, target, value };
    }

    // Pattern 6: Just the element name (assume click)
    // If command is short (1-3 words) and doesn't have action word, assume it's a click target
    const wordCount = lower.split(/\s+/).length;
    if (wordCount <= 3 && !lower.match(/\b(navigate|go|scroll|swipe|enter|fill|type)\b/)) {
      action = 'click';
      target = lower;
      return { action, target, value };
    }

    return { action, target, value };
  }

  /**
   * Find best matching element from list
   */
  findBestMatch(searchTerm, elements) {
    if (!searchTerm || !elements || elements.length === 0) {
      return null;
    }

    const search = searchTerm.toLowerCase().trim();
    
    // Helper to get all text from element
    const getAllText = (el) => {
      return [
        el.text,
        el.textContent,
        el.descriptor,
        el.labelText,
        el.ariaLabel,
        el['aria-label'],
        el.placeholder,
        el.title,
        el.name
      ].filter(Boolean).map(s => s.toLowerCase()).join(' ');
    };

    // Helper to normalize text (remove extra spaces, punctuation)
    const normalize = (text) => {
      return text.toLowerCase()
        .replace(/[^\w\s]/g, ' ')  // Remove punctuation
        .replace(/\s+/g, ' ')       // Normalize spaces
        .trim();
    };

    const searchNorm = normalize(search);
    const searchWords = searchNorm.split(/\s+/);

    // Score each element
    const scored = elements.map(el => {
      const allText = getAllText(el);
      const allTextNorm = normalize(allText);
      const elementWords = allTextNorm.split(/\s+/);
      
      let score = 0;
      let matchDetails = '';

      // STRATEGY 1: Exact match (normalized)
      if (allTextNorm === searchNorm) {
        score = 100;
        matchDetails = 'exact match';
      }
      // STRATEGY 2: Exact match in original text
      else if (allText.toLowerCase() === search) {
        score = 100;
        matchDetails = 'exact match (original)';
      }
      // STRATEGY 3: Element text starts with search
      else if (allTextNorm.startsWith(searchNorm)) {
        score = 95;
        matchDetails = 'starts with';
      }
      // STRATEGY 4: All search words present in element
      else if (searchWords.every(word => allTextNorm.includes(word))) {
        score = 90;
        matchDetails = 'all words present';
      }
      // STRATEGY 5: Single word exact match in element
      else if (elementWords.includes(searchNorm)) {
        score = 85;
        matchDetails = 'word match';
      }
      // STRATEGY 6: Any search word is a complete word in element
      else {
        const matchingWords = searchWords.filter(word => elementWords.includes(word));
        if (matchingWords.length > 0) {
          score = 70 + (matchingWords.length / searchWords.length) * 20;
          matchDetails = `${matchingWords.length}/${searchWords.length} words match`;
        }
      }
      // STRATEGY 7: Contains search term (substring)
      if (score === 0 && allTextNorm.includes(searchNorm)) {
        score = 65;
        matchDetails = 'substring match';
      }
      // STRATEGY 8: Search term contains element text (for short elements like "Monthly")
      if (score === 0 && searchNorm.includes(allTextNorm) && allTextNorm.length >= 3) {
        score = 60;
        matchDetails = 'search contains element';
      }
      // STRATEGY 9: Partial word match (first 3+ chars)
      if (score === 0) {
        for (const word of elementWords) {
          for (const searchWord of searchWords) {
            if (word.length >= 3 && searchWord.length >= 3) {
              // Check if they share significant prefix
              const commonPrefix = this.getCommonPrefix(word, searchWord);
              if (commonPrefix.length >= 3) {
                score = Math.max(score, 40 + (commonPrefix.length * 2));
                matchDetails = `prefix match (${commonPrefix})`;
              }
            }
          }
        }
      }
      // STRATEGY 10: Very fuzzy - any word starts with search
      if (score === 0) {
        for (const word of elementWords) {
          if (word.startsWith(searchNorm.substring(0, Math.min(3, searchNorm.length)))) {
            score = 35;
            matchDetails = 'fuzzy prefix';
            break;
          }
        }
      }

      return { 
        element: el, 
        score, 
        allText: allText.substring(0, 100),
        matchDetails 
      };
    });

    // Sort by score (descending)
    scored.sort((a, b) => b.score - a.score);

    // Debug: Show top 3 matches
    console.log(`   🎯 Top matches for "${searchTerm}":`);
    scored.slice(0, 3).forEach((item, i) => {
      if (item.score > 0) {
        console.log(`      ${i + 1}. "${item.allText}" (score: ${item.score}, ${item.matchDetails})`);
      }
    });

    // Return best match if score is good enough (lowered threshold to 35)
    if (scored[0]?.score >= 35) {
      return {
        ...scored[0].element,
        confidence: scored[0].score / 100,
        matchDetails: scored[0].matchDetails
      };
    }

    return null;
  }

  /**
   * Get common prefix of two strings
   */
  getCommonPrefix(str1, str2) {
    let i = 0;
    while (i < str1.length && i < str2.length && str1[i] === str2[i]) {
      i++;
    }
    return str1.substring(0, i);
  }

  /**
   * Get summary of available elements for error messages
   */
  getAvailableElementsSummary(pageElements) {
    const summary = {
      buttons: [],
      fields: [],
      links: []
    };

    if (pageElements.buttons) {
      summary.buttons = pageElements.buttons.slice(0, 5).map(b => 
        b.descriptor || b.text || b.ariaLabel
      ).filter(Boolean);
    }

    if (pageElements.formFields) {
      summary.fields = pageElements.formFields.slice(0, 5).map(f =>
        f.descriptor || f.labelText || f.placeholder || f.name
      ).filter(Boolean);
    }

    if (pageElements.links) {
      summary.links = pageElements.links.slice(0, 5).map(l =>
        l.text
      ).filter(Boolean);
    }

    return summary;
  }

  /**
   * Generate helpful error message with suggestions
   */
  generateErrorMessage(validation) {
    if (!validation.availableElements) {
      return validation.reason || 'Unable to process command';
    }

    const available = validation.availableElements;
    let message = validation.reason + '. ';

    if (available.buttons?.length > 0) {
      message += `Available buttons: ${available.buttons.join(', ')}. `;
    }

    if (available.fields?.length > 0) {
      message += `Available fields: ${available.fields.join(', ')}. `;
    }

    if (available.links?.length > 0) {
      message += `Available links: ${available.links.join(', ')}. `;
    }

    return message;
  }
}

module.exports = new AIPageAnalyzer();
