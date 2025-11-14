const puppeteer = require('puppeteer');

// Helper function to replace deprecated waitForTimeout
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

class BrowserAutomationService {
  constructor() {
    this.browser = null;
    this.page = null;
    this.currentUrl = '';
    this.isLaunching = false; // Lock to prevent multiple launches
  }

  /**
   * Helper: Ensure page is ready for operations
   */
  async ensurePageReady() {
    if (!this.page || this.page.isClosed()) {
      throw new Error('Page is not available or has been closed');
    }
    
    // Wait for page to be fully stable (especially important for SPAs and heavy sites)
    await delay(1000);
    
    // Wait for any pending navigations to complete
    try {
      await Promise.race([
        this.page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 2000 }).catch(() => {}),
        delay(2000)
      ]);
    } catch (e) {
      // Navigation might not be happening, continue anyway
    }
    
    return true;
  }

  /**
   * Launch a new Chrome browser instance - LOCAL VISIBLE WINDOW
   */
  async launchBrowser(url) {
    try {
      // Prevent multiple simultaneous launches - CHECK FIRST
      if (this.isLaunching) {
        console.log('⏳ Browser is already launching, please wait...');
        // Wait for the current launch to complete
        let waitCount = 0;
        while (this.isLaunching && waitCount < 60) { // Wait up to 30 seconds
          await delay(500);
          waitCount++;
        }
        
        // After waiting, check if browser is now available
        if (this.browser && this.browser.connected) {
          console.log('✅ Browser launch completed, using existing instance');
          if (url) {
            await this.navigateToUrl(url);
          }
          return {
            success: true,
            message: 'Browser ready, navigated to URL'
          };
        }
      }
      
      // Check if browser is already running
      if (this.browser && this.browser.connected) {
        console.log('🔄 Browser already running, reusing existing instance');
        if (url) {
          await this.navigateToUrl(url);
        }
        return {
          success: true,
          message: 'Browser already running, navigated to URL'
        };
      }

      // Set lock before launching
      this.isLaunching = true;
      console.log('🚀 Launching local Chrome browser with VISIBLE window...');
      
      // Launch local Chrome with visible window (MUCH BETTER for accessibility!)
      this.browser = await puppeteer.launch({
        headless: false,           // Show the browser window - users can SEE actions!
        defaultViewport: null,     // Use full screen viewport
        args: [
          '--start-maximized',     // Start maximized for better visibility
          '--disable-infobars',    // Remove "Chrome is being controlled" banner
          '--no-default-browser-check',
          '--disable-web-security', // Allow cross-origin if needed
          '--disable-features=IsolateOrigins,site-per-process'
        ]
      });

      // Get the first page
      const pages = await this.browser.pages();
      this.page = pages[0] || await this.browser.newPage();

      // Navigate to URL
      if (url) {
        await this.navigateToUrl(url);
      }

      this.isLaunching = false; // Release lock
      console.log('✅ Browser launched successfully');
      return {
        success: true,
        message: 'Browser launched successfully'
      };
    } catch (error) {
      this.isLaunching = false; // Release lock on error
      console.error('❌ Error launching browser:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Navigate to a URL
   */
  async navigateToUrl(url) {
    try {
      if (!this.page) {
        throw new Error('Browser not launched. Call launchBrowser first.');
      }

      // Ensure URL has protocol
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }

      console.log(`🌐 Navigating to: ${url}`);
      
      // Navigate with fallback strategies for better reliability
      try {
        await this.page.goto(url, { 
          waitUntil: 'domcontentloaded', // Use domcontentloaded by default (more reliable)
          timeout: 30000
        });
        
        // Wait for network to settle (but don't fail if it doesn't)
        try {
          await this.page.waitForNetworkIdle({ timeout: 5000, idleTime: 500 });
        } catch (e) {
          console.log('⚠️ Network still active, continuing anyway...');
        }
      } catch (navError) {
        console.log('⚠️ Navigation error, retrying with load event...');
        await this.page.goto(url, { 
          waitUntil: 'load',
          timeout: 30000
        });
      }
      
      this.currentUrl = url;

      // Wait for page to stabilize and ensure frame is attached
      await delay(1500); // Increased wait time for stability

      // Get page info safely with retry
      let title = 'Untitled';
      for (let i = 0; i < 3; i++) {
        try {
          if (this.page && !this.page.isClosed()) {
            title = await this.page.title();
            break;
          }
        } catch (e) {
          if (i === 2) {
            console.log('⚠️ Could not get page title after retries, using default');
          } else {
            await delay(500);
          }
        }
      }
      
      console.log(`✅ Successfully navigated to: ${title}`);
      
      return {
        success: true,
        message: `Navigated to ${title}`,
        url: url,
        title: title
      };
    } catch (error) {
      console.error('❌ Navigation error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Click on an element with ENHANCED smart detection and visual feedback
   */
  async clickElement(identifier) {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      // Ensure page is ready
      await this.ensurePageReady();

      console.log(`🖱️ ENHANCED Click attempting: ${identifier}`);

      // Enhanced smart click with multiple strategies and visual feedback
      const result = await this.page.evaluate((identifier) => {
        const searchText = identifier.toLowerCase().trim();
        
        // Helper function to check text match across multiple attributes
        const matchesText = (element, text) => {
          const elementText = element.textContent?.toLowerCase().trim() || '';
          const ariaLabel = element.getAttribute('aria-label')?.toLowerCase() || '';
          const title = element.getAttribute('title')?.toLowerCase() || '';
          const value = element.getAttribute('value')?.toLowerCase() || '';
          const placeholder = element.getAttribute('placeholder')?.toLowerCase() || '';
          const alt = element.getAttribute('alt')?.toLowerCase() || '';
          const name = element.getAttribute('name')?.toLowerCase() || '';
          
          return elementText.includes(text) || 
                 ariaLabel.includes(text) || 
                 title.includes(text) ||
                 value.includes(text) ||
                 placeholder.includes(text) ||
                 alt.includes(text) ||
                 name.includes(text);
        };

        // Helper function to add visual feedback (yellow highlight)
        const addVisualFeedback = (element) => {
          const originalBorder = element.style.border;
          const originalBackground = element.style.backgroundColor;
          const originalBoxShadow = element.style.boxShadow;
          
          element.style.border = '3px solid #ff6b6b';
          element.style.backgroundColor = '#ffe66d';
          element.style.boxShadow = '0 0 20px rgba(255, 107, 107, 0.8)';
          
          setTimeout(() => {
            element.style.border = originalBorder;
            element.style.backgroundColor = originalBackground;
            element.style.boxShadow = originalBoxShadow;
          }, 1200);
        };

        let foundElement = null;
        let strategy = '';

        // STRATEGY 1: Primary buttons and submit inputs (exact match first)
        if (!foundElement) {
          const buttons = Array.from(document.querySelectorAll(
            'button, input[type="button"], input[type="submit"], input[type="reset"], a[role="button"], div[role="button"], span[role="button"]'
          ));
          
          // Try exact match first
          foundElement = buttons.find(b => {
            const text = (b.textContent || b.value || '').toLowerCase().trim();
            return text === searchText;
          });
          
          // Try partial match
          if (!foundElement) {
            foundElement = buttons.find(b => matchesText(b, searchText));
          }
          
          if (foundElement) strategy = 'Button/Submit element';
        }

        // STRATEGY 2: Links (a tags with href)
        if (!foundElement) {
          const links = Array.from(document.querySelectorAll('a[href]'));
          
          // Exact text match
          foundElement = links.find(l => l.textContent?.toLowerCase().trim() === searchText);
          
          // Partial match
          if (!foundElement) {
            foundElement = links.find(l => matchesText(l, searchText));
          }
          
          if (foundElement) strategy = 'Link (anchor tag)';
        }

        // STRATEGY 3: Form controls (inputs, selects, textareas)
        if (!foundElement) {
          const formControls = Array.from(document.querySelectorAll(
            'input:not([type="hidden"]), select, textarea'
          ));
          
          foundElement = formControls.find(el => matchesText(el, searchText) && el.offsetParent !== null);
          if (foundElement) strategy = 'Form control';
        }

        // STRATEGY 4: Elements with onclick or event listeners
        if (!foundElement) {
          const clickableElements = Array.from(document.querySelectorAll('[onclick]'));
          foundElement = clickableElements.find(el => matchesText(el, searchText) && el.offsetParent !== null);
          if (foundElement) strategy = 'Element with onclick';
        }

        // STRATEGY 5: Clickable divs/spans (by class name patterns)
        if (!foundElement) {
          const modernClickables = Array.from(document.querySelectorAll(
            'div[class*="button"], div[class*="btn"], div[class*="click"], ' +
            'span[class*="button"], span[class*="btn"], span[class*="click"], ' +
            'div[class*="link"], span[class*="link"], ' +
            '[class*="action"], [class*="submit"]'
          ));
          
          foundElement = modernClickables.find(el => matchesText(el, searchText) && el.offsetParent !== null);
          if (foundElement) strategy = 'Modern clickable element (div/span)';
        }

        // STRATEGY 6: Icon buttons and image buttons
        if (!foundElement) {
          const iconButtons = Array.from(document.querySelectorAll(
            'button img, button svg, button i, a img, a svg, a i, ' +
            '[role="button"] img, [role="button"] svg, [role="button"] i'
          ));
          
          for (const icon of iconButtons) {
            const parent = icon.closest('button, a, [role="button"]');
            if (parent && matchesText(parent, searchText) && parent.offsetParent !== null) {
              foundElement = parent;
              strategy = 'Icon button';
              break;
            }
          }
        }

        // STRATEGY 7: Labels pointing to inputs (for checkbox/radio)
        if (!foundElement) {
          const labels = Array.from(document.querySelectorAll('label'));
          const matchingLabel = labels.find(l => matchesText(l, searchText));
          
          if (matchingLabel) {
            const forId = matchingLabel.getAttribute('for');
            if (forId) {
              foundElement = document.getElementById(forId);
            } else {
              foundElement = matchingLabel.querySelector('input, button');
            }
            if (foundElement) strategy = 'Form label target';
          }
        }

        // STRATEGY 8: Any visible element with matching text (broad search)
        if (!foundElement) {
          const allElements = Array.from(document.querySelectorAll('*'));
          foundElement = allElements.find(el => {
            if (el.offsetParent === null || el.offsetHeight === 0 || el.offsetWidth === 0) return false;
            
            // Get direct text only (not children's text)
            const directText = Array.from(el.childNodes)
              .filter(node => node.nodeType === Node.TEXT_NODE)
              .map(node => node.textContent?.trim())
              .join(' ')
              .toLowerCase();
            
            return directText.includes(searchText) && directText.length < 200; // Avoid huge containers
          });
          if (foundElement) strategy = 'Generic visible element';
        }

        // STRATEGY 9: Try as CSS selector (last resort)
        if (!foundElement) {
          try {
            foundElement = document.querySelector(identifier);
            if (foundElement && foundElement.offsetParent !== null) {
              strategy = 'CSS selector';
            } else {
              foundElement = null;
            }
          } catch (e) {
            // Invalid selector
          }
        }

        // If element found, provide visual feedback and click
        if (foundElement) {
          addVisualFeedback(foundElement);
          foundElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          
          // Wait for scroll and visual feedback, then click
          setTimeout(() => {
            foundElement.click();
          }, 400);
          
          return {
            success: true,
            strategy: strategy,
            elementType: foundElement.tagName,
            elementText: (foundElement.textContent || foundElement.value || '').substring(0, 100),
            hasHref: !!foundElement.href,
            classList: Array.from(foundElement.classList || []).join(' ').substring(0, 100),
            id: foundElement.id || 'N/A',
            ariaLabel: foundElement.getAttribute('aria-label') || 'N/A'
          };
        }

        return { success: false };
      }, identifier);

      if (result.success) {
        await delay(600); // Wait for click action and potential navigation
        console.log(`✅ Successfully clicked using ${result.strategy}`);
        return {
          success: true,
          message: `Clicked ${result.elementType} "${result.elementText.substring(0, 40)}" using ${result.strategy}`,
          details: result
        };
      } else {
        console.log(`❌ Could not find clickable element: ${identifier}`);
        return {
          success: false,
          error: `Could not find any clickable element matching: "${identifier}". Try being more specific or use a different description.`
        };
      }
    } catch (error) {
      console.error('❌ Click error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Fill a form field with ENHANCED smart detection and visual feedback
   */
  async fillField(fieldIdentifier, value) {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      // Ensure page is ready
      await this.ensurePageReady();

      console.log(`📝 ENHANCED Fill: field="${fieldIdentifier}" value="${value}"`);

      // Enhanced smart form filling with multiple strategies and visual feedback
      const result = await this.page.evaluate((identifier, val) => {
        const searchText = identifier.toLowerCase().trim();
        
        // Helper function to match field identifiers
        const matchesField = (element, text) => {
          const name = element.getAttribute('name')?.toLowerCase() || '';
          const id = element.id?.toLowerCase() || '';
          const placeholder = element.getAttribute('placeholder')?.toLowerCase() || '';
          const ariaLabel = element.getAttribute('aria-label')?.toLowerCase() || '';
          const title = element.getAttribute('title')?.toLowerCase() || '';
          const className = element.className?.toLowerCase() || '';
          
          return name.includes(text) || 
                 id.includes(text) || 
                 placeholder.includes(text) ||
                 ariaLabel.includes(text) ||
                 title.includes(text) ||
                 className.includes(text);
        };

        // Helper function to add visual feedback
        const addVisualFeedback = (element) => {
          const originalBorder = element.style.border;
          const originalBackground = element.style.backgroundColor;
          
          element.style.border = '3px solid #4CAF50';
          element.style.backgroundColor = '#e8f5e9';
          
          setTimeout(() => {
            element.style.border = originalBorder;
            element.style.backgroundColor = originalBackground;
          }, 1500);
        };

        // Helper function to set value and trigger events
        const setValue = (element, value) => {
          element.focus();
          element.value = value;
          
          // Trigger all necessary events for frameworks to detect change
          element.dispatchEvent(new Event('input', { bubbles: true }));
          element.dispatchEvent(new Event('change', { bubbles: true }));
          element.dispatchEvent(new Event('blur', { bubbles: true }));
          
          // For React and other frameworks
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype, 
            'value'
          ).set;
          nativeInputValueSetter.call(element, value);
          
          element.dispatchEvent(new Event('input', { bubbles: true }));
        };

        let foundField = null;
        let strategy = '';

        // STRATEGY 1: Exact name match
        if (!foundField) {
          foundField = document.querySelector(`input[name="${identifier}"], textarea[name="${identifier}"], select[name="${identifier}"]`);
          if (foundField) strategy = 'Exact name attribute';
        }

        // STRATEGY 2: Exact ID match
        if (!foundField) {
          foundField = document.getElementById(identifier);
          if (foundField && (foundField.tagName === 'INPUT' || foundField.tagName === 'TEXTAREA' || foundField.tagName === 'SELECT')) {
            strategy = 'Exact ID';
          } else {
            foundField = null;
          }
        }

        // STRATEGY 3: Placeholder match
        if (!foundField) {
          const placeholderFields = Array.from(document.querySelectorAll(
            'input[placeholder], textarea[placeholder]'
          ));
          foundField = placeholderFields.find(f => 
            f.getAttribute('placeholder')?.toLowerCase().includes(searchText)
          );
          if (foundField) strategy = 'Placeholder text';
        }

        // STRATEGY 4: Label text match
        if (!foundField) {
          const labels = Array.from(document.querySelectorAll('label'));
          const matchingLabel = labels.find(l => 
            l.textContent.toLowerCase().includes(searchText)
          );
          
          if (matchingLabel) {
            const forId = matchingLabel.getAttribute('for');
            if (forId) {
              foundField = document.getElementById(forId);
            } else {
              foundField = matchingLabel.querySelector('input, textarea, select');
            }
            if (foundField) strategy = 'Label text';
          }
        }

        // STRATEGY 5: Aria-label match
        if (!foundField) {
          const ariaFields = Array.from(document.querySelectorAll(
            'input[aria-label], textarea[aria-label], select[aria-label]'
          ));
          foundField = ariaFields.find(f => 
            f.getAttribute('aria-label')?.toLowerCase().includes(searchText)
          );
          if (foundField) strategy = 'Aria-label';
        }

        // STRATEGY 6: Field type detection by common keywords
        if (!foundField) {
          const fieldTypeMap = {
            'email': ['email', 'e-mail', 'mail'],
            'password': ['password', 'pass', 'pwd'],
            'tel': ['phone', 'telephone', 'mobile', 'tel'],
            'search': ['search', 'find', 'query'],
            'text': ['name', 'username', 'user', 'first', 'last', 'address', 'city', 'state', 'zip', 'message', 'comment', 'description']
          };

          for (const [type, keywords] of Object.entries(fieldTypeMap)) {
            if (keywords.some(keyword => searchText.includes(keyword))) {
              const typeFields = Array.from(document.querySelectorAll(`input[type="${type}"]`));
              foundField = typeFields.find(f => matchesField(f, searchText));
              if (foundField) {
                strategy = `Field type (${type})`;
                break;
              }
            }
          }
        }

        // STRATEGY 7: Any input field with matching attributes
        if (!foundField) {
          const allFields = Array.from(document.querySelectorAll(
            'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="image"]), textarea, select'
          ));
          foundField = allFields.find(f => matchesField(f, searchText) && f.offsetParent !== null);
          if (foundField) strategy = 'Generic field match';
        }

        // STRATEGY 8: First visible field if identifier is generic
        if (!foundField && ['input', 'field', 'text', 'box'].includes(searchText)) {
          const visibleFields = Array.from(document.querySelectorAll(
            'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea'
          )).filter(f => f.offsetParent !== null);
          
          foundField = visibleFields[0];
          if (foundField) strategy = 'First visible field';
        }

        // If field found, fill it with visual feedback
        if (foundField) {
          addVisualFeedback(foundField);
          foundField.scrollIntoView({ behavior: 'smooth', block: 'center' });
          
          setTimeout(() => {
            // Handle different field types
            if (foundField.tagName === 'SELECT') {
              // For select elements, try to find matching option
              const options = Array.from(foundField.options);
              const matchingOption = options.find(opt => 
                opt.text.toLowerCase().includes(val.toLowerCase()) ||
                opt.value.toLowerCase().includes(val.toLowerCase())
              );
              
              if (matchingOption) {
                foundField.value = matchingOption.value;
              } else {
                foundField.value = val;
              }
              foundField.dispatchEvent(new Event('change', { bubbles: true }));
            } else if (foundField.type === 'checkbox' || foundField.type === 'radio') {
              // For checkboxes and radios, check/uncheck based on value
              const shouldCheck = ['yes', 'true', '1', 'on', 'checked'].includes(val.toLowerCase());
              foundField.checked = shouldCheck;
              foundField.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
              // For text inputs and textareas
              setValue(foundField, val);
            }
          }, 300);
          
          return {
            success: true,
            strategy: strategy,
            fieldType: foundField.type || foundField.tagName,
            fieldName: foundField.name || foundField.id || 'N/A',
            fieldLabel: foundField.getAttribute('aria-label') || foundField.getAttribute('placeholder') || 'N/A'
          };
        }

        return { success: false };
      }, fieldIdentifier, value);

      if (result.success) {
        await delay(500); // Wait for field update
        console.log(`✅ Successfully filled field using ${result.strategy}`);
        return {
          success: true,
          message: `Filled ${result.fieldType} field "${result.fieldName}" with "${value}" using ${result.strategy}`,
          details: result
        };
      } else {
        console.log(`❌ Could not find field: ${fieldIdentifier}`);
        return {
          success: false,
          error: `Could not find any form field matching: "${fieldIdentifier}". Try using the label text, placeholder, or field name.`
        };
      }
    } catch (error) {
      console.error('❌ Fill field error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Submit a form
   */
  async submitForm(formIdentifier = null) {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      console.log(`📤 Submitting form: ${formIdentifier || 'default'}`);

      const submitted = await this.page.evaluate((identifier) => {
        let form;
        
        if (identifier) {
          // Try to find specific form
          form = document.querySelector(`form[name="${identifier}"]`);
          if (!form) {
            form = document.getElementById(identifier);
          }
        } else {
          // Get first form
          form = document.querySelector('form');
        }

        if (form) {
          form.submit();
          return true;
        }

        // Try to click submit button if form not found
        const submitBtn = document.querySelector('button[type="submit"], input[type="submit"]');
        if (submitBtn) {
          submitBtn.click();
          return true;
        }

        return false;
      }, formIdentifier);

      if (submitted) {
        await delay(2000); // Wait for submission
        return {
          success: true,
          message: 'Form submitted successfully'
        };
      } else {
        return {
          success: false,
          error: 'Could not find form to submit'
        };
      }
    } catch (error) {
      console.error('❌ Submit form error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Scroll the page
   */
  async scroll(direction) {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      console.log(`📜 Scrolling: ${direction}`);

      await this.page.evaluate((dir) => {
        const scrollAmount = window.innerHeight * 0.8;
        
        switch(dir.toLowerCase()) {
          case 'down':
            window.scrollBy(0, scrollAmount);
            break;
          case 'up':
            window.scrollBy(0, -scrollAmount);
            break;
          case 'top':
            window.scrollTo(0, 0);
            break;
          case 'bottom':
            window.scrollTo(0, document.body.scrollHeight);
            break;
        }
      }, direction);

      return {
        success: true,
        message: `Scrolled ${direction}`
      };
    } catch (error) {
      console.error('❌ Scroll error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get page summary
   */
  async getPageSummary() {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      // Ensure page is ready
      await this.ensurePageReady();
      
      // Check if page is still valid
      if (!this.page || this.page.isClosed()) {
        throw new Error('Page is closed');
      }

      // Retry logic for execution context issues
      let summary = null;
      let lastError = null;
      
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          summary = await this.page.evaluate(() => {
        const title = document.title;
        const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
          .map(h => h.textContent.trim())
          .filter(t => t.length > 0)
          .slice(0, 5);
        
        const links = Array.from(document.querySelectorAll('a[href]'))
          .map(a => ({
            text: a.textContent.trim(),
            href: a.href
          }))
          .filter(l => l.text.length > 0)
          .slice(0, 10);

        const forms = Array.from(document.querySelectorAll('form')).map((form, index) => {
          const inputs = Array.from(form.querySelectorAll('input, textarea, select'))
            .map(input => ({
              name: input.name || input.id || `field_${index}`,
              type: input.type,
              placeholder: input.placeholder
            }));
          return {
            name: form.name || form.id || `form_${index}`,
            fields: inputs
          };
        });

        return {
          title,
          headings,
          links,
          forms
        };
      });
          
          // If we got here, evaluation succeeded
          break;
        } catch (err) {
          lastError = err;
          console.log(`⚠️ Get summary attempt ${attempt}/3 failed: ${err.message}`);
          
          if (attempt < 3) {
            // Wait before retrying
            await delay(1000);
          }
        }
      }
      
      // If all attempts failed, throw the last error
      if (!summary) {
        throw lastError || new Error('Failed to get page summary after 3 attempts');
      }

      return {
        success: true,
        data: summary
      };
    } catch (error) {
      console.error('❌ Get summary error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get all links on the page
   */
  async getLinks() {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      // Ensure page is ready
      await this.ensurePageReady();
      
      // Check if page is still valid
      if (!this.page || this.page.isClosed()) {
        throw new Error('Page is closed');
      }

      // Retry logic for execution context issues
      let links = null;
      let lastError = null;
      
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          links = await this.page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href]'))
          .map((a, index) => ({
            index: index + 1,
            text: a.textContent.trim(),
            href: a.href
          }))
          .filter(l => l.text.length > 0);
      });
          
          // If we got here, evaluation succeeded
          break;
        } catch (err) {
          lastError = err;
          console.log(`⚠️ Get links attempt ${attempt}/3 failed: ${err.message}`);
          
          if (attempt < 3) {
            // Wait before retrying
            await delay(1000);
          }
        }
      }
      
      // If all attempts failed, throw the last error
      if (!links) {
        throw lastError || new Error('Failed to get links after 3 attempts');
      }

      return {
        success: true,
        data: links
      };
    } catch (error) {
      console.error('❌ Get links error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * NEW: Get all interactive elements (buttons and forms) for voice guidance
   */
  async getInteractiveElements() {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      await delay(300);

      const elements = await this.page.evaluate(() => {
        // Helper to get element descriptor
        const getElementDescriptor = (el) => {
          const text = (el.textContent || el.value || '').trim().substring(0, 100);
          const ariaLabel = el.getAttribute('aria-label') || '';
          const title = el.getAttribute('title') || '';
          const placeholder = el.getAttribute('placeholder') || '';
          const name = el.getAttribute('name') || '';
          const id = el.id || '';
          
          return {
            text,
            ariaLabel,
            title,
            placeholder,
            name,
            id,
            descriptor: ariaLabel || text || title || placeholder || name || id
          };
        };

        // Get all buttons
        const buttons = Array.from(document.querySelectorAll(
          'button, input[type="button"], input[type="submit"], input[type="reset"], a[role="button"], div[role="button"]'
        ))
        .filter(btn => btn.offsetParent !== null) // Only visible elements
        .map((btn, index) => {
          const desc = getElementDescriptor(btn);
          return {
            index: index + 1,
            type: 'button',
            elementType: btn.tagName,
            text: desc.descriptor,
            ariaLabel: desc.ariaLabel,
            title: desc.title,
            className: Array.from(btn.classList || []).join(' ').substring(0, 50)
          };
        })
        .filter(btn => btn.text.length > 0);

        // Get all form fields
        const formFields = Array.from(document.querySelectorAll(
          'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="image"]), textarea, select'
        ))
        .filter(field => field.offsetParent !== null) // Only visible fields
        .map((field, index) => {
          const desc = getElementDescriptor(field);
          
          // Try to find associated label
          let labelText = '';
          if (field.id) {
            const label = document.querySelector(`label[for="${field.id}"]`);
            if (label) labelText = label.textContent.trim();
          }
          if (!labelText) {
            const parentLabel = field.closest('label');
            if (parentLabel) labelText = parentLabel.textContent.trim();
          }
          
          return {
            index: index + 1,
            type: 'form_field',
            fieldType: field.type || field.tagName,
            name: desc.name,
            id: desc.id,
            placeholder: desc.placeholder,
            ariaLabel: desc.ariaLabel,
            labelText: labelText,
            required: field.required,
            descriptor: labelText || desc.ariaLabel || desc.placeholder || desc.name || desc.id
          };
        })
        .filter(field => field.descriptor.length > 0);

        // Get all clickable links (not included in buttons)
        const links = Array.from(document.querySelectorAll('a[href]:not([role="button"])'))
          .filter(link => link.offsetParent !== null)
          .map((link, index) => {
            const text = link.textContent.trim().substring(0, 100);
            return {
              index: index + 1,
              type: 'link',
              text: text,
              href: link.href,
              title: link.getAttribute('title') || ''
            };
          })
          .filter(link => link.text.length > 0)
          .slice(0, 20); // Limit to top 20 links

        return {
          buttons,
          formFields,
          links: links.slice(0, 10), // First 10 links
          totalButtons: buttons.length,
          totalFormFields: formFields.length,
          totalLinks: links.length
        };
      });

      console.log(`✅ Found ${elements.totalButtons} buttons, ${elements.totalFormFields} form fields, ${elements.totalLinks} links`);
      
      return {
        success: true,
        data: elements
      };
    } catch (error) {
      console.error('❌ Get interactive elements error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Read page content (for text-to-speech)
   */
  async getPageContent() {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      // Brief wait for page to be ready (local browser is fast!)
      await delay(300);

      const content = await this.page.evaluate(() => {
        // Remove script and style elements
        const clone = document.body.cloneNode(true);
        const scripts = clone.querySelectorAll('script, style, noscript');
        scripts.forEach(el => el.remove());
        
        return clone.textContent.replace(/\s+/g, ' ').trim();
      });

      return {
        success: true,
        data: content
      };
    } catch (error) {
      console.error('❌ Get content error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Go back in browser history
   */
  async goBack() {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      await this.page.goBack({ waitUntil: 'networkidle2' });
      
      return {
        success: true,
        message: 'Navigated back'
      };
    } catch (error) {
      console.error('❌ Go back error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Refresh the page
   */
  async refresh() {
    try {
      if (!this.page) {
        throw new Error('Browser not launched');
      }

      await this.page.reload({ waitUntil: 'networkidle2' });
      
      return {
        success: true,
        message: 'Page refreshed'
      };
    } catch (error) {
      console.error('❌ Refresh error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Close the browser
   */
  async closeBrowser() {
    try {
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
        this.page = null;
        this.currentUrl = '';
        
        return {
          success: true,
          message: 'Browser closed'
        };
      }
      return {
        success: true,
        message: 'Browser already closed'
      };
    } catch (error) {
      console.error('❌ Close browser error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check if browser is running
   */
  isRunning() {
    return this.browser !== null && this.page !== null;
  }
}

// Export singleton instance
const browserAutomation = new BrowserAutomationService();
module.exports = browserAutomation;
