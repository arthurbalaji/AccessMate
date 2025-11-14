import axios from 'axios';

class BrowserControlService {
  private backendURL: string;

  constructor() {
    this.backendURL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000/api';
  }

  /**
   * Launch Chrome browser with URL
   */
  async launchBrowser(url: string): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/launch`, { url });
      return response.data;
    } catch (error: any) {
      console.error('Launch browser error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Navigate to a URL in the browser
   */
  async navigate(url: string): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/navigate`, { url });
      return response.data;
    } catch (error: any) {
      console.error('Navigate error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Click an element on the page
   */
  async clickElement(identifier: string): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/click`, { identifier });
      return response.data;
    } catch (error: any) {
      console.error('Click element error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Fill a form field
   */
  async fillField(field: string, value: string): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/fill`, { field, value });
      return response.data;
    } catch (error: any) {
      console.error('Fill field error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Submit a form
   */
  async submitForm(formId?: string): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/submit`, { formId });
      return response.data;
    } catch (error: any) {
      console.error('Submit form error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Scroll the page
   */
  async scroll(direction: 'up' | 'down' | 'top' | 'bottom'): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/scroll`, { direction });
      return response.data;
    } catch (error: any) {
      console.error('Scroll error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Get page summary (title, headings, links, forms)
   */
  async getPageSummary(): Promise<any> {
    try {
      const response = await axios.get(`${this.backendURL}/browser/summary`);
      return response.data;
    } catch (error: any) {
      console.error('Get summary error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Get all links on the page
   */
  async getLinks(): Promise<any> {
    try {
      const response = await axios.get(`${this.backendURL}/browser/links`);
      return response.data;
    } catch (error: any) {
      console.error('Get links error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * NEW: Get all interactive elements (buttons, form fields, links)
   */
  async getInteractiveElements(): Promise<any> {
    try {
      const response = await axios.get(`${this.backendURL}/browser/interactive`);
      return response.data;
    } catch (error: any) {
      console.error('Get interactive elements error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Get page content for reading
   */
  async getPageContent(): Promise<any> {
    try {
      const response = await axios.get(`${this.backendURL}/browser/content`);
      return response.data;
    } catch (error: any) {
      console.error('Get content error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Go back in browser history
   */
  async goBack(): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/back`);
      return response.data;
    } catch (error: any) {
      console.error('Go back error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Refresh the page
   */
  async refresh(): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/refresh`);
      return response.data;
    } catch (error: any) {
      console.error('Refresh error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Close the browser
   */
  async closeBrowser(): Promise<any> {
    try {
      const response = await axios.post(`${this.backendURL}/browser/close`);
      return response.data;
    } catch (error: any) {
      console.error('Close browser error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * Check browser status
   */
  async getStatus(): Promise<any> {
    try {
      const response = await axios.get(`${this.backendURL}/browser/status`);
      return response.data;
    } catch (error: any) {
      console.error('Get status error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * AI-POWERED: Process voice command with natural language understanding
   */
  async processVoiceCommand(command: string, useAI: boolean = true): Promise<any> {
    try {
      console.log(`🎤 Processing voice command with AI: "${command}"`);
      const response = await axios.post(`${this.backendURL}/browser/voice-command`, { 
        command,
        useAI 
      });
      return response.data;
    } catch (error: any) {
      console.error('Voice command error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  /**
   * AI-POWERED: Get command suggestions for current page
   */
  async getCommandSuggestions(): Promise<any> {
    try {
      const response = await axios.get(`${this.backendURL}/browser/suggestions`);
      return response.data;
    } catch (error: any) {
      console.error('Get suggestions error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }
}

// Export singleton instance
const browserControl = new BrowserControlService();
export default browserControl;
