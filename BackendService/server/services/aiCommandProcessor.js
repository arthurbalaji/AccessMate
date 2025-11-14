const axios = require('axios');

/**
 * AI-Powered Voice Command Processor
 * Uses DeepSeek AI to understand natural language commands
 */
class AICommandProcessor {
  constructor() {
    this.deepseekApiKey = process.env.DEEPSEEK_API_KEY;
    this.deepseekApiUrl = 'https://api.deepseek.com/v1/chat/completions';
  }

  /**
   * Process voice command using AI to extract structured data
   */
  async processVoiceCommand(spokenText, pageContext = {}) {
    try {
      console.log(`🤖 AI Processing command: "${spokenText}"`);

      const prompt = this.buildCommandPrompt(spokenText, pageContext);
      const aiResponse = await this.callDeepSeekAI(prompt);
      
      // Parse AI response
      const commandData = this.parseAIResponse(aiResponse);
      
      console.log(`✅ AI Command parsed:`, commandData);
      return commandData;
      
    } catch (error) {
      console.error('❌ AI Command processing error:', error);
      // Fallback to simple parsing
      return this.fallbackParsing(spokenText);
    }
  }

  /**
   * Build prompt for DeepSeek AI
   */
  buildCommandPrompt(spokenText, pageContext) {
    const contextInfo = pageContext.title ? 
      `\nPage context: "${pageContext.title}"` : '';
    
    return `You are a voice command parser for web browser automation. Analyze the user's command and extract structured data.

User said: "${spokenText}"${contextInfo}

Extract and return ONLY a JSON object with:
{
  "action": "click|fill|navigate|read|scroll|search",
  "target": "description of element to interact with",
  "value": "value to fill or search term (null if not applicable)",
  "synonyms": ["alternative descriptions for the target"],
  "confidence": 0.0-1.0 (how confident you are),
  "reasoning": "brief explanation of your interpretation"
}

Action types:
- click: User wants to click a button/link
- fill: User wants to fill a form field
- navigate: User wants to go to a URL
- read: User wants content read aloud
- scroll: User wants to scroll page
- search: User wants to search for something

Be smart about synonyms. For example:
- "login" could also be "sign in", "log in", "signin"
- "search" could be "find", "look for", "search for"
- "submit" could be "send", "go", "search", "enter"

Return ONLY valid JSON, no other text.`;
  }

  /**
   * Call DeepSeek AI API
   */
  async callDeepSeekAI(prompt) {
    if (!this.deepseekApiKey) {
      throw new Error('DeepSeek API key not configured');
    }

    const response = await axios.post(
      this.deepseekApiUrl,
      {
        model: 'deepseek-chat',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3, // Low temperature for consistent structured output
        max_tokens: 500
      },
      {
        headers: {
          'Authorization': `Bearer ${this.deepseekApiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );

    const content = response.data.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from DeepSeek AI');
    }

    return content;
  }

  /**
   * Parse AI response (JSON)
   */
  parseAIResponse(aiResponse) {
    try {
      // Try to extract JSON from response
      let jsonStr = aiResponse.trim();
      
      // Remove markdown code blocks if present
      jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      // Parse JSON
      const parsed = JSON.parse(jsonStr);
      
      // Validate required fields
      if (!parsed.action || !parsed.target) {
        throw new Error('Missing required fields in AI response');
      }
      
      // Set defaults
      parsed.confidence = parsed.confidence || 0.8;
      parsed.synonyms = parsed.synonyms || [];
      parsed.value = parsed.value || null;
      parsed.reasoning = parsed.reasoning || '';
      
      return parsed;
      
    } catch (error) {
      console.error('❌ Failed to parse AI response:', error);
      console.error('Raw response:', aiResponse);
      throw error;
    }
  }

  /**
   * Fallback parsing when AI fails
   */
  fallbackParsing(spokenText) {
    const text = spokenText.toLowerCase().trim();
    
    console.log('⚠️ Using fallback command parsing');
    
    // Detect action
    let action = 'click'; // default
    let target = text;
    let value = null;
    
    if (text.includes('click')) {
      action = 'click';
      target = text.replace(/click\s*/i, '').trim();
    } else if (text.includes('fill') || text.includes('enter') || text.includes('type')) {
      action = 'fill';
      const parts = text.split(/\s+with\s+|\s+in\s+/);
      if (parts.length >= 2) {
        target = parts[0].replace(/fill|enter|type/i, '').trim();
        value = parts[1].trim();
      }
    } else if (text.includes('navigate') || text.includes('go to') || text.includes('open')) {
      action = 'navigate';
      target = text.replace(/navigate|go to|open/i, '').trim();
    } else if (text.includes('scroll')) {
      action = 'scroll';
      if (text.includes('down')) target = 'down';
      else if (text.includes('up')) target = 'up';
      else if (text.includes('top')) target = 'top';
      else if (text.includes('bottom')) target = 'bottom';
      else target = 'down';
    } else if (text.includes('search') || text.includes('find')) {
      action = 'search';
      target = text.replace(/search|find|for/gi, '').trim();
      value = target; // Search term is the value
      target = 'search'; // Target is the search field
    }
    
    return {
      action,
      target,
      value,
      synonyms: [],
      confidence: 0.6,
      reasoning: 'Fallback parsing (AI unavailable)'
    };
  }

  /**
   * Analyze page and suggest commands
   */
  async suggestCommands(pageContext) {
    try {
      const prompt = `You are analyzing a webpage to suggest voice commands.

Page information:
- Title: ${pageContext.title || 'Unknown'}
- Headings: ${pageContext.headings?.join(', ') || 'None'}
- Number of links: ${pageContext.links?.length || 0}
- Number of forms: ${pageContext.forms?.length || 0}

Based on this page, suggest 3-5 natural voice commands a user might want to say.
Consider the page purpose and available elements.

Return ONLY a JSON object:
{
  "purpose": "brief description of page purpose",
  "pageType": "search|form|article|dashboard|navigation|weather|etc",
  "suggestedCommands": [
    "natural language command 1",
    "natural language command 2",
    ...
  ]
}

Return ONLY valid JSON, no other text.`;

      const response = await this.callDeepSeekAI(prompt);
      const suggestions = JSON.parse(response.trim().replace(/```json\n?/g, '').replace(/```\n?/g, ''));
      
      console.log('💡 AI Suggested commands:', suggestions);
      return suggestions;
      
    } catch (error) {
      console.error('❌ Failed to generate command suggestions:', error);
      return {
        purpose: 'Unknown',
        pageType: 'generic',
        suggestedCommands: [
          'click [button name]',
          'fill [field name] with [value]',
          'scroll down'
        ]
      };
    }
  }
}

module.exports = new AICommandProcessor();
