const axios = require('axios');
const qwenAI = require('./qwenAIService');

/**
 * Enhanced AI Command Processor
 * Combines rule-based logic with Qwen 2.5 AI for superior command understanding
 * Now powered by Zoho Catalyst QuickML
 */
class EnhancedAIProcessor {
  constructor() {
    this.qwenAI = qwenAI;
    console.log('🚀 Enhanced AI Processor initialized with Qwen 2.5');
    
    // Action patterns with comprehensive synonyms
    this.actionPatterns = {
      click: {
        keywords: ['click', 'press', 'tap', 'select', 'choose', 'hit', 'push', 'activate', 'open', 'launch'],
        synonyms: {
          'submit': ['send', 'go', 'enter', 'submit', 'search'],
          'login': ['sign in', 'log in', 'signin', 'login'],
          'logout': ['sign out', 'log out', 'signout', 'logout'],
          'close': ['exit', 'dismiss', 'cancel', 'close'],
          'next': ['continue', 'proceed', 'forward', 'next'],
          'previous': ['back', 'previous', 'prev'],
          'menu': ['hamburger', 'navigation', 'nav', 'menu'],
          'more': ['show more', 'view more', 'load more', 'more']
        }
      },
      fill: {
        keywords: ['fill', 'type', 'enter', 'write', 'input', 'set'],
        fieldTypes: {
          'email': ['email', 'e-mail', 'mail'],
          'password': ['password', 'pass', 'pwd'],
          'username': ['username', 'user name', 'login', 'account'],
          'name': ['name', 'full name', 'first name', 'last name'],
          'phone': ['phone', 'telephone', 'mobile', 'cell'],
          'address': ['address', 'street', 'location'],
          'search': ['search', 'query', 'find']
        }
      },
      navigate: {
        keywords: ['navigate', 'go to', 'open', 'visit', 'load'],
        urlIndicators: ['.com', '.org', '.net', '.edu', '.gov', '.io', '.co', 'http', 'https', 'www.']
      },
      scroll: {
        keywords: ['scroll', 'swipe', 'move', 'slide'],
        directions: ['up', 'down', 'top', 'bottom', 'left', 'right']
      },
      search: {
        keywords: ['search', 'find', 'look for', 'query', 'lookup'],
        patterns: ['search for', 'find', 'look for', 'query']
      },
      read: {
        keywords: ['read', 'speak', 'say', 'tell me', 'what does', 'what is']
      }
    };

    // Context-aware intelligence
    this.contextPatterns = {
      weather: ['weather', 'temperature', 'forecast', 'rain', 'sunny', 'cloudy'],
      social: ['post', 'tweet', 'share', 'like', 'comment', 'follow'],
      shopping: ['buy', 'cart', 'checkout', 'add', 'price', 'order'],
      forms: ['submit', 'apply', 'register', 'signup', 'signin']
    };
  }

  /**
   * Enhanced command processing with multi-stage analysis
   */
  async processCommand(command, pageElements = {}) {
    try {
      console.log('\n================================================================================');
      console.log('🧠 ULTRA-ENHANCED AI PROCESSING');
      console.log('================================================================================');
      console.log(`📝 Original command: "${command}"`);
      
      // Stage 0: Pre-validate and sanitize input
      const sanitized = this.sanitizeCommand(command);
      if (sanitized !== command) {
        console.log(`🧹 Sanitized: "${sanitized}"`);
      }
      
      // Stage 1: Fast rule-based pre-processing
      const quickParse = this.quickParse(sanitized);
      console.log(`⚡ Quick parse:`, {
        action: quickParse.action,
        target: quickParse.target,
        value: quickParse.value
      });
      
      // Stage 1.5: Quality check and auto-fix common mistakes
      const corrected = this.autoCorrectIntent(quickParse, sanitized);
      if (corrected.fixed) {
        console.log(`🔧 Auto-corrected: ${corrected.reason}`);
        quickParse.action = corrected.action;
        quickParse.target = corrected.target;
        quickParse.value = corrected.value;
      }
      
      // Stage 2: Context analysis
      const context = this.analyzeContext(sanitized, pageElements);
      console.log(`🔍 Context:`, context.type, `(${context.hints.join(', ')})`);
      
      // Stage 3: Intent classification (with AI if available)
      const intent = await this.classifyIntent(sanitized, quickParse, context);
      console.log(`🎯 Intent:`, {
        action: intent.action,
        target: `"${intent.target}"`,
        value: `"${intent.value}"`,
        method: intent.method
      });
      
      // Stage 4: Element matching with intelligence
      const matched = this.intelligentMatch(intent, pageElements);
      console.log(`✨ Match:`, matched ? `"${matched.identifier}" (${(matched.confidence * 100).toFixed(0)}%)` : 'None found');
      
      // Stage 5: Validation and confidence scoring
      const result = this.validateAndScore(sanitized, intent, matched, context);
      console.log(`📊 Result:`, {
        action: result.action,
        valid: result.valid,
        confidence: `${(result.confidence * 100).toFixed(0)}%`
      });
      console.log('================================================================================\n');
      
      return result;
      
    } catch (error) {
      console.error('❌ Enhanced AI processing error:', error);
      return this.fallbackProcessing(command, pageElements);
    }
  }

