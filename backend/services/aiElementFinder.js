const axios = require('axios');

/**
 * AI-Powered Element Finder
 * Uses DeepSeek AI to match user descriptions to page elements
 */
class AIElementFinder {
  constructor() {
    this.deepseekApiKey = process.env.DEEPSEEK_API_KEY;
    this.deepseekApiUrl = 'https://api.deepseek.com/v1/chat/completions';
  }

  /**
   * Find best matching element using AI
   */
  async findBestMatch(userDescription, availableElements, elementType = 'button') {
    try {
      console.log(`🔍 AI Finding: "${userDescription}" among ${availableElements.length} ${elementType}s`);

      if (availableElements.length === 0) {
        return {
          found: false,
          message: `No ${elementType}s found on page`
        };
      }

      // If only one element, return it
      if (availableElements.length === 1) {
        return {
          found: true,
          element: availableElements[0],
          confidence: 0.9,
          reasoning: `Only one ${elementType} available`
        };
      }

      const prompt = this.buildMatchingPrompt(userDescription, availableElements, elementType);
      const aiResponse = await this.callDeepSeekAI(prompt);
      const result = this.parseMatchingResponse(aiResponse, availableElements);
      
      console.log(`✅ AI Match result:`, result);
      return result;
      
    } catch (error) {
      console.error('❌ AI Element matching error:', error);
      // Fallback to simple text matching
      return this.fallbackMatching(userDescription, availableElements);
    }
  }

  /**
   * Build prompt for element matching
   */
  buildMatchingPrompt(userDescription, elements, elementType) {
    // Simplify elements for AI (limit to essential info)
    const simplifiedElements = elements.slice(0, 20).map((el, index) => {
      // Collect all identifiable text from element
      const allText = [
        el.text,
        el.textContent,
        el.descriptor,
        el.labelText,
        el.ariaLabel,
        el['aria-label'],
        el.placeholder,
        el.title
      ].filter(Boolean);

      return {
        index,
        displayText: allText[0] || el.name || el.id || 'No text',
        allIdentifiers: allText.join(' | '),
        name: el.name || '',
        id: el.id || '',
        type: el.type || el.fieldType || el.elementType || ''
      };
    });

    return `You are helping find the best matching element on a webpage.

User wants to interact with: "${userDescription}"
Element type: ${elementType}

Available elements:
${JSON.stringify(simplifiedElements, null, 2)}

Analyze which element best matches the user's description. Consider:
1. Text content similarity
2. ARIA labels and accessibility hints
3. Common synonyms (e.g., "login" = "sign in" = "log in")
4. Context and purpose
5. Partial matches (e.g., "search" matches "Search City")

Return ONLY a JSON object:
{
  "matchIndex": number (index of best match, or null if no good match),
  "confidence": 0.0-1.0 (how confident you are),
  "reasoning": "brief explanation of why this element matches",
  "alternatives": [index1, index2] (other possible matches, optional)
}

If confidence < 0.5, set matchIndex to null.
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
        temperature: 0.2, // Very low temperature for consistent matching
        max_tokens: 300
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
   * Parse AI matching response
   */
  parseMatchingResponse(aiResponse, elements) {
    try {
      // Try to extract JSON from response
      let jsonStr = aiResponse.trim();
      jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      const parsed = JSON.parse(jsonStr);
      
      // Validate response
      if (parsed.matchIndex === null || parsed.matchIndex === undefined) {
        return {
          found: false,
          message: `No good match found. Reasoning: ${parsed.reasoning || 'Unknown'}`,
          confidence: parsed.confidence || 0
        };
      }

      if (parsed.matchIndex < 0 || parsed.matchIndex >= elements.length) {
        return {
          found: false,
          message: 'Invalid match index from AI'
        };
      }

      return {
        found: true,
        element: elements[parsed.matchIndex],
        elementIndex: parsed.matchIndex,
        confidence: parsed.confidence || 0.8,
        reasoning: parsed.reasoning || '',
        alternatives: (parsed.alternatives || []).map(idx => elements[idx]).filter(Boolean)
      };
      
    } catch (error) {
      console.error('❌ Failed to parse AI matching response:', error);
      console.error('Raw response:', aiResponse);
      throw error;
    }
  }

  /**
   * Fallback matching when AI fails (simple text search)
   */
  fallbackMatching(userDescription, elements) {
    console.log('⚠️ Using fallback element matching');
    
    const searchTerm = userDescription.toLowerCase().trim();
    
    // Helper to extract all text from element
    const getAllText = (el) => {
      return [
        el.text,
        el.textContent,
        el.value,
        el.placeholder,
        el.ariaLabel,
        el['aria-label'],
        el.title,
        el.name,
        el.labelText,
        el.descriptor
      ].filter(Boolean).join(' ').toLowerCase();
    };
    
    // Try exact match first
    let match = elements.find(el => {
      const allText = getAllText(el);
      const exactMatches = allText.split(/\s+/).filter(word => word === searchTerm);
      return exactMatches.length > 0;
    });

    if (match) {
      return {
        found: true,
        element: match,
        confidence: 0.9,
        reasoning: 'Exact word match (fallback)'
      };
    }

    // Try partial match with all attributes
    match = elements.find(el => {
      const allText = getAllText(el);
      return allText.includes(searchTerm) || searchTerm.includes(allText.trim());
    });

    if (match) {
      return {
        found: true,
        element: match,
        confidence: 0.7,
        reasoning: 'Partial text match (fallback)'
      };
    }

    // Try fuzzy match (same starting letters)
    match = elements.find(el => {
      const allText = getAllText(el);
      const words = allText.split(/\s+/);
      return words.some(word => 
        word.startsWith(searchTerm) || 
        searchTerm.startsWith(word.substring(0, Math.min(3, word.length)))
      );
    });

    if (match) {
      return {
        found: true,
        element: match,
        confidence: 0.6,
        reasoning: 'Fuzzy match (fallback)'
      };
    }

    return {
      found: false,
      message: `No element matching "${userDescription}" found`,
      confidence: 0
    };
  }
}

module.exports = new AIElementFinder();
