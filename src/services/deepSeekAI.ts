import axios from 'axios';

class DeepSeekAIService {
  private backendURL: string;

  constructor() {
    this.backendURL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000/api';
  }

  /**
   * Summarize web page content for accessibility
   */
  async summarizeContent(content: string, maxLength: number = 200): Promise<string> {
    try {
      // Validate content before sending to backend
      if (!content || typeof content !== 'string' || content.trim().length === 0) {
        console.warn('Invalid content provided for summarization:', content);
        return 'No content available to summarize.';
      }

      // Truncate very long content to prevent API limits
      const truncatedContent = content.length > 8000 ? content.substring(0, 8000) + '...' : content;

      const response = await axios.post(
        `${this.backendURL}/ai-processor`,
        {
          action: 'summarize',
          content: truncatedContent,
          options: { maxLength }
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        return response.data.data.result || 'Unable to summarize content.';
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      console.error('Error summarizing content:', error);
      return 'Content summary not available. Please view the full content below.';
    }
  }

  /**
   * Simplify text for better accessibility
   */
  async simplifyText(content: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.backendURL}/ai-processor`,
        {
          action: 'simplify',
          content: content
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        return response.data.data.result || 'Unable to simplify text.';
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      console.error('Error simplifying text:', error);
      return 'Text simplification not available.';
    }
  }

  /**
   * Extract keywords from content
   */
  async extractKeywords(content: string): Promise<string[]> {
    try {
      const response = await axios.post(
        `${this.backendURL}/ai-processor`,
        {
          action: 'extract_keywords',
          content: content
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        const keywords = response.data.data.result || '';
        return keywords.split(',').map((keyword: string) => keyword.trim()).filter((keyword: string) => keyword);
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      console.error('Error extracting keywords:', error);
      return [];
    }
  }

  /**
   * Describe page structure for screen reader users
   */
  async describeStructure(content: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.backendURL}/ai-processor`,
        {
          action: 'describe_structure',
          content: content
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        return response.data.data.result || 'Unable to describe structure.';
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      console.error('Error describing structure:', error);
      return 'Structure description not available.';
    }
  }

  /**
   * Answer questions about content
   */
  async answerQuestion(content: string, question: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.backendURL}/ai-processor`,
        {
          action: 'answer_question',
          content: content,
          context: question
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        return response.data.data.result || 'Unable to answer question.';
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      console.error('Error answering question:', error);
      return 'Unable to answer the question at this time.';
    }
  }

  /**
   * Check content for accessibility issues
   */
  async checkAccessibility(content: string): Promise<string> {
    try {
      const response = await axios.post(
        `${this.backendURL}/ai-processor`,
        {
          action: 'accessibility_check',
          content: content
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        return response.data.data.result || 'Unable to check accessibility.';
      } else {
        throw new Error(response.data.error || 'AI processing failed');
      }
    } catch (error) {
      console.error('Error checking accessibility:', error);
      return 'Accessibility check not available.';
    }
  }

  /**
   * Check if the AI service is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.backendURL}/ai-processor/health`, {
        timeout: 5000
      });
      return response.data.success && response.data.apiKeyConfigured;
    } catch (error) {
      console.error('AI service not available:', error);
      return false;
    }
  }

  /**
   * Process voice commands and determine actions - Enhanced Universal Handler
   */
  async processVoiceCommand(
    command: string,
    context?: {
      currentView?: string;
      hasSearchResults?: boolean;
      searchResultsCount?: number;
      currentUrl?: string;
      hasContent?: boolean;
      hasSummary?: boolean;
      formsCount?: number;
      linksCount?: number;
      isFillingForm?: boolean;
      currentFormField?: string;
    }
  ): Promise<{
    action: string;
    parameters?: any;
    confidence: number;
    feedback?: string;
  }> {
    try {
      console.log('🤖 AI Processing Voice Command:', { command, context });
      const normalizedCommand = command.toLowerCase().trim();
      
      // ========== PRIORITY 0: WEBVIEWER-SPECIFIC COMMANDS (when in webviewer) ==========
      if (context?.currentView === 'webviewer') {
        console.log('🌐 Processing WebViewer command');
        
        // Summarize/Summary commands
        if (normalizedCommand.match(/(?:summarize|summary|give\s*me\s*(?:a\s*)?summary|what'?s\s*this\s*about)/i)) {
          console.log('✅ Detected summarize page command');
          return {
            action: 'summarize_page',
            parameters: {},
            confidence: 0.95,
            feedback: 'Generating page summary'
          };
        }
        
        // Read summary
        if (normalizedCommand.match(/(?:read|speak|say).*(?:summary)/i)) {
          console.log('✅ Detected read summary command');
          return {
            action: 'read_summary',
            parameters: {},
            confidence: 0.9,
            feedback: 'Reading summary'
          };
        }
        
        // Show/list links
        if (normalizedCommand.match(/(?:show|list|display|tell\s*me).*(?:links|hyperlinks)/i)) {
          console.log('✅ Detected show links command');
          return {
            action: 'show_links',
            parameters: {},
            confidence: 0.9,
            feedback: `Found ${context.linksCount || 0} links`
          };
        }
        
        // Navigate to link by number
        if (normalizedCommand.match(/(?:click|open|navigate\s*to|go\s*to).*(?:link)\s*(?:number\s*)?(\d+)/i)) {
          const linkMatch = normalizedCommand.match(/(?:link)\s*(?:number\s*)?(\d+)/i);
          if (linkMatch && linkMatch[1]) {
            const linkIndex = parseInt(linkMatch[1]);
            console.log(`✅ Detected navigate to link ${linkIndex}`);
            return {
              action: 'navigate_link',
              parameters: { linkIndex },
              confidence: 0.95,
              feedback: `Navigating to link ${linkIndex}`
            };
          }
        }
        
        // Fill form
        if (normalizedCommand.match(/(?:fill|complete).*(?:form)/i)) {
          console.log('✅ Detected fill form command');
          return {
            action: 'fill_form',
            parameters: {},
            confidence: 0.9,
            feedback: 'Starting form filling process'
          };
        }
        
        // Submit form
        if (normalizedCommand.match(/(?:submit|send).*(?:form)/i)) {
          console.log('✅ Detected submit form command');
          return {
            action: 'submit_form',
            parameters: {},
            confidence: 0.95,
            feedback: 'Submitting form'
          };
        }
        
        // Show/extract forms
        if (normalizedCommand.match(/(?:show|list|display|find).*(?:forms?)/i)) {
          console.log('✅ Detected extract forms command');
          return {
            action: 'extract_forms',
            parameters: {},
            confidence: 0.9,
            feedback: `Found ${context.formsCount || 0} forms`
          };
        }
        
        // Scroll commands
        if (normalizedCommand.match(/scroll\s*(up|down|top|bottom)/i)) {
          const scrollMatch = normalizedCommand.match(/scroll\s*(up|down|top|bottom)/i);
          const direction = scrollMatch ? scrollMatch[1] : 'down';
          console.log(`✅ Detected scroll ${direction} command`);
          return {
            action: 'scroll',
            parameters: { direction },
            confidence: 0.95,
            feedback: `Scrolling ${direction}`
          };
        }
        
        // Zoom commands
        if (normalizedCommand.match(/zoom\s*(in|out)/i)) {
          const zoomMatch = normalizedCommand.match(/zoom\s*(in|out)/i);
          const direction = zoomMatch ? zoomMatch[1] : 'in';
          console.log(`✅ Detected zoom ${direction} command`);
          return {
            action: 'zoom',
            parameters: { direction },
            confidence: 0.95,
            feedback: `Zooming ${direction}`
          };
        }
        
        // Click element
        if (normalizedCommand.match(/click\s+(?:on\s+)?(.+)/i)) {
          const clickMatch = normalizedCommand.match(/click\s+(?:on\s+)?(.+)/i);
          if (clickMatch && clickMatch[1] && !clickMatch[1].includes('link')) {
            const elementText = clickMatch[1].trim();
            console.log(`✅ Detected click element: ${elementText}`);
            return {
              action: 'click_element',
              parameters: { elementText },
              confidence: 0.8,
              feedback: `Looking for ${elementText} to click`
            };
          }
        }
        
        // Refresh page
        if (normalizedCommand.match(/(?:refresh|reload)\s*(?:page)?/i)) {
          console.log('✅ Detected refresh command');
          return {
            action: 'refresh',
            parameters: {},
            confidence: 0.95,
            feedback: 'Refreshing page'
          };
        }
        
        // Go back
        if (normalizedCommand.match(/(?:go\s*)?back|return/i)) {
          console.log('✅ Detected go back command');
          return {
            action: 'go_back',
            parameters: {},
            confidence: 0.9,
            feedback: 'Going back'
          };
        }
      }
      
      // ========== PRIORITY 1: RESULT SELECTION (when results available) ==========
      if (context?.hasSearchResults && context?.searchResultsCount && context.searchResultsCount > 0) {
        console.log(`🎯 Context: ${context.searchResultsCount} search results available`);
        
        // Detect result selection patterns
        const resultPatterns = [
          /^\s*(\d+)\s*$/,  // Just a number
          /(?:select|open|click|choose|go\s*to|visit|navigate\s*to|show|display|load)\s*(?:result\s*)?(?:number\s*)?(\d+)/i,
          /(\d+)(?:st|nd|rd|th)?\s*(?:result|option|link|item)/i,
          /(?:result|option|link|item)\s*(?:number\s*)?(\d+)/i,
        ];
        
        for (const pattern of resultPatterns) {
          const match = normalizedCommand.match(pattern);
          if (match && match[1]) {
            const resultIndex = parseInt(match[1]) - 1;
            console.log(`✅ Detected result selection: ${match[1]}`);
            
            if (resultIndex >= 0 && resultIndex < context.searchResultsCount) {
              return {
                action: 'select_result',
                parameters: { index: resultIndex },
                confidence: 0.95,
                feedback: `Opening result ${resultIndex + 1}`
              };
            } else {
              return {
                action: 'error',
                parameters: { 
                  message: `Invalid result number. Please say a number between 1 and ${context.searchResultsCount}` 
                },
                confidence: 0.9,
                feedback: `Please say a number between 1 and ${context.searchResultsCount}`
              };
            }
          }
        }
        
        // Ordinal words
        const ordinalMap: { [key: string]: number } = {
          'first': 0, '1st': 0, 'one': 0,
          'second': 1, '2nd': 1, 'two': 1,
          'third': 2, '3rd': 2, 'three': 2,
          'fourth': 3, '4th': 3, 'four': 3,
          'fifth': 4, '5th': 4, 'five': 4,
          'sixth': 5, '6th': 5, 'six': 5,
          'seventh': 6, '7th': 6, 'seven': 6,
          'eighth': 7, '8th': 7, 'eight': 7,
          'ninth': 8, '9th': 8, 'nine': 9,
          'tenth': 9, '10th': 9, 'ten': 9
        };
        
        for (const [word, index] of Object.entries(ordinalMap)) {
          if (normalizedCommand.includes(word)) {
            if (index < context.searchResultsCount) {
              console.log(`✅ Detected ordinal word: ${word} -> result ${index + 1}`);
              return {
                action: 'select_result',
                parameters: { index },
                confidence: 0.9,
                feedback: `Opening result ${index + 1}`
              };
            }
          }
        }
        
        // Read/list results
        if (normalizedCommand.match(/(?:read|list|show|tell\s*me|what\s*are|describe).*(?:results|search)/i)) {
          console.log('✅ Detected read results command');
          return {
            action: 'read_results',
            parameters: {},
            confidence: 0.9,
            feedback: 'Reading search results'
          };
        }
        
        // Next/more results
        if (normalizedCommand.match(/(?:next|more|continue|show\s*more)/i)) {
          console.log('✅ Detected next results command');
          return {
            action: 'next_results',
            parameters: {},
            confidence: 0.85,
            feedback: 'Loading more results'
          };
        }
      }
      
      // ========== PRIORITY 2: NAVIGATION COMMANDS ==========
      
      // Back/Home
      if (normalizedCommand.match(/(?:back|home|return|main\s*page|exit|close)/i)) {
        console.log('✅ Detected back/home command');
        return {
          action: 'navigate_home',
          parameters: {},
          confidence: 0.95,
          feedback: 'Going back to home'
        };
      }
      
      // Scroll commands
      if (normalizedCommand.match(/scroll\s*(up|down|top|bottom)/i)) {
        const direction = normalizedCommand.match(/scroll\s*(up|down|top|bottom)/i)?.[1];
        console.log(`✅ Detected scroll command: ${direction}`);
        return {
          action: 'scroll',
          parameters: { direction },
          confidence: 0.9,
          feedback: `Scrolling ${direction}`
        };
      }
      
      // Direct URL navigation
      const urlPattern = /(?:open|go\s*to|visit|navigate\s*to)\s+(?:https?:\/\/)?([a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/i;
      const urlMatch = normalizedCommand.match(urlPattern);
      if (urlMatch && urlMatch[1]) {
        const url = urlMatch[1].startsWith('http') ? urlMatch[1] : `https://${urlMatch[1]}`;
        console.log(`✅ Detected direct URL navigation: ${url}`);
        return {
          action: 'navigate_url',
          parameters: { url },
          confidence: 0.9,
          feedback: `Navigating to ${url}`
        };
      }
      
      // ========== PRIORITY 3: SEARCH COMMANDS ==========
      
      if (normalizedCommand.match(/(?:search|find|look\s*for|google)/i)) {
        let searchQuery = normalizedCommand
          .replace(/^(?:search|find|look\s*for|google)(\s+for)?\s+/i, '')
          .trim();
        
        // Better extraction if query is empty
        if (!searchQuery || searchQuery.length < 3) {
          const afterFor = normalizedCommand.match(/(?:search|find|look\s*for|google)\s+for\s+(.+)/i);
          const afterWord = normalizedCommand.match(/(?:search|find|look\s*for|google)\s+(.+)/i);
          
          if (afterFor && afterFor[1]) {
            searchQuery = afterFor[1].trim();
          } else if (afterWord && afterWord[1]) {
            searchQuery = afterWord[1].trim();
          } else {
            searchQuery = normalizedCommand.replace(/^(?:search|find|look\s*for|google)\s*/i, '').trim();
          }
        }
        
        console.log(`✅ Detected search command. Query: "${searchQuery}"`);
        return {
          action: 'search',
          parameters: { query: searchQuery || normalizedCommand },
          confidence: searchQuery && searchQuery.length > 2 ? 0.9 : 0.6,
          feedback: `Searching for ${searchQuery || normalizedCommand}`
        };
      }
      
      // ========== PRIORITY 4: ACCESSIBILITY COMMANDS ==========
      
      if (normalizedCommand.match(/(?:read|speak|say).*(?:page|content|text)/i)) {
        console.log('✅ Detected read page command');
        return {
          action: 'read_page',
          parameters: {},
          confidence: 0.85,
          feedback: 'Reading page content'
        };
      }
      
      if (normalizedCommand.match(/(?:increase|decrease|bigger|smaller).*(?:font|text|size)/i)) {
        const increase = normalizedCommand.includes('increase') || normalizedCommand.includes('bigger');
        console.log(`✅ Detected font size command: ${increase ? 'increase' : 'decrease'}`);
        return {
          action: 'adjust_font',
          parameters: { direction: increase ? 'increase' : 'decrease' },
          confidence: 0.9,
          feedback: `${increase ? 'Increasing' : 'Decreasing'} font size`
        };
      }
      
      if (normalizedCommand.match(/(?:contrast|theme|dark|light)\s*(?:mode)?/i)) {
        const mode = normalizedCommand.includes('dark') ? 'dark' : 'light';
        console.log(`✅ Detected contrast/theme command: ${mode}`);
        return {
          action: 'change_theme',
          parameters: { mode },
          confidence: 0.85,
          feedback: `Switching to ${mode} mode`
        };
      }
      
      // ========== PRIORITY 5: HELP & SETTINGS ==========
      
      if (normalizedCommand.match(/(?:help|what\s*can|commands|instructions|guide)/i)) {
        console.log('✅ Detected help command');
        return {
          action: 'help',
          parameters: { context: context?.currentView },
          confidence: 0.95,
          feedback: 'Showing available commands'
        };
      }
      
      if (normalizedCommand.match(/(?:settings|preferences|options|configuration)/i)) {
        console.log('✅ Detected settings command');
        return {
          action: 'settings',
          parameters: {},
          confidence: 0.9,
          feedback: 'Opening settings'
        };
      }
      
      // ========== DEFAULT: INTELLIGENT FALLBACK ==========
      
      // If we have search results but command doesn't match, guide user
      if (context?.hasSearchResults && context?.searchResultsCount && context.searchResultsCount > 0) {
        console.log('⚠️ Unclear command with search results available');
        return {
          action: 'clarify',
          parameters: { 
            message: `I didn't understand that. You can say a number 1 to ${context.searchResultsCount} to select a result, "read results" to hear them, or "back" to return home.`,
            suggestions: ['select 1', 'read results', 'back to home']
          },
          confidence: 0.5,
          feedback: `Say a number between 1 and ${context.searchResultsCount}, or say "back"`
        };
      }
      
      // If command seems like it might be a search query
      if (normalizedCommand.length > 3 && !normalizedCommand.match(/^(the|this|that|what|where|when|how|why)/i)) {
        console.log('🔍 Treating as implicit search query');
        return {
          action: 'search',
          parameters: { query: normalizedCommand },
          confidence: 0.5,
          feedback: `Searching for ${normalizedCommand}`
        };
      }
      
      // Complete fallback
      console.log('❓ Command not understood');
      return {
        action: 'unknown',
        parameters: { originalCommand: command },
        confidence: 0.1,
        feedback: 'I didn\'t understand that command. Say "help" for available commands.'
      };
      
    } catch (error) {
      console.error('❌ Error processing voice command:', error);
      return {
        action: 'error',
        parameters: { message: 'Failed to process voice command', error },
        confidence: 0,
        feedback: 'Sorry, I encountered an error processing that command'
      };
    }
  }

  /**
   * Get supported actions
   */
  getSupportedActions(): string[] {
    return [
      'summarize',
      'simplify',
      'extract_keywords',
      'describe_structure',
      'answer_question',
      'accessibility_check'
    ];
  }
}

// Export singleton instance
const deepSeekAIService = new DeepSeekAIService();
export default deepSeekAIService;