  /**
   * Stage 1: Quick rule-based parsing (ULTRA-ENHANCED)
   * Handles complex natural language with perfect value extraction
   */
  quickParse(command) {
    const lower = command.toLowerCase().trim();
    const words = lower.split(/\s+/);
    
    let action = 'click'; // Default
    let target = '';
    let value = '';
    let modifiers = [];

    // ========================================================================
    // PATTERN 1: Fill/Enter/Type VALUE in/into FIELD
    // ========================================================================
    // Examples: "enter madurai in city", "type test@test.com into email"
    let match = lower.match(/^(?:fill|type|enter|write|input|put)\s+(.+?)\s+(?:in|into|to|at)\s+(?:the\s+)?(.+?)(?:\s+field|\s+box|\s+input)?$/i);
    if (match) {
      let extractedValue = match[1].trim();
      let extractedTarget = match[2].trim();
      
      // CRITICAL: Clean field name from target
      extractedTarget = this.cleanFieldName(extractedTarget);
      
      // CRITICAL: Remove target words from value (prevents "enter city madurai" issue)
      extractedValue = this.removeTargetFromValue(extractedValue, extractedTarget);
      
      // Final cleanup
      extractedValue = this.deepCleanValue(extractedValue);
      extractedTarget = this.deepCleanFieldName(extractedTarget);
      
      console.log(`   🔍 Pattern 1 matched: value="${extractedValue}", target="${extractedTarget}"`);
      return { action: 'fill', target: extractedTarget, value: extractedValue, modifiers };
    }

    // ========================================================================
    // PATTERN 2: Fill/Enter FIELD with/as VALUE
    // ========================================================================
    // Examples: "fill city with madurai", "enter email as test@test.com"
    match = lower.match(/^(?:fill|type|enter|write|input|set)\s+(?:the\s+)?(.+?)\s+(?:with|as|to)\s+(.+)$/i);
    if (match) {
      let extractedTarget = match[1].trim();
      let extractedValue = match[2].trim();
      
      // Clean both
      extractedTarget = this.deepCleanFieldName(extractedTarget);
      extractedValue = this.deepCleanValue(extractedValue);
      
      console.log(`   🔍 Pattern 2 matched: target="${extractedTarget}", value="${extractedValue}"`);
      return { action: 'fill', target: extractedTarget, value: extractedValue, modifiers };
    }

    // ========================================================================
    // PATTERN 3: Just "FIELD VALUE" (implicit enter)
    // ========================================================================
    // Examples: "city madurai", "email test@test.com"
    // This handles when user says field name followed by value
    if (words.length >= 2 && words.length <= 5 && !this.hasActionVerb(lower)) {
      // Try to detect if first word is a field name
      const possibleField = words[0];
      const possibleValue = words.slice(1).join(' ');
      
      if (this.isLikelyFieldName(possibleField)) {
        console.log(`   🔍 Pattern 3 matched: implicit fill "${possibleField}"="${possibleValue}"`);
        return { 
          action: 'fill', 
          target: this.deepCleanFieldName(possibleField), 
          value: this.deepCleanValue(possibleValue), 
          modifiers: ['implicit'] 
        };
      }
    }

    // ========================================================================
    // PATTERN 4: Search for QUERY
    // ========================================================================
    // Examples: "search for hotels", "find restaurants"
    match = lower.match(/^(?:search|find|look|query|lookup)\s+(?:for\s+)?(.+)$/i);
    if (match) {
      const searchQuery = match[1].trim();
      console.log(`   🔍 Pattern 4 matched: search="${searchQuery}"`);
      return { action: 'search', target: 'search', value: searchQuery, modifiers };
    }

    // ========================================================================
    // PATTERN 5: Click/Press/Select ELEMENT
    // ========================================================================
    // Examples: "click submit", "press login button"
    match = lower.match(/^(?:click|press|tap|select|choose|hit|push|activate)\s+(?:on\s+)?(?:the\s+)?(.+?)(?:\s+button|\s+link)?$/i);
    if (match) {
      const clickTarget = match[1].trim();
      console.log(`   🔍 Pattern 5 matched: click target="${clickTarget}"`);
      return { action: 'click', target: clickTarget, value: '', modifiers };
    }

    // ========================================================================
    // PATTERN 6: Navigate/Go to DESTINATION
    // ========================================================================
    // Examples: "navigate to monthly", "go to settings"
    match = lower.match(/^(?:navigate|go|open|visit|load)(?:\s+to)?\s+(.+)$/i);
    if (match) {
      const destination = match[1].trim();
      
      // Check if URL
      if (this.isURL(destination)) {
        console.log(`   🔍 Pattern 6 matched: navigate to URL="${destination}"`);
        return { action: 'navigate', target: '', value: destination, modifiers };
      } else {
        console.log(`   🔍 Pattern 6 matched: click element="${destination}"`);
        return { action: 'click', target: destination, value: '', modifiers: ['navigation'] };
      }
    }

    // ========================================================================
    // PATTERN 7: Scroll DIRECTION
    // ========================================================================
    // Examples: "scroll down", "scroll to top"
    match = lower.match(/^(?:scroll|swipe|move)\s+(?:to\s+)?(?:the\s+)?(up|down|top|bottom|left|right)$/i);
    if (match) {
      const scrollDir = match[1].trim();
      console.log(`   🔍 Pattern 7 matched: scroll="${scrollDir}"`);
      return { action: 'scroll', target: '', value: scrollDir, modifiers };
    }

    // ========================================================================
    // PATTERN 8: Read/Speak TEXT
    // ========================================================================
    // Examples: "read title", "tell me the price"
    if (lower.match(/^(?:read|speak|say|tell me)/i)) {
      match = lower.match(/^(?:read|speak|say|tell me)\s+(?:the\s+)?(.+)/i);
      const readTarget = match ? match[1].trim() : '';
      console.log(`   🔍 Pattern 8 matched: read="${readTarget}"`);
      return { action: 'read', target: readTarget, value: '', modifiers };
    }

    // ========================================================================
    // PATTERN 9: Just element name (1-3 words, no action verb)
    // ========================================================================
    // Examples: "submit", "login", "next page"
    if (words.length <= 3 && !this.hasActionVerb(lower)) {
      console.log(`   🔍 Pattern 9 matched: implicit click="${lower}"`);
      return { action: 'click', target: lower, value: '', modifiers: ['implicit'] };
    }

    // ========================================================================
    // PATTERN 10: Complex command - needs AI
    // ========================================================================
    console.log(`   🔍 No pattern matched - marking as complex for AI analysis`);
    return { action: 'complex', target: lower, value: '', modifiers: ['needs-ai'] };
  }

  /**
   * DEEP CLEAN: Field name - aggressive cleaning
   */
  deepCleanFieldName(fieldName) {
    if (!fieldName) return '';
    
    return fieldName
      // Remove common field suffixes/prefixes
      .replace(/\b(field|box|input|textbox|text|area|form|enter|type|fill)\b/gi, '')
      // Remove articles and prepositions
      .replace(/\b(the|a|an|in|into|to|at|for)\b/gi, '')
      // Remove "enter" instructions that slip through
      .replace(/\b(enter|type|write|input|put)\b/gi, '')
      // Collapse whitespace
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * DEEP CLEAN: Value - ultra-aggressive cleaning to prevent contamination
   */
  deepCleanValue(value) {
    if (!value) return '';
    
    return value
      // Remove instruction words
      .replace(/\b(enter|type|fill|write|input|put|set|in|into|to|at|for|the|a|an)\b/gi, '')
      // Remove field-related words
      .replace(/\b(field|box|input|textbox|text|area|form)\b/gi, '')
      // Remove "city", "email" etc if they appear (these are field names, not values)
      .replace(/\b(city|email|password|name|phone|address|search|query)\b/gi, '')
      // Collapse whitespace
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Remove target field name from value string
   * Prevents: "enter city madurai" → value="city madurai" (WRONG!)
   * Ensures: "enter city madurai" → value="madurai" (CORRECT!)
   */
  removeTargetFromValue(value, target) {
    if (!value || !target) return value;
    
    const targetWords = target.toLowerCase().split(/\s+/);
    let cleaned = value.toLowerCase();
    
    // Remove each target word from value
    targetWords.forEach(word => {
      if (word.length > 2) { // Only meaningful words
        // Create regex to match word boundaries
        const regex = new RegExp(`\\b${this.escapeRegex(word)}\\b`, 'gi');
        cleaned = cleaned.replace(regex, '');
      }
    });
    
    // Also remove common field type names
    const fieldTypes = ['city', 'email', 'password', 'name', 'phone', 'address', 
                        'search', 'query', 'username', 'user', 'postal', 'zip',
                        'code', 'country', 'state', 'street', 'number'];
    
    fieldTypes.forEach(type => {
      const regex = new RegExp(`\\b${type}\\b`, 'gi');
      cleaned = cleaned.replace(regex, '');
    });
    
    return cleaned.replace(/\s+/g, ' ').trim();
  }

  /**
   * Check if a word is likely a field name
   */
  isLikelyFieldName(word) {
    const fieldNames = [
      'email', 'password', 'username', 'name', 'phone', 'mobile',
      'city', 'address', 'street', 'zip', 'postal', 'code',
      'search', 'query', 'find', 'first', 'last', 'country',
      'state', 'age', 'date', 'time', 'message', 'comment'
    ];
    
    return fieldNames.some(f => word.includes(f) || f.includes(word));
  }

  /**
   * Escape regex special characters
   */
  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * OLD METHODS (kept for compatibility)
   */
  cleanFieldName(fieldName) {
    return this.deepCleanFieldName(fieldName);
  }

  cleanValueText(value, fieldName) {
    const cleaned = this.removeTargetFromValue(value, fieldName);
    return this.deepCleanValue(cleaned);
  }

  /**
   * Stage 2: Context analysis
   */
  analyzeContext(command, pageElements) {
    const lower = command.toLowerCase();
    const context = {
      type: 'general',
      hints: [],
      elementCounts: {
        buttons: pageElements.buttons?.length || 0,
        fields: pageElements.formFields?.length || 0,
        links: pageElements.links?.length || 0
      }
    };

    // Detect context type
    for (const [type, keywords] of Object.entries(this.contextPatterns)) {
      if (keywords.some(kw => lower.includes(kw))) {
        context.type = type;
        context.hints.push(`${type} context detected`);
        break;
      }
    }

    // Analyze available elements
    if (context.elementCounts.fields > 0) {
      context.hints.push('form available');
    }
    if (context.elementCounts.buttons > 10) {
      context.hints.push('many buttons - be specific');
    }

    return context;
  }

  /**
   * Stage 3: Intent classification (with optional AI enhancement)
   */
  async classifyIntent(command, quickParse, context) {
    // If quick parse is confident, use it
    if (quickParse.action !== 'complex') {
      return {
        action: quickParse.action,
        target: quickParse.target,
        value: quickParse.value,
        modifiers: quickParse.modifiers,
        confidence: 0.85,
        method: 'rule-based'
      };
    }

    // Try AI classification with Qwen 2.5
    try {
      const aiIntent = await this.aiClassifyIntent(command, context);
      if (aiIntent.confidence > 0.7) {
        return { ...aiIntent, method: 'qwen-ai-enhanced' };
      }
    } catch (error) {
      console.log('⚠️  Qwen AI classification failed, using fallback');
    }

    // Fallback: advanced rule-based
    return this.advancedParsing(command, context);
  }

  /**
   * AI-powered intent classification (ULTRA-ENHANCED)
   */
  async aiClassifyIntent(command, context) {
    const prompt = `You are an expert web automation AI. Analyze this voice command with PERFECT accuracy.

🎤 COMMAND: "${command}"
📊 CONTEXT: ${context.type} page | ${context.elementCounts.buttons} buttons | ${context.elementCounts.fields} fields | ${context.elementCounts.links} links

Return ONLY a JSON object with this EXACT structure:
{
  "action": "click|fill|navigate|scroll|search|read",
  "target": "ELEMENT NAME ONLY - the button/field/link to interact with",
  "value": "DATA TO FILL/SEARCH - the actual content to enter or search",
  "synonyms": ["alternative names for the TARGET element"],
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}

🚨 CRITICAL PARSING RULES (FOLLOW EXACTLY):

1️⃣ PATTERN: "enter [VALUE] in [FIELD]"
   Command: "enter madurai in city"
   ✅ CORRECT: {"action":"fill", "target":"city", "value":"madurai"}
   ❌ WRONG: {"action":"fill", "target":"city madurai", "value":"..."}
   ❌ WRONG: {"action":"fill", "target":"...", "value":"enter city madurai"}
   
2️⃣ PATTERN: "fill [FIELD] with [VALUE]"
   Command: "fill email with john@example.com"
   ✅ CORRECT: {"action":"fill", "target":"email", "value":"john@example.com"}
   ❌ WRONG: {"action":"fill", "target":"...", "value":"email john@example.com"}

3️⃣ PATTERN: "type [VALUE] into [FIELD]"
   Command: "type hello world into search"
   ✅ CORRECT: {"action":"fill", "target":"search", "value":"hello world"}
   ❌ WRONG: {"action":"fill", "target":"hello world", "value":"search"}

4️⃣ PATTERN: "[FIELD] [VALUE]" (implicit)
   Command: "city bangalore"
   ✅ CORRECT: {"action":"fill", "target":"city", "value":"bangalore"}

5️⃣ PATTERN: "navigate to [ELEMENT]" (NOT URL)
   Command: "navigate to monthly"
   ✅ CORRECT: {"action":"click", "target":"monthly", "value":""}

6️⃣ PATTERN: "click [ELEMENT]"
   Command: "click submit button"
   ✅ CORRECT: {"action":"click", "target":"submit", "value":""}

7️⃣ PATTERN: "search for [QUERY]"
   Command: "search for hotels in paris"
   ✅ CORRECT: {"action":"search", "target":"search", "value":"hotels in paris"}

🎯 GOLDEN RULES:
- TARGET = Element to interact with (field name, button name, link text)
- VALUE = Data to enter, search query, or navigation URL
- NEVER mix them up!
- NEVER include instruction words (enter, type, fill) in VALUE
- NEVER include field names (city, email, search) in VALUE unless they're actually part of the data
- Clean all text: remove "the", "a", "an", "field", "box", "button"

⚠️ COMMON MISTAKES TO AVOID:
❌ Don't put "enter city madurai" in value (should be just "madurai")
❌ Don't put "city" in value when the user wants to fill the city field
❌ Don't put the field name in the value
❌ Don't put the value in the target

Return ONLY valid JSON. No markdown, no backticks, no explanation.`;

    const systemPrompt = 'You are an expert at parsing user commands for web automation. Always return valid JSON.';
    const response = await this.callQwenAI(prompt, systemPrompt);
    return this.parseAIResponse(response);
  }

  /**
   * Stage 4: Intelligent element matching
   * ENHANCED: Better field type detection, smarter prioritization
   */
  intelligentMatch(intent, pageElements) {
    if (!intent.target && intent.action !== 'search') {
      return null;
    }

    const searchTerm = intent.target;
    let elements = [];

    // Build element pool based on action
    if (intent.action === 'click') {
      elements = [
        ...(pageElements.buttons || []).map(b => ({ ...b, type: 'button', priority: 10 })),
        ...(pageElements.links || []).map(l => ({ ...l, type: 'link', priority: 8 }))
      ];
    } else if (intent.action === 'fill' || intent.action === 'search') {
      // For form fields, add type-based priority
      elements = (pageElements.formFields || []).map(f => {
        const fieldType = this.detectFieldType(f, searchTerm);
        const priority = this.getFieldPriority(fieldType, searchTerm);
        return { ...f, type: 'field', fieldType, priority };
      });
      
      console.log(`   📋 Analyzing ${elements.length} form fields for "${searchTerm}"`);
    }

    if (elements.length === 0) {
      console.log(`   ⚠️  No elements available for action "${intent.action}"`);
      return null;
    }

    // Multi-strategy matching
    const candidates = elements.map(el => {
      const score = this.calculateMatchScore(searchTerm, el, intent);
      return { element: el, score, reason: score.reason };
    });

    // Sort by score (higher is better)
    candidates.sort((a, b) => b.score.total - a.score.total);

    // Log top candidates for debugging
    console.log(`   🎯 Top 5 matches for "${searchTerm}":`);
    candidates.slice(0, 5).forEach((c, i) => {
      const identifier = this.getElementIdentifier(c.element);
      const fieldTypeInfo = c.element.fieldType ? ` [${c.element.fieldType}]` : '';
      console.log(`      ${i + 1}. "${identifier}"${fieldTypeInfo} (score: ${c.score.total}, ${c.reason})`);
    });

    // Return best match if score is good enough
    const best = candidates[0];
    const minScore = intent.action === 'fill' ? 30 : 35; // Lower threshold for fields
    
    if (best && best.score.total >= minScore) {
      console.log(`   ✅ Selected: "${this.getElementIdentifier(best.element)}" with ${best.score.total} points`);
      return {
        element: best.element,
        identifier: this.getElementIdentifier(best.element),
        confidence: Math.min(best.score.total / 100, 1.0),
        matchReason: best.reason
      };
    }

    console.log(`   ❌ No match found (best score: ${best?.score.total || 0})`);
    return null;
  }

  /**
   * ENHANCED: Detect field type with comprehensive pattern matching
   */
  detectFieldType(field, searchTerm) {
    const allText = this.getAllElementText(field).toLowerCase();
    const searchLower = searchTerm.toLowerCase();
    
    // Priority-based field type detection (most specific first)
    
    // Email fields
    if (allText.match(/\b(email|e-mail|mail|correo|epost)\b/) || 
        searchLower.match(/\b(email|mail|e-mail)\b/)) {
      return 'email';
    }
    
    // Password fields
    if (allText.match(/\b(password|pass|pwd|contrasena|senha|passwort)\b/) || 
        searchLower.match(/\b(password|pass|pwd)\b/)) {
      return 'password';
    }
    
    // Phone/Mobile fields
    if (allText.match(/\b(phone|mobile|cell|telephone|tel|numero|telefone)\b/) || 
        searchLower.match(/\b(phone|mobile|cell|telephone|tel)\b/)) {
      return 'phone';
    }
    
    // Search/Query fields
    if (allText.match(/\b(search|query|find|lookup|buscar|chercher|suche)\b/) || 
        searchLower.match(/\b(search|query|find|lookup)\b/)) {
      return 'search';
    }
    
    // City/Location fields
    if (allText.match(/\b(city|town|location|lugar|ville|stadt|ciudad)\b/) || 
        searchLower.match(/\b(city|town|location)\b/)) {
      return 'city';
    }
    
    // Name fields (various types)
    if (allText.match(/\b(first\s*name|given\s*name|nombre)\b/)) return 'firstname';
    if (allText.match(/\b(last\s*name|family\s*name|surname|apellido)\b/)) return 'lastname';
    if (allText.match(/\b(full\s*name|complete\s*name)\b/)) return 'fullname';
    if (allText.match(/\b(username|user\s*name|login)\b/) || 
        searchLower.match(/\b(username|user)\b/)) {
      return 'username';
    }
    if (allText.match(/\b(name|nama|nom)\b/) || searchLower.match(/\bname\b/)) {
      return 'name';
    }
    
    // Address fields
    if (allText.match(/\b(street|address|direccion|endereco|adresse)\b/) || 
        searchLower.match(/\b(street|address)\b/)) {
      return 'address';
    }
    
    // Postal/Zip code
    if (allText.match(/\b(zip|postal|postcode|codigo\s*postal)\b/) || 
        searchLower.match(/\b(zip|postal)\b/)) {
      return 'zipcode';
    }
    
    // Country/State
    if (allText.match(/\b(country|pais|pays)\b/) || searchLower.match(/\bcountry\b/)) {
      return 'country';
    }
    if (allText.match(/\b(state|province|region)\b/) || searchLower.match(/\bstate\b/)) {
      return 'state';
    }
    
    // Date/Time fields
    if (allText.match(/\b(date|fecha|data|datum)\b/) || searchLower.match(/\bdate\b/)) {
      return 'date';
    }
    if (allText.match(/\b(time|hour|hora|heure)\b/) || searchLower.match(/\btime\b/)) {
      return 'time';
    }
    
    // Number fields
    if (allText.match(/\b(number|numero|nummer|age|quantity)\b/)) {
      return 'number';
    }
    
    // Message/Comment fields
    if (allText.match(/\b(message|comment|note|description|mensaje)\b/)) {
      return 'textarea';
    }
    
    // URL fields
    if (allText.match(/\b(url|website|link|site)\b/)) {
      return 'url';
    }
    
    return 'text'; // Default
  }

  /**
   * ENHANCED: Get priority based on field type match with smart detection
   */
  getFieldPriority(fieldType, searchTerm) {
    const searchLower = searchTerm.toLowerCase();
    
    // ULTRA-HIGH priority: Exact field type match (20 points)
    const exactMatches = {
      'email': ['email', 'mail', 'e-mail'],
      'password': ['password', 'pass', 'pwd'],
      'search': ['search', 'query', 'find'],
      'city': ['city', 'town', 'location'],
      'firstname': ['first', 'given', 'firstname'],
      'lastname': ['last', 'family', 'lastname', 'surname'],
      'fullname': ['full', 'fullname', 'complete'],
      'username': ['username', 'user', 'login'],
      'name': ['name'],
      'phone': ['phone', 'mobile', 'cell', 'telephone'],
      'address': ['address', 'street'],
      'zipcode': ['zip', 'postal', 'postcode'],
      'country': ['country'],
      'state': ['state', 'province'],
      'date': ['date'],
      'time': ['time', 'hour'],
      'number': ['number', 'age', 'quantity'],
      'url': ['url', 'website', 'link']
    };
    
    for (const [type, keywords] of Object.entries(exactMatches)) {
      if (fieldType === type && keywords.some(kw => searchLower.includes(kw))) {
        return 20; // ULTRA-HIGH priority
      }
    }
    
    // HIGH priority: Partial match (15 points)
    if (fieldType !== 'text' && searchLower.includes(fieldType)) {
      return 15;
    }
    
    // MEDIUM priority: Generic text field (10 points)
    return 10;
  }

  /**
   * Enhanced scoring algorithm with 15+ strategies
   */
  calculateMatchScore(searchTerm, element, intent) {
    const search = this.normalize(searchTerm);
    const searchWords = search.split(/\s+/);
    
    // Get all text from element
    const allText = this.getAllElementText(element);
    const allTextNorm = this.normalize(allText);
    const elementWords = allTextNorm.split(/\s+/);
    
    let totalScore = 0;
    let reason = '';

    // Strategy 1: Exact match (100 points)
    if (allTextNorm === search) {
      return { total: 100, reason: 'exact match' };
    }

    // Strategy 2: Exact word match (95 points)
    if (elementWords.includes(search)) {
      return { total: 95, reason: 'exact word' };
    }

    // Strategy 3: Starts with search (90 points)
    if (allTextNorm.startsWith(search)) {
      return { total: 90, reason: 'starts with' };
    }

    // Strategy 4: Any word starts with search (85 points)
    if (elementWords.some(w => w.startsWith(search))) {
      return { total: 85, reason: 'word starts' };
    }

    // Strategy 5: Contains exact search (75 points)
    if (allTextNorm.includes(search)) {
      return { total: 75, reason: 'contains' };
    }

    // Strategy 6: All search words present (70-90 points based on order)
    const allWordsPresent = searchWords.every(sw => 
      elementWords.some(ew => ew.includes(sw) || sw.includes(ew))
    );
    if (allWordsPresent) {
      totalScore = 70 + (searchWords.length * 5); // Bonus for more words
      reason = 'all words present';
      return { total: Math.min(totalScore, 90), reason };
    }

    // Strategy 7: Partial word match (50-70 points)
    const matchingWords = searchWords.filter(sw =>
      elementWords.some(ew => ew.includes(sw) || sw.includes(ew))
    );
    if (matchingWords.length > 0) {
      totalScore = 50 + (matchingWords.length / searchWords.length) * 20;
      reason = `${matchingWords.length}/${searchWords.length} words match`;
      return { total: totalScore, reason };
    }

    // Strategy 8: Substring match (65 points)
    if (search.length >= 4 && allTextNorm.includes(search.substring(0, 4))) {
      return { total: 65, reason: 'substring' };
    }

    // Strategy 9: Search contains element text (60 points)
    if (search.includes(allTextNorm)) {
      return { total: 60, reason: 'search contains element' };
    }

    // Strategy 10: Synonym match (85 points)
    const synonymScore = this.checkSynonyms(search, allTextNorm, intent);
    if (synonymScore > 0) {
      return { total: synonymScore, reason: 'synonym match' };
    }

    // Strategy 11: Fuzzy match with prefix (40-55 points)
    if (search.length >= 3) {
      const prefix = this.getCommonPrefix(search, allTextNorm);
      if (prefix.length >= 3) {
        totalScore = 40 + (prefix.length * 3);
        return { total: Math.min(totalScore, 55), reason: 'fuzzy prefix' };
      }
    }

    // Strategy 12: Element type bonus (5-20 points)
    if (element.priority) {
      totalScore += element.priority;
    }

    // Strategy 13: Field type match bonus (15 points)
    if (element.fieldType && element.type === 'field') {
      const fieldTypeLower = element.fieldType.toLowerCase();
      if (search.includes(fieldTypeLower) || fieldTypeLower.includes(search)) {
        totalScore += 15;
        reason = `${reason || 'field type match'} + field type`;
      }
    }

    // Strategy 14: Context bonus (10 points)
    if (intent.modifiers?.includes('navigation') && element.type === 'link') {
      totalScore += 10;
      reason = 'navigation context';
    }

    // Strategy 15: Character similarity (Levenshtein-like, 30-50 points)
    const similarity = this.calculateSimilarity(search, allTextNorm);
    if (similarity > 0.6) {
      const simScore = 30 + (similarity * 20);
      if (simScore > totalScore) {
        totalScore = simScore;
        reason = `character similarity (${(similarity * 100).toFixed(0)}%)`;
      }
    }

    // Strategy 16: Single character fields (e.g., searching "city" for "c")
    if (search.length === 1 && allTextNorm.startsWith(search)) {
      totalScore = Math.max(totalScore, 40);
      reason = 'single char match';
    }

    return { total: totalScore, reason: reason || 'weak match' };
  }

  /**
   * Stage 5: Validation and confidence scoring
   */
  validateAndScore(command, intent, matched, context) {
    if (!matched) {
      return {
        valid: false,
        action: intent.action,
        target: intent.target,
        value: intent.value,
        confidence: 0,
        reason: `No matching element found for "${intent.target}"`,
        suggestions: this.generateSuggestions(intent, context)
      };
    }

    // Calculate final confidence
    let confidence = matched.confidence;
    
    // Boost confidence based on context
    if (intent.method === 'ai-enhanced') confidence += 0.1;
    if (context.type !== 'general') confidence += 0.05;
    if (matched.matchReason === 'exact match') confidence = 1.0;
    
    confidence = Math.min(confidence, 1.0);

    return {
      valid: true,
      action: intent.action,
      target: intent.target,
      value: intent.value,
      element: matched.element,
      identifier: matched.identifier,
      confidence,
      matchReason: matched.matchReason,
      method: intent.method
    };
  }

  /**
   * Helper: Check synonyms
   */
  checkSynonyms(search, elementText, intent) {
    const actionSynonyms = this.actionPatterns[intent.action]?.synonyms || {};
    
    for (const [key, synonyms] of Object.entries(actionSynonyms)) {
      // Check if search matches any synonym
      if (synonyms.some(syn => this.normalize(syn) === search)) {
        // Check if element contains the key
        if (elementText.includes(this.normalize(key))) {
          return 85; // Synonym match
        }
      }
      // Reverse: check if element matches synonym and search is key
      if (this.normalize(key) === search) {
        if (synonyms.some(syn => elementText.includes(this.normalize(syn)))) {
          return 85;
        }
      }
    }
    
    return 0;
  }

  /**
   * Helper: Calculate string similarity
   */
  calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Helper: Levenshtein distance
   */
  levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * Helper: Generate helpful suggestions
   */
  generateSuggestions(intent, context) {
    const suggestions = [];
    
    if (intent.action === 'click') {
      suggestions.push(`Try: "click [button name]"`);
      suggestions.push(`Available: ${context.elementCounts.buttons} buttons, ${context.elementCounts.links} links`);
    } else if (intent.action === 'fill') {
      suggestions.push(`Try: "fill [field] with [value]"`);
      suggestions.push(`Available: ${context.elementCounts.fields} form fields`);
    }
    
    return suggestions;
  }

  /**
   * Helper: Normalize text
   */
  normalize(text) {
    if (!text) return '';
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Helper: Get all text from element
   */
  getAllElementText(element) {
    const texts = [
      element.text,
      element.textContent,
      element.descriptor,
      element.labelText,
      element.ariaLabel,
      element['aria-label'],
      element.placeholder,
      element.title,
      element.name,
      element.value
    ];
    
    return texts
      .filter(t => t && typeof t === 'string')
      .join(' ');
  }

  /**
   * Helper: Get element identifier
   */
  getElementIdentifier(element) {
    return element.descriptor || 
           element.text || 
           element.ariaLabel || 
           element.placeholder ||
           element.name ||
           'unknown';
  }

  /**
   * Helper: Get common prefix
   */
  getCommonPrefix(str1, str2) {
    let i = 0;
    while (i < str1.length && i < str2.length && str1[i] === str2[i]) {
      i++;
    }
    return str1.substring(0, i);
  }

  /**
   * Helper: Sanitize command input
   */
  sanitizeCommand(command) {
    return command
      .trim()
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[""]/g, '"') // Normalize quotes
      .replace(/['']/g, "'"); // Normalize apostrophes
  }

  /**
   * Helper: Auto-correct common mistakes in parsed intent
   */
  autoCorrectIntent(parsed, originalCommand) {
    const result = { fixed: false, reason: '', ...parsed };
    
    // Issue 1: Value contains field name (e.g., value="enter city madurai")
    if (parsed.value && parsed.target) {
      const valueLower = parsed.value.toLowerCase();
      const targetLower = parsed.target.toLowerCase();
      
      // If value contains target, it's likely contaminated
      if (valueLower.includes(targetLower)) {
        // Remove target from value
        const cleaned = this.removeTargetFromValue(parsed.value, parsed.target);
        if (cleaned !== parsed.value && cleaned.length > 0) {
          result.value = cleaned;
          result.fixed = true;
          result.reason = `Removed field name "${parsed.target}" from value`;
        }
      }
      
      // If value contains instruction words, clean them
      if (valueLower.match(/\b(enter|type|fill|write|input|the|a|an|field|box)\b/)) {
        const cleaned = this.deepCleanValue(parsed.value);
        if (cleaned !== parsed.value && cleaned.length > 0) {
          result.value = cleaned;
          result.fixed = true;
          result.reason = `Cleaned instruction words from value`;
        }
      }
    }
    
    // Issue 2: Target contains value (backwards)
    if (parsed.target && parsed.action === 'fill') {
      const targetWords = parsed.target.split(/\s+/);
      // If target has more than 3 words, might contain value
      if (targetWords.length > 3) {
        // Try to extract field name (usually first or last word)
        const fieldTypes = ['city', 'email', 'password', 'name', 'phone', 'address', 'search'];
        const detectedField = targetWords.find(w => fieldTypes.includes(w.toLowerCase()));
        
        if (detectedField && !parsed.value) {
          // Rest of words are probably the value
          const restWords = targetWords.filter(w => w.toLowerCase() !== detectedField.toLowerCase());
          if (restWords.length > 0) {
            result.target = detectedField;
            result.value = restWords.join(' ');
            result.fixed = true;
            result.reason = `Separated "${detectedField}" from value`;
          }
        }
      }
    }
    
    // Issue 3: Empty value for fill action
    if (parsed.action === 'fill' && !parsed.value && parsed.target) {
      // Try to extract value from original command
      const lower = originalCommand.toLowerCase();
      const match = lower.match(/(?:enter|type|fill)\s+(.+?)\s+(?:in|into)\s+/);
      if (match) {
        result.value = match[1].trim();
        result.fixed = true;
        result.reason = `Extracted missing value from command`;
      }
    }
    
    // Issue 4: Value is actually a field name
    if (parsed.value && parsed.action === 'fill') {
      const fieldTypes = ['city', 'email', 'password', 'name', 'phone', 'address', 'search', 'query'];
      if (fieldTypes.includes(parsed.value.toLowerCase())) {
        // Swap target and value if value looks like a field name
        if (parsed.target && !fieldTypes.includes(parsed.target.toLowerCase())) {
          const temp = result.target;
          result.target = result.value;
          result.value = temp;
          result.fixed = true;
          result.reason = `Swapped target and value (were backwards)`;
        }
      }
    }
    
    return result;
  }

  /**
   * Helper: Check if string is URL
   */
  isURL(str) {
    return this.actionPatterns.navigate.urlIndicators.some(indicator => 
      str.includes(indicator)
    );
  }

  /**
   * Helper: Check if command has action verb
   */
  hasActionVerb(text) {
    const allVerbs = [
      ...this.actionPatterns.click.keywords,
      ...this.actionPatterns.fill.keywords,
      ...this.actionPatterns.navigate.keywords,
      ...this.actionPatterns.scroll.keywords,
      ...this.actionPatterns.search.keywords,
      ...this.actionPatterns.read.keywords
    ];
    
    return allVerbs.some(verb => text.includes(verb));
  }

  /**
   * Advanced rule-based parsing (fallback)
   */
  advancedParsing(command, context) {
    // Use quick parse as base
    const base = this.quickParse(command);
    
    // Enhance with context
    if (context.type === 'forms' && base.action === 'click') {
      // Might be form submission
      if (base.target.match(/submit|send|go|enter|search/)) {
        base.action = 'click'; // Keep as click
        base.modifiers.push('form-submit');
      }
    }
    
    return {
      ...base,
      confidence: 0.7,
      method: 'advanced-rules'
    };
  }

  /**
   * Call Qwen 2.5 AI (Zoho Catalyst QuickML)
   */
  async callQwenAI(prompt, systemPrompt = 'You are a helpful AI assistant.') {
    try {
      const response = await this.qwenAI.callQwenAI(prompt, systemPrompt, {
        temperature: 0.2,
        max_tokens: 500
      });
      return response;
    } catch (error) {
      console.error('Error calling Qwen AI:', error);
      throw error;
    }
  }

  /**
   * Parse AI response
   */
  parseAIResponse(aiResponse) {
    let jsonStr = aiResponse.trim()
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '');
    
    const parsed = JSON.parse(jsonStr);
    
    return {
      action: parsed.action || 'click',
      target: parsed.target || '',
      value: parsed.value || '',
      synonyms: parsed.synonyms || [],
      confidence: parsed.confidence || 0.8,
      reasoning: parsed.reasoning || ''
    };
  }

  /**
   * Fallback processing
   */
  fallbackProcessing(command, pageElements) {
    const quick = this.quickParse(command);
    return {
      valid: false,
      action: quick.action,
      target: quick.target,
      value: quick.value,
      confidence: 0.5,
      reason: 'Processing error - using fallback',
      method: 'fallback'
    };
  }
}

module.exports = new EnhancedAIProcessor();
